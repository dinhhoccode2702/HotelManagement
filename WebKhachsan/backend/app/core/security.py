import base64
import hashlib
import hmac
import json
import os
import time
from typing import Callable

from fastapi import Depends, Header, HTTPException, status

from app.domain.schemas import Role, UserAccount

_SECRET = os.environ.get("STAYYIELD_SECRET", "stayyield-rms-demo-secret-2026").encode("utf-8")
_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days


def hash_password(password: str, salt: str = "stayyield_salt_v1") -> str:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 10_000)
    return dk.hex()


def verify_password(password: str, password_hash: str) -> bool:
    return hmac.compare_digest(hash_password(password), password_hash)


def _b64_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _b64_decode(txt: str) -> bytes:
    pad = "=" * ((4 - len(txt) % 4) % 4)
    return base64.urlsafe_b64decode(txt + pad)


def create_access_token(user_id: str, role: Role) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": int(time.time()) + _TOKEN_TTL_SECONDS,
    }
    raw_payload = _b64_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(_SECRET, raw_payload.encode("ascii"), hashlib.sha256).digest()
    return f"{raw_payload}.{_b64_encode(sig)}"


def verify_access_token(token: str) -> dict:
    try:
        raw_payload, raw_sig = token.split(".", 1)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token không hợp lệ.",
        ) from exc

    expected_sig = hmac.new(_SECRET, raw_payload.encode("ascii"), hashlib.sha256).digest()
    if not hmac.compare_digest(_b64_encode(expected_sig), raw_sig):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Chữ ký phiên đăng nhập không hợp lệ.",
        )

    try:
        payload = json.loads(_b64_decode(raw_payload).decode("utf-8"))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Không giải mã được phiên đăng nhập.",
        ) from exc

    if int(payload.get("exp", 0)) < int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        )
    return payload


def get_current_user(authorization: str | None = Header(default=None)) -> UserAccount:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Vui lòng đăng nhập để tiếp tục.",
        )
    token = authorization.split(" ", 1)[1].strip()
    payload = verify_access_token(token)
    user_id = str(payload.get("sub", ""))

    # Deferred import to avoid circular dependency
    from app.repositories.store import store

    user = store.get_user_by_id(user_id)
    if not user or not user.active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Tài khoản không tồn tại hoặc đã bị khóa.",
        )
    return user


def require_roles(*allowed_roles: Role) -> Callable[[UserAccount], UserAccount]:
    def _checker(current_user: UserAccount = Depends(get_current_user)) -> UserAccount:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Bạn không có quyền truy cập chức năng này.",
            )
        return current_user

    return _checker

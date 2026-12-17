from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import create_access_token, get_current_user
from app.domain.schemas import AuthResponse, LoginRequest, RegisterRequest, UserAccount
from app.repositories.store import store

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", response_model=AuthResponse)
def login(req: LoginRequest) -> AuthResponse:
    user = store.authenticate_user(req.email, req.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email hoặc mật khẩu không đúng.",
        )
    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=user)


@router.post("/register", response_model=AuthResponse)
def register_customer(req: RegisterRequest) -> AuthResponse:
    try:
        user = store.register_customer(req.name, req.email, req.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=user)


@router.get("/me", response_model=UserAccount)
def get_me(current_user: UserAccount = Depends(get_current_user)) -> UserAccount:
    return current_user


@router.post("/logout")
def logout() -> dict:
    return {"ok": True}

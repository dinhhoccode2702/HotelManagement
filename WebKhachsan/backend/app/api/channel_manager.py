from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.security import require_roles
from app.domain.schemas import ChannelConfig, SyncLogEntry, UserAccount
from app.repositories.store import store
from app.services.dataset_calibrator import DEFAULT_CHANNELS

router = APIRouter(prefix="/channel-manager", tags=["Channel Manager"])


class SyncRequest(BaseModel):
    trigger: str = "Đồng bộ thủ công"


def _owner_ds(user: UserAccount) -> str:
    try:
        return store.resolve_dataset_id_for_user(user)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/channels", response_model=list[ChannelConfig])
def list_channels(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> list[ChannelConfig]:
    ds_id = _owner_ds(current_user)
    profile = store.get_active_profile(ds_id)
    return [
        ch.model_copy(
            update={
                "commission_rate": profile.ota_commission if ch.segment_id == "online_ta" else 0.0,
                "badge": (
                    f"OTA · {round(profile.ota_commission * 100)}% hoa hồng"
                    if ch.segment_id == "online_ta"
                    else ch.badge
                ),
            }
        )
        for ch in DEFAULT_CHANNELS
    ]


@router.get("/logs", response_model=list[SyncLogEntry])
def list_sync_logs(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> list[SyncLogEntry]:
    ds_id = _owner_ds(current_user)
    return store.sync_logs.get(ds_id, [])


@router.post("/sync", response_model=SyncLogEntry)
def trigger_sync(
    req: SyncRequest,
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> SyncLogEntry:
    ds_id = _owner_ds(current_user)
    return store.trigger_manual_sync(req.trigger, dataset_id=ds_id)

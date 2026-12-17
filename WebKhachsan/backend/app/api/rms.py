from fastapi import APIRouter, Depends, HTTPException

from app.core.security import require_roles
from app.domain.schemas import RmsDecision, UserAccount
from app.repositories.store import store
from app.services.rms_engine import evaluate_rms_decision
from app.services.seasonal_advisor import build_seasonal_advisor

router = APIRouter(prefix="/rms", tags=["RMS"])


@router.get("/decision", response_model=RmsDecision)
def get_rms_decision(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> RmsDecision:
    try:
        ds_id = store.resolve_dataset_id_for_user(current_user)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    profile = store.get_active_profile(ds_id)
    state = store.get_active_state(ds_id)
    return evaluate_rms_decision(profile, state)


@router.get("/seasonal-advisor")
def get_seasonal_advisor(
    month: int | None = None,
    target_date: str | None = None,
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    try:
        ds_id = store.resolve_dataset_id_for_user(current_user)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    profile = store.get_active_profile(ds_id)
    return build_seasonal_advisor(profile, month=month, target_date=target_date)

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.security import require_roles
from app.domain.schemas import HotelStatePatch, UserAccount
from app.repositories.store import store
from app.services.rms_engine import evaluate_rms_decision

router = APIRouter(prefix="/pms", tags=["PMS"])


class PresetRequest(BaseModel):
    preset: str


def _owner_ds(user: UserAccount) -> str:
    try:
        return store.resolve_dataset_id_for_user(user)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@router.get("/state")
def get_pms_state(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    ds_id = _owner_ds(current_user)
    profile = store.get_active_profile(ds_id)
    state = store.get_active_state(ds_id)
    decision = evaluate_rms_decision(profile, state)
    return {"state": state, "decision": decision}


@router.patch("/state")
def patch_pms_state(
    patch: HotelStatePatch,
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    ds_id = _owner_ds(current_user)
    state, decision = store.update_state(patch, dataset_id=ds_id)
    return {"state": state, "decision": decision}


@router.post("/preset")
def apply_pms_preset(
    req: PresetRequest,
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    ds_id = _owner_ds(current_user)
    state, decision = store.apply_preset(req.preset, dataset_id=ds_id)
    return {"state": state, "decision": decision}


@router.get("/scenarios")
def list_pms_scenarios(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    ds_id = _owner_ds(current_user)
    profile = store.get_active_profile(ds_id)
    return {
        "dataset_id": ds_id,
        "hotel_name": profile.name,
        "currency": profile.currency,
        "scenarios": store.list_evaluated_scenarios(ds_id),
    }


@router.post("/advance-day")
def advance_day(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    ds_id = _owner_ds(current_user)
    state = store.get_active_state(ds_id)
    if state.days_left <= 1:
        profile = store.get_active_profile(ds_id)
        return {"state": state, "decision": evaluate_rms_decision(profile, state)}
    next_state, decision = store.update_state(
        HotelStatePatch(days_left=state.days_left - 1), dataset_id=ds_id
    )
    return {"state": next_state, "decision": decision}


@router.post("/reset")
def reset_pms(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    ds_id = _owner_ds(current_user)
    state, decision = store.reset_active(dataset_id=ds_id)
    return {"state": state, "decision": decision}

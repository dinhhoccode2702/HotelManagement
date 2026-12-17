from fastapi import APIRouter, Depends, HTTPException

from app.core.security import require_roles
from app.domain.schemas import SimulationRequest, SimulationResponse, UserAccount
from app.repositories.store import store
from app.services.simulator import run_full_simulation

router = APIRouter(prefix="/simulations", tags=["Simulations"])


@router.post("/run", response_model=SimulationResponse)
def run_simulation(
    req: SimulationRequest,
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> SimulationResponse:
    try:
        ds_id = store.resolve_dataset_id_for_user(current_user)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    profile = store.get_active_profile(ds_id)
    return run_full_simulation(profile, req)

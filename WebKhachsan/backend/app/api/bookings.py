from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user, require_roles
from app.domain.schemas import BookingCreateRequest, BookingRecord, UserAccount
from app.repositories.store import store

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.get("", response_model=list[BookingRecord])
def list_bookings(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> list[BookingRecord]:
    try:
        ds_id = store.resolve_dataset_id_for_user(current_user)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    return store.bookings.get(ds_id, [])


@router.get("/my", response_model=list[BookingRecord])
def list_my_bookings(
    current_user: UserAccount = Depends(get_current_user),
) -> list[BookingRecord]:
    return store.list_user_bookings(current_user.id)


@router.post("")
def create_booking(
    req: BookingCreateRequest,
    current_user: UserAccount = Depends(get_current_user),
) -> dict:
    if current_user.role == "hotel_owner" and req.dataset_id and req.dataset_id != current_user.hotel_id:
        raise HTTPException(
            status_code=403,
            detail="Chủ khách sạn chỉ được tạo đặt phòng trên khách sạn của mình.",
        )
    target_req = (
        req.model_copy(update={"dataset_id": current_user.hotel_id})
        if current_user.role == "hotel_owner"
        else req
    )
    try:
        record, state, decision = store.create_booking(
            target_req,
            source="portal",
            user_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"booking": record, "state": state, "decision": decision}


@router.delete("/{booking_id}")
def cancel_booking(
    booking_id: str,
    current_user: UserAccount = Depends(get_current_user),
) -> dict:
    try:
        removed = store.cancel_booking(booking_id, current_user)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    return {"ok": True, "canceled": removed}


@router.post("/random")
def create_random_booking(
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> dict:
    try:
        ds_id = store.resolve_dataset_id_for_user(current_user)
        record, state, decision = store.create_random_booking(
            user_id=current_user.id, dataset_id=ds_id
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"booking": record, "state": state, "decision": decision}

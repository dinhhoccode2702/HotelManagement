import re
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile

from app.core.security import get_current_user, require_roles
from app.domain.schemas import HotelDatasetProfile, PublicHotelOfferResponse, RoomTypeId, UserAccount
from app.repositories.store import store
from app.services.dataset_calibrator import calibrate_csv_bytes, generate_csv_template

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.get("")
def list_datasets(current_user: UserAccount = Depends(get_current_user)) -> dict:
    if current_user.role == "hotel_owner":
        try:
            owner_ds_id = store.resolve_dataset_id_for_user(current_user)
        except PermissionError as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc
        return {
            "active_dataset_id": owner_ds_id,
            "datasets": [store.datasets[owner_ds_id]],
        }
    return {
        "active_dataset_id": store.active_dataset_id,
        "datasets": list(store.datasets.values()),
    }


@router.get("/template.csv")
def download_csv_template() -> Response:
    csv_text = generate_csv_template()
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="hotel_bookings_template.csv"'},
    )


@router.get("/{dataset_id}/public-offers", response_model=PublicHotelOfferResponse)
def get_public_hotel_offers(
    dataset_id: str,
    check_in: str | None = None,
    check_out: str | None = None,
    room_type: RoomTypeId = "superior",
    _: UserAccount = Depends(get_current_user),
) -> PublicHotelOfferResponse:
    try:
        return store.get_public_hotel_offers(
            dataset_id, check_in=check_in, check_out=check_out, room_type=room_type
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{dataset_id}/activate", response_model=HotelDatasetProfile)
def activate_dataset(
    dataset_id: str,
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> HotelDatasetProfile:
    if current_user.role == "hotel_owner" and dataset_id != current_user.hotel_id:
        raise HTTPException(
            status_code=403,
            detail="Chủ khách sạn chỉ được xem và thao tác trên đúng khách sạn của mình.",
        )
    try:
        if current_user.role == "hotel_owner":
            return store.get_active_profile(current_user.hotel_id)
        return store.activate_dataset(dataset_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/upload", response_model=HotelDatasetProfile)
async def upload_dataset_csv(
    file: UploadFile = File(...),
    name: str = Form(...),
    location: str = Form("Việt Nam"),
    capacity: int = Form(150),
    currency: str = Form("VND"),
    ota_commission: float = Form(0.15),
    current_user: UserAccount = Depends(require_roles("hotel_owner", "admin")),
) -> HotelDatasetProfile:
    if capacity < 10 or capacity > 2000:
        raise HTTPException(status_code=400, detail="Sức chứa phòng phải từ 10 đến 2000.")
    if ota_commission < 0 or ota_commission > 0.5:
        raise HTTPException(status_code=400, detail="Hoa hồng OTA phải từ 0% đến 50%.")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="File tải lên rỗng.")

    if current_user.role == "hotel_owner":
        try:
            owner_ds_id = store.resolve_dataset_id_for_user(current_user)
        except PermissionError as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc
        existing = store.datasets[owner_ds_id]
        try:
            profile = calibrate_csv_bytes(
                content=raw_bytes,
                dataset_id=owner_ds_id,
                name=name.strip() or existing.name,
                location=location.strip() or existing.location,
                capacity=capacity,
                currency=currency.strip().upper(),
                ota_commission=ota_commission,
                source=existing.source,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return store.replace_dataset_profile(owner_ds_id, profile)

    slug = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_") or "custom_hotel"
    dataset_id = f"{slug}_{uuid.uuid4().hex[:5]}"

    try:
        profile = calibrate_csv_bytes(
            content=raw_bytes,
            dataset_id=dataset_id,
            name=name.strip(),
            location=location.strip(),
            capacity=capacity,
            currency=currency.strip().upper(),
            ota_commission=ota_commission,
            source="uploaded",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    store.register_dataset(profile, activate=True)
    return profile


@router.delete("/{dataset_id}")
def delete_dataset(
    dataset_id: str,
    _: UserAccount = Depends(require_roles("admin")),
) -> dict:
    try:
        store.delete_dataset(dataset_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "active_dataset_id": store.active_dataset_id}

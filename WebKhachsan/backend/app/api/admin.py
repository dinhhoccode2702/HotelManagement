from fastapi import APIRouter, Depends

from app.core.security import require_roles
from app.domain.schemas import AdminOverviewResponse, UserAccount
from app.repositories.store import store

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_roles("admin"))],
)


@router.get("/overview", response_model=AdminOverviewResponse)
def get_admin_overview() -> AdminOverviewResponse:
    return store.get_admin_overview()


@router.get("/users", response_model=list[UserAccount])
def list_users() -> list[UserAccount]:
    return store.list_users()


@router.get("/audit")
def get_audit_logs() -> dict:
    return {
        "bookings": store.list_all_bookings(),
        "sync_logs": store.list_all_sync_logs(),
    }

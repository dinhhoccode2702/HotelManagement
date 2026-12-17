from fastapi import APIRouter

from app.api import admin, auth, bookings, channel_manager, chat, datasets, pms, rms, simulations

api_router = APIRouter()


@api_router.get("/health", tags=["Health"])
def health() -> dict:
    return {"status": "ok"}


api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(datasets.router)
api_router.include_router(pms.router)
api_router.include_router(rms.router)
api_router.include_router(bookings.router)
api_router.include_router(channel_manager.router)
api_router.include_router(simulations.router)
api_router.include_router(chat.router)

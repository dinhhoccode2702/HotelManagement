from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import API_PREFIX, CORS_ORIGINS

app = FastAPI(
    title="StayYield RMS API",
    version="1.0.0",
    description="Backend phân bổ hạn ngạch phòng (Littlewood, EMSR-b, Quy hoạch động) & Định giá động cho khách sạn.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=API_PREFIX)

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR.parent / "data"

API_PREFIX = "/api/v1"
HORIZON_DAYS = 30

CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

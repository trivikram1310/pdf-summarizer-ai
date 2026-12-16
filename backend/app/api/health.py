from fastapi import APIRouter
from app.core.config import settings

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    # Reports only whether a key exists, never its value.
    return {"status": "ok", "provider": "gemini", "key_configured": bool(settings.gemini_api_key)}

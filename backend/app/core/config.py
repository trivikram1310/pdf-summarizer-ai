
import os
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[3]

if os.getenv("VERCEL"):
    STORAGE = Path("/tmp/voxmind-storage")
else:
    STORAGE = ROOT / "storage"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ROOT / ".env",
        extra="ignore"
    )

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_embed_model: str = "gemini-embedding-001"
    max_upload_mb: int = 20


settings = Settings()

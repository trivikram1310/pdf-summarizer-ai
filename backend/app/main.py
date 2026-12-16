
from fastapi import FastAPI

from app.api.health import router as health
from app.api.routes import router

app = FastAPI(title="VoxMind AI")

app.include_router(health)
app.include_router(router)

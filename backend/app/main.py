from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from app.api.health import router as health
from app.api.routes import router

app = FastAPI(title="VoxMind AI")
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"])
app.include_router(health)
app.include_router(router)

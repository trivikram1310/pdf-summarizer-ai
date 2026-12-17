from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from app.api.health import router as health
from app.api.routes import router
from app.api.auth import router as auth

app = FastAPI(title="VoxMind AI")
app.add_middleware(TrustedHostMiddleware, allowed_hosts=[
    "localhost", "127.0.0.1", "testserver", "*.vercel.app", "*.onrender.com"])
app.include_router(health)
app.include_router(router)
app.include_router(auth)

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.orm import Session
from app.database.db import Conversation, Login, User, get_db

router = APIRouter(prefix="/api")


class Credentials(BaseModel):
    name: str = Field(min_length=3, max_length=30, pattern=r"^\w+$")
    password: str = Field(min_length=8, max_length=100)


def digest(password: str, salt: bytes) -> str:
    return salt.hex() + ":" + hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


def start(user: User, db: Session):
    token = secrets.token_urlsafe(32)
    db.add(Login(token=token, user_id=user.id))
    db.commit()
    return {"token": token, "name": user.name}


@router.post("/register", status_code=201)
def register(body: Credentials, db: Session = Depends(get_db)):
    name = body.name.lower()
    if db.scalar(select(User).where(User.name == name)):
        raise HTTPException(409, "That username is taken")
    first = db.scalar(select(User)) is None
    user = User(name=name, password=digest(body.password, secrets.token_bytes(16)))
    db.add(user)
    db.flush()
    if first:  # the first account keeps the chats made before accounts existed
        db.execute(update(Conversation).where(Conversation.user_id.is_(None)).values(user_id=user.id))
    return start(user, db)


@router.post("/login")
def login(body: Credentials, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.name == body.name.lower()))
    if not user or not hmac.compare_digest(user.password, digest(body.password, bytes.fromhex(user.password.split(":")[0]))):
        raise HTTPException(401, "Wrong username or password")
    return start(user, db)


def current_user(authorization: str = Header(""), db: Session = Depends(get_db)) -> int:
    session = db.get(Login, authorization.removeprefix("Bearer "))
    if not session or datetime.now() - session.created > timedelta(days=7):
        raise HTTPException(401, "Please log in")
    return session.user_id


@router.post("/logout")
def logout(authorization: str = Header(""), db: Session = Depends(get_db)):
    session = db.get(Login, authorization.removeprefix("Bearer "))
    if session:
        db.delete(session)
        db.commit()
    return {}

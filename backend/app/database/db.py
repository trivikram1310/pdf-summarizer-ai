import os
from datetime import datetime
from sqlalchemy import JSON, ForeignKey, create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column as col
from app.core.config import STORAGE


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = col(primary_key=True)
    name: Mapped[str] = col(unique=True)
    password: Mapped[str]


class Login(Base):
    __tablename__ = "logins"
    token: Mapped[str] = col(primary_key=True)
    user_id: Mapped[int] = col(ForeignKey("users.id"))
    created: Mapped[datetime] = col(default=datetime.now)


class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[int] = col(primary_key=True)
    user_id: Mapped[int | None] = col(ForeignKey("users.id"), index=True)
    title: Mapped[str] = col(default="New chat")
    created: Mapped[datetime] = col(default=datetime.now)


class Message(Base):
    __tablename__ = "messages"
    id: Mapped[int] = col(primary_key=True)
    conversation_id: Mapped[int] = col(ForeignKey("conversations.id"), index=True)
    role: Mapped[str]
    text: Mapped[str]
    created: Mapped[datetime] = col(default=datetime.now)


class Chunk(Base):
    __tablename__ = "chunks"
    id: Mapped[int] = col(primary_key=True)
    conversation_id: Mapped[int] = col(ForeignKey("conversations.id"), index=True)
    filename: Mapped[str]
    path: Mapped[str]
    page: Mapped[int]
    text: Mapped[str]
    vector: Mapped[list] = col(JSON)


STORAGE.joinpath("documents").mkdir(parents=True, exist_ok=True)
engine = create_engine(f"sqlite:///{os.getenv('VOXMIND_DB') or STORAGE / 'voxmind.db'}")
Base.metadata.create_all(engine)
# Upgrade a database made before accounts existed.
if "user_id" not in {c["name"] for c in inspect(engine).get_columns("conversations")}:
    with engine.begin() as db:
        db.execute(text("ALTER TABLE conversations ADD COLUMN user_id INTEGER"))


def get_db():
    with Session(engine) as s:
        yield s

from datetime import datetime
from sqlalchemy import JSON, ForeignKey, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column as col
from app.core.config import STORAGE


class Base(DeclarativeBase):
    pass


class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[int] = col(primary_key=True)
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
engine = create_engine(f"sqlite:///{STORAGE / 'voxmind.db'}")
Base.metadata.create_all(engine)


def get_db():
    with Session(engine) as s:
        yield s

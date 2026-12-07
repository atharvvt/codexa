"""Supported languages. Judge0 IDs live here, not in the frontend."""

from sqlalchemy import Boolean, Identity, Integer, SmallInteger, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Language(Base):
    __tablename__ = "languages"

    id: Mapped[int] = mapped_column(SmallInteger, Identity(always=True), primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    slug: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    judge0_language_id: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    version: Mapped[str | None] = mapped_column(String(50))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))

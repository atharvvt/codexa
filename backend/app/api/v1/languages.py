"""Supported languages stored in PostgreSQL."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.language import Language
from app.schemas.common import LanguageOut

router = APIRouter(prefix="/languages", tags=["languages"])


@router.get("", response_model=list[LanguageOut])
def list_languages(db: Session = Depends(get_db)) -> list[Language]:
    statement = select(Language).where(Language.is_active.is_(True)).order_by(Language.name)
    return list(db.scalars(statement))

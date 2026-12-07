"""Execution history. Run submission is added when Judge0 is connected."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.execution import Execution
from app.models.user import User
from app.schemas.common import ExecutionOut
from app.services.execution_service import ExecutionService

router = APIRouter(prefix="/executions", tags=["executions"])


@router.get("", response_model=list[ExecutionOut])
def list_executions(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Execution]:
    return ExecutionService(db).list_for_user(user)

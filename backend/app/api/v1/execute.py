"""Anonymous and authenticated code execution."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.database.connection import get_db
from app.models.user import User
from app.schemas.execution import ExecuteRequest, ExecuteResponse
from app.services.execution_service import ExecutionService

router = APIRouter(prefix="/execute", tags=["execute"])


@router.post("", response_model=ExecuteResponse)
def execute_code(
    payload: ExecuteRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> ExecuteResponse:
    client_ip = request.client.host if request.client else None
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    return ExecutionService(db).execute(payload, user=user, client_ip=client_ip)

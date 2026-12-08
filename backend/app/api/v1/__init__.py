"""API v1 routers."""

from fastapi import APIRouter

from app.api.v1 import execute, executions, github, health, languages, projects, users

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(languages.router)
api_router.include_router(users.router)
api_router.include_router(projects.router)
api_router.include_router(github.router)
api_router.include_router(execute.router)
api_router.include_router(executions.router)

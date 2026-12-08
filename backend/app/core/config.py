"""Application settings. Secrets stay server-side only."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    cors_origins: list[str] = ["http://localhost:3000"]

    database_url: str

    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7

    session_cookie_name: str = "codespace_session"
    # True in production (HTTPS). False locally so the cookie works over http://localhost.
    cookie_secure: bool = False

    # Phase 1 execution — never expose to the browser
    judge0_base_url: str | None = None
    judge0_auth_token: str | None = None
    judge0_poll_interval_ms: int = 500
    judge0_timeout_seconds: float = 15.0

    execute_max_source_bytes: int = 64_000
    execute_max_stdin_bytes: int = 16_000
    execute_max_output_chars: int = 32_000
    execute_rate_limit_per_minute: int = 20
    # Multi-file Judge0 (language 89) archive limits
    execute_max_files: int = 80
    execute_max_file_bytes: int = 256 * 1024
    execute_max_total_bytes: int = 1 * 1024 * 1024

    # ip_hash only backs the per-minute rate limit, so it is cleared long before rows expire.
    execution_retention_days: int = 30
    execution_ip_hash_retention_hours: int = 24

    # Phase 3 — GitHub OAuth App (server only). Tokens encrypted at rest with Fernet.
    github_client_id: str | None = None
    github_client_secret: str | None = None
    github_oauth_redirect_uri: str = "http://localhost:8000/api/v1/github/callback"
    github_token_encryption_key: str | None = None
    github_oauth_scopes: str = "read:user user:email repo"
    frontend_base_url: str = "http://localhost:3000"

    github_import_max_files: int = 80
    github_import_max_file_bytes: int = 512 * 1024
    github_import_max_total_bytes: int = 2 * 1024 * 1024


settings = Settings()

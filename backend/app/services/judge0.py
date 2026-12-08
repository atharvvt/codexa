"""Judge0 execution client. Credentials never leave the server."""

from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Any

import httpx

from app.core.config import settings

JUDGE0_MULTIFILE_LANGUAGE_ID = 89


@dataclass(frozen=True)
class Judge0Language:
    id: int
    name: str


@dataclass(frozen=True)
class Judge0Result:
    token: str | None
    status: str
    stdout: str | None
    stderr: str | None
    compile_output: str | None
    execution_time: float | None
    memory_kb: int | None
    exit_code: int | None


_STATUS_MAP = {
    1: "queued",
    2: "processing",
    3: "completed",
    4: "failed",  # Wrong Answer — treat as completed programmatically rare for playground
    5: "failed",  # Time Limit Exceeded
    6: "failed",  # Compilation Error
    7: "failed",  # Runtime Error (SIGSEGV)
    8: "failed",  # Runtime Error (SIGXFSZ)
    9: "failed",  # Runtime Error (SIGFPE)
    10: "failed",  # Runtime Error (SIGABRT)
    11: "failed",  # Runtime Error (NZEC)
    12: "failed",  # Runtime Error (Other)
    13: "failed",  # Internal Error
    14: "failed",  # Exec Format Error
}


class Judge0Error(RuntimeError):
    pass


class Judge0Client:
    def __init__(
        self,
        base_url: str | None = None,
        auth_token: str | None = None,
        timeout_seconds: float | None = None,
        poll_interval_ms: int | None = None,
    ) -> None:
        if not base_url:
            raise Judge0Error("JUDGE0_BASE_URL is not configured")
        self.base_url = base_url.rstrip("/")
        self.auth_token = auth_token
        self.timeout_seconds = timeout_seconds if timeout_seconds is not None else settings.judge0_timeout_seconds
        self.poll_interval_ms = (
            poll_interval_ms if poll_interval_ms is not None else settings.judge0_poll_interval_ms
        )

    def _headers(self) -> dict[str, str]:
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if self.auth_token:
            headers["Authorization"] = f"Bearer {self.auth_token}"
            headers["X-Auth-Token"] = self.auth_token
        return headers

    def list_languages(self) -> list[Judge0Language]:
        with httpx.Client(timeout=20.0) as client:
            response = client.get(f"{self.base_url}/languages", headers=self._headers())
            response.raise_for_status()
            payload = response.json()
        return [Judge0Language(id=int(item["id"]), name=str(item["name"])) for item in payload]

    def supports_multifile(self) -> bool:
        try:
            return any(lang.id == JUDGE0_MULTIFILE_LANGUAGE_ID for lang in self.list_languages())
        except Exception as exc:
            raise Judge0Error(f"Could not list Judge0 languages: {exc}") from exc

    def create_submission(
        self,
        *,
        language_id: int,
        source: str | None = None,
        stdin: str | None = None,
        additional_files_b64: str | None = None,
    ) -> Judge0Result:
        body: dict[str, Any] = {
            "language_id": language_id,
            "stdin": stdin or "",
        }
        if additional_files_b64 is not None:
            # Multi-file program (language 89): zip goes in additional_files; source_code omitted.
            body["additional_files"] = additional_files_b64
        else:
            if source is None:
                raise Judge0Error("source_code is required for single-file submissions")
            body["source_code"] = source

        with httpx.Client(timeout=30.0) as client:
            response = client.post(
                f"{self.base_url}/submissions",
                params={"base64_encoded": "false", "wait": "false"},
                headers=self._headers(),
                json=body,
            )
            if response.status_code >= 400:
                raise Judge0Error(f"Judge0 submit failed ({response.status_code}): {response.text[:300]}")
            created = response.json()
            token = created.get("token")
            if not token:
                raise Judge0Error("Judge0 did not return a submission token")
            return self._poll(client, str(token))

    def _poll(self, client: httpx.Client, token: str) -> Judge0Result:
        deadline = time.monotonic() + self.timeout_seconds
        while True:
            response = client.get(
                f"{self.base_url}/submissions/{token}",
                params={
                    "base64_encoded": "false",
                    "fields": "token,status,stdout,stderr,compile_output,time,memory,exit_code",
                },
                headers=self._headers(),
            )
            if response.status_code >= 400:
                raise Judge0Error(f"Judge0 poll failed ({response.status_code}): {response.text[:300]}")
            data = response.json()
            status_id = int((data.get("status") or {}).get("id") or 0)
            if status_id not in (1, 2):  # not In Queue / Processing
                return self._to_result(data)
            if time.monotonic() >= deadline:
                return Judge0Result(
                    token=token,
                    status="failed",
                    stdout=None,
                    stderr="Execution timed out waiting for Judge0",
                    compile_output=None,
                    execution_time=None,
                    memory_kb=None,
                    exit_code=None,
                )
            time.sleep(self.poll_interval_ms / 1000)

    def _to_result(self, data: dict[str, Any]) -> Judge0Result:
        status_obj = data.get("status") or {}
        status_id = int(status_obj.get("id") or 0)
        # Accepted (3) is success; everything else that finished is failed/completed as mapped.
        mapped = _STATUS_MAP.get(status_id, "failed")
        if status_id == 3:
            mapped = "completed"
        time_raw = data.get("time")
        memory_raw = data.get("memory")
        return Judge0Result(
            token=data.get("token"),
            status=mapped,
            stdout=data.get("stdout"),
            stderr=data.get("stderr"),
            compile_output=data.get("compile_output"),
            execution_time=float(time_raw) if time_raw is not None else None,
            memory_kb=int(memory_raw) if memory_raw is not None else None,
            exit_code=data.get("exit_code"),
        )


def get_judge0_client() -> Judge0Client:
    return Judge0Client(
        base_url=settings.judge0_base_url,
        auth_token=settings.judge0_auth_token,
    )

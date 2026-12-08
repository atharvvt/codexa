"""Build Judge0 multi-file (language 89) zip archives with compile/run scripts."""

from __future__ import annotations

import base64
import io
import re
import shlex
import zipfile
from dataclasses import dataclass
from pathlib import PurePosixPath

from fastapi import HTTPException, status

from app.core.config import settings

RESERVED_SCRIPT_NAMES = frozenset({"compile", "run", "compile.sh", "run.sh"})
_SAFE_PATH = re.compile(r"^[A-Za-z0-9._/@+-]+$")


@dataclass(frozen=True)
class RunFile:
    path: str
    content: str


def normalize_path(raw: str) -> str:
    path = (raw or "").strip().replace("\\", "/").lstrip("/")
    if not path:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file path")
    if path in RESERVED_SCRIPT_NAMES or PurePosixPath(path).name in RESERVED_SCRIPT_NAMES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File path '{path}' conflicts with Judge0 compile/run scripts",
        )
    parts = PurePosixPath(path).parts
    if any(part in ("", ".", "..") for part in parts):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file path: {raw}",
        )
    if path.startswith("/") or ":" in path.split("/")[0]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Absolute file paths are not allowed: {raw}",
        )
    if not _SAFE_PATH.match(path):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported characters in file path: {raw}",
        )
    return path


def validate_run_files(files: list[RunFile], entry_path: str) -> tuple[list[RunFile], str]:
    if len(files) > settings.execute_max_files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Too many files ({len(files)}). Max is {settings.execute_max_files}.",
        )

    normalized: list[RunFile] = []
    seen: set[str] = set()
    total = 0
    for item in files:
        path = normalize_path(item.path)
        if path in seen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Duplicate file path: {path}",
            )
        content = item.content if item.content is not None else ""
        size = len(content.encode("utf-8"))
        if size > settings.execute_max_file_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File too large: {path}",
            )
        total += size
        if total > settings.execute_max_total_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project exceeds the maximum total size for multi-file Run",
            )
        seen.add(path)
        normalized.append(RunFile(path=path, content=content))

    entry = normalize_path(entry_path)
    # entry_path itself must not be a reserved name; normalize_path already rejects that.
    if entry not in seen:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Entrypoint '{entry}' is not in the submitted files",
        )
    return normalized, entry


def java_main_class(entry_path: str) -> str:
    path = PurePosixPath(entry_path)
    if path.suffix.lower() != ".java":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Java entrypoint must be a .java file",
        )
    parts = list(path.with_suffix("").parts)
    return ".".join(parts)


def _bash_header() -> str:
    return "#!/bin/bash\nset -euo pipefail\n"


def build_scripts(language_slug: str, entry_path: str) -> dict[str, str]:
    entry = shlex.quote(entry_path)
    slug = language_slug.strip().lower()

    if slug == "python":
        return {"run": _bash_header() + f"python3 {entry}\n"}

    if slug == "javascript":
        return {"run": _bash_header() + f"node {entry}\n"}

    if slug == "go":
        return {"run": _bash_header() + "go run .\n"}

    if slug == "c":
        return {
            "compile": _bash_header() + "gcc -O2 -std=c11 -o main $(find . -name '*.c')\n",
            "run": _bash_header() + "./main\n",
        }

    if slug == "cpp":
        return {
            "compile": (
                _bash_header()
                + "g++ -O2 -std=c++17 -o main "
                + "$(find . \\( -name '*.cpp' -o -name '*.cc' -o -name '*.cxx' \\))\n"
            ),
            "run": _bash_header() + "./main\n",
        }

    if slug == "java":
        main_class = shlex.quote(java_main_class(entry_path))
        return {
            "compile": _bash_header() + "javac $(find . -name '*.java')\n",
            "run": _bash_header() + f"java {main_class}\n",
        }

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Multi-file Run is not supported for language '{language_slug}'",
    )


def build_additional_files_b64(
    *,
    language_slug: str,
    files: list[RunFile],
    entry_path: str,
) -> str:
    normalized, entry = validate_run_files(files, entry_path)
    scripts = build_scripts(language_slug, entry)

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for item in normalized:
            archive.writestr(item.path, item.content)
        for name, body in scripts.items():
            info = zipfile.ZipInfo(name)
            info.external_attr = 0o755 << 16
            archive.writestr(info, body)

    return base64.b64encode(buffer.getvalue()).decode("ascii")

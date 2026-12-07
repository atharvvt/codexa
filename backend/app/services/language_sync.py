"""Synchronize platform language rows with a configured Judge0 instance.

Platform `id` + `slug` stay stable. Only `judge0_language_id` and `version` are remapped.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.language import Language
from app.services.judge0 import Judge0Client, Judge0Language, get_judge0_client


@dataclass(frozen=True)
class SyncChange:
    slug: str
    judge0_language_id: int | None
    version: str | None
    is_active: bool
    matched_name: str | None


def _parse_version(name: str) -> str | None:
    match = re.search(r"\((.+)\)\s*$", name)
    return match.group(1).strip() if match else None


def _sort_key(lang: Judge0Language) -> tuple:
    """Prefer higher version-ish ids as a weak proxy when names tie."""
    return (lang.id,)


def _match_python(candidates: list[Judge0Language]) -> Judge0Language | None:
    py3 = [c for c in candidates if re.match(r"^Python \(3\.", c.name)]
    return max(py3, key=_sort_key) if py3 else None


def _match_javascript(candidates: list[Judge0Language]) -> Judge0Language | None:
    node = [c for c in candidates if c.name.startswith("JavaScript (Node.js")]
    return max(node, key=_sort_key) if node else None


def _match_java(candidates: list[Judge0Language]) -> Judge0Language | None:
    jdk = [
        c
        for c in candidates
        if c.name.startswith("Java (") and "JavaFX" not in c.name
    ]
    return max(jdk, key=_sort_key) if jdk else None


def _match_c(candidates: list[Judge0Language]) -> Judge0Language | None:
    gcc = [c for c in candidates if re.match(r"^C \(GCC ", c.name)]
    return max(gcc, key=_sort_key) if gcc else None


def _match_cpp(candidates: list[Judge0Language]) -> Judge0Language | None:
    gcc = [c for c in candidates if re.match(r"^C\+\+ \(GCC ", c.name)]
    return max(gcc, key=_sort_key) if gcc else None


def _match_go(candidates: list[Judge0Language]) -> Judge0Language | None:
    go = [c for c in candidates if c.name.startswith("Go (")]
    return max(go, key=_sort_key) if go else None


MATCHERS = {
    "python": _match_python,
    "javascript": _match_javascript,
    "java": _match_java,
    "c": _match_c,
    "cpp": _match_cpp,
    "go": _match_go,
}


def sync_languages(db: Session, client: Judge0Client | None = None) -> list[SyncChange]:
    judge0 = client or get_judge0_client()
    remote = judge0.list_languages()
    platform_langs = list(db.scalars(select(Language).order_by(Language.slug)))
    changes: list[SyncChange] = []

    for language in platform_langs:
        matcher = MATCHERS.get(language.slug)
        matched = matcher(remote) if matcher else None
        if matched is None:
            language.is_active = False
            changes.append(
                SyncChange(
                    slug=language.slug,
                    judge0_language_id=language.judge0_language_id,
                    version=language.version,
                    is_active=False,
                    matched_name=None,
                )
            )
            continue

        language.judge0_language_id = matched.id
        language.version = _parse_version(matched.name)
        language.is_active = True
        # Keep human name stable (Python / Java / ...) unless empty
        changes.append(
            SyncChange(
                slug=language.slug,
                judge0_language_id=matched.id,
                version=language.version,
                is_active=True,
                matched_name=matched.name,
            )
        )

    db.commit()
    return changes

import re
from collections.abc import Mapping
from typing import Any, TypeGuard
from urllib.parse import urlsplit

from .errors import RunelayValidationError
from .types import TypesLang

_BASE_URL_FIELD = "base_url"


def _is_int(value: object) -> TypeGuard[int]:
    return isinstance(value, int) and not isinstance(value, bool)


def _parse_server_url(trimmed: str) -> str:
    invalid = RunelayValidationError(_BASE_URL_FIELD, f"{trimmed} isn't a valid runelay address.")
    try:
        parts = urlsplit(
            trimmed if re.match(r"^[a-z][a-z0-9+.-]*://", trimmed, re.IGNORECASE) else f"https://{trimmed}"
        )
        port = parts.port
    except ValueError:
        raise invalid from None
    hostname = parts.hostname or ""
    if not hostname or any(char.isspace() for char in hostname):
        raise invalid
    if parts.username is not None or parts.password is not None or parts.query or parts.fragment:
        raise invalid
    scheme = parts.scheme.lower()
    if scheme not in ("http", "https"):
        raise RunelayValidationError(_BASE_URL_FIELD, f"{trimmed} must start with https://.")
    netloc = parts.netloc.lower()
    authority = netloc.rsplit(":", 1)[0] if port == (443 if scheme == "https" else 80) else netloc
    if scheme == "http" and not (hostname in ("localhost", "127.0.0.1", "::1") or hostname.endswith(".ts.net")):
        raise RunelayValidationError(
            _BASE_URL_FIELD,
            f"Refusing plain http for {authority}: your key would travel unencrypted. Use https://.",
        )
    return f"{scheme}://{authority}{parts.path.rstrip('/')}"


def resolve_base_url(raw: str) -> str:
    trimmed = raw.strip()
    if not trimmed:
        raise RunelayValidationError(_BASE_URL_FIELD, "Type your workspace name, like acme for acme.runelay.cloud.")
    slug = trimmed.lower()
    if re.match(r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$", slug):
        return f"https://{slug}.runelay.cloud"
    return _parse_server_url(trimmed)


def require_text(field: str, value: object) -> str:
    if isinstance(value, str) and value.strip():
        return value
    raise RunelayValidationError(field, f"{field} must be a non-empty string.")


def require_tool_name(value: object) -> str:
    if isinstance(value, str) and re.fullmatch(r"[^\s.]+\.\S+", value):
        return value
    raise RunelayValidationError("name", 'name must be a tool name like "source.tool".')


def optional_args(value: object) -> dict[str, Any] | None:
    if value is None:
        return None
    if isinstance(value, Mapping) and all(isinstance(key, str) for key in value):
        return dict(value)
    raise RunelayValidationError("args", "args must be a dict with string keys.")


def optional_limit(value: object, maximum: int = 100) -> int | None:
    if value is None:
        return None
    if _is_int(value) and 1 <= value <= maximum:
        return value
    raise RunelayValidationError("limit", f"limit must be an integer from 1 to {maximum}.")


def optional_cursor(value: object) -> int | None:
    if value is None:
        return None
    if _is_int(value) and value >= 0:
        return value
    raise RunelayValidationError("cursor", "cursor must be a non-negative integer.")


def require_lang(value: object) -> TypesLang:
    if value == "ts":
        return "ts"
    if value == "py":
        return "py"
    raise RunelayValidationError("lang", 'lang must be "ts" or "py".')

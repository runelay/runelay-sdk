from collections.abc import Mapping
from types import TracebackType
from typing import Any

import httpx

from ._constants import VERSION
from ._utils import read_env
from ._validation import resolve_base_url
from .errors import ApprovalRequiredError, RunelayError
from .resources.context import Context
from .resources.memories import Memories
from .resources.skills import Skills
from .resources.tools import Tools
from .types import QueryValue

API_KEY_ENV = "RUNELAY_API_KEY"

BASE_URL_ENV = "RUNELAY_URL"

INVALID_RESPONSE = "INVALID_RESPONSE"


class Runelay:
    def __init__(
        self,
        api_key: str | None = None,
        base_url: str | None = None,
        *,
        timeout: float = 60.0,
        http_client: httpx.Client | None = None,
    ) -> None:
        key = api_key or read_env(API_KEY_ENV)
        url = base_url or read_env(BASE_URL_ENV)
        if not key:
            raise ValueError(f"Missing API key: pass api_key or set {API_KEY_ENV}.")
        if not url:
            raise ValueError(f"Missing workspace: pass base_url or set {BASE_URL_ENV}.")
        self.api_key = key
        self.base_url = resolve_base_url(url)
        self._http = http_client or httpx.Client(timeout=timeout)
        self._owns_http = http_client is None
        self.tools = Tools(self)
        self.memories = Memories(self)
        self.skills = Skills(self)
        self.context = Context(self)

    def request(
        self,
        method: str,
        path: str,
        *,
        query: Mapping[str, QueryValue] | None = None,
        body: Mapping[str, Any] | None = None,
    ) -> Any:
        params = {name: value for name, value in (query or {}).items() if value is not None}
        response = self._http.request(
            method,
            f"{self.base_url}{path}",
            params=params,
            json=body,
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Accept": "application/json",
                "User-Agent": f"runelay-python/{VERSION}",
            },
        )
        return _unwrap(response)

    def close(self) -> None:
        if self._owns_http:
            self._http.close()

    def __enter__(self) -> "Runelay":
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        self.close()


def _invalid_response(status: int) -> RunelayError:
    return RunelayError(INVALID_RESPONSE, status, f"Unexpected response (HTTP {status}).")


def _unwrap(response: httpx.Response) -> Any:
    status = response.status_code
    try:
        payload = response.json()
    except ValueError:
        payload = None
    if not isinstance(payload, Mapping) or "data" not in payload or "error" not in payload:
        raise _invalid_response(status)
    error = payload["error"]
    if error is not None:
        raise _error_from(error, status)
    if response.is_error:
        raise RunelayError(INVALID_RESPONSE, status, f"HTTP {status}")
    return payload["data"]


def _error_from(error: object, fallback_status: int) -> RunelayError:
    if not isinstance(error, Mapping):
        return _invalid_response(fallback_status)
    code = error.get("code")
    message = error.get("message")
    status = error.get("status")
    if not isinstance(code, str) or not isinstance(message, str):
        return _invalid_response(fallback_status)
    resolved = status if isinstance(status, int) and not isinstance(status, bool) else fallback_status
    details = error.get("details")
    if code == "APPROVAL_REQUIRED":
        return ApprovalRequiredError(code, resolved, message, details)
    return RunelayError(code, resolved, message, details)

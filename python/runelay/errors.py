from collections.abc import Mapping
from typing import Any


class RunelayError(Exception):
    def __init__(self, code: str, status: int, message: str, details: Any = None) -> None:
        super().__init__(message)
        self.code = code
        self.status = status
        self.message = message
        self.details = details


class ApprovalRequiredError(RunelayError):
    def __init__(self, code: str, status: int, message: str, details: Any = None) -> None:
        super().__init__(code, status, message, details)
        approval_id = details.get("approvalId") if isinstance(details, Mapping) else None
        self.approval_id: str | None = approval_id if isinstance(approval_id, str) else None


class RunelayValidationError(RunelayError, ValueError):
    def __init__(self, field: str, message: str) -> None:
        super().__init__("INVALID_INPUT", 0, message, {"field": field})
        self.field = field

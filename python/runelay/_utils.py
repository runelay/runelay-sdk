import os
from enum import Enum
from typing import Final, Literal, TypeAlias


class _NotGiven(Enum):
    NOT_GIVEN = "NOT_GIVEN"


NOT_GIVEN: Final = _NotGiven.NOT_GIVEN
NotGiven: TypeAlias = Literal[_NotGiven.NOT_GIVEN]


def read_env(name: str) -> str | None:
    value = os.environ.get(name, "").strip()
    return value or None

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from ..client import Runelay


class Resource:
    def __init__(self, client: "Runelay") -> None:
        self._client = client

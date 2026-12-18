from typing import Any, cast
from urllib.parse import quote

from .._utils import NOT_GIVEN, NotGiven
from .._validation import optional_cursor, optional_limit, require_text
from ..types import Memory, MemoryListItem, MemoryType, Page, Visibility
from ._base import Resource


class Memories(Resource):
    def list(
        self,
        *,
        query: str | None = None,
        type: MemoryType | None = None,
        pinned: bool | None = None,
        visibility: Visibility | None = None,
        folder: str | None = None,
        cursor: int | None = None,
        limit: int | None = None,
    ) -> Page[MemoryListItem]:
        data = self._client.request(
            "GET",
            "/v1/memories",
            query={
                "query": query,
                "type": type,
                "pinned": pinned,
                "visibility": visibility,
                "folder": folder,
                "cursor": optional_cursor(cursor),
                "limit": optional_limit(limit),
            },
        )
        return cast("Page[MemoryListItem]", data)

    def get(self, slug: str) -> Memory:
        return cast("Memory", self._client.request("GET", _memory_path(slug)))

    def create(
        self,
        *,
        slug: str,
        name: str,
        type: MemoryType,
        body: str,
        description: str | None = None,
        pinned: bool | None = None,
        folder_id: str | None = None,
        visibility: Visibility | None = None,
    ) -> Memory:
        payload = _present(
            {
                "slug": require_text("slug", slug),
                "name": name,
                "type": type,
                "body": body,
                "description": description,
                "pinned": pinned,
                "folderId": folder_id,
                "visibility": visibility,
            }
        )
        return cast("Memory", self._client.request("POST", "/v1/memories", body=payload))

    def update(
        self,
        slug: str,
        *,
        name: str | None = None,
        description: str | None = None,
        type: MemoryType | None = None,
        body: str | None = None,
        pinned: bool | None = None,
        folder_id: str | NotGiven | None = NOT_GIVEN,
        visibility: Visibility | None = None,
    ) -> Memory:
        payload = _present(
            {
                "name": name,
                "description": description,
                "type": type,
                "body": body,
                "pinned": pinned,
                "visibility": visibility,
            }
        )
        if folder_id is not NOT_GIVEN:
            payload["folderId"] = folder_id
        return cast("Memory", self._client.request("PATCH", _memory_path(slug), body=payload))

    def delete(self, slug: str) -> None:
        self._client.request("DELETE", _memory_path(slug))


def _memory_path(slug: str) -> str:
    return f"/v1/memories/{quote(require_text('slug', slug), safe='')}"


def _present(values: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in values.items() if value is not None}

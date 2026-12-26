from typing import cast
from urllib.parse import quote

from .._validation import optional_cursor, optional_limit, require_text
from ..types import Page, Skill, SkillListItem, Visibility
from ._base import Resource


class Skills(Resource):
    def list(
        self,
        *,
        query: str | None = None,
        enabled: bool | None = None,
        visibility: Visibility | None = None,
        folder: str | None = None,
        cursor: int | None = None,
        limit: int | None = None,
    ) -> Page[SkillListItem]:
        data = self._client.request(
            "GET",
            "/v1/skills",
            query={
                "query": query,
                "enabled": enabled,
                "visibility": visibility,
                "folder": folder,
                "cursor": optional_cursor(cursor),
                "limit": optional_limit(limit),
            },
        )
        return cast("Page[SkillListItem]", data)

    def get(self, slug: str) -> Skill:
        return cast("Skill", self._client.request("GET", f"/v1/skills/{quote(require_text('slug', slug), safe='')}"))

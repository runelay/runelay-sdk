from typing import cast

from .._validation import optional_limit, require_text
from ..types import BriefClient, BriefScope, ContextBrief, ContextHit, HitKind
from ._base import Resource


class Context(Resource):
    def search(
        self,
        query: str,
        *,
        kind: HitKind | None = None,
        folder: str | None = None,
        limit: int | None = None,
    ) -> list[ContextHit]:
        data = self._client.request(
            "GET",
            "/v1/context/search",
            query={
                "query": require_text("query", query),
                "kind": kind,
                "folder": folder,
                "limit": optional_limit(limit, 30),
            },
        )
        return cast("list[ContextHit]", data)

    def brief(
        self,
        *,
        client: BriefClient | None = None,
        folder: str | None = None,
        scope: BriefScope | None = None,
    ) -> ContextBrief:
        data = self._client.request(
            "GET",
            "/v1/context/brief",
            query={"client": client, "folder": folder, "scope": scope},
        )
        return cast("ContextBrief", data)

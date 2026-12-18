from collections.abc import Mapping
from typing import Any, cast

from .._validation import optional_args, optional_cursor, optional_limit, require_lang, require_tool_name
from ..types import Page, Tool, ToolTypes, TypesLang
from ._base import Resource


class Tools(Resource):
    def list(
        self,
        *,
        source: str | None = None,
        query: str | None = None,
        cursor: int | None = None,
        limit: int | None = None,
    ) -> Page[Tool]:
        data = self._client.request(
            "GET",
            "/v1/tools",
            query={
                "source": source,
                "query": query,
                "cursor": optional_cursor(cursor),
                "limit": optional_limit(limit),
            },
        )
        return cast("Page[Tool]", data)

    def execute(self, name: str, args: Mapping[str, Any] | None = None) -> Any:
        body: dict[str, Any] = {"name": require_tool_name(name)}
        arguments = optional_args(args)
        if arguments is not None:
            body["args"] = arguments
        data = self._client.request("POST", "/v1/tools/execute", body=body)
        return data["result"]

    def types(self, lang: TypesLang, *, source: str | None = None) -> ToolTypes:
        data = self._client.request("GET", "/v1/tools/types", query={"lang": require_lang(lang), "source": source})
        return cast("ToolTypes", data)

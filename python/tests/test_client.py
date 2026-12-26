import json
from collections.abc import Callable
from typing import Any

import httpx
import pytest

from runelay import ApprovalRequiredError, Runelay, RunelayError, RunelayValidationError, __version__

KEY = "rnl_test"


class Recorder:
    def __init__(self, status: int = 200, payload: Any = None) -> None:
        self.status = status
        self.payload = payload if payload is not None else {"data": None, "error": None}
        self.requests: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        return httpx.Response(self.status, json=self.payload)

    @property
    def last(self) -> httpx.Request:
        return self.requests[-1]

    def last_body(self) -> Any:
        return json.loads(self.last.content)


def client_with(recorder: Recorder, base_url: str = "acme") -> Runelay:
    return Runelay(api_key=KEY, base_url=base_url, http_client=httpx.Client(transport=httpx.MockTransport(recorder)))


def ok(data: Any) -> dict[str, Any]:
    return {"data": data, "error": None}


def failure(code: str, status: int, message: str, details: dict[str, Any] | None = None) -> dict[str, Any]:
    error: dict[str, Any] = {"code": code, "status": status, "message": message}
    if details is not None:
        error["details"] = details
    return {"data": None, "error": error}


def test_configures_from_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("RUNELAY_API_KEY", KEY)
    monkeypatch.setenv("RUNELAY_URL", "acme")
    recorder = Recorder(payload=ok({"items": [], "total": 0, "nextCursor": None}))
    client = Runelay(http_client=httpx.Client(transport=httpx.MockTransport(recorder)))

    client.tools.list()

    assert client.base_url == "https://acme.runelay.cloud"
    assert str(recorder.last.url) == "https://acme.runelay.cloud/v1/tools"
    assert recorder.last.headers["Authorization"] == f"Bearer {KEY}"


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("acme", "https://acme.runelay.cloud"),
        ("  Acme-Labs ", "https://acme-labs.runelay.cloud"),
        ("acme.runelay.cloud", "https://acme.runelay.cloud"),
        ("https://acme.runelay.cloud/", "https://acme.runelay.cloud"),
        ("runelay.example.com", "https://runelay.example.com"),
        (" https://runelay.example.com/base/ ", "https://runelay.example.com/base"),
        ("HTTPS://Runelay.Example.com:443/", "https://runelay.example.com"),
        ("http://localhost:4312", "http://localhost:4312"),
        ("http://127.0.0.1:4317/", "http://127.0.0.1:4317"),
        ("http://[::1]:4312", "http://[::1]:4312"),
        ("http://box.tail1234.ts.net", "http://box.tail1234.ts.net"),
        ("http://localhost:8788", "http://localhost:8788"),
    ],
)
def test_resolves_base_url(raw: str, expected: str) -> None:
    assert client_with(Recorder(), raw).base_url == expected


@pytest.mark.parametrize(
    "raw",
    [
        "http://runelay.example.com:8080",
        "http://acme.localhost:8788",
        "http://ACME.LOCALHOST:8788",
        "http://localhost.evil.com",
        "http://acme.localhost.evil.com",
        "http://acme.runelay.cloud",
        "file:///etc/passwd",
        "ftp://x.test",
        "https://u:p@x.test",
        "https://x.test/?a=1",
        "https://x.test/#a",
        "https://x.test:99999",
        "   ",
    ],
)
def test_refuses_unsafe_or_malformed_base_urls(raw: str) -> None:
    with pytest.raises(RunelayValidationError) as caught:
        client_with(Recorder(), raw)

    assert caught.value.field == "base_url"


def test_names_the_host_when_refusing_plain_http() -> None:
    with pytest.raises(RunelayValidationError, match=r"runelay\.example\.com:8080"):
        client_with(Recorder(), "http://runelay.example.com:8080")


def test_blank_env_counts_as_absent(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("RUNELAY_API_KEY", "  ")
    monkeypatch.setenv("RUNELAY_URL", " acme ")
    with pytest.raises(ValueError, match="RUNELAY_API_KEY"):
        Runelay()

    monkeypatch.setenv("RUNELAY_API_KEY", f" {KEY} ")
    client = Runelay()

    assert (client.api_key, client.base_url) == (KEY, "https://acme.runelay.cloud")


def test_requires_key_and_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("RUNELAY_API_KEY", raising=False)
    monkeypatch.delenv("RUNELAY_URL", raising=False)
    with pytest.raises(ValueError, match="RUNELAY_API_KEY"):
        Runelay(base_url="acme")
    with pytest.raises(ValueError, match="RUNELAY_URL"):
        Runelay(api_key=KEY)


def test_unwraps_envelope_and_sends_snake_case_as_camel_case() -> None:
    page = {"items": [{"slug": "a"}], "total": 1, "nextCursor": None}
    recorder = Recorder(payload=ok(page))
    client = client_with(recorder)

    result = client.memories.list(type="project", pinned=True, folder="f1", limit=5)

    assert result == page
    assert recorder.last.url.params == httpx.QueryParams(
        {"type": "project", "pinned": "true", "folder": "f1", "limit": "5"}
    )


def test_memory_writes() -> None:
    recorder = Recorder(payload=ok({"slug": "notes"}))
    client = client_with(recorder)

    client.memories.create(slug="notes", name="Notes", type="user", body="hi", folder_id="f1")
    assert recorder.last.method == "POST"
    assert recorder.last_body() == {"slug": "notes", "name": "Notes", "type": "user", "body": "hi", "folderId": "f1"}

    client.memories.update("a b", pinned=False, folder_id=None)
    assert recorder.last.method == "PATCH"
    assert recorder.last.url.raw_path == b"/v1/memories/a%20b"
    assert recorder.last_body() == {"pinned": False, "folderId": None}

    client.memories.update("notes", name="New")
    assert recorder.last_body() == {"name": "New"}

    recorder.payload = ok(None)
    client.memories.delete("notes")
    assert recorder.last.method == "DELETE"


def test_skills_and_context() -> None:
    recorder = Recorder(payload=ok([]))
    client = client_with(recorder)

    client.skills.list(enabled=False, folder="f1")
    assert recorder.last.url.path == "/v1/skills"
    assert recorder.last.url.params == httpx.QueryParams({"enabled": "false", "folder": "f1"})

    client.skills.get("deploy")
    assert recorder.last.url.path == "/v1/skills/deploy"

    client.context.search("billing", kind="memory", limit=3)
    assert recorder.last.url.path == "/v1/context/search"
    assert recorder.last.url.params == httpx.QueryParams({"query": "billing", "kind": "memory", "limit": "3"})

    client.context.brief(client="codex", scope="index")
    assert recorder.last.url.params == httpx.QueryParams({"client": "codex", "scope": "index"})


def test_details_have_folder_and_origin() -> None:
    client = client_with(Recorder(payload=ok({"folderId": "f1", "receivedFrom": "acme.runelay.cloud"})))

    skill = client.skills.get("deploy")
    memory = client.memories.get("notes")

    assert (skill["folderId"], skill["receivedFrom"]) == ("f1", "acme.runelay.cloud")
    assert memory["receivedFrom"] == "acme.runelay.cloud"


def test_tools_execute_and_types() -> None:
    recorder = Recorder(payload=ok({"result": {"id": 7}}))
    client = client_with(recorder)

    assert client.tools.execute("github.create_issue", {"repo": "x"}) == {"id": 7}
    assert recorder.last.url.path == "/v1/tools/execute"
    assert recorder.last_body() == {"name": "github.create_issue", "args": {"repo": "x"}}

    client.tools.execute("linear.whoami")
    assert recorder.last_body() == {"name": "linear.whoami"}

    recorder.payload = ok({"lang": "py", "code": "", "tools": 0})
    assert client.tools.types("py", source="github")["lang"] == "py"
    assert recorder.last.url.params == httpx.QueryParams({"lang": "py", "source": "github"})


def test_raises_runelay_error() -> None:
    recorder = Recorder(404, failure("TOOL_NOT_FOUND", 404, "Tool not found.", {"name": "x.y"}))
    client = client_with(recorder)

    with pytest.raises(RunelayError) as caught:
        client.tools.execute("x.y")

    error = caught.value
    assert not isinstance(error, ApprovalRequiredError)
    assert (error.code, error.status, error.message, error.details) == (
        "TOOL_NOT_FOUND",
        404,
        "Tool not found.",
        {"name": "x.y"},
    )


def test_raises_approval_required() -> None:
    recorder = Recorder(403, failure("APPROVAL_REQUIRED", 403, "Needs approval.", {"approvalId": "apr_1"}))
    client = client_with(recorder)

    with pytest.raises(ApprovalRequiredError) as caught:
        client.tools.execute("github.create_issue", {"repo": "x"})

    assert caught.value.approval_id == "apr_1"
    assert caught.value.status == 403


@pytest.mark.parametrize(
    "body",
    [
        b"Bad gateway",
        b"null",
        b"42",
        b"[]",
        b'{"data": 1}',
        b'{"data": null, "error": "x"}',
        b'{"data": null, "error": {}}',
    ],
)
def test_non_envelope_body(body: bytes) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(502, content=body)

    client = Runelay(api_key=KEY, base_url="acme", http_client=httpx.Client(transport=httpx.MockTransport(handler)))

    with pytest.raises(RunelayError) as caught:
        client.skills.get("x")

    assert (caught.value.code, caught.value.status) == ("INVALID_RESPONSE", 502)


def test_error_status_falls_back_to_http_status() -> None:
    recorder = Recorder(409, {"data": None, "error": {"code": "CONFLICT", "status": "409", "message": "Taken."}})

    with pytest.raises(RunelayError) as caught:
        client_with(recorder).memories.get("a")

    assert (caught.value.code, caught.value.status) == ("CONFLICT", 409)


def test_approval_without_id() -> None:
    recorder = Recorder(403, failure("APPROVAL_REQUIRED", 403, "Needs approval.", None))

    with pytest.raises(ApprovalRequiredError) as caught:
        client_with(recorder).tools.execute("a.b")

    assert caught.value.approval_id is None


def test_approval_with_non_mapping_details() -> None:
    recorder = Recorder(
        403, {"data": None, "error": {"code": "APPROVAL_REQUIRED", "status": 403, "message": "x", "details": [1]}}
    )

    with pytest.raises(ApprovalRequiredError) as caught:
        client_with(recorder).tools.execute("a.b")

    assert (caught.value.approval_id, caught.value.details) == (None, [1])


def test_sends_the_installed_version() -> None:
    recorder = Recorder(payload=ok([]))
    client_with(recorder).skills.get("x")

    assert recorder.last.headers["User-Agent"] == f"runelay-python/{__version__}"
    assert __version__ != "0.0.0"


def test_does_not_follow_redirects() -> None:
    requests: list[httpx.Request] = []

    def redirect(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(302, headers={"Location": "https://evil.test/"})

    client = Runelay(api_key=KEY, base_url="acme", http_client=httpx.Client(transport=httpx.MockTransport(redirect)))

    with pytest.raises(RunelayError) as caught:
        client.skills.list()

    assert (caught.value.code, caught.value.status, len(requests)) == ("INVALID_RESPONSE", 302, 1)


def rejected(recorder: Recorder, call: Callable[[Runelay], object]) -> RunelayValidationError:
    client = client_with(recorder)
    with pytest.raises(RunelayValidationError) as caught:
        call(client)
    assert recorder.requests == []
    return caught.value


@pytest.mark.parametrize("name", ["", "github", ".create_issue", "github.", "git hub.create", " github.create_issue"])
def test_rejects_tool_names_that_are_not_source_dot_tool(name: str) -> None:
    error = rejected(Recorder(), lambda client: client.tools.execute(name))

    assert isinstance(error, RunelayError)
    assert (error.code, error.status, error.field, error.details) == ("INVALID_INPUT", 0, "name", {"field": "name"})


@pytest.mark.parametrize("args", [[], "x", 1, {1: "a"}])
def test_rejects_args_that_are_not_a_dict(args: Any) -> None:
    assert rejected(Recorder(), lambda client: client.tools.execute("a.b", args)).field == "args"


@pytest.mark.parametrize("limit", [0, 101, True, 1.5])
def test_rejects_limits_outside_one_to_a_hundred(limit: Any) -> None:
    recorder = Recorder()
    assert rejected(recorder, lambda client: client.tools.list(limit=limit)).field == "limit"
    assert rejected(recorder, lambda client: client.memories.list(limit=limit)).field == "limit"
    assert rejected(recorder, lambda client: client.skills.list(limit=limit)).field == "limit"
    assert rejected(recorder, lambda client: client.context.search("x", limit=limit)).field == "limit"


def test_rejects_negative_cursor_and_unknown_lang() -> None:
    recorder = Recorder()
    unknown_lang: Any = "go"
    assert rejected(recorder, lambda client: client.tools.list(cursor=-1)).field == "cursor"
    assert rejected(recorder, lambda client: client.context.search("x", limit=31)).field == "limit"
    assert rejected(recorder, lambda client: client.tools.types(unknown_lang)).field == "lang"


def test_rejects_empty_slugs_and_search() -> None:
    recorder = Recorder()
    assert rejected(recorder, lambda client: client.memories.get("")).field == "slug"
    assert rejected(recorder, lambda client: client.memories.update(" ", pinned=True)).field == "slug"
    assert rejected(recorder, lambda client: client.memories.delete("")).field == "slug"
    assert (
        rejected(recorder, lambda client: client.memories.create(slug="", name="A", type="user", body="b")).field
        == "slug"
    )
    assert rejected(recorder, lambda client: client.skills.get("")).field == "slug"
    assert rejected(recorder, lambda client: client.context.search("")).field == "query"


def test_accepts_the_edges() -> None:
    recorder = Recorder(payload=ok({"items": [], "total": 0, "nextCursor": None}))
    client = client_with(recorder)

    client.tools.list(limit=1, cursor=0)
    client.tools.list(limit=100)
    client.context.search("x", limit=30)

    assert len(recorder.requests) == 3

<img src="https://raw.githubusercontent.com/runelay/runelay-sdk/main/.github/assets/banner-light.png" alt="runelay SDKs: your workspace, in code" width="100%" />

<p align="center">
  <a href="https://pypi.org/project/runelay/"><img alt="PyPI" src="https://img.shields.io/pypi/v/runelay?style=flat-square&label=pypi&color=3775a9" /></a>
  <a href="https://github.com/runelay/runelay-sdk/blob/main/LICENSE"><img alt="Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-f0a050?style=flat-square" /></a>
  <a href="https://github.com/runelay/runelay-sdk/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/runelay/runelay-sdk/ci.yml?branch=main&style=flat-square&label=CI" /></a>
</p>

# runelay

Typed Python client for [runelay](https://runelay.com): call the tools of your connected sources, and read and write memories, skills and context.

Requires Python 3.11+. The only dependency is `httpx`. The client is synchronous.

```sh
pip install runelay
```

## Configure

```python
from runelay import Runelay

client = Runelay(api_key="rnl_...", base_url="acme")
```

- Create the API key in your workspace under Access → API keys. It starts with `rnl_`.
- `api_key` defaults to `RUNELAY_API_KEY`. Blank environment variables count as unset.
- `base_url` defaults to `RUNELAY_URL`. A workspace name such as `acme` becomes `https://acme.runelay.cloud`; a full URL (`https://runelay.example.com`) is for self-hosted servers. Like the CLI, it refuses plain `http://` except for `localhost`, `127.0.0.1`, `[::1]` and `*.ts.net`, and URLs with credentials, a query or a fragment.

API keys run tool calls with the workspace's policies and approvals, so keep them in trusted code.

The client holds an `httpx.Client`. Close it with `client.close()` or use it as a context manager (`with Runelay() as client:`). Pass `timeout=` (seconds, default 60) or your own `http_client=`.

## Tools

```python
page = client.tools.list(source="github", query="issue", limit=20)
for tool in page["items"]:
    print(tool["name"], tool["readOnly"])

result = client.tools.execute("github.create_issue", {"repo": "acme/app", "title": "Bug"})
```

Tool results are plain JSON (`Any`).

### Typed wrappers

Generate typed wrappers for the tools of your workspace with the CLI:

```sh
npx -y runelay@next generate py --out runelay_tools.py
```

Use `runelay@next` until the CLI release that ships `generate` is promoted to `latest`.

```python
from runelay import Runelay
from runelay_tools import Tools

tools = Tools(Runelay())
tools.github.create_issue({"repo": "acme/app", "title": "Bug"})
```

Each source is an attribute, each tool a method taking a `TypedDict` of its input. The same code is available from `client.tools.types("py")`.

## Memories

```python
client.memories.list(query="billing", type="project", pinned=True)
memory = client.memories.get("billing-rules")
client.memories.create(slug="billing-rules", name="Billing rules", type="project", body="...")
client.memories.update("billing-rules", body="...", folder_id=None)
client.memories.delete("billing-rules")
```

In `update`, an argument left out is not changed; `folder_id=None` moves the memory out of its folder.

## Skills and context

```python
client.skills.list(enabled=True)
client.skills.get("deploy")

client.context.search("billing", kind="memory", limit=5)
client.context.brief(client="claude", scope="index")
```

Search matches words, not meaning. Put the question plus 3 short rewordings in the same `query`, up to 300 characters, with other words the saved note could use and one of them in another language. For a name, slug or code, send only that.

```python
client.context.search(
    "customer wants the money back, refund purchase, card chargeback, estorno da compra"
)
```

## Responses

Responses are `TypedDict`s with the keys the API sends (`camelCase`), exported from `runelay`: `Tool`, `ToolTypes`, `Memory`, `MemoryListItem`, `Skill`, `SkillListItem`, `ContextHit`, `ContextBrief` and `Page[T]` (`items`, `total`, `nextCursor`). Pass `cursor=page["nextCursor"]` to fetch the next page.

## Errors

Every API error raises `RunelayError` with `code`, `status`, `message` and `details`. When a policy asks for approval, the call raises `ApprovalRequiredError`, a subclass, with `approval_id` (`None` if the server sent none). A response that is not a runelay envelope raises `RunelayError` with code `INVALID_RESPONSE`.

```python
from runelay import ApprovalRequiredError, RunelayValidationError

try:
    client.tools.execute("github.delete_repo", {"repo": "acme/app"})
except ApprovalRequiredError as error:
    print("Waiting for approval", error.approval_id)
except RunelayValidationError as error:
    print("Fix the call:", error.field)
```

Arguments and `base_url` are checked before anything is sent. A bad one raises `RunelayValidationError` (a `RunelayError` and a `ValueError`, with code `INVALID_INPUT`, status `0` and the offending `field`):

- a tool name must look like `source.tool`, and `args` must be a dict with string keys when given;
- `limit` must be an integer from 1 to 100 (1 to 30 for context search), `cursor` a non-negative integer;
- `lang` must be `"ts"` or `"py"`;
- slugs and the search query must not be empty.

A missing API key or URL raises `ValueError` when the client is created.

## License

[Apache-2.0](LICENSE). The runelay server and CLI are licensed separately under FSL-1.1-MIT.

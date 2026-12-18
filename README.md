<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.svg" />
  <img src=".github/assets/banner-light.svg" alt="runelay SDKs: your workspace, in code" width="100%" />
</picture>

<p align="center">
  <a href="https://www.npmjs.com/package/@runelay/sdk"><img alt="npm" src="https://img.shields.io/npm/v/@runelay/sdk?style=flat-square&label=npm&color=cb3837" /></a>
  <a href="https://pypi.org/project/runelay/"><img alt="PyPI" src="https://img.shields.io/pypi/v/runelay?style=flat-square&label=pypi&color=3775a9" /></a>
  <a href="https://github.com/runelay/runelay-sdk/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/runelay/runelay-sdk/ci.yml?branch=main&style=flat-square&label=CI" /></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-typed-3178c6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Python 3.11+" src="https://img.shields.io/badge/python-3.11%2B-3775a9?style=flat-square&logo=python&logoColor=white" />
  <a href="LICENSE"><img alt="Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-f0a050?style=flat-square" /></a>
</p>

<p align="center">
  <a href="https://runelay.com"><b>runelay.com</b></a> ·
  <a href="https://docs.runelay.com"><b>Docs</b></a> ·
  <a href="node/README.md"><b>TypeScript</b></a> ·
  <a href="python/README.md"><b>Python</b></a>
</p>

<p align="center">
  The accounts you connected to <a href="https://runelay.com">runelay</a> (GitHub, Linear, Gmail, Notion...), plus your memories, skills and context,<br />
  as typed functions in your scripts, bots, CI jobs and agents.
</p>

<br />

## Why

- **One key, every account.** Call any tool your workspace has connected, without handling OAuth or tokens per service.
- **Typed by tool name.** `runelay generate` turns your workspace's tools into TypeScript types and Python wrappers, so a wrong argument fails in the editor, not in production.
- **Same rules as your agents.** Every call goes through the workspace's policies, approvals and activity log, exactly like a call from Claude Code or Cursor.
- **Small.** Zero runtime dependencies in TypeScript, only `httpx` in Python.

## Quick start

Create an API key in your workspace under **Access → API keys**, then:

```sh
export RUNELAY_URL=acme
export RUNELAY_API_KEY=rnl_...
```

**TypeScript** (`npm install @runelay/sdk`)

```ts
import { Runelay } from "@runelay/sdk";

const runelay = new Runelay();

for (const topic of ["billing", "onboarding", "lunch"]) {
  if (topic === "lunch") continue;
  const result = await runelay.tools.execute("github.search_issues", { query: `repo:acme/app ${topic} is:open` });
  console.log(topic, result);
}
```

**Python** (`pip install runelay`)

```python
from runelay import Runelay

with Runelay() as client:
    for topic in ["billing", "onboarding", "lunch"]:
        if topic == "lunch":
            continue
        result = client.tools.execute("github.search_issues", {"query": f"repo:acme/app {topic} is:open"})
        print(topic, result)
```

Tool names are `source.tool`, as `runelay.tools.list()` shows them. The names above depend on the accounts your workspace connected.

## Typed tools

Generate the types for the tools your workspace has right now:

```sh
npx -y runelay@next generate ts --out runelay-tools.d.ts
npx -y runelay@next generate py --out runelay_tools.py
```

Use `runelay@next` until the CLI release that ships `generate` reaches `latest`.

```ts
await runelay.tools.execute("github.create_issue", { owner: "acme", repo: "app", title: 1 });
//                                                                               ~~~~~ Type 'number' is not assignable to type 'string'
```

```python
from runelay_tools import Tools

tools = Tools(client)
tools.github.create_issue({"owner": "acme", "repo": "app", "title": "Broken build"})
```

Run it again when you connect new accounts. Without the generated file everything still works, untyped.

## What you can call

| | TypeScript | Python |
| --- | --- | --- |
| Tools | `tools.list` `tools.execute` `tools.types` | `tools.list` `tools.execute` `tools.types` |
| Memories | `memories.list` `get` `create` `update` `delete` | `memories.list` `get` `create` `update` `delete` |
| Skills | `skills.list` `get` | `skills.list` `get` |
| Context | `context.search` `brief` | `context.search` `brief` |

## Approvals and errors

A policy can require a human to approve a call. The SDK raises a typed error with the approval id, so your code can wait and retry:

```ts
import { ApprovalRequiredError, RunelayError } from "@runelay/sdk";

try {
  await runelay.tools.execute("gmail.send_email", { to: "team@acme.com", subject: "Release", body: "Shipped." });
} catch (error) {
  if (error instanceof ApprovalRequiredError) console.log(`Waiting for approval ${error.approvalId}`);
  else if (error instanceof RunelayError) console.log(error.code, error.message);
  else throw error;
}
```

Python has the same classes: `ApprovalRequiredError.approval_id` and `RunelayError.code`, `status`, `message`, `details`.

## Configuration

| Option | TypeScript | Python | Environment |
| --- | --- | --- | --- |
| API key | `apiKey` | `api_key` | `RUNELAY_API_KEY` |
| Workspace | `baseURL` | `base_url` | `RUNELAY_URL` |

The workspace is a name (`acme` → `https://acme.runelay.cloud`) or the URL of a self-hosted server. Plain `http://` is refused except for `localhost`, `127.0.0.1`, `[::1]` and `*.ts.net`, so the key never travels unencrypted, and the key is never sent along a redirect.

## Packages

| Package | Registry | Source | Docs |
| --- | --- | --- | --- |
| `@runelay/sdk` | [npm](https://www.npmjs.com/package/@runelay/sdk) | [`node/`](node) | [README](node/README.md) |
| `runelay` | [PyPI](https://pypi.org/project/runelay/) | [`python/`](python) | [README](python/README.md) |

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the local checks, and [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

[Apache-2.0](LICENSE)

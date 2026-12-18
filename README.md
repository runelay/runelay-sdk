# runelay SDKs

Official TypeScript and Python clients for [runelay](https://runelay.com), which gives your agents the tools of your connected accounts plus shared memories, skills and context.

| Package | Registry | Source |
| --- | --- | --- |
| `@runelay/sdk` | [npm](https://www.npmjs.com/package/@runelay/sdk) | [`node/`](node/README.md) |
| `runelay` | [PyPI](https://pypi.org/project/runelay/) | [`python/`](python/README.md) |

Both talk to the public REST API of a runelay workspace (`https://<workspace>.runelay.cloud` or your self-hosted server) with an API key that starts with `rnl_`. `RUNELAY_API_KEY` and `RUNELAY_URL` are read from the environment when you do not pass them.

## TypeScript

```sh
npm install @runelay/sdk
```

```ts
import { Runelay } from "@runelay/sdk";

const runelay = new Runelay({ apiKey: "rnl_...", baseURL: "acme" });
const { items } = await runelay.tools.list({ source: "github" });
await runelay.tools.execute("github.create_issue", { repo: "acme/app", title: "Broken build" });
const memory = await runelay.memories.get("billing-rules");
```

## Python

```sh
pip install runelay
```

```python
from runelay import Runelay

with Runelay(api_key="rnl_...", base_url="acme") as client:
    page = client.tools.list(source="github")
    client.tools.execute("github.create_issue", {"repo": "acme/app", "title": "Broken build"})
    memory = client.memories.get("billing-rules")
```

## Typed tools

Generate types for the tools your workspace has connected:

```sh
npx -y runelay@next generate ts --out runelay-tools.d.ts
npx -y runelay@next generate py --out runelay_tools.py
```

Both SDKs work untyped without the generated file. See the [TypeScript](node/README.md#typed-tool-arguments) and [Python](python/README.md#typed-wrappers) READMEs.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

[Apache-2.0](LICENSE).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/runelay/runelay-sdk/main/.github/assets/banner-dark.png" />
  <img src="https://raw.githubusercontent.com/runelay/runelay-sdk/main/.github/assets/banner-light.png" alt="runelay SDKs: your workspace, in code" width="100%" />
</picture>

<p align="center">
  <a href="https://www.npmjs.com/package/@runelay/sdk"><img alt="npm" src="https://img.shields.io/npm/v/@runelay/sdk?style=flat-square&label=npm&color=cb3837" /></a>
  <a href="https://github.com/runelay/runelay-sdk/blob/main/LICENSE"><img alt="Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-f0a050?style=flat-square" /></a>
  <a href="https://github.com/runelay/runelay-sdk/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/runelay/runelay-sdk/ci.yml?branch=main&style=flat-square&label=CI" /></a>
</p>

# @runelay/sdk

Typed TypeScript client for runelay: call the tools of your connected sources, and read and write memories, skills and context from your own code.

- Zero runtime dependencies, uses the global `fetch` (Node 18+, Bun, Deno, Workers, browsers).
- ESM only.

## Install

```sh
npm install @runelay/sdk
```

## Configure

```ts
import { Runelay } from "@runelay/sdk";

const runelay = new Runelay({ apiKey: "rnl_...", baseURL: "acme" });
```

- Create the API key in your workspace under Access → API keys. It starts with `rnl_`.
- `apiKey` defaults to `RUNELAY_API_KEY`, `baseURL` to `RUNELAY_URL`. The constructor throws when either is missing.
- `baseURL` takes a workspace name (`acme` becomes `https://acme.runelay.cloud`) or a full URL for a self-hosted server (`https://runelay.example.com`). Like the CLI, it refuses plain `http://` except for `localhost`, `127.0.0.1`, `[::1]` and `*.ts.net`, and URLs with credentials, a query or a fragment.
- `fetch` lets you pass your own implementation.

API keys can call write tools. Treat them like any other secret and use them only in trusted code; policies that require approval still stop the call.

## Tools

```ts
const page = await runelay.tools.list({ source: "github", query: "issue", limit: 20 });

const result = await runelay.tools.execute("github.create_issue", {
  repo: "acme/app",
  title: "Broken build",
});
```

- `list({ source?, query?, cursor?, limit? })` returns `{ items, total, nextCursor }`.
- `execute(name, args?)` resolves to the tool result (`unknown`).
- `types({ lang: "ts" | "py", source? })` returns the generated type file as `{ lang, code, tools }`.

### Typed tool arguments

Generate the types for the tools your workspace has connected:

```sh
npx -y runelay@next generate ts --out runelay-tools.d.ts
```

Use `runelay@next` until the CLI release that ships `generate` is promoted to `latest`.

Include the file in your project. It augments `ToolRegistry`, so `execute` checks the arguments of every known tool:

```ts
await runelay.tools.execute("github.create_issue", { title: 1 });
```

That call now fails type checking, and so does leaving out `args` when the tool has required fields. Names that are not in the generated file still accept any `Record<string, unknown>`, so everything works without the file too. Tool results stay `unknown`.

## Memories

```ts
await runelay.memories.list({ query: "billing", type: "project", pinned: true });
await runelay.memories.get("billing-rules");
await runelay.memories.create({ slug: "billing-rules", name: "Billing rules", type: "project", body: "..." });
await runelay.memories.update("billing-rules", { pinned: true });
await runelay.memories.delete("billing-rules");
```

## Skills

```ts
await runelay.skills.list({ enabled: true });
await runelay.skills.get("deploy");
```

## Context

```ts
const hits = await runelay.context.search({ query: "billing", kind: "memory", limit: 8 });
const { markdown } = await runelay.context.brief({ client: "claude", scope: "index" });
```

Search matches words, not meaning. Put the question plus 3 short rewordings in the same `query`, up to 300 characters, with other words the saved note could use and one of them in another language. For a name, slug or code, send only that.

```ts
await runelay.context.search({
  query: "customer wants the money back, refund purchase, card chargeback, estorno da compra",
});
```

## Errors

Every API error throws `RunelayError` with `code`, `status`, `message` and `details`. When a policy asks for approval, the call throws `ApprovalRequiredError`, which also carries `approvalId` (`null` if the server sent none). A response that is not a runelay envelope throws `RunelayError` with code `INVALID_RESPONSE`.

Arguments are checked before anything is sent. A bad one throws `RunelayValidationError` (a `RunelayError` with code `INVALID_INPUT`, status `0` and the offending `field`):

- a tool name must look like `source.tool`, and `args` must be a plain object when given;
- `limit` must be an integer from 1 to 100 (1 to 30 for context search), `cursor` a non-negative integer;
- `lang` must be `ts` or `py`;
- slugs and the search query must not be empty.

```ts
import { ApprovalRequiredError, RunelayError, RunelayValidationError } from "@runelay/sdk";

try {
  await runelay.tools.execute("github.delete_repo", { repo: "acme/app" });
} catch (error) {
  if (error instanceof ApprovalRequiredError) console.log("approve it in runelay:", error.approvalId);
  if (error instanceof RunelayValidationError) console.log("fix the call:", error.field);
  if (error instanceof RunelayError) console.log(error.code, error.status);
}
```

## Low-level requests

`runelay.request(method, path, { query?, body? })` sends an authenticated request to any route and resolves to the envelope's `data`.

## License

[Apache-2.0](LICENSE). The runelay server and CLI are licensed separately under FSL-1.1-MIT.

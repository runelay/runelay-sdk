# runelay SDKs

Public repository of the official runelay clients: `@runelay/sdk` (TypeScript, npm) in `node/` and `runelay` (Python, PyPI) in `python/`. Both are Apache-2.0. The runelay server and CLI live elsewhere and are licensed separately.

## Layout

- `node/`: self-contained bun package. `src/client.ts` holds the generic request core (auth, envelope, errors), `src/resources/` one class per namespace (`tools`, `memories`, `skills`, `context`), `src/types.ts` the response types, `src/validation.ts` the argument checks. Tests in `test/`, type-level tests in `test/types/` (checked by `bun run typecheck`).
- `python/`: self-contained uv/hatchling package. Same split: `runelay/client.py`, `runelay/resources/`, `runelay/types.py`, `runelay/_validation.py`, tests in `tests/`.
- `.github/workflows/`: `ci.yml` (lint and tests per package, aggregator `CI ok`), `release-node.yml`, `release-python.yml`.
- Build output (`node/dist`, `python/dist`), `node_modules`, `.venv`, caches and `python/uv.lock` are never committed. `node/bun.lock` is.

## Rules

- Zero comments in code (TypeScript, Python, tests). Explanations go in the PR or the README.
- No `else` after `return` or `throw`/`raise`.
- TypeScript: no `any`, no `as` to hide a type error, no non-null `!`. Python: full type hints, `mypy --strict` clean.
- Validate every argument at the boundary, before a request is sent, and fail with `RunelayValidationError` (code `INVALID_INPUT`, status `0`, the offending `field`).
- `baseURL` / `base_url` accept a workspace name or an `https` URL. Plain `http` only for `localhost`, `127.0.0.1`, `[::1]` and `*.ts.net`; no credentials, query or fragment in the URL. Requests use `redirect: "error"` in TypeScript and no redirect following in Python, so the API key never leaves the configured origin.
- Keep the TypeScript and Python APIs in parity: same namespaces, methods, options, validation and errors, changed in the same PR, with tests in both.
- Response types are hand-written mirrors of the runelay server's REST views (`/v1/tools`, `/v1/memories`, `/v1/skills`, `/v1/context`, envelope `{ data, error: { code, status, message, details? } }`). They change when those views change, never ahead of them.
- One generic request core under plain resource classes: a new namespace (for example `ai`) is one more resource file in each SDK plus its types, not a new client.
- Zero runtime dependencies in `node/` (global `fetch`); only `httpx` in `python/`.
- User-facing changes get a line under `Unreleased` in the package's `CHANGELOG.md`.

## Checks

- `node/`: `bun install`, `bunx biome ci .`, `bun run typecheck`, `bun test`, `bun run build`, `npm pack --dry-run`.
- `python/`: `uv run --with ruff ruff check .`, `uv run --with ruff ruff format --check .`, `uv run --with mypy --with httpx --with pytest mypy --strict runelay tests`, `uv run --with pytest pytest -q`, `uv build` and `uvx twine check dist/*`.

## Releasing

The two packages are versioned independently, starting at `0.1.0`, and released by hand only from `main`. Versions are immutable on both registries.

- npm: bump `version` in `node/package.json` and date its `CHANGELOG.md` entry in a PR. After merge, run `release-node.yml` with the version and `hold` on (dist-tag `next`), verify `npm install @runelay/sdk@next`, then run it again with the same version and `hold` off to move `latest`. It runs in the `npm` environment and always publishes with provenance.
- PyPI: bump `version` in `python/pyproject.toml` and date its `CHANGELOG.md` entry in a PR. After merge, run `release-python.yml` with the same version; it checks the input against `pyproject.toml`, builds, and publishes with trusted publishing from the `pypi` environment (no token).

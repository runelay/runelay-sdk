# Contributing

Thanks for helping with the runelay SDKs.

## Layout

- `node/`: `@runelay/sdk`, TypeScript. Needs [bun](https://bun.sh) 1.3+ and Node 18+ (for `npm pack`).
- `python/`: `runelay`, Python 3.11+. Needs [uv](https://docs.astral.sh/uv/).

Each package is self-contained: run its commands from its own folder.

## TypeScript (`node/`)

```sh
cd node
bun install
bunx biome ci .              # lint and formatting (bun run format fixes them)
bun run typecheck            # src and tests, including the type-level tests in test/types
bun test
bun run build
npm pack --dry-run           # check the published files
```

## Python (`python/`)

```sh
cd python
uv run --with ruff ruff check .
uv run --with ruff ruff format --check .
uv run --with mypy --with httpx --with pytest mypy --strict runelay tests
uv run --with pytest pytest -q
uv build && uvx twine check dist/*
```

CI runs the same commands on every pull request (`.github/workflows/ci.yml`): the TypeScript jobs when `node/` changes, the Python jobs on Python 3.11, 3.12 and 3.13 when `python/` changes.

## Rules

- Keep both SDKs in parity: a new method, option or validation lands in `node/` and `python/` in the same pull request, with tests in both.
- Response types mirror the REST views of the runelay server by hand. When a view changes, both SDKs change with it.
- Validate arguments before sending a request and raise `RunelayValidationError` (`INVALID_INPUT`).
- No comments in code, no `any`, full type hints in Python.

## Pull requests

- One change per PR. Open an issue first for anything large.
- Branch names: `feat/...`, `fix/...`, `refactor/...`, `chore/...`, `docs/...`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org): `feat(node): add skills.create`, `fix(python): reject empty slugs`.
- Add a test when you fix a bug or add logic with branches.
- User-facing changes get a line under `Unreleased` in the package's `CHANGELOG.md`.

Contributions are licensed under [Apache-2.0](LICENSE).

## Security

Never open a public issue for a vulnerability. See [SECURITY.md](SECURITY.md).

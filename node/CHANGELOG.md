# Changelog

All notable changes to this package are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the package uses [Semantic Versioning](https://semver.org/).

## [0.1.1] - Unreleased

### Changed

- Docs: banner and badges in the package README.

## [0.1.0] - Unreleased

### Added

- First release: `Runelay` client with `tools` (list, execute, types), `memories` (list, get, create, update, delete), `skills` (list, get) and `context` (search, brief).
- Errors `RunelayError`, `ApprovalRequiredError` and `RunelayValidationError`, with arguments validated before any request is sent.
- Typed tool inputs from `runelay generate`.

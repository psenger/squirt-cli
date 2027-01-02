<div align="center">

# 🐙 squirt-cli

**Peer-to-peer encrypted file transfer using native Node.js Streams, Crypto, and HTTP with zero runtime dependencies.**

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](./LICENSE)
[![npm version](https://img.shields.io/badge/version-1.0.2-green.svg)](./package.json)

[Install](#install) • [Usage](#usage---squirt-server) • [Design](#design) • [Security](./SECURITY.md) • [Contributing](#contributing)

<img src="./docs/assets/squirt-image.png" alt="squirt-cli mascot" width="520" />

</div>

---

If you have `rsync`, `scp`, or another standard encrypted transfer tool, use
those instead. `squirt-cli` exists for locked-down environments where Node.js is
available and you cannot install extra packages: copy a single bundled file from
`dist/` (standard or minified) onto each machine and run it.

**Runtime requirements:** Requires Node.js 22+ (`.nvmrc` pins `22`). Previously
tested on Linux and macOS; glob matching has not been tested on Windows.

**Security notice:** Review [SECURITY.md](./SECURITY.md) before transferring
sensitive data over untrusted networks. Transport is plain HTTP, metadata uses
`aes-256-ecb`, and there is no message authentication tag.

<!--START_SECTION:toc-->

## Table of contents
- [🐙 squirt-cli](#%F0%9F%90%99-squirt-cli)
  * [How it works](#how-it-works)
  * [Install](#install)
  * [Usage - `squirt-server`](#usage---squirt-server)
  * [Usage - `squirt-client`](#usage---squirt-client)
  * [Headless mode (testing only)](#headless-mode-testing-only)
  * [Design](#design)
  * [Encryption](#encryption)
  * [Contributing](#contributing)
    + [Raising issues and logging bugs](#raising-issues-and-logging-bugs)
    + [Feature and bug workflow](#feature-and-bug-workflow)
    + [Branching strategy, cutting branches, and commits](#branching-strategy-cutting-branches-and-commits)
    + [Getting started with development](#getting-started-with-development)
    + [Agentic SDLC](#agentic-sdlc)
    + [Specs and artifacts](#specs-and-artifacts)
    + [Documentation layout](#documentation-layout)
    + [Testing, quality gates, and Definition of Done](#testing-quality-gates-and-definition-of-done)
    + [Deployment, artifact storage, and distribution](#deployment-artifact-storage-and-distribution)
  * [License](#license)

<!--END_SECTION:toc-->

## How it works

`squirt-cli` uses only Node.js built-in modules (`child_process`, `cluster`,
`crypto`, `fs`, `http`, `net`, `os`, `path`, `readline`, `stream`, and `zlib`)
plus global `URL`. The server runs a control HTTP server that dispatches
incoming transfers across 4 worker processes via HTTP `302` redirects. The
client compresses and encrypts files as streams before POSTing them to an
available worker.

Default port is `3000` (with workers on `port + 1` through `port + 4`) over
HTTP.

<!--START_SECTION:file:../INSTALL.md-->
## Install

Global install (recommended for CLI use):

```bash
npm install -g @psenger/squirt-cli
```

Local install:

```bash
npm install @psenger/squirt-cli --save
```

Or with Yarn:

```bash
yarn add @psenger/squirt-cli
```

<!--END_SECTION:file:../INSTALL.md-->

<!--START_SECTION:file:../TUTORIAL.md-->
## Usage - `squirt-server`

The server receives files. It starts a control HTTP listener on the chosen port
and forks 4 worker processes on `port + 1` through `port + 4`.

```bash
squirt-server
```

Interactive prompts in `src/server.js`:

1. `Enter the external hostname or IP address` (defaults to detected IPv4 address)
2. `Enter the http Port` (defaults to `3000`)
3. `Enter a Passphrase` (validation currently requires **> 32 bytes**; see known bug note below)
4. `Enter a Salt` (validation currently requires **> 16 bytes**)
5. `Enter a directory` (must exist and be a directory)

> **Known bug:** In interactive mode, `src/server.js` currently assigns the
> passphrase prompt to `name: 'hostname'` instead of `name: 'passphrase'`.
> Passphrase/salt length checks also use `>` instead of `>=`. Tracked separately
> from documentation updates.

Alternatively, copy `dist/squirt-server.js` (or `dist/squirt-server-compressed.js`)
to the target machine and run it with `node`.

## Usage - `squirt-client`

The client reads files from a local directory, encrypts and gzips each stream,
and sends it to a free server worker.

```bash
squirt-client
```

Interactive prompts in `src/client.js`:

1. `Enter the server URL` (must end with `/`, for example `http://192.168.0.105:3000/`)
2. `Enter a Passphrase` (validation currently requires **> 32 bytes**)
3. `Enter a Salt` (validation currently requires **> 16 bytes**)
4. `Execute a dry run only` (defaults to `true`)
5. `Enter a directory` (must exist and be a directory)
6. `Include Globs` (defaults to `false`; if `true`, opens your default editor for one glob per line)

Alternatively, copy `dist/squirt-client.js` (or `dist/squirt-client-compressed.js`)
to the source machine and run it with `node`.

## Headless mode (testing only)

Both `src/server.js` and `src/client.js` accept a single `--headless` flag that
reads configuration from environment variables (`HOSTNAME`, `PORT`, `SERVERURL`,
`PASSPHRASE`, `SALT`, `DIRECTORY`, `ENCRYPTIONALGORITHM`). Do not use
`--headless` with real secrets on shared hosts; environment variables can be
read via process inspection.

<!--END_SECTION:file:../TUTORIAL.md-->

<!--START_SECTION:file:../DESIGN.md-->
## Design

```mermaid
sequenceDiagram
    participant Client
    participant Controller as Server Controller
    participant Worker as Server Worker
    Client ->> Client: walkDir, match GLOB, check dryRun & read perms
    Client ->> Client: build encrypted meta header (with nonce & body IV)
    Client ->> Controller: GET /
    Controller ->> Controller: pick free worker or return HTTP 503
    Controller ->> Client: HTTP 302 Location (worker URL)
    Client ->> Worker: POST encrypted meta header + encrypted/gzipped body stream
    Worker ->> Worker: gunzip, decrypt, write file, set perms & timestamps
    Worker ->> Client: HTTP 200 {"message":"done"}
```

## Encryption

`squirt-cli` uses symmetric encryption with a key derived via `crypto.scryptSync(passphrase, salt, 32)`
to avoid certificate authorities and asymmetric key exchange.

Current implementation details (matching `src/lib/crypt.js`, `src/client.js`,
and `src/server.js`):

- **Metadata header (`meta`)**: encrypted with `aes-256-ecb` and `iv = null`
  (the default in `src/lib/crypt.js`). The client inserts a random 16-byte hex
  key/value nonce object into the JSON payload.
- **File body stream**: encrypted with `aes-256-cbc` using a 16-byte IV sent
  inside the `meta` header, then compressed with `zlib.createGzip()` before
  transmission. On receipt, the server pipes through `zlib.createGunzip()` and
  `crypto.createDecipheriv(...)`.
- **Current limitation**: `src/client.js` currently generates the body `iv` once
  before the file loop and reuses it across all files in that client run. See
  [SECURITY.md](./SECURITY.md) for the full list of security limitations.

<!--END_SECTION:file:../DESIGN.md-->

<!--START_SECTION:file:../CONTRIBUTING.md-->
## Contributing

This guide applies to both human contributors and AI coding agents working on
`@psenger/squirt-cli`. Start with [README.md](./README.md) for project overview,
[SECURITY.md](./SECURITY.md) for vulnerability reporting, and
[CODEOWNERS](./.github/CODEOWNERS) for review ownership.

There is no `CODE_OF_CONDUCT.md` or `AGENTS.md` in this repository yet.

### Raising issues and logging bugs

There are no `.github/ISSUE_TEMPLATE/` files configured yet. Open a GitHub issue
directly and include:

- **Bug reports**: reproduction steps, expected vs actual behavior, OS and
  Node.js version, package version, and relevant logs or error output.
- **Feature requests**: problem statement, proposed behavior, and checkable
  acceptance criteria.
- **Security vulnerabilities**: do not file public issues. Follow
  [SECURITY.md](./SECURITY.md).

### Feature and bug workflow

1. **Raise an issue** describing the bug or feature before opening a PR.
2. **Triage and owner review**: wait for feedback/approval from the repo owner
   (`@psenger`, per [CODEOWNERS](./.github/CODEOWNERS)) before large changes.
3. **Cut a branch** from `main` linked to the issue number.
4. **Implement the change** with surgical edits scoped to the issue.
5. **Verify locally** with the build scripts listed below.
6. **Open a pull request** referencing the issue (for example, `Closes #25`).
7. **Review and merge**: address review comments and obtain approval before
   merging to `main`.

```mermaid
flowchart LR
    Issue["Open issue"] --> Owner["CODEOWNERS triage"]
    Owner --> Branch["Cut branch from main"]
    Branch --> Edit["Implement + verify"]
    Edit --> PR["Open PR (Closes #n)"]
    PR --> Review["Review & approval"]
    Review --> Merge["Merge to main"]
```

### Branching strategy, cutting branches, and commits

This repository uses **GitHub Flow** with a single long-lived branch: `main`.

Cut a branch from an up-to-date `main` and include the issue number:

```bash
git checkout main
git pull origin main
git checkout -b docs/25-short-description
```

Common branch prefixes: `feature/<issue>-<slug>`, `fix/<issue>-<slug>`,
`docs/<issue>-<slug>`.

Live GitHub repository settings for `psenger/squirt-cli` (verified via `gh`):

| Setting | Value |
| --- | --- |
| Default branch | `main` |
| Delete branch on merge | `false` (delete manually after merge if desired) |
| Branch protection: required approving reviews | `1` |
| Branch protection: require code owner reviews | `true` (`@psenger`) |
| Branch protection: require last push approval | `true` |
| Branch protection: require signed commits | `true` |
| Branch protection: require linear history | `true` |
| Branch protection: require conversation resolution | `true` |
| Branch protection: force pushes / deletions | blocked |
| Ruleset `main` (`11183798`): dismiss stale reviews on push | `true` |
| Ruleset `main` (`11183798`): extra approval for unattributed changes | `true` |

Because `required_linear_history` is enabled on `main`, prefer **squash merge**
or **rebase merge** over merge commits. Note: the repository ruleset currently
lists `merge`, `squash`, and `rebase` and sets `require_code_owner_review` to
`false`, which differs from classic branch protection.

Commit conventions:

- Sign all commits (branch protection requires verified signatures).
- Keep commit messages short, imperative, and focused on the change.
- Do not add `Co-Authored-By` trailers unless explicitly requested.

### Getting started with development

Prerequisites:

- Node.js 22+ (`.nvmrc` pins `22`; `package.json` declares `"engines": { "node": ">=22" }`)
- npm (bundled with Node.js)

Setup and local build:

```bash
git clone https://github.com/psenger/squirt-cli.git
cd squirt-cli
npm install
npm run build
```

Available npm scripts in `package.json`:

| Script | What it does |
| --- | --- |
| `npm test` | Runs unit tests under `test/` with `node:test` and enforces a 90% line coverage gate (excluding `test/**`) |
| `npm run build` | Cleans `dist/`, builds client/server (normal and compressed), and runs `npm run docs:readme` |
| `npm run build:client` | Bundles `src/client.js` to `dist/squirt-client.js` |
| `npm run build:client-compressed` | Minified client bundle to `dist/squirt-client-compressed.js` |
| `npm run build:server` | Bundles `src/server.js` to `dist/squirt-server.js` |
| `npm run build:server-compressed` | Minified server bundle to `dist/squirt-server-compressed.js` |
| `npm run docs:readme` | Generates `README.md` from `.README.md` via `.github/build-readme.js` |
| `npm run clean` | Removes files inside `dist/` |

Known broken scripts (do not rely on these until fixed in a separate issue):

- `npm run server` points to `src/squirt-server.js` (actual file: `src/server.js`).
- `npm run client` points to `src/squirt-client.js` (actual file: `src/client.js`).

Formatting rules are defined in [`.editorconfig`](./.editorconfig) (4-space
indentation, UTF-8, LF line endings, final newline, max line length 120). Do not
modify `.editorconfig` as part of unrelated changes.

### Agentic SDLC

There are no repository-level `AGENTS.md`, `CLAUDE.md`, or `.github/workflows/`
agent configs committed yet. AI coding agents contributing to this repo should:

- Inspect actual source files and `package.json` before documenting or editing.
- Keep edits surgical and scoped to the linked issue.
- Run available local verification (`npm run docs:readme` for doc changes,
  `npm run build` for source changes).
- Never bypass review gates, signed-commit requirements, or merge directly to
  `main`.
- Escalate product, security, and breaking-change decisions to `@psenger`.

### Specs and artifacts

There is no dedicated `specs/`, `rfcs/`, or `adr/` directory in this repository
yet. Design and documentation changes are tracked in GitHub issues and pull
requests.

Committed vs ignored artifacts (per [`.gitignore`](./.gitignore)):

- **Committed**: `src/`, `dist/` (prebuilt bundles used by npm and standalone
  copy-paste), `docs/assets/`, root markdown files, `docker/`, `docker-compose.yml`.
- **Gitignored**: `node_modules/`, `logs/`, `coverage/`, `.env`, `.env.test`,
  `docker/shared`, `.idea/`, `.DS_Store`.

### Documentation layout

| Path | Purpose |
| --- | --- |
| `README.md` | Generated landing page built from `.README.md` and section files |
| `.README.md` | Source template consumed by `.github/build-readme.js` |
| `INSTALL.md` | Installation instructions (injected into `README.md`) |
| `TUTORIAL.md` | Usage guide (injected into `README.md`) |
| `DESIGN.md` | Architecture and encryption notes (injected into `README.md`) |
| `CONTRIBUTING.md` | Contributor guide for humans and agents (injected into `README.md`) |
| `SECURITY.md` | Vulnerability reporting and known security limitations |
| `CHANGELOG.md` | Change history placeholder |
| `docs/assets/` | Project images (`squirt-image.png`, `squirt-image.afphoto`, `squirt-image-social.png`) |

Edit `.README.md` or the injected section files (`INSTALL.md`, `TUTORIAL.md`,
`DESIGN.md`, `CONTRIBUTING.md`), then regenerate `README.md` with
`npm run docs:readme`.

### Testing, quality gates, and Definition of Done

Current state:

- Unit tests live under `test/` and run with `npm test` using Node's built-in
  `node:test` and `node:assert/strict` modules (zero extra dependencies), with
  a minimum 90% line coverage gate enforced via `--test-coverage-lines=90`.
- GitHub Actions CI is configured in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml)
  to run `npm ci`, `npm test`, and `npm run build` on Node 22.
- There is **no `examples/` directory**.

Quality gates available today:

- Doc-only changes: `npm run docs:readme` exits cleanly and all relative links
  resolve.
- Code changes: `npm test` and `npm run build` exit cleanly and regenerate `dist/`.
- Manual smoke test if touching `src/server.js`, `src/client.js`, or `src/lib/`.

Definition of Done checklist:

- [ ] Changes are surgical and strictly scoped to the linked issue.
- [ ] `npm test` passes (and CI checks in `.github/workflows/ci.yml` are green).
- [ ] `npm run docs:readme` passes (and `README.md` is regenerated if
      `.README.md` or any injected doc changed).
- [ ] `npm run build` passes if `src/` or build config changed.
- [ ] Relevant documentation (`README.md`, `SECURITY.md`, `TUTORIAL.md`,
      `DESIGN.md`, `CONTRIBUTING.md`) matches the actual behavior.
- [ ] Commits are signed and PR targets `main` with `Closes #<issue>`.
- [ ] All review conversations are resolved and `@psenger` has approved.

### Deployment, artifact storage, and distribution

- Package name: `@psenger/squirt-cli` (public npm package, `publishConfig.access: "public"`).
- Published files: `dist/` only (configured via `"files": ["dist"]` in `package.json`).
- Binaries exposed on install: `squirt-server` (`dist/squirt-server.js`) and
  `squirt-client` (`dist/squirt-client.js`).
- Distribution: users install via npm/Yarn or copy `dist/squirt-server.js` /
  `dist/squirt-client.js` (or the `-compressed.js` variants) directly to a host.
- Versioning and publishing: manual via git tags (`v1.0.1`, `v1.0.2`) and npm
  publish. No automated CI/CD release pipeline is configured yet.

<!--END_SECTION:file:../CONTRIBUTING.md-->

## License

GPL-3.0-or-later © [psenger](https://github.com/psenger). See
[LICENSE](./LICENSE) for the full text.

---

<div align="center">

**Zero-dependency encrypted file streaming for locked-down Node.js environments.**

[Report a bug](https://github.com/psenger/squirt-cli/issues) • [Security policy](./SECURITY.md) • [Changelog](./CHANGELOG.md)

</div>

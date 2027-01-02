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

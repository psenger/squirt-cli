# Changelog

All notable changes to this project will be documented in this file. Dates are
displayed in UTC.

## v2.0.0 (2027-01-02)

### Breaking changes

- Raised minimum Node.js version from `v16` (end-of-life) to `>=22` (`.nvmrc`,
  `package.json` `engines`, and Dockerfiles) (#32, #33).

### Added

- `SECURITY.md` documenting vulnerability reporting and current limitations (#25, #26).
- Baseline unit test suite under `test/` using `node:test` with a 90% line
  coverage gate (`npm test`) (#32, #33).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) running `npm ci`,
  `npm test`, and `npm run build` on Node 22 (#32, #33).
- `docs/assets/` directory for project images (#25, #26).

### Changed

- Rewrote `CONTRIBUTING.md`, `.README.md`, `README.md`, `INSTALL.md`,
  `TUTORIAL.md`, and `DESIGN.md` to match the current codebase (#25, #26, #33).
- Updated devDependencies and added `overrides` for `toml` (`^5.0.1`) to clear
  all high Dependabot security alerts (#33, #34).
- Enabled auto-delete branches on merge on GitHub.

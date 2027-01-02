# Security policy

## Supported versions

This repository publishes a single package line (`@psenger/squirt-cli`) and does
not maintain backport branches.

| Version | Supported |
| --- | --- |
| `1.0.x` | Yes |
| `< 1.0.0` | No |

Note: `.nvmrc` currently pins Node.js `v16`, which is end-of-life. Running on a
currently supported Node.js LTS release is recommended until the repository
runtime target is updated.

## Reporting a vulnerability

Do **not** open a public GitHub issue for security vulnerabilities.

Report vulnerabilities privately through GitHub Security Advisories for this
repository:

- `https://github.com/psenger/squirt-cli/security/advisories/new`

Include as much of the following as you can:

- Affected component (`squirt-server`, `squirt-client`, `dist/` bundle, or
  `docker/`).
- Steps to reproduce or a proof of concept.
- Impact assessment (data exposure, integrity, availability, or remote code
  execution).
- Environment details (OS, Node.js version, package version).

You should expect an acknowledgement within 7 days and a status update once the
report has been triaged. Coordinated disclosure is preferred after a fix is
published.

## Known security properties and limitations

Users evaluating `@psenger/squirt-cli` should account for the current
implementation details before using it on untrusted networks:

- **Transport is plain HTTP.** Neither the control server nor worker servers use
  TLS. Metadata headers and file bodies are encrypted at the application layer,
  but network observers can see traffic timing, source/destination addresses,
  payload sizes, and HTTP redirect locations.
- **Metadata header uses AES-256-ECB.** `src/lib/crypt.js` defaults
  `encryptValue` and `decryptValue` to `aes-256-ecb` with `iv = null` for the
  `meta` HTTP header. The client inserts a random nonce field into the JSON
  payload, which does not provide authenticated encryption or full CBC/GCM
  indistinguishability.
- **File body IV reuse per client run.** `src/client.js` generates a single
  16-byte IV outside the file loop and reuses it across every file transferred
  in that run under `aes-256-cbc`.
- **No integrity or authentication tag.** Neither `aes-256-ecb` nor `aes-256-cbc`
  provides message authentication (no HMAC or AEAD such as AES-GCM).
- **No path traversal guard on received paths.** `src/server.js` joins the
  configured destination directory with the decrypted `filePath` from the `meta`
  header (`join(directory, filePath)`).
- **`--headless` mode reads secrets from environment variables.** Passphrase and
  salt passed via `PASSPHRASE` and `SALT` can be exposed to privileged local
  users via process inspection. It is intended for testing only.
- **Open passphrase/salt validation mismatch.** Both `src/server.js` and
  `src/client.js` currently enforce `> 32` bytes for passphrases and `> 16`
  bytes for salts while error messages state 32 and 16 bytes.

## Dependency security

Runtime code has zero npm dependencies and relies only on Node.js built-in
modules. Development dependencies (Rollup, documentation, markdown-toc,
cross-env) are monitored by Dependabot pull requests on GitHub.

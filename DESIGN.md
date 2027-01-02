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

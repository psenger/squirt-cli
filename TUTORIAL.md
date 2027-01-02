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

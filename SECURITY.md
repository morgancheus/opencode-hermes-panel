# Security

`opencode-hermes-panel` is a local OpenCode Desktop plugin. It runs no server and sends no data anywhere by itself.

Capabilities declared in `plugin.toml`:

- `process` — launch/detect the local Hermes CLI (`hermes gateway run`, `hermes webapp`) and probe the user's home directory.
- `network` — health-check `http://127.0.0.1:<port>/` and authenticate against the local Hermes webapp API.
- `embeds` — host the local Hermes webapp inside OpenCode's isolated embed surface.

The plugin binds to `127.0.0.1` only and does not read or modify Hermes configuration files. Embedded content is
isolated by OpenCode (`Embeds`); launch tickets are one-use and fetched locally.

If you find a security issue, please open a private security advisory on GitHub:
https://github.com/morgancheus/opencode-hermes-panel/security/advisories/new

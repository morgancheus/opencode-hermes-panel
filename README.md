# opencode-hermes-panel

[![npm version](https://img.shields.io/npm/v/opencode-hermes-panel)](https://www.npmjs.com/package/opencode-hermes-panel)
[![CI](https://github.com/morgancheus/opencode-hermes-panel/actions/workflows/ci.yml/badge.svg)](https://github.com/morgancheus/opencode-hermes-panel/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/opencode-hermes-panel)](LICENSE)

Psychoscript GUI plugin for OpenCode Desktop (Rune, contract 1.22): Hermes Agent webapp in a right-side
dock with a vertical Hermes tab on the window's right edge (flush to the panel's left border when open),
auto-start of the local gateway and one-use launch-link sign-in.

![Demo: opening the Hermes dock in OpenCode Desktop, switching to wide mode and closing it](https://raw.githubusercontent.com/morgancheus/opencode-hermes-panel/main/docs/demo.gif)

*Click the Hermes tab, chat in the docked webapp, switch width with `⤢`/`⤡`, close with the tab.*

- **No build step, no runtime dependencies** — only OpenCode's built-in `@opencode/plugin` and `@opencode/ui`.
- **GUI-only package** — `exports["./gui-experimental"]` points to `./gui/plugin.toml`.
- Tested with **OpenCode Desktop 2.6.4** and **Hermes Agent 1.0.7** on macOS (Apple Silicon).

## Requirements

- OpenCode Desktop 2.6.4+ (Rune / Psychoscript GUI plugins, contract 1.22)
- Hermes Agent installed for the user running OpenCode (`~/.local/bin/hermes`, `~/.hermes/hermes-agent`)
- Local Hermes webapp on `127.0.0.1:9120` (configurable)

## Install

```sh
opencode plugin add opencode-hermes-panel@latest
```

Then fully quit OpenCode Desktop, relaunch and confirm **Enable plugin Hermes panel**
(capabilities: `process`, `network`, `embeds`).

Or load a local checkout directly in `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "plugins": [
    { "package": "/absolute/path/to/opencode-hermes-panel" }
  ]
}
```

or for one launch with `opencode-desktop --plugin-dir /absolute/path/to/opencode-hermes-panel`.

## Options

Options are passed through the plugin's `opencode.json(c)` entry:

```jsonc
{
  "plugins": [
    {
      "package": "opencode-hermes-panel@latest",
      "options": {
        "port": 9120,
        "hermesBin": "",
        "autoStartGateway": true,
        "width": 420,
        "hideTopBar": true,
        "alignContentTop": true,
        "disableEdgeHoverMenu": true
      }
    }
  ]
}
```

| Option | Default | Description |
| --- | --- | --- |
| `port` | `9120` | Loopback port of the Hermes webapp/gateway. |
| `hermesBin` | `""` (auto) | Path or command name of the Hermes CLI. Empty uses `~/.local/bin/hermes` (macOS/Linux) or `hermes` via `PATH` (Windows). |
| `autoStartGateway` | `true` | Spawn `hermes gateway run --quiet` when the gateway is not reachable. Set `false` if Hermes is managed as your own service. |
| `width` | `420` | Narrow panel width in points (wide mode is 62% of the window, capped at 1100). |
| `hideTopBar` | `true` | Hide Hermes' own `[data-panel-header]` inside the embed. |
| `alignContentTop` | `true` | Remove Hermes' 6 px top inset (`[data-slot="layout-cover"]`). |
| `disableEdgeHoverMenu` | `true` | Disable Hermes' edge-hover sidebar reveal inside the embed (`[data-narrow-overlay-edge]` gets `pointer-events: none`). |

Strings `"true"/"false"`, `"on"/"off"`, `"yes"/"no"`, `"1"/"0"` and numbers are accepted for booleans.

## Package layout

```text
opencode-hermes-panel/
├── package.json          exports "./gui-experimental" -> "./gui/plugin.toml"
└── gui/
    ├── plugin.toml       id hermes-panel, contract 1.22, version 2.2.0
    ├── init.js           window half: slots, commands, embed lifecycle, gateway warm-up
    ├── view.js           declarative UI: rail tab, dock panel, loading/error states
    ├── hermes.js         gateway health, launch-link helper, home/Hermes path detection
    └── config.js         option normalization and embed CSS builder
```

## Design & fragile points

This plugin embeds Hermes' own webapp rather than reimplementing its UI, so a few hooks read Hermes'
internal DOM. Each hook has an option to turn it off, and every CSS rule is harmless when its selector no
longer exists in a future Hermes build:

- hidden top bar (`hideTopBar`), removed 6 px top inset (`alignContentTop`),
- edge-hover sidebar suppression via CSS (`disableEdgeHoverMenu`) — no global Hermes preference is modified.

Other notes:

- The embedded surface is private to the plugin (OpenCode `Embeds`, no browser chrome, no address bar).
- The Hermes home directory is derived from `App.PluginDataDir()` on macOS/Windows/Linux layouts, with a
  shell probe fallback — no username is hardcoded.
- Gateway auto-start is guarded by the `autoStartGateway` option; the plugin never touches Hermes config files.
- Linux and Windows paths are implemented but tested only on macOS; set `hermesBin` if your install differs.
- One-use launch tickets are fetched fresh on open/reconnect; a lightweight auth probe reconnects on 401/403.

## Development

```sh
npm test        # unit tests for options, CSS builder, home/path helpers
npm run check   # package.json <-> plugin.toml version/export sanity + node --check
```

Load check with OpenCode Desktop:

```sh
RUNE_DIRS_ROOT=/tmp/oc-pkg-test \
  /Applications/OpenCode.app/Contents/MacOS/OpenCode \
  --plugin-dir "$PWD" --plugin-index
```

## Publishing

```sh
npm adduser
npm publish --access public
```

## License

MIT

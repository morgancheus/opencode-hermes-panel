# Contributing

Thanks for helping improve `opencode-hermes-panel`!

## Development

Requirements: Node.js 22+ for tests; OpenCode Desktop 2.6.4+ and Hermes Agent if you want to run the plugin live.

```sh
npm test          # unit tests for options, CSS builder, home/path helpers
npm run check     # package.json <-> plugin.toml version/export sanity + node --check
npm pack --dry-run
```

Load the local checkout in OpenCode Desktop:

```sh
RUNE_DIRS_ROOT=/tmp/oc-pkg-test \
  /Applications/OpenCode.app/Contents/MacOS/OpenCode \
  --plugin-dir "$PWD" --plugin-index
```

## Guidelines

- Keep the plugin zero-build and dependency-free: only built-in `@opencode/plugin` and `@opencode/ui`.
- Update `plugin.toml` version together with `package.json` (see `CHANGELOG.md`).
- Any change to plugin files changes the trust hash — mention the need to re-enable the plugin in the PR.
- New Hermes DOM hooks must be optional via `config.js` and harmless when their selector is absent.
- Never include tokens, personal paths/usernames, or clinical/patient data in code, tests or screenshots.
- Keep the embedded surface in `ui.embed` direct (no `view.Memo` around it) to avoid hidden webviews on OpenCode 2.6.4.

## Reporting issues

Use the GitHub issue templates and include OpenCode/Hermes versions, OS and plugin options. Redact logs.

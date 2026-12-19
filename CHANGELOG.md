# Changelog

## 2.2.0

- Plugin options via `opencode.json` `plugins[].options`: `port`, `hermesBin`, `autoStartGateway`,
  `width`, `hideTopBar`, `alignContentTop`, `disableEdgeHoverMenu`.
- Dynamic Hermes home detection (macOS/Windows/Linux layouts + shell fallback); no hardcoded user path.
- Edge-hover sidebar disabled with a scoped CSS hook (`[data-narrow-overlay-edge]`) instead of mutating
  Hermes' shared preferences; cosmetic DOM fixes are best-effort and harmless when selectors are absent.
- Unit tests and package consistency check (`npm test`, `npm run check`).

## 2.1.0

- Removed the reconnect (`↻`) button from the rail; `reconnect` command remains.
- Dynamic home/Hermes path detection.

## 2.0.0

- Renamed version from 27.0.0 to 2.0.0; panel aligned with the main window; Hermes content top aligned;
  darker rail buttons; initial npm package scaffold.

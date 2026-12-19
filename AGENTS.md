# AGENTS.md — opencode-hermes-panel

Psychoscript GUI-плагин Hermes Agent для OpenCode Desktop (Rune, contract 1.22), упакованный как npm-пакет
`opencode-hermes-panel` (GUI-only, версия 2.0.0).

## Где что лежит

- Исходники: `~/AI/opencode-hermes-panel/` (`package.json`, `gui/{plugin.toml,init.js,view.js,hermes.js}`)
- Установленная копия для текущего пользователя: `~/Library/Application Support/rune-opencode.stable/plugins/hermes-panel/`
- Бэкапы версий: `~/.config/opencode/backup/plugins-20261217/hermes-panel-2.0.0/`
- Заметка: `~/Documents/Second Brain/Система/hermes-bridge — панель Hermes в OpenCode Desktop.md`

## Команды

- Синтаксис: `for f in gui/*.js; do node --check "$f"; done`
- Проверка загрузки пакета: `RUNE_DIRS_ROOT=/private/tmp/oc_pkg_test /Applications/OpenCode.app/Contents/MacOS/OpenCode --plugin-dir ~/AI/opencode-hermes-panel --plugin-index`
- Изолированный UI-тест: `python3 /private/tmp/hp23_test.py ~/AI/opencode-hermes-panel <tag>`
- Тесты: `cd ~/AI/opencode-hermes-panel && npm test && npm run check`
- Сборка tarball: `cd ~/AI/opencode-hermes-panel && npm pack`
- Публикация (только по просьбе): `npm publish --access public`

## Грабли и границы

- `exports["./gui-experimental"]` должен указывать на `./gui/plugin.toml`; `files` включает `gui`.
- Правка файлов плагина меняет trust-хэш: после установки — `Cmd+Q` OpenCode и **Enable plugin Hermes panel**.
- Публичный npm требует `npm adduser`/токен; без явной просьбы не публиковать.
- Клинические данные и секреты в пакет не класть.

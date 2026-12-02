# Contributing

Thanks for helping. This plugin reads Google Antigravity quota only when the person asks; that rule is not negotiable.

## Setup

```sh
git clone https://github.com/fbqweasd/orca-antigravity-usage
cd orca-antigravity-usage
node --test
orca plugin dev load . --json
```

The plugin has no build step and no dependencies. `src/panel.tsx` is transpiled by Orca; the worker and parser are plain Node ESM.

## Layout

| Path | Role |
| --- | --- |
| `orca-plugin.json` | Manifest: panel, commands, status-bar chip, settings, capabilities |
| `src/main.mjs` | Worker: consent gate, agy spawn (local or WSL), history, alerts |
| `src/command.mjs` | Pure argv builder for agy and WSL |
| `src/parse.mjs` | JSON envelope parsing, error classification, chip text |
| `src/panel.tsx` | Usage components panel |
| `src/settings-panel.tsx` | Settings components panel |
| `src/i18n.mjs` | en/ko/ja/zh strings |
| `src/history.mjs` | Sparkline and bucket history helpers |
| `test/` | `node --test`, no agy runs |

## Rules

- Manual by default: never add a startup read. Background `agy` calls may only come from the opt-in `refreshMinutes` timer, and `deactivate()` must clear it.
- No account rotation, account sharing, or reading Google OAuth tokens directly.
- No new dependencies; bundle nothing. Keep the worker and panel dependency-free.
- Do not change the manifest's panel, command, or status-bar shape without a version bump: any change to contributions can force every user through a new approval.
- Keep user-facing strings in English in the worker; panel strings go through `src/i18n.mjs`.
- Tests must run without a real Google login.

## Checks

```sh
node --test
orca plugin validate . --json
orca plugin check . --json
orca plugin shot <plugin-key> --panel quota --out /tmp/panel.png --json
```

`plugin check` renders the panel once. `plugin shot` saves what Orca draws; inspect it before opening a pull request that changes the panel.

## Release

1. Update `version` in `orca-plugin.json` and `package.json` together.
2. Move the `Unreleased` section of `CHANGELOG.md` under the new version.
3. Commit, tag `vX.Y.Z`, push both.
4. `gh release create vX.Y.Z --notes-from-tag` (or paste the changelog section).
5. `orca plugin update fbqweasd.antigravity-usage --json`.

The community directory lists the newest `vX.Y.Z` tag within about an hour. A release without a new tag changes nothing.

## Translations

Add a locale to `src/i18n.mjs` with every key from the English dictionary. Missing keys fall back to English; do not leave partially translated locales in a release.

# Changelog

All notable changes to this plugin. The community directory lists the newest `vX.Y.Z` tag; each tag has a GitHub release with these notes.

## Unreleased

## 0.9.0 — 2026-12-03

### Changed

- **End of service.** Orca 1.4.287+ ships an opt-in Antigravity usage meter (usage menu or Settings → Accounts → Antigravity). This plugin is retired and receives no further updates.
- README now points to the built-in meter and keeps the plugin documentation for reference only.

## 0.8.1 — 2026-12-02

### Fixed

- Empty state no longer repeats the title in the description; it now says only how to start a read.

## 0.8.0 — 2026-12-02

### Changed

- **One panel.** Settings now open inline behind the gear in the usage panel; the separate settings panel and its command are gone, so no extra tab is taken.
- **No consent gate.** The plugin reads on the first refresh instead of showing a confirmation screen, and reopening the panel never asks again. The old `riskAccepted` setting is ignored.
- The panel is shorter: no subtitle, no turn-off footer, and no consent copy. Empty state is just **No reading yet** plus Refresh.

## 0.7.0 — 2026-12-02

### Added

- **Used or remaining:** `percentMode` switches the chip, panel badges, progress bars, sparklines, and tooltip between spent quota and headroom left. The chip shows `AG 38% left` in remaining mode.
- **Settings panel:** a second sidebar panel collects usage on/off, display mode, chip value and style, refresh interval, threshold alerts, `agyPath`, and `wslDistro`. Changes apply immediately; paths save with a button or Enter.
- `Antigravity: Settings` command and a gear button in the usage panel open the settings panel.

### Removed

- **JSON export.** The panel no longer saves snapshots to disk; the feature and its strings are gone.
- The `agy -p /usage` command is no longer shown in the panel subtitle, refresh callout, or empty state.

### Changed

- The chip value picker now lives in the settings panel; the worker stores it under `chipMetric` as before.
- `describeSummary` and `statusText` take the display mode; tone stays based on used quota.

## 0.6.0 — 2026-12-02

### Added

- **Optional auto-refresh:** `refreshMinutes` defaults to `0` (manual only). Any other value runs `agy -p /usage` every N minutes while usage is on, and the timer stops when the interval returns to `0`, usage is turned off, or the plugin unloads.
- **Status-bar chip value:** the panel now picks which window the chip shows — auto (the most-used window) or a pinned group/window. The choice is stored in the plugin's own storage and falls back to auto if that bucket disappears.
- Panel footer shows the active refresh mode, and the consent screen notes that an interval adds background reads.

### Changed

- `src/parse.mjs` resolves the chip bucket from a metric id; `statusText` and `statusTone` take the pinned metric and fall back to the worst window.
- README and manifest describe manual-by-default refresh instead of manual-only.

## 0.5.1 — 2026-12-01

### Fixed

- README: click instruction typo and the tested Orca range (1.4.280–1.4.284).

## 0.5.0 — 2026-12-01

### Added

- **Consent gate:** the plugin runs no `agy` command until the person accepts the risk in the panel (or turns on `riskAccepted` in Settings). The panel explains that Google does not support reading quota from third-party apps on consumer plans.
- **WSL support:** `wslDistro` runs `agy` inside a WSL distribution on Windows.
- **History and trends:** each successful read is stored (up to 7 days, 200 points) and the panel shows a sparkline and change per window.
- **Threshold alerts:** optional desktop notification when a read finds a window at or above 80% or 95%, once per window and reset.
- **Error kinds:** missing agy, signed out, rate limited, and too-old agy get a targeted hint instead of one generic failure.
- **Export:** the panel saves the current snapshot and history as JSON.
- **Status-bar styles:** `chipStyle` switches between `AG 62%` and an eight-segment bar.
- **Localization:** panel strings in English, Korean, Japanese, and Simplified Chinese.
- **Catalog assets:** cover image and screenshots in the manifest.
- **CI:** Windows, macOS, and Linux test runs plus a manifest/version check.
- Issue templates, this changelog, and a contributor guide.

### Changed

- The panel redesigns the refresh state: an accent callout with a spinner while agy runs, a disabled refresh button, and an `Updated` badge for three seconds after success.
- Settings now cover `agyPath`, `wslDistro`, `riskAccepted`, `notifyThresholds`, and `chipStyle`.

## 0.4.0 — 2026-12-01

### Added

- Manual mode: no startup read and no timer. `agy` runs only when the chip is clicked, the panel is refreshed, or the refresh command is run.
- Clear refresh feedback: in-progress callout, disabled button, and a three-second `Updated` badge.
- Group cards, first-run empty state, and live panel updates after a refresh elsewhere.

### Removed

- The `refreshMinutes` setting and background polling.

## 0.3.0 — 2026-12-01

### Added

- Clicking the status-bar chip refreshes once and opens the Antigravity Usage panel in the right sidebar.

## 0.2.0 — 2026-11-29

### Added

- Components panel with one progress bar per quota window, reset countdowns, and a refresh button.
- One-line summary in the chip toast because toasts cannot render line breaks.

## 0.1.1 — 2026-11-29

### Fixed

- Clamp `statusBar.update` tooltips to Orca's 256-character limit.

## 0.1.0 — 2026-11-29

### Added

- Status-bar quota chip (`AG 62%`), every-window details, reset countdowns, refresh command, and `agyPath` setting.

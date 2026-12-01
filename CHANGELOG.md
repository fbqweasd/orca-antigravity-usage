# Changelog

All notable changes to this plugin. The community directory lists the newest `vX.Y.Z` tag; each tag has a GitHub release with these notes.

## Unreleased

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

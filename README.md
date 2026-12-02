# Antigravity Usage for Orca

[![Orca 1.4.280+](https://img.shields.io/badge/Orca-1.4.280%2B-6f42c1)](https://orca.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Latest tag](https://img.shields.io/github/v/tag/fbqweasd/orca-antigravity-usage?label=version)](https://github.com/fbqweasd/orca-antigravity-usage/tags)

![Antigravity Usage cover](assets/cover.png)

Antigravity quota in Orca: a status-bar chip and a sidebar panel for **Google Antigravity (`agy`)**.
Four windows — Gemini and Claude/GPT, 5-hour and weekly — with reset countdowns, history
sparklines, threshold alerts, used or remaining percentages, and a settings panel.

```
AG 62%          ← worst window at a glance (or an eight-segment bar)
```

Click the chip to refresh once and open the panel:

![Antigravity Usage panel](assets/panel-loaded.png)

- **Manual by default.** `agy` runs when you click the chip, press Refresh, or run the refresh
  command. Set `refreshMinutes` to refresh on an interval instead; nothing runs at startup.
- **Consent first.** Nothing runs at all until you accept the risk in the panel.
- **Choose the chip value.** Show the most-used window automatically, or pin one window from the
  panel.
- **History stays local.** Readings are kept in Orca's plugin storage for up to seven days.
- Not affiliated with Google or Stably/Orca. No telemetry, no analytics, no network calls of its own.

## Refresh model

By default the worker reads only when you ask. `refreshMinutes` adds an interval on top of that:
the worker runs `agy -p /usage` every N minutes while usage is on, and stops the timer as soon as
you set it back to `0`, turn usage off, or disable the plugin.

Orca's built-in meter reads the same command. As of 2026-12-01, Google's Antigravity terms permit
running the unmodified harness through supported interfaces, including the CLI in headless mode
([terms](https://antigravity.google/terms), [FAQ](https://antigravity.google/docs/faq)). This
plugin still never runs at startup and never reads Google OAuth tokens; it exists for a custom
panel, local history, and a manual-by-default mode.

## Features

- Status-bar chip for the most-used window, or a window you pin in the panel, with `percent` and
  eight-segment `bars` styles.
- **Antigravity Usage** panel: one card per model group, one progress bar per window, used
  percentage, reset countdown, 12-point sparkline and change since the previous read.
- Manual refresh by default; `refreshMinutes` refreshes on an interval you choose.
- Click the chip to refresh once and open the panel in the right sidebar.
- Explicit consent gate; turning usage off clears the reading immediately.
- Targeted errors for a missing `agy`, a signed-out CLI, rate limiting, an old `agy`, and parse
  failures.
- Optional desktop notification at 80% and 95%, once per window and reset.
- Used or remaining percentages in the chip, panel badges, progress bars, and sparklines.
- **Settings panel**: refresh interval, used/remaining mode, chip value and style, alerts, and CLI
  paths in one window.
- WSL support on Windows (`wslDistro`).
- Panel in English, Korean, Japanese, and Simplified Chinese (follows Orca's UI language).
- Zero dependencies; the worker is plain Node ESM and the panel has no build step.

## Requirements

| Requirement | Details |
| --- | --- |
| Orca | `>= 1.4.280` (desktop app; uses `statusBar.update`, panels, storage) |
| Antigravity CLI | `agy >= 1.1.11`, installed **on the machine that runs Orca**, and signed in |
| OS | Windows (native or WSL), macOS, Linux |

Before 1.1.11, `/usage` in print mode spends a billed model turn instead of answering with quota.
Check with `agy --version`.

## Install

From the community directory: [orca.dev/plugins/fbqweasd/orca-antigravity-usage](https://orca.dev/plugins/fbqweasd/orca-antigravity-usage)
— **Open in Orca**, then approve the requested access.

Or from a terminal:

```sh
orca plugin install fbqweasd/orca-antigravity-usage
```

The first run stops with `approval_required` and prints the exact command to approve. It looks
like this (the fingerprint changes with the release):

```sh
orca plugin install fbqweasd/orca-antigravity-usage --approve ap1-…
```

The plugin asks for `trusted-worker` (it runs `agy` as you), plus its own settings, its own
storage, and desktop notifications. It reads no files outside its settings and storage.

### First run

1. Click `AG —` in the status bar (or open the **Antigravity Usage** panel).
2. Read the consent screen and tick **I understand and want to read my quota**.
3. Press **Turn on usage**. The first read happens immediately.

![Consent screen](assets/consent.png)

Turn usage off at any time from the panel footer or `riskAccepted` in **Settings → Plugins**.
Turning it off clears the chip and the cached reading.

## Settings

**Settings → Plugins → Antigravity Usage**

| Setting | Default | Notes |
| --- | --- | --- |
| `agyPath` | `agy` | Command name on `PATH`, or an absolute path. Use an absolute path when Orca does not inherit the shell that can find `agy`. |
| `wslDistro` | _(empty)_ | Windows only. Runs `wsl.exe -d <distro> -- agy …` so the CLI's WSL login is used. |
| `riskAccepted` | `false` | The consent gate. While off, no `agy` command runs. |
| `refreshMinutes` | `0` | `0` = manual refresh only. Any other value refreshes every N minutes while usage is on (1–1440; 5–60 is a safe range). |
| `notifyThresholds` | `true` | Desktop notification when a read finds a window at or above 80% or 95%, once per window and reset. |
| `chipStyle` | `percent` | `percent` shows `AG 62%`; `bars` shows `▰▰▰▰▱▱▱▱`. |
| `percentMode` | `used` | `used` shows spent quota; `remaining` shows headroom (`AG 38% left`). |

The **Antigravity Usage Settings** panel exposes every option directly; the same values also appear
under Settings → Plugins. The chip value is chosen there: **Auto** shows the most-used window, or
pin one group/window. The choice is stored in the plugin's own storage so it survives restarts.

## How it works

Orca's plugin API cannot add a provider to its built-in usage popup, so this plugin contributes
its own status-bar item and a components panel. On a refresh it runs:

```sh
agy -p /usage --output-format json --print-timeout 20s
```

with `AGY_CLI_DISABLE_AUTO_UPDATE=true`, a 30-second outer timeout, and a 512 KiB output cap. On
Windows with `wslDistro` set it runs `wsl.exe -d <distro> -- agy …` instead. That command runs on
an explicit action, or every `refreshMinutes` while usage is on. It reads
`command.data.groups[].buckets[]`:

- `remaining_fraction` → used percentage (`1 - remaining_fraction`, rounded and clamped)
- `window` `5h` / `weekly` → labeled 5h / 7d
- `reset_time` → reset countdown
- buckets with `disabled: true` are unmetered and are not shown

History is appended only after a successful read, capped at seven days and 200 points, and stored
under the plugin's own storage key `history`. The panel's chip picker is stored as `chipMetric`:
`auto` follows the highest used percentage, and any other value is a bucket id. Nothing leaves the
machine.

## Errors

| Chip | Panel hint | Fix |
| --- | --- | --- |
| `AG —` | "agy was not found" | Set `agyPath` to the absolute path (`where agy`, `which agy`) or set `wslDistro`. |
| `AG —` | "agy is not signed in" | Run `agy` once in a terminal and sign in. |
| `AG —` | "Google rate-limited the read" | Wait and refresh; avoid rapid retries. |
| `AG —` | "agy is too old for /usage JSON" | Update `agy` to 1.1.11 or newer. |
| last numbers stay | "Last refresh failed" | Cached reading is shown; fix the error and refresh. |

## Compatibility

| Surface | Status |
| --- | --- |
| Orca 1.4.280–1.4.284 | Tested |
| Orca **opt-in built-in meter** (merged, not in 1.4.285) | Coexists; this plugin is an alternative, not a replacement for the official flow |
| Local Windows / Linux | Tested in CI |
| macOS | Same Node/spawn code path; no macOS CI runner on this repository’s plan yet |
| Windows + WSL | Supported via `wslDistro` |
| Remote SSH hosts (Orca `orcad`) | **Not supported** — plugins run on the local Orca host; use the official client there |
| Multiple Antigravity accounts | **Not supported** — reads the default `agy` login |

## Risks

As of 2026-12-01, Google's Antigravity terms permit running the unmodified harness through
supported interfaces, including the CLI in headless mode (`agy -p`) and a third-party UI
([terms](https://antigravity.google/terms), [FAQ](https://antigravity.google/docs/faq)). Orca
restored its built-in meter on that basis: opt-in in [#53523](https://github.com/stablyai/orca/pull/53523),
then default-on in [#54408](https://github.com/stablyai/orca/pull/54408).

Repurposing the harness as a raw model proxy, reusing OAuth credentials directly, or pooling and
reselling entitlements is still prohibited. Violations can suspend Antigravity access, with an
appeal path, and do not affect the broader Google account.

This plugin only changes how often a read happens; it does not change what `agy -p /usage` does.
`refreshMinutes` above `0` adds background calls, which is why the default is manual.

**Permissions.** `trusted-worker` means a separate Node.js process running as you. It runs `agy`
and the `orca` CLI (to open its own panel), reads and writes its own settings/storage, and shows
desktop notifications. It does not read Google credentials. Read `src/main.mjs`, `src/command.mjs`,
and `src/parse.mjs` — that is the whole worker.

**Privacy.** No telemetry. History is local plugin storage. Notifications are local. The only
network traffic is what `agy` itself sends to Google during a read you requested.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Chip is missing | Plugin disabled, item hidden, or Orca < 1.4.280 | Enable it in Settings → Plugins and check status-bar visibility |
| Consent screen returns after update | `riskAccepted` reset or approval changed | Accept again; nothing runs until then |
| Panel is blank or shows an error | Panel request failed | `orca plugin logs fbqweasd.antigravity-usage`; reload the panel from the activity bar |
| `AG —` after accepting | `agy` missing/signed out | See [Errors](#errors) |
| Panel language is wrong | Orca UI language | Change Orca's language; the panel follows `env.locale` |
| WSL read fails | Wrong distro or agy not in WSL `PATH` | `wsl -d <distro> -- agy --version`; set `agyPath` to `agy` or an absolute WSL path |
| macOS can't find `agy` | GUI apps don't inherit shell `PATH` | Set `agyPath` to the absolute path from `which agy` |

Logs: `orca plugin logs fbqweasd.antigravity-usage`.

## Development

```
orca-plugin.json      manifest (trusted-worker, panel, commands, chip, settings, capabilities)
src/main.mjs          worker: consent gate, agy spawn (local/WSL), history, alerts
src/command.mjs       pure argv builder for agy and WSL
src/parse.mjs         envelope parsing, error classification, chip text
src/panel.tsx         usage panel (consent, cards, trends, chip picker)
src/settings-panel.tsx  settings panel (display, refresh, alerts, paths)
src/i18n.mjs          en / ko / ja / zh strings
src/history.mjs       sparkline and history helpers
test/                 36 tests, no agy runs
```

```sh
node --test                              # no agy runs
orca plugin validate .                   # manifest validation
orca plugin check .                      # render the panel once
orca plugin dev watch .                  # load the folder and stream reloads
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

MIT — see [LICENSE](LICENSE).

---

## 한국어 안내

Orca에서 Google Antigravity(`agy`)의 5시간/주간 쿼터를 보여주는 플러그인입니다. 상태바 칩과
오른쪽 사이드바 패널을 제공합니다.

- **기본 수동, 선택적 자동**: 칩 클릭, 패널 새로고침, 명령을 실행할 때만 `agy`가 돕니다.
  `refreshMinutes`를 0보다 크게 지정하면 사용량이 켜져 있는 동안 그 주기마다 자동으로 읽습니다.
- **동의 게이트**: 패널에서 위험을 확인하고 켜기 전에는 아무 것도 실행하지 않습니다.
- **칩 표시값 선택**: 패널에서 자동(가장 많이 사용한 창) 또는 특정 그룹/창을 골라 표시합니다.
- **사용량/남은 양 선택**: 칩, 패널 배지, 진행 바, 스파크라인을 사용량 또는 남은 양 기준으로 표시합니다.
- **설정 창**: 새로 고침 주기, 표시 기준, 칩 스타일, 알림, CLI 경로를 한 화면에서 바꿉니다.
- **기록/알림**: 최근 7일 추세 스파크라인, 80%·95% 알림(선택).
- **WSL 지원**: Windows에서 `wslDistro`를 지정하면 WSL 안의 `agy`를 사용합니다.
- **다국어**: Orca UI 언어에 따라 영어/한국어/일본어/중국어 패널.
- 원격 SSH 호스트와 다중 계정은 지원하지 않습니다.

```sh
orca plugin install fbqweasd/orca-antigravity-usage
# approval_required와 함께 출력되는 명령을 --approve <지문> 과 함께 다시 실행
```

- `agy >= 1.1.11`이 Orca와 같은 머신(또는 지정한 WSL 배포판)에 설치·로그인되어 있어야 합니다.
- **Antigravity Usage Settings** 패널에서 `agyPath`, `wslDistro`, `riskAccepted`, `refreshMinutes`,
  `notifyThresholds`, `chipStyle`, `percentMode`와 칩 표시값을 바꿀 수 있습니다. 같은 값은
  Settings → Plugins에도 나타납니다.
- **정책**: 2026-12-01 개정된 Antigravity 약관은 수정하지 않은 CLI의 헤드리스 실행(`agy -p`)과
  서드파티 UI 래핑을 허용합니다. OAuth 자격 증명 직접 사용, 모델 프록시화, 계정 풀링은 여전히
  금지이며 위반 시 Antigravity 접근만 정지될 수 있습니다.
- Orca 기본 usage 팝업에는 넣을 수 없어, 자체 상태바 칩과 사이드바 패널로 표시합니다.

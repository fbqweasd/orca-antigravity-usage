# Antigravity Usage for Orca

[![Orca 1.4.280+](https://img.shields.io/badge/Orca-1.4.280%2B-6f42c1)](https://orca.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Latest tag](https://img.shields.io/github/v/tag/fbqweasd/orca-antigravity-usage?label=version)](https://github.com/fbqweasd/orca-antigravity-usage/tags)

![Antigravity Usage cover](assets/cover.png)

Antigravity quota in Orca: a status-bar chip and a sidebar panel for **Google Antigravity (`agy`)**.
Four windows — Gemini and Claude/GPT, 5-hour and weekly — with reset countdowns, history
sparklines, threshold alerts, and JSON export.

```
AG 62%          ← worst window at a glance (or an eight-segment bar)
```

Click the chip to refresh once and open the panel:

![Antigravity Usage panel](assets/panel-loaded.png)

- **Manual only.** Nothing runs in the background. `agy` runs when you click the chip, press
  Refresh, or run the refresh command.
- **Consent first.** Nothing runs at all until you accept the risk in the panel.
- **History stays local.** Readings are kept in Orca's plugin storage for up to seven days.
- Not affiliated with Google or Stably/Orca. No telemetry, no analytics, no network calls of its own.

## Why manual mode

Google's Antigravity team says third-party apps must integrate through ACP, and that even
read-only `agy -p /usage` calls from another app are **not supported** on consumer plans. Orca
removed its built-in meter for that reason ([PR #50137](https://github.com/stablyai/orca/pull/50137)).
A later Orca change re-adds an **opt-in** meter ([PR #53523](https://github.com/stablyai/orca/pull/53523));
when your Orca version ships it, that built-in is the official path. This plugin stays useful if
you want manual-only reads, a custom panel, local history, or a meter before that release.

This plugin never polls, never runs at startup, and never reads Google OAuth tokens.

> [!WARNING]
> Reading quota this way is still a third-party wrapper of `agy -p`. Google staff confirmed that
> wrapping `agy -p` — even for read-only `/usage` — is not supported under consumer plans, and the
> terms say third-party access may suspend the Antigravity and/or Gemini CLI account. Use it only
> if you accept that risk. See [Risks](#risks).

## Features

- Status-bar chip for the most constrained window, with `percent` and eight-segment `bars` styles.
- **Antigravity Usage** panel: one card per model group, one progress bar per window, used
  percentage, reset countdown, 12-point sparkline and change since the previous read.
- Click the chip to refresh once and open the panel in the right sidebar.
- Explicit consent gate; turning usage off clears the reading immediately.
- Targeted errors for a missing `agy`, a signed-out CLI, rate limiting, an old `agy`, and parse
  failures.
- Optional desktop notification at 80% and 95%, once per window and reset.
- Export the current snapshot and history as JSON.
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
| `notifyThresholds` | `true` | Desktop notification when a read finds a window at or above 80% or 95%, once per window and reset. |
| `chipStyle` | `percent` | `percent` shows `AG 62%`; `bars` shows `▰▰▰▰▱▱▱▱`. |

There is no interval setting: every read is an explicit action.

## How it works

Orca's plugin API cannot add a provider to its built-in usage popup, so this plugin contributes
its own status-bar item and a components panel. On a refresh it runs:

```sh
agy -p /usage --output-format json --print-timeout 20s
```

with `AGY_CLI_DISABLE_AUTO_UPDATE=true`, a 30-second outer timeout, and a 512 KiB output cap. On
Windows with `wslDistro` set it runs `wsl.exe -d <distro> -- agy …` instead. It reads
`command.data.groups[].buckets[]`:

- `remaining_fraction` → used percentage (`1 - remaining_fraction`, rounded and clamped)
- `window` `5h` / `weekly` → labeled 5h / 7d
- `reset_time` → reset countdown
- buckets with `disabled: true` are unmetered and are not shown

History is appended only after a successful read, capped at seven days and 200 points, and stored
under the plugin's own storage key `history`. Nothing leaves the machine.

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

Orca removed its built-in meter with this explanation ([PR #50137](https://github.com/stablyai/orca/pull/50137)):

> Google's Antigravity team has said outside clients are supported only through ACP, and there
> are reports that running `agy -p` headlessly or reading quota outside ACP can get accounts
> flagged. … I also considered keeping the meter off by default behind a toggle, but it would
> still give users a switch that risks their account.

Google staff confirmed the read-only case directly on the AI Developers Forum:

> "even for read-only commands like `/usage` or `/credits`, wrapping `agy -p` inside a third-party
> application is not supported under consumer plans" … "At this time, there is no native ACP
> method or public API to expose consumer quota or credits"
> — [forum reply, 2026-11-23](https://discuss.ai.google.dev/t/tos-clarification-read-only-agy-p-usage-credits-from-acp-clients-or-native-quota-surface/203283)

The [FAQ](https://antigravity.google/docs/faq#can-i-use-antigravity-cli-headless-mode-in-third-party-coding-agents-or-automate-account-switching)
and [terms](https://antigravity.google/terms) call third-party access a breach that may suspend
the Antigravity and/or Gemini CLI account. There are reported suspensions for agents calling the
CLI ([example](https://discuss.ai.google.dev/t/account-suspended-again-multi-agent-setup-calling-antigravity-cli/197297)).
The only compliant programmatic source today is ACP, which reports tokens, not plan quota
([#1045](https://github.com/google-antigravity/antigravity-cli/issues/1045)).

Manual mode removes background traffic, but does not make the call itself supported. If that
risk is unacceptable, use `agy /usage` interactively in the official client and skip this plugin.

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
| Export fails | Save dialog cancelled or disk error | Retry; the raw error appears in the panel |

Logs: `orca plugin logs fbqweasd.antigravity-usage`.

## Development

```
orca-plugin.json      manifest (trusted-worker, panel, commands, chip, settings, capabilities)
src/main.mjs          worker: consent gate, agy spawn (local/WSL), history, alerts
src/command.mjs       pure argv builder for agy and WSL
src/parse.mjs         envelope parsing, error classification, chip text
src/panel.tsx         components panel (consent, cards, trends, export)
src/i18n.mjs          en / ko / ja / zh strings
src/history.mjs       sparkline and history helpers
test/                 30 tests, no agy runs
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

- **수동 모드**: 백그라운드 실행 없음. 칩 클릭, 패널 새로고침, 명령을 실행할 때만 `agy`가 한 번 돕니다.
- **동의 게이트**: 패널에서 위험을 확인하고 켜기 전에는 아무 것도 실행하지 않습니다.
- **기록/알림/내보내기**: 최근 7일 추세 스파크라인, 80%·95% 알림(선택), JSON 내보내기.
- **WSL 지원**: Windows에서 `wslDistro`를 지정하면 WSL 안의 `agy`를 사용합니다.
- **다국어**: Orca UI 언어에 따라 영어/한국어/일본어/중국어 패널.
- 원격 SSH 호스트와 다중 계정은 지원하지 않습니다.

```sh
orca plugin install fbqweasd/orca-antigravity-usage
# approval_required와 함께 출력되는 명령을 --approve <지문> 과 함께 다시 실행
```

- `agy >= 1.1.11`이 Orca와 같은 머신(또는 지정한 WSL 배포판)에 설치·로그인되어 있어야 합니다.
- 설정(Settings → Plugins)에서 `agyPath`, `wslDistro`, `riskAccepted`, `notifyThresholds`,
  `chipStyle`을 바꿀 수 있습니다.
- **위험**: Google은 ACP 외 연동을 지원하지 않으며, 제3자 앱에서 `agy -p /usage`를 감싸는 것은
  consumer 플랜에서 미지원입니다. 계정 정지 사례가 보고되어 있습니다. 수동 모드라도 호출 자체가
  지원되는 것은 아니므로, 위험을 감수할 때만 켜세요.
- Orca 기본 usage 팝업에는 넣을 수 없어, 자체 상태바 칩과 사이드바 패널로 표시합니다.

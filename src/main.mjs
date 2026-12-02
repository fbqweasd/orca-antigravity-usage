import { spawn } from 'node:child_process'
import { buildAgyCommand } from './command.mjs'
import {
  classifyError,
  clampTooltip,
  describeSummary,
  parseErrorStdout,
  parseUsageStdout,
  statusText,
  statusTone
} from './parse.mjs'

// Manual by default: agy runs when the person asks (chip click, panel refresh, command).
// Setting refreshMinutes above 0 adds a timer on top of that; there is still no startup read.
// Same command as Orca's built-in fetcher: print-mode /usage, JSON envelope, no auto-update.
const USAGE_ARGS = ['-p', '/usage', '--output-format', 'json', '--print-timeout', '20s']
const RUN_TIMEOUT_MS = 30_000
const MAX_OUTPUT_BYTES = 512 * 1024
const ITEM_ID = 'quota'
const PANEL_ID = 'quota'
const SETTINGS_PANEL_ID = 'settings'

const CONSENT_MESSAGE = 'Antigravity usage is off until you accept the risk'
const HISTORY_KEY = 'history'
const NOTIFIED_KEY = 'notified'
const CHIP_METRIC_KEY = 'chipMetric'
const MAX_REFRESH_MINUTES = 24 * 60
const HISTORY_DAYS = 7
const MAX_HISTORY_POINTS = 200
const MAX_NOTIFIED_KEYS = 200

let orcaRef = null
let inflight = null
let lastReading = null
let lastError = null
let lastErrorKind = null
let lastUpdatedAt = 0
let consented = false
let chipStyle = 'percent'
let chipMetric = 'auto'
let chipMetricLoaded = false
let percentMode = 'used'
let refreshMinutes = 0
let timerMinutes = 0
let refreshTimer = null
let history = []
let historyLoaded = false
let notified = {}
let notifiedLoaded = false
let runUsage = runAgy

export default async function activate(orca, options = {}) {
  orcaRef = orca
  inflight = null
  lastReading = null
  lastError = null
  lastErrorKind = null
  lastUpdatedAt = 0
  consented = false
  chipStyle = 'percent'
  chipMetric = 'auto'
  chipMetricLoaded = false
  percentMode = 'used'
  refreshMinutes = 0
  stopRefreshTimer()
  history = []
  historyLoaded = false
  notified = {}
  notifiedLoaded = false

  const openPanel = options.openPanel ?? openUsagePanel
  runUsage = options.runAgy ?? runAgy

  await ensureChipMetric()
  const settings = await readSettings()
  applyConsent(settings)

  orca.commands.register('antigravityUsage.refresh', async () => {
    await refresh()
    if (lastErrorKind === 'consent') return lastError
    return lastError
      ? `Antigravity usage failed: ${lastError}`
      : `Antigravity usage refreshed at ${new Date(lastUpdatedAt).toLocaleTimeString()}`
  })

  orca.commands.register('antigravityUsage.details', async () => {
    await refresh()
    openPanel(PANEL_ID)
    if (!consented) return lastError ?? CONSENT_MESSAGE
    const summary = describeSummary(lastReading, lastUpdatedAt, percentMode)
    return lastReading && lastError
      ? `${summary} · last refresh failed: ${lastError}`
      : lastReading
        ? summary
        : `Antigravity usage unavailable: ${lastError ?? 'no reading yet'}`
  })

  orca.commands.register('antigravityUsage.settings', async () => {
    openPanel(SETTINGS_PANEL_ID)
  })

  // Open the "Antigravity Usage" panel for the four bars; the toast has one line only.
  orca.panels.handle('usage.snapshot', async (input) => {
    if (input && input.refresh === true) {
      await refresh()
    } else {
      applyConsent(await readSettings())
    }
    return snapshot()
  })

  // The panel picks which window the chip shows; the id list is only known after a read.
  orca.panels.handle('usage.setChipMetric', async (input) => {
    const value = typeof input?.value === 'string' ? input.value.trim().slice(0, 128) : ''
    chipMetric = value && value !== 'auto' ? value : 'auto'
    await saveChipMetric()
    await updateStatusBar()
    return snapshot()
  })

  orca.panels.handle('usage.openSettings', async () => {
    openPanel(SETTINGS_PANEL_ID)
    return { ok: true }
  })

  // Consent and chip style apply as soon as they change in Settings, without a click.
  orca.settings.onDidChange(async () => {
    try {
      applyConsent(await readSettings())
      await updateStatusBar()
      try {
        await orcaRef.panels.post('usage.changed', await snapshot())
      } catch (error) {
        orcaRef.log(`panels.post failed: ${messageOf(error)}`)
      }
    } catch (error) {
      orcaRef.log(`settings change failed: ${messageOf(error)}`)
    }
  })

  // No timer and no startup read: the first agy run is the person's first refresh.
  await updateStatusBar()
}

async function readSettings() {
  const values = await orcaRef.settings.get()
  const agyPath = typeof values.agyPath === 'string' ? values.agyPath.trim() : ''
  const wslDistro = typeof values.wslDistro === 'string' ? values.wslDistro.trim() : ''
  const minutes = Number(values.refreshMinutes)
  return {
    agyPath: agyPath || 'agy',
    wslDistro,
    riskAccepted: values.riskAccepted === true,
    notifyThresholds: values.notifyThresholds !== false,
    chipStyle: values.chipStyle === 'bars' ? 'bars' : 'percent',
    percentMode: values.percentMode === 'remaining' ? 'remaining' : 'used',
    refreshMinutes:
      Number.isFinite(minutes) && minutes > 0
        ? Math.min(MAX_REFRESH_MINUTES, Math.max(1, minutes))
        : 0
  }
}

/** Consent is checked before every agy run; without it nothing is read or kept. */
function applyConsent(settings) {
  consented = settings.riskAccepted
  chipStyle = settings.chipStyle
  percentMode = settings.percentMode
  refreshMinutes = settings.refreshMinutes
  scheduleRefresh()
  if (consented) {
    if (lastErrorKind === 'consent') {
      lastError = null
      lastErrorKind = null
    }
    return
  }
  lastReading = null
  lastError = CONSENT_MESSAGE
  lastErrorKind = 'consent'
  lastUpdatedAt = 0
}

/** One timer for the active interval; consent off, 0 minutes, or a new interval clears it. */
function scheduleRefresh() {
  const next = consented ? refreshMinutes : 0
  if (next === timerMinutes && (next === 0 || refreshTimer)) return
  stopRefreshTimer()
  timerMinutes = next
  if (next === 0) return
  refreshTimer = setInterval(() => {
    void refresh()
  }, next * 60_000)
  refreshTimer.unref?.()
}

function stopRefreshTimer() {
  if (refreshTimer) clearInterval(refreshTimer)
  refreshTimer = null
  timerMinutes = 0
}

async function refresh() {
  if (inflight) return inflight
  const run = (async () => {
    const settings = await readSettings()
    applyConsent(settings)

    if (consented) {
      const result = await runUsage(settings)
      if (result.ok) {
        lastReading = result.reading
        lastError = null
        lastErrorKind = null
        lastUpdatedAt = Date.now()
        await recordHistory(lastUpdatedAt)
        if (settings.notifyThresholds) await notifyThresholds(result.reading)
      } else {
        lastError = result.error
        lastErrorKind = classifyError(result.error)
        lastUpdatedAt = Date.now()
      }
    }

    await updateStatusBar()
    try {
      await orcaRef.panels.post('usage.changed', await snapshot())
    } catch (error) {
      orcaRef.log(`panels.post failed: ${messageOf(error)}`)
    }
  })()
  inflight = run
  try {
    await run
  } finally {
    inflight = null
  }
}

function runAgy(settings) {
  const { command, args } = buildAgyCommand({
    agyPath: settings.agyPath,
    wslDistro: settings.wslDistro,
    platform: process.platform,
    usageArgs: USAGE_ARGS
  })
  return new Promise((resolve) => {
    let child
    try {
      child = spawn(command, args, {
        env: { ...process.env, AGY_CLI_DISABLE_AUTO_UPDATE: 'true' },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      })
    } catch (error) {
      resolve({ ok: false, error: `could not start agy: ${messageOf(error)}` })
      return
    }

    let settled = false
    let timer = null
    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(result)
    }

    let stdout = ''
    let stderr = ''
    let bytes = 0
    timer = setTimeout(() => {
      child.kill()
      finish({ ok: false, error: `agy did not answer within ${RUN_TIMEOUT_MS / 1000}s` })
    }, RUN_TIMEOUT_MS)

    child.on('error', (error) => finish({ ok: false, error: `could not start agy: ${error.message}` }))
    child.stdout.on('data', (chunk) => {
      bytes += chunk.length
      if (bytes <= MAX_OUTPUT_BYTES) stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk) => {
      bytes += chunk.length
      if (stderr.length < 8192) stderr += chunk.toString('utf8')
    })
    child.on('close', (code) => {
      const reading = parseUsageStdout(stdout)
      if (reading) {
        finish({ ok: true, reading })
        return
      }
      const envelopeError = parseErrorStdout(stdout)
      const detail = (envelopeError ?? stderr ?? '').trim() || stdout.trim()
      const lastLines = detail.split('\n').slice(-3).join(' ').slice(0, 500)
      finish({ ok: false, error: lastLines || `agy exited with code ${code}` })
    })
  })
}

async function snapshot() {
  await ensureHistory()
  return {
    consented,
    reading: lastReading,
    updatedAt: lastUpdatedAt,
    error: lastError,
    errorKind: lastErrorKind,
    history,
    chipStyle,
    chipMetric,
    percentMode,
    refreshMinutes
  }
}

async function updateStatusBar() {
  const text = lastReading
    ? statusText(lastReading, chipStyle, chipMetric, percentMode)
    : 'AG —'
  const tone = lastReading
    ? statusTone(lastReading, chipMetric)
    : lastErrorKind === 'consent'
      ? 'neutral'
      : lastError
        ? 'warning'
        : 'neutral'
  const updated = lastUpdatedAt ? new Date(lastUpdatedAt).toLocaleTimeString() : ''
  const tooltip = clampTooltip(
    lastReading
      ? `${describeSummary(lastReading, lastUpdatedAt, percentMode)}${lastError ? ` · last refresh failed: ${lastError}` : ''} · click to refresh, or open the Antigravity Usage panel`
      : lastError
        ? `Antigravity usage: ${lastError} · click to retry`
        : 'Antigravity usage: not read yet · click to refresh'
  )
  try {
    await orcaRef.host.call('statusBar.update', { id: ITEM_ID, text, tone, tooltip })
  } catch (error) {
    orcaRef.log(`statusBar.update failed: ${messageOf(error)}${updated ? ` (${updated})` : ''}`)
  }
}

/** The chip bucket is picked in the panel, so it lives in storage instead of Settings. */
async function ensureChipMetric() {
  if (chipMetricLoaded) return
  chipMetricLoaded = true
  try {
    const stored = await orcaRef.storage.get(CHIP_METRIC_KEY)
    if (typeof stored === 'string' && stored.length > 0) chipMetric = stored
  } catch (error) {
    orcaRef.log(`could not read ${CHIP_METRIC_KEY}: ${messageOf(error)}`)
  }
}

async function saveChipMetric() {
  try {
    await orcaRef.storage.set(CHIP_METRIC_KEY, chipMetric)
  } catch (error) {
    orcaRef.log(`could not save ${CHIP_METRIC_KEY}: ${messageOf(error)}`)
  }
}

/** The history list is read once per worker run; later refreshes only append. */
async function ensureHistory() {
  if (historyLoaded) return
  historyLoaded = true
  try {
    const stored = await orcaRef.storage.get(HISTORY_KEY)
    if (Array.isArray(stored)) {
      history = stored.filter(
        (point) => point && typeof point.at === 'number' && Array.isArray(point.buckets)
      )
    }
  } catch (error) {
    orcaRef.log(`could not read ${HISTORY_KEY}: ${messageOf(error)}`)
  }
}

async function recordHistory(at) {
  await ensureHistory()
  history.push({
    at,
    buckets: (lastReading?.buckets ?? []).map((bucket) => ({
      id: bucket.id,
      usedPercent: bucket.usedPercent
    }))
  })
  const cutoff = Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000
  history = history.filter((point) => point.at >= cutoff)
  if (history.length > MAX_HISTORY_POINTS) history = history.slice(-MAX_HISTORY_POINTS)
  try {
    await orcaRef.storage.set(HISTORY_KEY, history)
  } catch (error) {
    orcaRef.log(`could not save ${HISTORY_KEY}: ${messageOf(error)}`)
  }
}

/** 95% and 80% crossings, once per bucket and reset window. */
function thresholdFor(usedPercent) {
  if (usedPercent >= 95) return 95
  if (usedPercent >= 80) return 80
  return 0
}

async function notifyThresholds(reading) {
  await ensureNotified()
  let changed = false
  for (const bucket of reading?.buckets ?? []) {
    const threshold = thresholdFor(bucket.usedPercent)
    if (threshold === 0) continue
    const key = `${bucket.id}@${bucket.resetsAt ?? 0}:${threshold}`
    if (notified[key]) continue
    try {
      await orcaRef.host.call('notifications.show', {
        title: `Antigravity quota ${threshold}% used`,
        body: `${bucket.group} · ${bucket.windowName ?? bucket.name}`
      })
      notified[key] = true
      changed = true
    } catch (error) {
      orcaRef.log(`notifications.show failed: ${messageOf(error)}`)
    }
  }
  if (changed) await saveNotified()
}

async function ensureNotified() {
  if (notifiedLoaded) return
  notifiedLoaded = true
  try {
    const stored = await orcaRef.storage.get(NOTIFIED_KEY)
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) notified = { ...stored }
  } catch (error) {
    orcaRef.log(`could not read ${NOTIFIED_KEY}: ${messageOf(error)}`)
  }
}

async function saveNotified() {
  const keys = Object.keys(notified)
  if (keys.length > MAX_NOTIFIED_KEYS) {
    for (const key of keys.slice(0, keys.length - MAX_NOTIFIED_KEYS)) delete notified[key]
  }
  try {
    await orcaRef.storage.set(NOTIFIED_KEY, notified)
  } catch (error) {
    orcaRef.log(`could not save ${NOTIFIED_KEY}: ${messageOf(error)}`)
  }
}

/** Installed path ends in plugins/<publisher>.<id>/<contentHash>/src/main.mjs. */
function installedPluginKey() {
  for (const segment of import.meta.url.split('/')) {
    if (/^[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*$/.test(segment)) return segment
  }
  return 'local.antigravity-usage'
}

/**
 * Orca has no host method that opens a panel, so ask the CLI; it shows the panel in the
 * right sidebar without taking focus. Synchronous so the click's summary stays the toast.
 */
function openUsagePanel(panelId = PANEL_ID) {
  const cli = process.env.ORCA_CLI_COMMAND || 'orca'
  try {
    const child = spawn(cli, ['plugin', 'open', installedPluginKey(), '--panel', panelId], {
      windowsHide: true,
      stdio: 'ignore',
      detached: true
    })
    child.on('error', (error) => orcaRef.log(`plugin open failed: ${messageOf(error)}`))
    child.unref()
  } catch (error) {
    orcaRef.log(`plugin open failed: ${messageOf(error)}`)
  }
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

/** Orca calls this on reload, disable or quit; a live interval must not outlive the worker. */
export async function deactivate() {
  stopRefreshTimer()
  orcaRef = null
}

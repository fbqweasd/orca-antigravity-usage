// Parses the JSON envelope agy prints for `-p /usage --output-format json`.
// Shape (agy 1.5.x):
//   { status: "SUCCESS", command: { name: "usage", data: { description?, groups: [
//       { name: "Gemini", buckets: [{ id, name, window: "5h"|"weekly"|..., remaining_fraction, reset_time, disabled }] }
//   ] } } }
// Mirrors Orca 1.4.279's antigravity-usage-response.ts parser.

const SESSION_WINDOW_MINUTES = 300
const WEEKLY_WINDOW_MINUTES = 10_080

function isRecord(value) {
  return typeof value === 'object' && value !== null
}

function readString(value) {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function windowMinutesFor(window) {
  if (window === 'weekly') return WEEKLY_WINDOW_MINUTES
  if (window === '5h') return SESSION_WINDOW_MINUTES
  return 0
}

function parseResetsAt(value) {
  const text = readString(value)
  if (!text) return null
  const parsed = new Date(text).getTime()
  return Number.isFinite(parsed) ? parsed : null
}

/** Buckets where the quota is disabled are unmetered, so they are not shown. */
export function parseUsageEnvelope(value) {
  if (!isRecord(value) || readString(value.status) !== 'SUCCESS') return null
  const command = value.command
  if (!isRecord(command) || readString(command.name) !== 'usage') return null
  const data = command.data
  if (!isRecord(data) || !Array.isArray(data.groups)) return null

  const buckets = []
  for (const group of data.groups) {
    if (!isRecord(group)) continue
    const groupName = readString(group.name)
    const rawBuckets = Array.isArray(group.buckets) ? group.buckets : []
    if (!groupName) continue
    const enabled = rawBuckets.filter((bucket) => isRecord(bucket) && bucket.disabled !== true)
    for (const raw of enabled) {
      const id = readString(raw.id)
      const fraction = raw.remaining_fraction
      if (!id || typeof fraction !== 'number' || !Number.isFinite(fraction)) continue
      const windowName = readString(raw.name)
      buckets.push({
        id,
        group: groupName,
        name: enabled.length > 1 && windowName ? `${groupName} · ${windowName}` : groupName,
        ...(windowName ? { windowName } : {}),
        windowMinutes: windowMinutesFor(readString(raw.window)),
        usedPercent: Math.min(100, Math.max(0, Math.round((1 - fraction) * 100))),
        resetsAt: parseResetsAt(raw.reset_time)
      })
    }
  }
  if (data.groups.length > 0 && buckets.length === 0) return null

  return { buckets, description: readString(data.description) }
}

/** agy may log noise around the JSON envelope; scan one line at a time. */
export function parseUsageStdout(stdout) {
  for (const line of stdout.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try {
      const parsed = parseUsageEnvelope(JSON.parse(trimmed))
      if (parsed !== null) return parsed
    } catch {
      // Not the envelope line.
    }
  }
  return null
}

/** agy's own error text from `{"status":"ERROR","error":...}`. */
export function parseErrorStdout(stdout) {
  for (const line of stdout.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{')) continue
    try {
      const value = JSON.parse(trimmed)
      if (isRecord(value) && readString(value.status) === 'ERROR') return readString(value.error)
    } catch {
      // Not an envelope.
    }
  }
  return null
}

/** The bucket closest to its limit, i.e. the headroom that matters most. */
export function worstBucket(reading) {
  let worst = null
  for (const bucket of reading?.buckets ?? []) {
    if (!worst || bucket.usedPercent > worst.usedPercent) worst = bucket
  }
  return worst
}

/**
 * The bucket the chip shows: the one the person pinned by id, or the worst window when the
 * pinned bucket is absent (a group renamed or temporarily unmetered).
 */
export function bucketForMetric(reading, chipMetric = 'auto') {
  if (chipMetric && chipMetric !== 'auto') {
    for (const bucket of reading?.buckets ?? []) {
      if (bucket.id === chipMetric) return bucket
    }
  }
  return worstBucket(reading)
}

function windowLabel(bucket) {
  if (bucket.windowMinutes === SESSION_WINDOW_MINUTES) return '5h'
  if (bucket.windowMinutes === WEEKLY_WINDOW_MINUTES) return '7d'
  return bucket.windowName ?? ''
}

/**
 * One line for the status bar tooltip and the command toast, which renders no line breaks:
 * "Gemini 5h: 69% · Gemini 7d: 2% · … · updated 11:52:10". `remaining` swaps each number
 * for the headroom left and marks it.
 */
export function describeSummary(reading, updatedAt, percentMode = 'used') {
  if (!reading || reading.buckets.length === 0) return 'Antigravity usage unavailable'
  const remaining = percentMode === 'remaining'
  const parts = reading.buckets.map((bucket) => {
    const label = windowLabel(bucket)
    const group = bucket.group.replace(/\s+models?$/i, '')
    const value = remaining ? 100 - bucket.usedPercent : bucket.usedPercent
    return `${group}${label ? ` ${label}` : ''}: ${value}%${remaining ? ' left' : ''}`
  })
  if (updatedAt) parts.push(`updated ${new Date(updatedAt).toLocaleTimeString()}`)
  return parts.join(' · ')
}

/** The number the UI shows for a bucket: used percent, or the remaining headroom. */
export function displayPercent(bucket, percentMode = 'used') {
  return percentMode === 'remaining' ? 100 - bucket.usedPercent : bucket.usedPercent
}

const BAR_SEGMENTS = 8
const BAR_FILLED = '▰'
const BAR_EMPTY = '▱'

/**
 * Status bar text: one window only, so the chip stays short. `chipMetric` pins a bucket id;
 * `auto` picks the worst window. `percentMode` shows used percent or headroom left.
 * `percent` shows `AG 62%` (`AG 38% left` in remaining mode); `bars` fills to the same number.
 */
export function statusText(reading, chipStyle = 'percent', chipMetric = 'auto', percentMode = 'used') {
  const bucket = bucketForMetric(reading, chipMetric)
  if (!bucket) return 'AG ...'
  const remaining = percentMode === 'remaining'
  const percent = remaining ? 100 - bucket.usedPercent : bucket.usedPercent
  if (chipStyle === 'bars') {
    const filled = Math.min(BAR_SEGMENTS, Math.max(0, Math.round((percent / 100) * BAR_SEGMENTS)))
    return `${BAR_FILLED.repeat(filled)}${BAR_EMPTY.repeat(BAR_SEGMENTS - filled)}`
  }
  return `AG ${percent}%${remaining ? ' left' : ''}`
}

const ERROR_PATTERNS = [
  ['missing', /could not start agy|ENOENT|not recognized|no such file/i],
  ['signed-out', /not signed in|signed out|sign in|login|unauthenticated|auth/i],
  ['rate-limit', /\b429\b|rate limit|quota|exhausted|resource_exhausted/i],
  ['old-version', /unsupported|unknown (command|flag)|older|update agy/i]
]

/**
 * Which kind of failure agy reported, so the panel can offer the right next step:
 * install agy, sign in, wait for the window to reset, or update agy.
 */
export function classifyError(message) {
  const text = typeof message === 'string' ? message : ''
  for (const [kind, pattern] of ERROR_PATTERNS) {
    if (pattern.test(text)) return kind
  }
  return 'failed'
}

export function statusTone(reading, chipMetric = 'auto') {
  const bucket = bucketForMetric(reading, chipMetric)
  if (!bucket) return 'neutral'
  if (bucket.usedPercent >= 95) return 'danger'
  if (bucket.usedPercent >= 80) return 'warning'
  return 'neutral'
}

/** Orca's statusBar.update rejects tooltips longer than this. */
export const MAX_TOOLTIP_LENGTH = 256

/** Hover text must fit Orca's limit; cut at a line boundary and mark the cut. */
export function clampTooltip(text) {
  if (text.length <= MAX_TOOLTIP_LENGTH) return text
  const cut = text.slice(0, MAX_TOOLTIP_LENGTH - 1)
  const lastNewline = cut.lastIndexOf('\n')
  const body = lastNewline > MAX_TOOLTIP_LENGTH / 2 ? cut.slice(0, lastNewline) : cut
  return `${body.trimEnd()}…`
}


// One panel: quota cards, plus settings shown inline behind the gear. No consent screen.
import {
  atom,
  Badge,
  Button,
  Callout,
  Card,
  Collapsible,
  EmptyState,
  env,
  Heading,
  IconButton,
  Input,
  plugin,
  Progress,
  RadioGroup,
  read,
  RelativeTime,
  Row,
  Select,
  set,
  settings,
  Spinner,
  Stack,
  Switch,
  Text,
  type PanelContext
} from 'orca'
import { bucketHistory, deltaOf, sparkline } from './history.mjs'
import { displayPercent } from './parse.mjs'
import { t } from './i18n.mjs'

type Bucket = {
  id: string
  group: string
  name: string
  windowName?: string
  usedPercent: number
  resetsAt: number | null
}

type HistoryPoint = {
  at: number
  buckets: { id: string; usedPercent: number }[]
}

type ErrorKind = 'missing' | 'signed-out' | 'rate-limit' | 'old-version' | 'failed'

type Snapshot = {
  reading: { buckets: Bucket[] } | null
  updatedAt: number
  error: string | null
  errorKind: ErrorKind | null
  history: HistoryPoint[]
  chipStyle: 'percent' | 'bars'
  chipMetric: string
  percentMode: 'used' | 'remaining'
  refreshMinutes: number
}

type Values = {
  agyPath: string
  wslDistro: string
  notifyThresholds: boolean
  refreshMinutes: number
  chipStyle: 'percent' | 'bars'
  percentMode: 'used' | 'remaining'
}

const EMPTY: Snapshot = {
  reading: null,
  updatedAt: 0,
  error: null,
  errorKind: null,
  history: [],
  chipStyle: 'percent',
  chipMetric: 'auto',
  percentMode: 'used',
  refreshMinutes: 0
}

const DEFAULT_VALUES: Values = {
  agyPath: 'agy',
  wslDistro: '',
  notifyThresholds: true,
  refreshMinutes: 0,
  chipStyle: 'percent',
  percentMode: 'used'
}

const REFRESH_PRESETS = [0, 1, 5, 10, 15, 30, 60, 120, 240, 480, 1440]

const ERROR_KEYS: Record<ErrorKind, string> = {
  missing: 'errorMissing',
  'signed-out': 'errorSignedOut',
  'rate-limit': 'errorRateLimit',
  'old-version': 'errorOldVersion',
  failed: 'errorFailed'
}

const snapshot = atom<Snapshot>(EMPTY)
const values = atom<Values>(DEFAULT_VALUES)
const busy = atom(false)
const showUpdated = atom(false)
const showSettings = atom(false)
const saved = atom(false)
const saveError = atom<string | null>(null)
const agyPathDraft = atom('agy')
const wslDraft = atom('')
let updatedTimer: number | undefined
let savedTimer: number | undefined

function asSnapshot(value: unknown): Snapshot {
  const data = (value ?? {}) as Partial<Snapshot>
  return {
    reading: data.reading ?? null,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    error: typeof data.error === 'string' ? data.error : null,
    errorKind: data.errorKind ?? null,
    history: Array.isArray(data.history) ? data.history : [],
    chipStyle: data.chipStyle === 'bars' ? 'bars' : 'percent',
    chipMetric: typeof data.chipMetric === 'string' && data.chipMetric ? data.chipMetric : 'auto',
    percentMode: data.percentMode === 'remaining' ? 'remaining' : 'used',
    refreshMinutes:
      typeof data.refreshMinutes === 'number' && data.refreshMinutes > 0
        ? data.refreshMinutes
        : 0,
    chipStyle: data.chipStyle === 'bars' ? 'bars' : 'percent',
    percentMode: data.percentMode === 'remaining' ? 'remaining' : 'used'
  }
}

function asValues(value: unknown): Values {
  const data = (value ?? {}) as Partial<Values>
  return {
    agyPath: typeof data.agyPath === 'string' ? data.agyPath : DEFAULT_VALUES.agyPath,
    wslDistro: typeof data.wslDistro === 'string' ? data.wslDistro : DEFAULT_VALUES.wslDistro,
    notifyThresholds: data.notifyThresholds !== false,
    refreshMinutes:
      typeof data.refreshMinutes === 'number' && data.refreshMinutes > 0
        ? data.refreshMinutes
        : 0
  }
}

function flashSaved(): void {
  set(saved, true)
  clearTimeout(savedTimer)
  savedTimer = setTimeout(() => set(saved, false), 2000)
}

function showUpdatedBadge(): void {
  set(showUpdated, true)
  clearTimeout(updatedTimer)
  updatedTimer = setTimeout(() => set(showUpdated, false), 3000)
}

async function load(refresh = false): Promise<void> {
  set(busy, true)
  try {
    const next = asSnapshot(await plugin.request('usage.snapshot', { refresh }))
    set(snapshot, next)
    if (refresh && !next.error) showUpdatedBadge()
  } catch (error) {
    set(snapshot, {
      ...read(snapshot),
      error: error instanceof Error ? error.message : String(error),
      errorKind: 'failed'
    })
  } finally {
    set(busy, false)
  }
}

async function loadValues(): Promise<void> {
  try {
    const next = asValues(await settings.get())
    set(values, next)
    set(agyPathDraft, next.agyPath)
    set(wslDraft, next.wslDistro)
  } catch (error) {
    set(saveError, error instanceof Error ? error.message : String(error))
  }
}

async function saveSetting<K extends keyof Values>(key: K, value: Values[K]): Promise<void> {
  set(values, { ...read(values), [key]: value })
  set(saveError, null)
  try {
    await settings.set(key, value)
    flashSaved()
  } catch (error) {
    set(saveError, error instanceof Error ? error.message : String(error))
  }
}

async function savePaths(): Promise<void> {
  await saveSetting('agyPath', read(agyPathDraft).trim() || 'agy')
  await saveSetting('wslDistro', read(wslDraft).trim())
}

async function saveChipMetric(value: string): Promise<void> {
  set(snapshot, { ...read(snapshot), chipMetric: value })
  try {
    set(snapshot, asSnapshot(await plugin.request('usage.setChipMetric', { value })))
    flashSaved()
  } catch (error) {
    set(saveError, error instanceof Error ? error.message : String(error))
  }
}

/** Load once and follow refreshes and settings changes the worker announces. */
export function setup(ctx: PanelContext): void {
  void load()
  void loadValues()
  ctx.subscriptions.push(
    plugin.on('usage.changed', (payload) => {
      set(snapshot, asSnapshot(payload))
      void loadValues()
    })
  )
}

function toneFor(usedPercent: number): 'neutral' | 'success' | 'warning' | 'danger' {
  if (usedPercent >= 95) return 'danger'
  if (usedPercent >= 80) return 'warning'
  if (usedPercent === 0) return 'success'
  return 'neutral'
}

function groupsOf(buckets: readonly Bucket[]): { name: string; buckets: Bucket[] }[] {
  const groups: { name: string; buckets: Bucket[] }[] = []
  for (const bucket of buckets) {
    const existing = groups.find((group) => group.name === bucket.group)
    if (existing) existing.buckets.push(bucket)
    else groups.push({ name: bucket.group, buckets: [bucket] })
  }
  return groups
}

function formatDelta(delta: number): string {
  const rounded = Math.round(delta)
  if (rounded === 0) return '0%'
  return `${rounded > 0 ? '+' : ''}${rounded}%`
}

function trendDays(history: readonly HistoryPoint[], id: string): number {
  const times: number[] = []
  for (const point of history) {
    if (point.buckets.some((bucket) => bucket.id === id)) times.push(point.at)
  }
  const recent = times.slice(-12)
  if (recent.length < 2) return 1
  const span = Math.abs(recent[recent.length - 1] - recent[0])
  return Math.max(1, Math.round(span / 86_400_000))
}

function refreshOptions(current: number): { value: string; label: string }[] {
  const minutes = REFRESH_PRESETS.includes(current)
    ? REFRESH_PRESETS
    : [...REFRESH_PRESETS, current].sort((left, right) => left - right)
  return minutes.map((value) => ({
    value: String(value),
    label:
      value === 0
        ? t(env.locale, 'refreshManual')
        : t(env.locale, 'everyMinutes', { minutes: value })
  }))
}

function ErrorCallout({
  locale,
  error,
  errorKind,
  hasReading,
  loading,
  onRetry
}: {
  locale: string
  error: string
  errorKind: ErrorKind | null
  hasReading: boolean
  loading: boolean
  onRetry: () => void
}) {
  return (
    <Callout
      tone={hasReading ? 'warning' : 'danger'}
      title={t(locale, hasReading ? 'lastFailed' : 'unavailable')}
    >
      <Stack gap="xs">
        <Text size="xs">{t(locale, ERROR_KEYS[errorKind ?? 'failed'])}</Text>
        <Text muted size="xs">
          {error}
        </Text>
        <Row justify="end" align="center">
          <Button variant="ghost" size="xs" icon="refresh" disabled={loading} onPress={onRetry}>
            {t(locale, 'retry')}
          </Button>
        </Row>
      </Stack>
    </Callout>
  )
}

function BucketRow({
  bucket,
  locale,
  history,
  percentMode
}: {
  bucket: Bucket
  locale: string
  history: HistoryPoint[]
  percentMode: 'used' | 'remaining'
}) {
  const used = bucketHistory(history, bucket.id, 12)
  const series = percentMode === 'remaining' ? used.map((value) => 100 - value) : used
  const displayed = displayPercent(bucket, percentMode)
  const glyphs = sparkline(series)
  const delta = deltaOf(series)
  const days = trendDays(history, bucket.id)
  const title = bucket.windowName ?? bucket.name
  return (
    <Stack gap="xs">
      <Row justify="between" align="center" gap="sm">
        <Text weight="medium">{title}</Text>
        <Badge tone={toneFor(bucket.usedPercent)}>
          {bucket.usedPercent === 0
            ? t(locale, 'quotaAvailable')
            : t(locale, percentMode === 'remaining' ? 'remaining' : 'used', {
                percent: displayed
              })}
        </Badge>
      </Row>
      <Progress label={`${bucket.group} ${title}`} labelHidden value={displayed} />
      <Text muted size="xs">
        {bucket.resetsAt !== null && bucket.resetsAt > Date.now() ? (
          <>
            {t(locale, 'resets')} <RelativeTime at={bucket.resetsAt} />
          </>
        ) : (
          t(locale, 'noReset')
        )}
      </Text>
      {series.length > 0 ? (
        <Row justify="between" align="center" gap="sm">
          <Text size="xs">{glyphs}</Text>
          <Text muted size="xs">
            {t(locale, 'trend', { days })}
            {delta === null ? null : ` · ${formatDelta(delta)}`}
          </Text>
        </Row>
      ) : null}
    </Stack>
  )
}

function SettingsCard({
  locale,
  metricOptions,
  selectedMetric,
  onMetricChange
}: {
  locale: string
  metricOptions: { value: string; label: string }[]
  selectedMetric: string
  onMetricChange: (value: string) => void
}) {
  const current = read(values)
  const error = read(saveError)
  return (
    <Card title={t(locale, 'settingsTitle')}>
      <Stack gap="md">
        {read(saved) ? <Badge tone="success">{t(locale, 'saved')}</Badge> : null}
        {error ? (
          <Text tone="danger" size="xs">
            {error}
          </Text>
        ) : null}

        <RadioGroup
          label={t(locale, 'percentMode')}
          orientation="horizontal"
          value={current.percentMode}
          options={[
            { value: 'used', label: t(locale, 'percentUsed') },
            { value: 'remaining', label: t(locale, 'percentRemaining') }
          ]}
          onChange={(value) =>
            void saveSetting('percentMode', value === 'remaining' ? 'remaining' : 'used')
          }
        />

        <Select
          label={t(locale, 'chipMetric')}
          value={selectedMetric}
          options={metricOptions}
          onChange={onMetricChange}
        />

        <Select
          label={t(locale, 'chipStyleLabel')}
          value={current.chipStyle}
          options={[
            { value: 'percent', label: t(locale, 'chipStylePercent') },
            { value: 'bars', label: t(locale, 'chipStyleBars') }
          ]}
          onChange={(value) =>
            void saveSetting('chipStyle', value === 'bars' ? 'bars' : 'percent')
          }
        />

        <Select
          label={t(locale, 'refreshEvery')}
          value={String(current.refreshMinutes)}
          options={refreshOptions(current.refreshMinutes)}
          onChange={(value) => void saveSetting('refreshMinutes', Number(value))}
        />

        <Switch
          label={t(locale, 'notifyLabel')}
          checked={current.notifyThresholds}
          onChange={(value) => void saveSetting('notifyThresholds', value)}
        />

        <Collapsible title={t(locale, 'advancedSection')}>
          <Stack gap="sm">
            <Input
              label={t(locale, 'agyPathLabel')}
              value={read(agyPathDraft)}
              onChange={(value) => set(agyPathDraft, value)}
              onSubmit={() => void savePaths()}
            />
            <Input
              label={t(locale, 'wslLabel')}
              value={read(wslDraft)}
              onChange={(value) => set(wslDraft, value)}
              onSubmit={() => void savePaths()}
            />
            <Row justify="end">
              <Button size="xs" onPress={() => void savePaths()}>
                {t(locale, 'savePaths')}
              </Button>
            </Row>
          </Stack>
        </Collapsible>

        <Text muted size="xs">
          {t(locale, 'settingsHint')}
        </Text>
      </Stack>
    </Card>
  )
}

export default function Panel() {
  const locale = env.locale
  const data = read(snapshot)
  const loading = read(busy)
  const updated = read(showUpdated)
  const settingsOpen = read(showSettings)

  const groups = groupsOf(data.reading?.buckets ?? [])
  const hasReading = groups.length > 0
  const showEmpty = !hasReading && !loading && !data.error

  const metricOptions: { value: string; label: string }[] = [
    { value: 'auto', label: t(locale, 'chipMetricAuto') }
  ]
  const metricIds = new Set(['auto'])
  for (const bucket of data.reading?.buckets ?? []) {
    if (metricIds.has(bucket.id)) continue
    metricIds.add(bucket.id)
    metricOptions.push({
      value: bucket.id,
      label: `${bucket.group} · ${bucket.windowName ?? bucket.name}`
    })
  }
  const selectedMetric = metricIds.has(data.chipMetric) ? data.chipMetric : 'auto'

  return (
    <Stack gap="md">
      <Row justify="between" align="center" gap="sm">
        <Row gap="xs" align="center">
          <Heading level={2}>{t(locale, 'title')}</Heading>
          {updated ? <Badge tone="success">{t(locale, 'updatedBadge')}</Badge> : null}
        </Row>
        <Row gap="xs" align="center">
          <IconButton
            icon="settings"
            label={t(locale, 'openSettings')}
            onPress={() => set(showSettings, !settingsOpen)}
          />
          <IconButton
            icon="refresh"
            label={t(locale, 'refreshNow')}
            disabled={loading}
            onPress={() => void load(true)}
          />
        </Row>
      </Row>

      {settingsOpen ? (
        <SettingsCard
          locale={locale}
          metricOptions={metricOptions}
          selectedMetric={selectedMetric}
          onMetricChange={(value) => void saveChipMetric(value)}
        />
      ) : null}

      {loading ? (
        <Callout tone="accent" title={t(locale, 'refreshing')} icon="refresh">
          <Row gap="sm" align="center">
            <Spinner label={t(locale, 'running')} />
            <Text size="xs" muted>
              {t(locale, 'running')}
            </Text>
          </Row>
        </Callout>
      ) : null}

      {data.error ? (
        <ErrorCallout
          locale={locale}
          error={data.error}
          errorKind={data.errorKind}
          hasReading={hasReading}
          loading={loading}
          onRetry={() => void load(true)}
        />
      ) : null}

      {showEmpty ? (
        <Stack gap="sm">
          <EmptyState
            title={t(locale, 'noReading')}
            description={t(locale, 'noReadingBody')}
            icon="gauge"
          />
          <Button icon="refresh" onPress={() => void load(true)}>
            {t(locale, 'refreshNow')}
          </Button>
        </Stack>
      ) : null}

      {hasReading
        ? groups.map((group) => (
            <Card key={group.name} title={group.name}>
              <Stack gap="md">
                {group.buckets.map((bucket) => (
                  <BucketRow
                    key={bucket.id}
                    bucket={bucket}
                    locale={locale}
                    history={data.history}
                    percentMode={data.percentMode}
                  />
                ))}
              </Stack>
            </Card>
          ))
        : null}

      {data.updatedAt > 0 ? (
        <Row justify="between" align="center" gap="sm">
          <Text muted size="xs">
            {t(locale, 'updated')} <RelativeTime at={data.updatedAt} />
          </Text>
          <Text muted size="xs">
            {data.refreshMinutes > 0
              ? t(locale, 'autoEvery', { minutes: data.refreshMinutes })
              : t(locale, 'manualOnly')}
          </Text>
        </Row>
      ) : null}
    </Stack>
  )
}

// Components panel: a consent gate, one card per quota window, and history sparklines.
import {
  atom,
  Badge,
  Button,
  Callout,
  Card,
  Checkbox,
  EmptyState,
  env,
  Heading,
  IconButton,
  plugin,
  Progress,
  read,
  RelativeTime,
  Row,
  Select,
  set,
  settings,
  Spinner,
  Stack,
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

type ErrorKind =
  | 'consent'
  | 'missing'
  | 'signed-out'
  | 'rate-limit'
  | 'old-version'
  | 'failed'

type Snapshot = {
  consented: boolean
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

const EMPTY: Snapshot = {
  consented: false,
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

const ERROR_KEYS: Record<ErrorKind, string> = {
  consent: 'errorConsent',
  missing: 'errorMissing',
  'signed-out': 'errorSignedOut',
  'rate-limit': 'errorRateLimit',
  'old-version': 'errorOldVersion',
  failed: 'errorFailed'
}

const snapshot = atom<Snapshot>(EMPTY)
const busy = atom(false)
const showUpdated = atom(false)
const consentChecked = atom(false)
let updatedTimer: number | undefined

function asSnapshot(value: unknown): Snapshot {
  const data = (value ?? {}) as Partial<Snapshot>
  return {
    consented: data.consented === true,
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
        : 0
  }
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

async function enable(): Promise<void> {
  set(busy, true)
  try {
    await settings.set('riskAccepted', true)
    set(consentChecked, false)
    await load(true)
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

async function turnOff(): Promise<void> {
  try {
    await settings.set('riskAccepted', false)
    set(snapshot, {
      ...read(snapshot),
      consented: false,
      reading: null,
      updatedAt: 0,
      error: null,
      errorKind: null,
      history: []
    })
    set(consentChecked, false)
    set(showUpdated, false)
  } catch (error) {
    set(snapshot, {
      ...read(snapshot),
      error: error instanceof Error ? error.message : String(error),
      errorKind: 'failed'
    })
  }
}

async function saveChipMetric(value: string): Promise<void> {
  set(snapshot, { ...read(snapshot), chipMetric: value })
  try {
    const next = asSnapshot(await plugin.request('usage.setChipMetric', { value }))
    set(snapshot, next)
  } catch (error) {
    set(snapshot, {
      ...read(snapshot),
      error: error instanceof Error ? error.message : String(error),
      errorKind: 'failed'
    })
  }
}

/** Load the cached snapshot once and follow refreshes the worker announces. */
export function setup(ctx: PanelContext): void {
  void load()
  ctx.subscriptions.push(
    plugin.on('usage.changed', (payload) => {
      const next = asSnapshot(payload)
      set(snapshot, next)
      if (!next.error) showUpdatedBadge()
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
  const values = percentMode === 'remaining' ? used.map((value) => 100 - value) : used
  const displayed = displayPercent(bucket, percentMode)
  const glyphs = sparkline(values)
  const delta = deltaOf(values)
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
      {values.length > 0 ? (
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

export default function Panel() {
  const locale = env.locale
  const data = read(snapshot)
  const loading = read(busy)
  const updated = read(showUpdated)
  const checked = read(consentChecked)

  if (!data.consented) {
    return (
      <Stack gap="md">
        <Heading level={2}>{t(locale, 'title')}</Heading>
        <Callout tone="warning" title={t(locale, 'consentTitle')}>
          <Text size="sm">{t(locale, 'consentBody')}</Text>
          <Text muted size="xs">
            {t(locale, 'consentAuto')}
          </Text>
        </Callout>
        <Checkbox
          label={t(locale, 'consentCheck')}
          checked={checked}
          disabled={loading}
          onChange={(next) => set(consentChecked, next)}
        />
        <Button disabled={!checked || loading} onPress={() => void enable()}>
          {t(locale, 'enable')}
        </Button>
        {data.error && data.errorKind !== 'consent' ? (
          <ErrorCallout
            locale={locale}
            error={data.error}
            errorKind={data.errorKind}
            hasReading={false}
            loading={loading}
            onRetry={() => void load()}
          />
        ) : null}
      </Stack>
    )
  }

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
        <Stack gap="xs">
          <Row gap="xs" align="center">
            <Heading level={2}>{t(locale, 'title')}</Heading>
            {updated ? <Badge tone="success">{t(locale, 'updatedBadge')}</Badge> : null}
          </Row>
          <Text muted size="xs">
            {t(locale, 'subtitle')}
          </Text>
        </Stack>
        <Row gap="xs" align="center">
          <IconButton
            icon="settings"
            label={t(locale, 'openSettings')}
            onPress={() => void plugin.request('usage.openSettings')}
          />
          <IconButton
            icon="refresh"
            label={t(locale, 'refreshNow')}
            disabled={loading}
            onPress={() => void load(true)}
          />
        </Row>
      </Row>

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

      {hasReading ? (
        <Select
          label={t(locale, 'chipMetric')}
          value={selectedMetric}
          options={metricOptions}
          disabled={loading}
          onChange={(value) => void saveChipMetric(value)}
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

      <Row justify="end" align="center">
        <Button variant="ghost" size="xs" disabled={loading} onPress={() => void turnOff()}>
          {t(locale, 'turnOff')}
        </Button>
      </Row>
    </Stack>
  )
}

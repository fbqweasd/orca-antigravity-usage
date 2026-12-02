// Settings panel: every option in one window, saved immediately except the free-text paths.
import {
  atom,
  Badge,
  Button,
  Card,
  env,
  Heading,
  Input,
  plugin,
  RadioGroup,
  read,
  Row,
  Select,
  set,
  settings,
  Stack,
  Switch,
  Text,
  type PanelContext
} from 'orca'
import { t } from './i18n.mjs'

type Bucket = {
  id: string
  group: string
  name: string
  windowName?: string
}

type SettingsValues = {
  agyPath: string
  wslDistro: string
  riskAccepted: boolean
  notifyThresholds: boolean
  chipStyle: 'percent' | 'bars'
  percentMode: 'used' | 'remaining'
  refreshMinutes: number
}

const DEFAULTS: SettingsValues = {
  agyPath: 'agy',
  wslDistro: '',
  riskAccepted: false,
  notifyThresholds: true,
  chipStyle: 'percent',
  percentMode: 'used',
  refreshMinutes: 0
}

const REFRESH_PRESETS = [0, 1, 5, 10, 15, 30, 60, 120, 240, 480, 1440]

const values = atom<SettingsValues>(DEFAULTS)
const buckets = atom<Bucket[]>([])
const chipMetric = atom('auto')
const agyPathDraft = atom('agy')
const wslDraft = atom('')
const saved = atom(false)
const saveError = atom<string | null>(null)
let savedTimer: number | undefined

function asSettings(value: unknown): SettingsValues {
  const data = (value ?? {}) as Partial<SettingsValues>
  return {
    agyPath: typeof data.agyPath === 'string' ? data.agyPath : DEFAULTS.agyPath,
    wslDistro: typeof data.wslDistro === 'string' ? data.wslDistro : DEFAULTS.wslDistro,
    riskAccepted: data.riskAccepted === true,
    notifyThresholds: data.notifyThresholds !== false,
    chipStyle: data.chipStyle === 'bars' ? 'bars' : 'percent',
    percentMode: data.percentMode === 'remaining' ? 'remaining' : 'used',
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

async function load(): Promise<void> {
  try {
    const next = asSettings(await settings.get())
    set(values, next)
    set(agyPathDraft, next.agyPath)
    set(wslDraft, next.wslDistro)
    const snapshot = (await plugin.request('usage.snapshot', {})) as {
      reading?: { buckets?: Bucket[] } | null
      chipMetric?: string
    }
    const nextBuckets = snapshot.reading?.buckets ?? []
    set(buckets, nextBuckets)
    set(
      chipMetric,
      typeof snapshot.chipMetric === 'string' ? snapshot.chipMetric : 'auto'
    )
  } catch (error) {
    set(saveError, error instanceof Error ? error.message : String(error))
  }
}

async function save<K extends keyof SettingsValues>(
  key: K,
  value: SettingsValues[K]
): Promise<void> {
  set(values, { ...read(values), [key]: value })
  set(saveError, null)
  try {
    await settings.set(key, value)
    flashSaved()
  } catch (error) {
    set(saveError, error instanceof Error ? error.message : String(error))
    await load()
  }
}

async function savePaths(): Promise<void> {
  await save('agyPath', read(agyPathDraft).trim() || 'agy')
  await save('wslDistro', read(wslDraft).trim())
}

async function saveChipMetric(value: string): Promise<void> {
  set(chipMetric, value)
  try {
    await plugin.request('usage.setChipMetric', { value })
    flashSaved()
  } catch (error) {
    set(saveError, error instanceof Error ? error.message : String(error))
    await load()
  }
}

/** Load once and reload when the worker reports a settings or refresh change. */
export function setup(ctx: PanelContext): void {
  void load()
  ctx.subscriptions.push(plugin.on('usage.changed', () => void load()))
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

export default function SettingsPanel() {
  const locale = env.locale
  const data = read(values)
  const available = read(buckets)
  const metric = read(chipMetric)
  const error = read(saveError)

  const metricOptions: { value: string; label: string }[] = [
    { value: 'auto', label: t(locale, 'chipMetricAuto') }
  ]
  const seen = new Set(['auto'])
  for (const bucket of available) {
    if (seen.has(bucket.id)) continue
    seen.add(bucket.id)
    metricOptions.push({
      value: bucket.id,
      label: `${bucket.group} · ${bucket.windowName ?? bucket.name}`
    })
  }
  const selectedMetric = seen.has(metric) ? metric : 'auto'

  return (
    <Stack gap="md">
      <Stack gap="xs">
        <Heading level={2}>{t(locale, 'settingsTitle')}</Heading>
        <RowOfSaved show={read(saved)} locale={locale} />
        <Text muted size="xs">
          {t(locale, 'settingsHint')}
        </Text>
      </Stack>

      {error ? (
        <Text tone="danger" size="xs">
          {error}
        </Text>
      ) : null}

      <Card title={t(locale, 'usageOn')}>
        <Stack gap="xs">
          <Switch
            label={t(locale, 'usageOn')}
            checked={data.riskAccepted}
            onChange={(value) => void save('riskAccepted', value)}
          />
          <Text muted size="xs">
            {t(locale, 'usageOnHint')}
          </Text>
        </Stack>
      </Card>

      <Card title={t(locale, 'displaySection')}>
        <Stack gap="md">
          <RadioGroup
            label={t(locale, 'percentMode')}
            orientation="horizontal"
            value={data.percentMode}
            options={[
              { value: 'used', label: t(locale, 'percentUsed') },
              { value: 'remaining', label: t(locale, 'percentRemaining') }
            ]}
            onChange={(value) =>
              void save('percentMode', value === 'remaining' ? 'remaining' : 'used')
            }
          />
          <Select
            label={t(locale, 'chipMetric')}
            value={selectedMetric}
            options={metricOptions}
            onChange={(value) => void saveChipMetric(value)}
          />
          <Select
            label={t(locale, 'chipStyleLabel')}
            value={data.chipStyle}
            options={[
              { value: 'percent', label: t(locale, 'chipStylePercent') },
              { value: 'bars', label: t(locale, 'chipStyleBars') }
            ]}
            onChange={(value) => void save('chipStyle', value === 'bars' ? 'bars' : 'percent')}
          />
        </Stack>
      </Card>

      <Card title={t(locale, 'refreshSection')}>
        <Stack gap="sm">
          <Select
            label={t(locale, 'refreshEvery')}
            value={String(data.refreshMinutes)}
            options={refreshOptions(data.refreshMinutes)}
            onChange={(value) => void save('refreshMinutes', Number(value))}
          />
          <Switch
            label={t(locale, 'notifyLabel')}
            checked={data.notifyThresholds}
            onChange={(value) => void save('notifyThresholds', value)}
          />
        </Stack>
      </Card>

      <Card title={t(locale, 'advancedSection')}>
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
      </Card>
    </Stack>
  )
}

function RowOfSaved({ show, locale }: { show: boolean; locale: string }) {
  return show ? <Badge tone="success">{t(locale, 'saved')}</Badge> : null
}


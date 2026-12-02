import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  classifyError,
  clampTooltip,
  describeSummary,
  parseErrorStdout,
  parseUsageStdout,
  statusText,
  statusTone,
  worstBucket
} from '../src/parse.mjs'

// Trimmed real envelope shape from agy 1.5.x `-p /usage --output-format json`.
const ENVELOPE = {
  status: 'SUCCESS',
  command: {
    name: 'usage',
    data: {
      description: 'Google AI Pro',
      groups: [
        {
          name: 'Gemini',
          buckets: [
            {
              id: 'gemini-5h',
              name: '5h limit',
              window: '5h',
              remaining_fraction: 0.62,
              reset_time: new Date(Date.now() + 90 * 60_000).toISOString()
            },
            {
              id: 'gemini-weekly',
              name: 'Weekly limit',
              window: 'weekly',
              remaining_fraction: 0.9,
              reset_time: new Date(Date.now() + 3 * 24 * 3600_000).toISOString()
            }
          ]
        },
        {
          name: 'Third party',
          buckets: [
            { id: '3p-5h', name: 'Claude 5h', window: '5h', remaining_fraction: 0.2 },
            { id: '3p-off', name: 'Disabled', window: '5h', remaining_fraction: 0, disabled: true }
          ]
        },
        {
          name: 'Unknown window',
          buckets: [{ id: 'daily', name: 'Daily', window: 'daily', remaining_fraction: 0.5 }]
        }
      ]
    }
  }
}

test('parses windows, skips disabled buckets, keeps unknown windows', () => {
  const reading = parseUsageStdout(`some log line\n${JSON.stringify(ENVELOPE)}\n`)
  assert.ok(reading)
  assert.equal(reading.description, 'Google AI Pro')
  assert.deepEqual(
    reading.buckets.map((b) => [b.id, b.usedPercent, b.windowMinutes]),
    [
      ['gemini-5h', 38, 300],
      ['gemini-weekly', 10, 10_080],
      ['3p-5h', 80, 300],
      ['daily', 50, 0]
    ]
  )
  assert.equal(worstBucket(reading).id, '3p-5h')
  assert.equal(statusText(reading), 'AG 80%')
  assert.equal(statusTone(reading), 'warning')
})

test('pins the chip to a chosen bucket and falls back to the worst', () => {
  const reading = parseUsageStdout(JSON.stringify(ENVELOPE))
  assert.ok(reading)

  assert.equal(statusText(reading, 'percent', 'gemini-5h'), 'AG 38%')
  assert.equal(statusTone(reading, 'gemini-5h'), 'neutral')
  assert.equal(statusText(reading, 'bars', 'gemini-5h'), '▰▰▰▱▱▱▱▱')

  assert.equal(statusText(reading, 'percent', 'gemini-weekly'), 'AG 10%')
  assert.equal(statusText(reading, 'percent', 'missing-bucket'), 'AG 80%')
  assert.equal(statusTone(reading, 'missing-bucket'), 'warning')
})

test('shows remaining headroom when asked', () => {
  const reading = parseUsageStdout(JSON.stringify(ENVELOPE))
  assert.ok(reading)

  assert.equal(statusText(reading, 'percent', 'auto', 'remaining'), 'AG 20% left')
  assert.equal(statusText(reading, 'bars', 'auto', 'remaining'), '▰▰▱▱▱▱▱▱')
  assert.equal(statusTone(reading, 'auto'), 'warning')
  assert.match(describeSummary(reading, 0, 'remaining'), /Third party 5h: 20% left/)
})

test('rounds remaining fraction to whole used percent, clamped', () => {
  const reading = parseUsageStdout(
    JSON.stringify({
      status: 'SUCCESS',
      command: {
        name: 'usage',
        data: { groups: [{ name: 'G', buckets: [{ id: 'a', window: '5h', remaining_fraction: 0.005 }] }] }
      }
    })
  )
  assert.equal(reading.buckets[0].usedPercent, 100)
  assert.equal(statusTone(reading), 'danger')
})

test('ignores prompts, errors and malformed lines', () => {
  assert.equal(parseUsageStdout('hello\n{"status":"ERROR","error":"quota"}\n'), null)
  assert.equal(parseUsageStdout('{"status":"SUCCESS","command":{"name":"usage","data":{"groups":[]}}}').buckets.length, 0)
})

test('reads the error envelope', () => {
  assert.equal(parseErrorStdout('{"status":"ERROR","error":"Individual quota reached."}\n'), 'Individual quota reached.')
  assert.equal(parseErrorStdout('ok'), null)
})

test('summarises every bucket on one line', () => {
  const reading = parseUsageStdout(JSON.stringify(ENVELOPE))
  const text = describeSummary(reading, 0)
  assert.equal(
    text,
    'Gemini 5h: 38% · Gemini 7d: 10% · Third party 5h: 80% · Unknown window Daily: 50%'
  )
  assert.doesNotMatch(text, /Disabled|\n/)
})

test('clamps the tooltip to Orca\'s 256 character limit', () => {
  const buckets = Array.from({ length: 20 }, (_, index) => ({
    id: `b${index}`,
    group: 'Group',
    name: `Group · model-${index}`,
    windowName: `model-${index}`,
    windowMinutes: 300,
    usedPercent: 50,
    resetsAt: Date.now() + 3_600_000
  }))
  const text = describeSummary({ buckets, description: 'Google AI Pro' }, Date.now())
  assert.ok(text.length > 256)
  const clamped = clampTooltip(text)
  assert.ok(clamped.length <= 256, `tooltip was ${clamped.length} characters`)
  assert.ok(clamped.endsWith('…'))
  assert.match(clamped, /Group 5h: 50%/)

  const short = 'Antigravity usage'
  assert.equal(clampTooltip(short), short)
})

test('empty reading has no window chip', () => {
  const reading = { buckets: [], description: null }
  assert.equal(statusText(reading), 'AG ...')
  assert.equal(statusTone(reading), 'neutral')
})

test('draws an eight-segment bar for the worst bucket', () => {
  const reading = parseUsageStdout(JSON.stringify(ENVELOPE))
  assert.equal(statusText(reading, 'bars'), '▰▰▰▰▰▰▱▱')
  assert.equal(statusText(reading, 'percent'), 'AG 80%')
  assert.equal(statusText(reading), 'AG 80%')

  const full = { buckets: [{ id: 'a', group: 'G', name: 'G', windowMinutes: 300, usedPercent: 100 }] }
  const empty = { buckets: [{ id: 'a', group: 'G', name: 'G', windowMinutes: 300, usedPercent: 0 }] }
  assert.equal(statusText(full, 'bars'), '▰▰▰▰▰▰▰▰')
  assert.equal(statusText(empty, 'bars'), '▱▱▱▱▱▱▱▱')
  assert.equal(statusText({ buckets: [] }, 'bars'), 'AG ...')
  assert.equal(statusText(null, 'bars'), 'AG ...')
})

test('classifies agy failures by what the person can do about them', () => {
  assert.equal(classifyError('could not start agy: spawn agy ENOENT'), 'missing')
  assert.equal(classifyError("'agy' is not recognized as an internal or external command"), 'missing')
  assert.equal(classifyError('bash: agy: No such file or directory'), 'missing')

  assert.equal(classifyError('You are not signed in to Antigravity'), 'signed-out')
  assert.equal(classifyError('Please sign in to continue'), 'signed-out')
  assert.equal(classifyError('request was unauthenticated'), 'signed-out')

  assert.equal(classifyError('HTTP 429 Too Many Requests'), 'rate-limit')
  assert.equal(classifyError('rate limit exceeded, try later'), 'rate-limit')
  assert.equal(classifyError('Individual quota reached.'), 'rate-limit')
  assert.equal(classifyError('RESOURCE_EXHAUSTED'), 'rate-limit')

  assert.equal(classifyError('unsupported command: usage'), 'old-version')
  assert.equal(classifyError('unknown flag --output-format'), 'old-version')
  assert.equal(classifyError('your agy is older than 1.1.11'), 'old-version')
  assert.equal(classifyError('please update agy'), 'old-version')

  assert.equal(classifyError('agy exited with code 2'), 'failed')
  assert.equal(classifyError(''), 'failed')
  assert.equal(classifyError(undefined), 'failed')
})

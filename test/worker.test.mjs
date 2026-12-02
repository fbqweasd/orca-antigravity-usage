import { mock, test } from 'node:test'
import assert from 'node:assert/strict'

// Activates the worker against a stub host. Manual by default: activation runs no agy, so the
// tests assert the unread chip, then exercise explicit refresh, consent, history,
// notifications, panel snapshots and the chip click.

const CONSENT_MESSAGE = 'Antigravity usage is off until you accept the risk'

const READING = {
  buckets: [
    {
      id: 'gemini-5h',
      group: 'Gemini',
      name: 'Gemini · 5h limit',
      windowName: '5h limit',
      windowMinutes: 300,
      usedPercent: 96,
      resetsAt: 1_000_000
    },
    {
      id: 'gemini-7d',
      group: 'Gemini',
      name: 'Gemini · Weekly limit',
      windowName: 'Weekly limit',
      windowMinutes: 10_080,
      usedPercent: 82,
      resetsAt: 2_000_000
    }
  ]
}

function createStubOrca({ settings = {}, storage = {} } = {}) {
  const calls = []
  const handlers = new Map()
  const panelHandlers = new Map()
  const store = new Map(Object.entries(storage).map(([key, value]) => [key, structuredClone(value)]))
  const settingsListeners = []
  return {
    calls,
    handlers,
    panelHandlers,
    settingsListeners,
    store,
    api: { major: 1, minor: 10 },
    settings: {
      get: async () => ({ agyPath: 'definitely-not-agy-xyz', ...settings }),
      onDidChange: (listener) => {
        settingsListeners.push(listener)
        return { dispose() {} }
      }
    },
    commands: {
      register: (id, handler) => {
        handlers.set(id, handler)
        return { dispose() {} }
      }
    },
    panels: {
      handle: (name, handler) => {
        panelHandlers.set(name, handler)
        return { dispose() {} }
      },
      post: async (name, payload) => {
        calls.push({ method: 'panels.post', params: { name, payload } })
      }
    },
    storage: {
      get: async (key) => (store.has(key) ? structuredClone(store.get(key)) : null),
      set: async (key, value) => {
        store.set(key, structuredClone(value))
        calls.push({ method: 'storage.set', params: { key, value } })
      },
      onDidChange: () => ({ dispose() {} })
    },
    host: {
      call: async (method, params) => {
        calls.push({ method, params })
        return { ok: true }
      }
    },
    log: () => {}
  }
}

function lastStatus(orca) {
  return orca.calls.filter((call) => call.method === 'statusBar.update').at(-1).params
}

test('consent gate: nothing runs until the risk is accepted', async () => {
  const runs = []
  const orca = createStubOrca()
  const worker = await import('../src/main.mjs')

  let opened = 0
  await worker.default(orca, {
    openPanel: () => {
      opened += 1
    },
    runAgy: async () => {
      runs.push(1)
      return { ok: true, reading: READING }
    }
  })

  assert.equal(lastStatus(orca).text, 'AG —')
  assert.equal(lastStatus(orca).tone, 'neutral')

  const initial = await orca.panelHandlers.get('usage.snapshot')({})
  assert.deepEqual(initial, {
    consented: false,
    reading: null,
    updatedAt: 0,
    error: CONSENT_MESSAGE,
    errorKind: 'consent',
    history: [],
    chipStyle: 'percent',
    chipMetric: 'auto',
    percentMode: 'used',
    refreshMinutes: 0
  })

  assert.equal(await orca.handlers.get('antigravityUsage.refresh')(), CONSENT_MESSAGE)
  assert.equal(runs.length, 0, 'agy ran without consent')

  const after = await orca.panelHandlers.get('usage.snapshot')({})
  assert.equal(after.errorKind, 'consent')
  assert.equal(after.updatedAt, 0)
  assert.equal(after.reading, null)
  assert.equal(lastStatus(orca).tone, 'neutral')

  const details = await orca.handlers.get('antigravityUsage.details')()
  assert.equal(details, CONSENT_MESSAGE)
  assert.equal(opened, 1)
  assert.equal(runs.length, 0)

  const posts = orca.calls.filter((call) => call.method === 'panels.post')
  assert.ok(posts.length > 0)
  assert.equal(posts.at(-1).params.name, 'usage.changed')
  assert.equal(posts.at(-1).params.payload.errorKind, 'consent')
})

test('manual mode: no agy on activation; a failed refresh is classified', async () => {
  const orca = createStubOrca({ settings: { riskAccepted: true } })
  const worker = await import('../src/main.mjs')

  let opened = 0
  await worker.default(orca, {
    openPanel: () => {
      opened += 1
    }
  })

  const update = orca.calls.find((call) => call.method === 'statusBar.update')
  assert.ok(update, 'statusBar.update was not called')
  assert.equal(update.params.id, 'quota')
  assert.equal(update.params.text, 'AG —')
  assert.equal(update.params.tone, 'neutral')
  assert.match(update.params.tooltip, /not read yet/)

  const initial = await orca.panelHandlers.get('usage.snapshot')({})
  assert.deepEqual(initial, {
    consented: true,
    reading: null,
    updatedAt: 0,
    error: null,
    errorKind: null,
    history: [],
    chipStyle: 'percent',
    chipMetric: 'auto',
    percentMode: 'used',
    refreshMinutes: 0
  })

  const refresh = await orca.handlers.get('antigravityUsage.refresh')()
  assert.match(refresh, /failed/i)
  assert.ok(
    orca.calls.some((call) => call.method === 'panels.post' && call.params.name === 'usage.changed')
  )

  const failed = await orca.panelHandlers.get('usage.snapshot')({})
  assert.equal(failed.reading, null)
  assert.match(failed.error, /could not start agy|ENOENT/i)
  assert.equal(failed.errorKind, 'missing')
  assert.equal(lastStatus(orca).tone, 'warning')

  const details = await orca.handlers.get('antigravityUsage.details')()
  assert.match(details, /unavailable|failed/i)
  assert.equal(opened, 1)
})

test('success records history, draws bars and notifies once per threshold', async () => {
  const orca = createStubOrca({
    settings: { riskAccepted: true, chipStyle: 'bars', notifyThresholds: true }
  })
  const worker = await import('../src/main.mjs')

  let opens = 0
  await worker.default(orca, {
    openPanel: () => {
      opens += 1
    },
    runAgy: async () => ({ ok: true, reading: READING })
  })

  const first = await orca.panelHandlers.get('usage.snapshot')({ refresh: true })
  assert.equal(first.consented, true)
  assert.equal(first.error, null)
  assert.equal(first.errorKind, null)
  assert.ok(first.updatedAt > 0)
  assert.equal(first.chipStyle, 'bars')
  assert.equal(first.history.length, 1)
  assert.deepEqual(first.history[0].buckets, [
    { id: 'gemini-5h', usedPercent: 96 },
    { id: 'gemini-7d', usedPercent: 82 }
  ])

  assert.equal(lastStatus(orca).text, '▰▰▰▰▰▰▰▰')
  assert.equal(lastStatus(orca).tone, 'danger')

  const historyWrites = orca.calls.filter(
    (call) => call.method === 'storage.set' && call.params.key === 'history'
  )
  assert.equal(historyWrites.length, 1)
  assert.equal(historyWrites[0].params.value.length, 1)

  const notifications = () =>
    orca.calls.filter((call) => call.method === 'notifications.show').map((call) => call.params)
  assert.deepEqual(notifications(), [
    { title: 'Antigravity quota 95% used', body: 'Gemini · 5h limit' },
    { title: 'Antigravity quota 80% used', body: 'Gemini · Weekly limit' }
  ])

  const notifiedWrite = orca.calls.find(
    (call) => call.method === 'storage.set' && call.params.key === 'notified'
  )
  assert.ok(notifiedWrite)
  assert.equal(notifiedWrite.params.value['gemini-5h@1000000:95'], true)
  assert.equal(notifiedWrite.params.value['gemini-7d@2000000:80'], true)

  await orca.panelHandlers.get('usage.snapshot')({ refresh: true })
  assert.equal(notifications().length, 2, 'thresholds notified more than once')

  await orca.handlers.get('antigravityUsage.details')()
  assert.equal(opens, 1)
})

test('history is loaded once, prunes older than seven days and keeps 200 points', async () => {
  const old = Date.now() - 8 * 24 * 60 * 60 * 1000
  const recent = Date.now() - 60_000
  const stored = Array.from({ length: 205 }, (_, index) => ({
    at: index === 0 ? old : recent + index,
    buckets: [{ id: 'gemini-5h', usedPercent: 1 }]
  }))
  const orca = createStubOrca({ settings: { riskAccepted: true }, storage: { history: stored } })
  const worker = await import('../src/main.mjs')

  await worker.default(orca, { runAgy: async () => ({ ok: true, reading: READING }) })
  const snapshot = await orca.panelHandlers.get('usage.snapshot')({ refresh: true })

  assert.equal(snapshot.history.length, 200)
  assert.ok(snapshot.history.every((point) => point.at > old))
  assert.deepEqual(snapshot.history.at(-1).buckets, [
    { id: 'gemini-5h', usedPercent: 96 },
    { id: 'gemini-7d', usedPercent: 82 }
  ])

  const historyWrites = orca.calls.filter(
    (call) => call.method === 'storage.set' && call.params.key === 'history'
  )
  assert.equal(historyWrites.at(-1).params.value.length, 200)
})

test('settings changes apply immediately: revoking consent clears the reading and posts', async () => {
  const settings = { riskAccepted: true, chipStyle: 'bars' }
  const orca = createStubOrca({ settings })
  const worker = await import('../src/main.mjs')

  await worker.default(orca, { runAgy: async () => ({ ok: true, reading: READING }) })

  const loaded = await orca.panelHandlers.get('usage.snapshot')({ refresh: true })
  assert.equal(loaded.consented, true)
  assert.ok(loaded.reading)
  assert.equal(lastStatus(orca).text, '▰▰▰▰▰▰▰▰')

  assert.equal(orca.settingsListeners.length, 1, 'no settings subscription')
  settings.riskAccepted = false
  await orca.settingsListeners[0]({ key: 'riskAccepted' })

  const after = await orca.panelHandlers.get('usage.snapshot')({})
  assert.equal(after.consented, false)
  assert.equal(after.reading, null)
  assert.equal(after.updatedAt, 0)
  assert.equal(after.error, CONSENT_MESSAGE)
  assert.equal(after.errorKind, 'consent')
  assert.equal(lastStatus(orca).text, 'AG —')
  assert.equal(lastStatus(orca).tone, 'neutral')

  const posts = orca.calls.filter(
    (call) => call.method === 'panels.post' && String(call.params.name) === 'usage.changed'
  )
  assert.ok(posts.length > 0)
  const payload = posts.at(-1).params.payload
  assert.equal(payload.consented, false)
  assert.equal(payload.reading, null)
  assert.equal(payload.errorKind, 'consent')
})

test('chip metric pins one bucket, persists it and falls back to auto', async () => {
  const orca = createStubOrca({
    settings: { riskAccepted: true },
    storage: { chipMetric: 'gemini-7d' }
  })
  const worker = await import('../src/main.mjs')

  await worker.default(orca, { runAgy: async () => ({ ok: true, reading: READING }) })

  const loaded = await orca.panelHandlers.get('usage.snapshot')({ refresh: true })
  assert.equal(loaded.chipMetric, 'gemini-7d')
  assert.equal(lastStatus(orca).text, 'AG 82%')
  assert.equal(lastStatus(orca).tone, 'warning')

  const pinned = await orca.panelHandlers.get('usage.setChipMetric')({ value: 'gemini-5h' })
  assert.equal(pinned.chipMetric, 'gemini-5h')
  assert.equal(lastStatus(orca).text, 'AG 96%')
  assert.equal(lastStatus(orca).tone, 'danger')

  const write = orca.calls
    .filter((call) => call.method === 'storage.set' && call.params.key === 'chipMetric')
    .at(-1)
  assert.equal(write.params.value, 'gemini-5h')

  const auto = await orca.panelHandlers.get('usage.setChipMetric')({ value: 'auto' })
  assert.equal(auto.chipMetric, 'auto')
  assert.equal(lastStatus(orca).text, 'AG 96%')

  await worker.deactivate()
})

test('auto refresh runs on the configured interval and stops on deactivate', async () => {
  mock.timers.enable({ apis: ['setInterval'] })
  try {
    const orca = createStubOrca({ settings: { riskAccepted: true, refreshMinutes: 1 } })
    const worker = await import('../src/main.mjs')
    const flush = async () => {
      for (let index = 0; index < 10; index += 1) {
        await new Promise((resolve) => setImmediate(resolve))
      }
    }
    let runs = 0

    await worker.default(orca, {
      runAgy: async () => {
        runs += 1
        return { ok: true, reading: READING }
      }
    })

    const initial = await orca.panelHandlers.get('usage.snapshot')({})
    assert.equal(initial.refreshMinutes, 1)
    assert.equal(runs, 0, 'a read ran at startup')

    mock.timers.tick(59_999)
    await flush()
    assert.equal(runs, 0)

    mock.timers.tick(1)
    await flush()
    assert.equal(runs, 1)
    assert.equal(lastStatus(orca).text, 'AG 96%')

    await worker.deactivate()
    mock.timers.tick(60_000)
    await flush()
    assert.equal(runs, 1, 'the interval outlived deactivate')
  } finally {
    mock.timers.reset()
  }
})

test('percent mode can show the headroom left', async () => {
  const orca = createStubOrca({ settings: { riskAccepted: true, percentMode: 'remaining' } })
  const worker = await import('../src/main.mjs')

  await worker.default(orca, { runAgy: async () => ({ ok: true, reading: READING }) })
  const snapshot = await orca.panelHandlers.get('usage.snapshot')({ refresh: true })

  assert.equal(snapshot.percentMode, 'remaining')
  assert.equal(lastStatus(orca).text, 'AG 4% left')
  assert.equal(lastStatus(orca).tone, 'danger')

  await worker.deactivate()
})

test('settings command opens the settings panel', async () => {
  const orca = createStubOrca()
  const worker = await import('../src/main.mjs')
  const opened = []

  await worker.default(orca, { openPanel: (id) => opened.push(id) })
  await orca.handlers.get('antigravityUsage.settings')()

  assert.deepEqual(opened, ['settings'])
  await worker.deactivate()
})

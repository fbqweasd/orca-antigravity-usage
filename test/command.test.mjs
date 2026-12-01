import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAgyCommand } from '../src/command.mjs'

const USAGE_ARGS = ['-p', '/usage', '--output-format', 'json']

test('runs agy directly outside Windows', () => {
  assert.deepEqual(
    buildAgyCommand({ agyPath: 'agy', wslDistro: 'Ubuntu', platform: 'linux', usageArgs: USAGE_ARGS }),
    { command: 'agy', args: USAGE_ARGS }
  )
  assert.deepEqual(
    buildAgyCommand({ agyPath: 'agy', wslDistro: '', platform: 'darwin', usageArgs: USAGE_ARGS }),
    { command: 'agy', args: USAGE_ARGS }
  )
})

test('Windows without a distro runs agy directly', () => {
  assert.deepEqual(
    buildAgyCommand({ agyPath: 'C:\\tools\\agy.exe', wslDistro: '', platform: 'win32', usageArgs: USAGE_ARGS }),
    { command: 'C:\\tools\\agy.exe', args: USAGE_ARGS }
  )
  assert.deepEqual(
    buildAgyCommand({ agyPath: 'agy', wslDistro: '   ', platform: 'win32', usageArgs: USAGE_ARGS }),
    { command: 'agy', args: USAGE_ARGS }
  )
})

test('Windows with a distro runs agy through wsl.exe', () => {
  assert.deepEqual(
    buildAgyCommand({ agyPath: '/usr/local/bin/agy', wslDistro: 'Ubuntu', platform: 'win32', usageArgs: USAGE_ARGS }),
    {
      command: 'wsl.exe',
      args: ['-d', 'Ubuntu', '--', '/usr/local/bin/agy', ...USAGE_ARGS]
    }
  )
  assert.deepEqual(buildAgyCommand({ agyPath: 'agy', wslDistro: 'Debian', platform: 'win32' }), {
    command: 'wsl.exe',
    args: ['-d', 'Debian', '--', 'agy']
  })
})

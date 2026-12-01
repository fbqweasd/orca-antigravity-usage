import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bucketHistory, deltaOf, sparkline } from '../src/history.mjs'

const GLYPHS = new Set('▁▂▃▄▅▆▇█')
const history = [
  { at: 1, buckets: [{ id: 'a', usedPercent: 10 }, { id: 'b', usedPercent: 20 }] },
  { at: 2, buckets: [{ id: 'a', usedPercent: 30 }] },
  { at: 3, buckets: [{ id: 'a', usedPercent: 50 }, { id: 'b', usedPercent: 40 }] }
]

test('sparkline of no values is empty', () => {
  assert.equal(sparkline([]), '')
})

test('sparkline maps the series from lowest to highest glyph', () => {
  const line = sparkline([0, 100])
  assert.equal(line.length, 12)
  assert.equal(line[0], '▁')
  assert.equal(line[line.length - 1], '█')
})

test('sparkline resamples a short series evenly to the segment count', () => {
  const line = sparkline([0, 25, 50, 75, 100])
  assert.equal(line.length, 12)
  const narrow = sparkline([0, 25, 50, 75, 100], 5)
  assert.equal(narrow.length, 5)
  for (const glyph of line) assert.ok(GLYPHS.has(glyph))
})

test('sparkline downsamples evenly to the segment count', () => {
  const values = Array.from({ length: 48 }, (_, index) => index)
  const line = sparkline(values)
  assert.equal(line.length, 12)
  assert.equal(line[0], '▁')
  assert.equal(line[line.length - 1], '█')
  for (const glyph of line) assert.ok(GLYPHS.has(glyph))
})

test('sparkline honors a custom segment count and handles one segment', () => {
  const values = Array.from({ length: 10 }, (_, index) => index * 10)
  assert.equal(sparkline(values, 4).length, 4)
  assert.equal(sparkline(values, 1).length, 1)
  assert.equal(sparkline(values, 0), '')
})

test('sparkline of a flat series stays inside the glyph set', () => {
  const line = sparkline([50, 50, 50])
  assert.equal(line.length, 12)
  for (const glyph of line) assert.ok(GLYPHS.has(glyph))
})

test('bucketHistory keeps only that bucket, oldest first, with a limit', () => {
  assert.deepEqual(bucketHistory(history, 'a'), [10, 30, 50])
  assert.deepEqual(bucketHistory(history, 'a', 2), [30, 50])
  assert.deepEqual(bucketHistory(history, 'b'), [20, 40])
  assert.deepEqual(bucketHistory(history, 'missing'), [])
})

test('deltaOf compares the last point with the previous one', () => {
  assert.equal(deltaOf([]), null)
  assert.equal(deltaOf([12]), null)
  assert.equal(deltaOf([10, 13]), 3)
  assert.equal(deltaOf([10, 8]), -2)
  assert.equal(deltaOf([1, 2, 7]), 5)
})

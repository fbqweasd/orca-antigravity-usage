// Pure history helpers for the usage panel: sparkline glyphs, per-bucket series and deltas.

const LEVELS = '▁▂▃▄▅▆▇█'

/** Evenly resample `values` to `size` samples, keeping the first and last. */
function resample(values, size) {
  if (values.length === size) return values.slice()
  if (size === 1) return [values[values.length - 1]]
  const last = values.length - 1
  const out = []
  for (let index = 0; index < size; index += 1) {
    const position = (index * last) / (size - 1)
    const low = Math.floor(position)
    const high = Math.min(last, Math.ceil(position))
    if (low === high) {
      out.push(values[low])
    } else {
      const weight = position - low
      out.push(values[low] + (values[high] - values[low]) * weight)
    }
  }
  return out
}

/**
 * A one-line sparkline of `values` using block glyphs, exactly `segments` wide when there is
 * data. Values are scaled to their own min/max, so a flat series draws the lowest glyph.
 */
export function sparkline(values, segments = 12) {
  if (values.length === 0 || segments < 1) return ''
  const width = Math.max(1, Math.floor(segments))
  const samples = resample(values, width)
  let min = samples[0]
  let max = samples[0]
  for (const value of samples) {
    if (value < min) min = value
    if (value > max) max = value
  }
  const span = max - min
  const top = LEVELS.length - 1
  return samples
    .map((value) => {
      const ratio = span === 0 ? 0 : (value - min) / span
      return LEVELS[Math.min(top, Math.max(0, Math.round(ratio * top)))]
    })
    .join('')
}

/** The bucket's usedPercent over time, oldest first, limited to the newest `limit` points. */
export function bucketHistory(history, id, limit) {
  const values = []
  for (const point of history) {
    for (const bucket of point.buckets) {
      if (bucket.id === id) {
        values.push(bucket.usedPercent)
        break
      }
    }
  }
  return typeof limit === 'number' && Number.isFinite(limit) ? values.slice(-limit) : values
}

/** The change from the previous point to the last one, or null with fewer than two points. */
export function deltaOf(values) {
  if (values.length < 2) return null
  return values[values.length - 1] - values[values.length - 2]
}

export function normalizePercentages(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return values
  }

  const total = values.reduce((sum, value) => sum + value, 0)

  if (total === 100) {
    return values
  }

  if (total <= 0) {
    return values
  }

  const scaled = values.map((value) => Math.round((value / total) * 100))
  const scaledTotal = scaled.reduce((sum, value) => sum + value, 0)

  if (scaledTotal === 100) {
    return scaled
  }

  const delta = 100 - scaledTotal
  const maxIndex = scaled.reduce(
    (bestIndex, value, index, arr) => (value > arr[bestIndex] ? index : bestIndex),
    0,
  )

  scaled[maxIndex] += delta
  return scaled
}

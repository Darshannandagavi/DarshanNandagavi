function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isEmpty(value) {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0) ||
    (isRecord(value) && Object.keys(value).length === 0)
  )
}

function recordKey(value) {
  if (!isRecord(value)) return null

  for (const key of ['key', 'slug', 'title', 'name', 'qualification', 'company', 'label']) {
    if (typeof value[key] === 'string' && value[key]) return `${key}:${value[key]}`
  }

  return null
}

function mergeArray(current, seed, fieldName) {
  if (isEmpty(current)) return structuredClone(seed)

  const merged = structuredClone(current)

  if (fieldName === 'images' || fieldName === 'imagePaths') {
    for (let index = 0; index < seed.length; index += 1) {
      if (isEmpty(merged[index])) merged[index] = structuredClone(seed[index])
    }
    return merged
  }

  for (const seedItem of seed) {
    if (isRecord(seedItem)) {
      const key = recordKey(seedItem)
      const matchingIndex = key
        ? merged.findIndex((item) => recordKey(item) === key)
        : -1

      if (matchingIndex < 0) {
        merged.push(structuredClone(seedItem))
      } else {
        merged[matchingIndex] = mergePortfolioContent(
          merged[matchingIndex],
          seedItem,
        )
      }
    } else if (!merged.includes(seedItem)) {
      merged.push(seedItem)
    }
  }

  return merged
}

export function mergePortfolioContent(current, seed, fieldName = '') {
  if (isEmpty(current)) return structuredClone(seed)
  if (Array.isArray(current) && Array.isArray(seed)) {
    return mergeArray(current, seed, fieldName)
  }

  if (isRecord(current) && isRecord(seed)) {
    const merged = { ...current }
    for (const [key, seedValue] of Object.entries(seed)) {
      merged[key] = mergePortfolioContent(current[key], seedValue, key)
    }
    return merged
  }

  return current
}

export function applyPortfolioOverrides(current, overrides) {
  if (!isRecord(overrides)) return structuredClone(overrides)

  const updated = isRecord(current) ? { ...current } : {}
  for (const [key, value] of Object.entries(overrides)) {
    updated[key] = isRecord(value)
      ? applyPortfolioOverrides(current?.[key], value)
      : structuredClone(value)
  }
  return updated
}

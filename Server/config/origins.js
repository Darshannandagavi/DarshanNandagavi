function normalizeOrigin(value) {
  try {
    return new URL(value).origin
  } catch {
    return ''
  }
}

export function getAllowedOrigins() {
  const configuredOrigins = process.env.CLIENT_URL
    ?.split(',')
    .map((origin) => normalizeOrigin(origin.trim()))
    .filter(Boolean)

  return new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...(configuredOrigins || []),
  ])
}

export function isAllowedOrigin(origin) {
  return getAllowedOrigins().has(origin)
}

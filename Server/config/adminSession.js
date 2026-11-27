import jwt from 'jsonwebtoken'

export const ADMIN_COOKIE_NAME = 'portfolio_admin_session'
export const ADMIN_SESSION_MAX_AGE = 8 * 60 * 60 * 1000

export function getAdminConfig() {
  const sessionSecret = process.env.ADMIN_SESSION_SECRET

  if (!sessionSecret || sessionSecret.length < 32) {
    return null
  }

  return { sessionSecret }
}

export function createAdminToken(admin, sessionSecret) {
  return jwt.sign(
    {
      sub: String(admin._id || admin.id),
      sessionVersion: admin.sessionVersion,
    },
    sessionSecret,
    {
    algorithm: 'HS256',
    expiresIn: '8h',
    issuer: 'portfolio-admin',
    },
  )
}

export function verifyAdminToken(token, sessionSecret) {
  try {
    const payload = jwt.verify(token, sessionSecret, {
      algorithms: ['HS256'],
      issuer: 'portfolio-admin',
    })

    return typeof payload === 'object' ? payload : null
  } catch {
    return null
  }
}

export function getAdminCookieOptions() {
  const configuredSameSite = process.env.COOKIE_SAME_SITE?.toLowerCase()
  const sameSite = ['lax', 'strict', 'none'].includes(configuredSameSite)
    ? configuredSameSite
    : process.env.NODE_ENV === 'production'
      ? 'none'
      : 'lax'

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
    sameSite,
    path: '/api/admin',
    maxAge: ADMIN_SESSION_MAX_AGE,
  }
}

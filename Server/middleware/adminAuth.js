import {
  ADMIN_COOKIE_NAME,
  getAdminConfig,
  verifyAdminToken,
} from '../config/adminSession.js'
import { isAllowedOrigin } from '../config/origins.js'
import Admin from '../models/Admin.js'

export function requireAdminOrigin(request, response, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    return next()
  }

  const origin = request.get('origin')

  if (!origin || !isAllowedOrigin(origin)) {
    return response.status(403).json({ message: 'Request origin is not allowed' })
  }

  next()
}

export async function requireAdmin(request, response, next) {
  const config = getAdminConfig()

  if (!config) {
    return response.status(503).json({
      message: 'Admin session signing is not configured on the server',
    })
  }

  const token = request.cookies[ADMIN_COOKIE_NAME]
  const session = token && verifyAdminToken(token, config.sessionSecret)

  if (
    !session ||
    typeof session.sub !== 'string' ||
    !Number.isInteger(session.sessionVersion)
  ) {
    return response.status(401).json({ message: 'Admin login required' })
  }

  try {
    const admin = await Admin.findById(session.sub)
      .select('_id email sessionVersion')
      .lean()

    if (!admin || admin.sessionVersion !== session.sessionVersion) {
      return response.status(401).json({ message: 'Admin login required' })
    }

    request.admin = admin
    next()
  } catch (error) {
    next(error)
  }
}

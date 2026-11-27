import { v2 as cloudinary } from 'cloudinary'
import Admin from '../models/Admin.js'
import Portfolio from '../models/Portfolio.js'
import {
  hashAdminPassword,
  verifyAdminPassword,
} from '../config/adminPassword.js'
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  getAdminConfig,
  getAdminCookieOptions,
} from '../config/adminSession.js'
import { createEmptyPortfolioContent } from '../data/emptyPortfolio.js'

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isValidProjectKey(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,60}$/.test(value)
}

function isValidTheme(value) {
  const fieldSets = [
    [
      'primary',
      'primaryHover',
      'bgPrimary',
      'bgSecondary',
      'bgCard',
      'textPrimary',
      'textSecondary',
      'borderColor',
    ],
    ['background', 'primary', 'card', 'text', 'muted', 'border'],
  ]
  return (
    isRecord(value) &&
    fieldSets.some(
      (fields) =>
        Object.keys(value).length === fields.length &&
        fields.every(
          (field) =>
            typeof value[field] === 'string' &&
            /^#[\da-f]{6}$/i.test(value[field]),
        ),
    )
  )
}

function isValidProject(project) {
  return (
    isRecord(project) &&
    typeof project.title === 'string' &&
    project.title.trim().length > 0 &&
    project.title.length <= 160 &&
    typeof project.category === 'string' &&
    project.category.trim().length > 0 &&
    project.category.trim().length <= 80 &&
    typeof project.slug === 'string' &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) &&
    (project.order === undefined ||
      (Number.isSafeInteger(project.order) && project.order >= 0))
  )
}

export async function login(request, response, next) {
  const config = getAdminConfig()

  if (!config) {
    return response.status(503).json({
      message: 'Admin session signing is not configured on the server',
    })
  }

  const email =
    typeof request.body?.email === 'string'
      ? request.body.email.trim().toLowerCase()
      : ''
  const password =
    typeof request.body?.password === 'string' &&
    Buffer.byteLength(request.body.password, 'utf8') <= 72
      ? request.body.password
      : ''

  if (!email || !password) {
    return response.status(401).json({ message: 'Invalid email or password' })
  }

  try {
    const admin = await Admin.findOne({ email }).select('+passwordHash')
    const passwordMatches =
      admin && (await verifyAdminPassword(password, admin.passwordHash))

    if (!passwordMatches) {
      return response.status(401).json({ message: 'Invalid email or password' })
    }

    const token = createAdminToken(admin, config.sessionSecret)
    response.cookie(ADMIN_COOKIE_NAME, token, getAdminCookieOptions())
    response.json({ authenticated: true, email: admin.email })
  } catch (error) {
    next(error)
  }
}

export function logout(_request, response) {
  response.clearCookie(ADMIN_COOKIE_NAME, getAdminCookieOptions())
  response.json({ authenticated: false })
}

export async function changeAdminPassword(request, response, next) {
  const { currentPassword, newPassword } = request.body || {}

  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    Buffer.byteLength(currentPassword || '', 'utf8') > 72 ||
    newPassword.length < 16 ||
    Buffer.byteLength(newPassword, 'utf8') > 72
  ) {
    return response.status(400).json({
      message: 'Enter your current password and a new password of at least 16 characters',
    })
  }

  if (currentPassword === newPassword) {
    return response.status(400).json({
      message: 'Choose a new password that differs from your current password',
    })
  }

  try {
    const admin = await Admin.findById(request.admin._id).select('+passwordHash')
    const passwordMatches =
      admin &&
      admin.sessionVersion === request.admin.sessionVersion &&
      (await verifyAdminPassword(currentPassword, admin.passwordHash))

    if (!passwordMatches) {
      return response.status(401).json({ message: 'Current password is incorrect' })
    }

    const passwordHash = await hashAdminPassword(newPassword)
    const updatedAdmin = await Admin.findOneAndUpdate(
      { _id: admin._id, sessionVersion: admin.sessionVersion },
      {
        $set: { passwordHash },
        $inc: { sessionVersion: 1 },
      },
      { new: true, runValidators: true },
    )
      .select('_id email sessionVersion')
      .lean()

    if (!updatedAdmin) {
      return response.status(409).json({
        message: 'Admin account changed during this request. Sign in again.',
      })
    }

    const config = getAdminConfig()
    const token = createAdminToken(updatedAdmin, config.sessionSecret)
    response.cookie(ADMIN_COOKIE_NAME, token, getAdminCookieOptions())
    response.json({ passwordChanged: true })
  } catch (error) {
    next(error)
  }
}

export async function getAdminContent(_request, response, next) {
  try {
    const portfolio = await Portfolio.findOneAndUpdate(
      { key: 'main' },
      { $setOnInsert: { content: createEmptyPortfolioContent() } },
      { new: true, upsert: true, runValidators: true },
    ).lean()

    response.json({ content: portfolio.content })
  } catch (error) {
    next(error)
  }
}

export async function updateAdminContent(request, response, next) {
  try {
    const content = request.body?.content

    if (
      !isRecord(content) ||
      !isRecord(content.projectDetails) ||
      (content.theme !== undefined && !isValidTheme(content.theme))
    ) {
      return response.status(400).json({
        message: 'Content must contain a projectDetails object and valid theme colors',
      })
    }

    const portfolio = await Portfolio.findOneAndUpdate(
      { key: 'main' },
      { $set: { content } },
      { new: true, runValidators: true },
    ).lean()

    if (!portfolio) {
      return response.status(404).json({ message: 'Portfolio content not found' })
    }

    response.json({ content: portfolio.content })
  } catch (error) {
    next(error)
  }
}

export async function updateAdminContentSection(request, response, next) {
  const { section } = request.params
  const emptyContent = createEmptyPortfolioContent()

  if (
    !Object.prototype.hasOwnProperty.call(emptyContent, section) ||
    section === 'projectDetails' ||
    !Object.prototype.hasOwnProperty.call(request.body || {}, 'value') ||
    (section === 'theme' && !isValidTheme(request.body.value))
  ) {
    return response.status(400).json({
      message: 'Provide a valid portfolio section and value',
    })
  }

  try {
    const portfolio = await Portfolio.findOneAndUpdate(
      { key: 'main' },
      { $set: { [`content.${section}`]: request.body.value } },
      { new: true, runValidators: true },
    ).lean()

    if (!portfolio) {
      return response.status(404).json({ message: 'Portfolio content not found' })
    }

    response.json({ section, value: portfolio.content[section] })
  } catch (error) {
    next(error)
  }
}

export async function saveProject(request, response, next) {
  try {
    const { key } = request.params
    const project = request.body?.project

    if (!isValidProjectKey(key) || !isValidProject(project)) {
      return response.status(400).json({
        message: 'Provide a valid project key, title, and lowercase URL slug',
      })
    }

    const portfolio = await Portfolio.findOne({ key: 'main' }).lean()

    if (!portfolio) {
      return response.status(404).json({ message: 'Portfolio content not found' })
    }

    const projects = isRecord(portfolio.content.projectDetails)
      ? portfolio.content.projectDetails
      : {}
    const duplicateSlug = Object.entries(projects).some(
      ([existingKey, existingProject]) =>
        existingKey !== key && existingProject?.slug === project.slug,
    )

    if (duplicateSlug) {
      return response.status(409).json({
        message: 'Another project already uses this URL slug',
      })
    }

    const updatedPortfolio = await Portfolio.findOneAndUpdate(
      { key: 'main' },
      { $set: { [`content.projectDetails.${key}`]: project } },
      { new: true, runValidators: true },
    ).lean()

    if (!updatedPortfolio) {
      return response.status(404).json({ message: 'Portfolio content not found' })
    }

    response.json({ project: updatedPortfolio.content.projectDetails[key] })
  } catch (error) {
    next(error)
  }
}

export async function reorderProjects(request, response, next) {
  const items = request.body?.items

  if (
    !Array.isArray(items) ||
    items.some(
      (item) =>
        !isRecord(item) ||
        !isValidProjectKey(item.key) ||
        typeof item.category !== 'string' ||
        item.category.trim().length === 0 ||
        item.category.trim().length > 80,
    )
  ) {
    return response.status(400).json({
      message: 'Provide each project key and a valid category in the desired order',
    })
  }

  try {
    const portfolio = await Portfolio.findOne({ key: 'main' }).lean()
    const projects = isRecord(portfolio?.content?.projectDetails)
      ? portfolio.content.projectDetails
      : {}
    const existingKeys = Object.keys(projects)
    const orderedKeys = items.map((item) => item.key)

    if (
      orderedKeys.length !== existingKeys.length ||
      new Set(orderedKeys).size !== orderedKeys.length ||
      existingKeys.some((key) => !orderedKeys.includes(key))
    ) {
      return response.status(409).json({
        message: 'The project list changed. Reload the page and try again.',
      })
    }

    const updates = {}
    items.forEach((item, index) => {
      updates[`content.projectDetails.${item.key}.order`] = index
      updates[`content.projectDetails.${item.key}.category`] = item.category.trim()
    })

    const updatedPortfolio = await Portfolio.findOneAndUpdate(
      { key: 'main' },
      { $set: updates },
      { new: true, runValidators: true },
    ).lean()

    if (!updatedPortfolio) {
      return response.status(404).json({ message: 'Portfolio content not found' })
    }

    response.json({ projectDetails: updatedPortfolio.content.projectDetails })
  } catch (error) {
    next(error)
  }
}

export async function deleteProject(request, response, next) {
  try {
    const { key } = request.params

    if (!isValidProjectKey(key)) {
      return response.status(400).json({ message: 'Invalid project key' })
    }

    const portfolio = await Portfolio.findOne({ key: 'main' }).lean()

    if (!portfolio?.content?.projectDetails?.[key]) {
      return response.status(404).json({ message: 'Project not found' })
    }

    await Portfolio.updateOne(
      { key: 'main' },
      { $unset: { [`content.projectDetails.${key}`]: 1 } },
      { runValidators: true },
    )

    response.json({ deleted: true })
  } catch (error) {
    next(error)
  }
}

export function createCloudinarySignature(_request, response) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return response.status(503).json({
      message: 'Cloudinary uploads are not configured on the server',
    })
  }

  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'portfolio',
    allowed_formats: 'jpg,jpeg,png,webp,gif',
  }

  response.json({
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    params,
    signature: cloudinary.utils.api_sign_request(
      params,
      CLOUDINARY_API_SECRET,
    ),
  })
}

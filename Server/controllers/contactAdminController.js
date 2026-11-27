import mongoose from 'mongoose'
import nodemailer from 'nodemailer'
import ContactMessage from '../models/ContactMessage.js'

const statuses = new Set([
  'New',
  'Unread',
  'Read',
  'Replied',
  'Important',
  'Archived',
  'Spam',
])
const categories = new Set([
  'Job Opportunity',
  'Freelance',
  'Collaboration',
  'General Inquiry',
  'Other',
])

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function cleanText(value, maxLength) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength)
}

export async function listContacts(request, response, next) {
  const page = Math.min(100000, Math.max(1, Number.parseInt(request.query.page, 10) || 1))
  const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 20))
  const filter = {}
  if (request.query.sort && !['newest', 'oldest', 'priority'].includes(request.query.sort)) {
    return response.status(400).json({ message: 'Invalid contact sort order' })
  }

  if (typeof request.query.status === 'string' && request.query.status !== 'all') {
    if (!statuses.has(request.query.status)) {
      return response.status(400).json({ message: 'Invalid contact status' })
    }
    filter.status = request.query.status
  }
  if (typeof request.query.category === 'string' && request.query.category !== 'all') {
    if (!categories.has(request.query.category)) {
      return response.status(400).json({ message: 'Invalid contact category' })
    }
    filter.category = request.query.category
  }
  if (request.query.start || request.query.end) {
    const start = request.query.start ? new Date(request.query.start) : new Date(0)
    const end = request.query.end ? new Date(request.query.end) : new Date()
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return response.status(400).json({ message: 'Invalid contact date range' })
    }
    filter.createdAt = { $gte: start, $lte: end }
  }
  if (typeof request.query.search === 'string' && request.query.search.trim()) {
    const search = escapeRegex(request.query.search.trim().slice(0, 100))
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
      { message: { $regex: search, $options: 'i' } },
    ]
  }

  const sortBy = request.query.sort === 'oldest'
    ? { createdAt: 1 }
    : request.query.sort === 'priority'
      ? { isImportant: -1, createdAt: -1 }
      : { createdAt: -1 }

  try {
    const [items, total] = await Promise.all([
      ContactMessage.find(filter)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
    ])
    response.json({
      items: items.map((item) => ({
        ...item,
        status: item.status || 'New',
        category: item.category || 'Other',
        isImportant: Boolean(item.isImportant),
        notes: item.notes || [],
        replies: item.replies || [],
      })),
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    })
  } catch (error) {
    next(error)
  }
}

export async function getContactStats(_request, response, next) {
  try {
    const monthStart = new Date()
    monthStart.setUTCDate(1)
    monthStart.setUTCHours(0, 0, 0, 0)
    monthStart.setUTCMonth(monthStart.getUTCMonth() - 11)
    const [statusCounts, monthly, total] = await Promise.all([
      ContactMessage.aggregate([
        { $group: { _id: { $ifNull: ['$status', 'New'] }, count: { $sum: 1 } } },
      ]),
      ContactMessage.aggregate([
        {
          $match: {
            createdAt: { $gte: monthStart },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      ContactMessage.countDocuments(),
    ])
    const counts = Object.fromEntries(statusCounts.map(({ _id, count }) => [_id || 'New', count]))
    response.json({
      total,
      new: counts.New || 0,
      unread: counts.Unread || 0,
      replied: counts.Replied || 0,
      important: counts.Important || 0,
      spam: counts.Spam || 0,
      monthly,
    })
  } catch (error) {
    next(error)
  }
}

export function getContactReplyTemplates(_request, response) {
  response.json({
    subject: (process.env.CONTACT_REPLY_SUBJECT_TEMPLATE || 'Re: {{subject}}').slice(0, 200),
    body: (
      process.env.CONTACT_REPLY_BODY_TEMPLATE ||
      'Hi {{name}},\n\nThank you for reaching out. I will get back to you soon.\n\nBest,\nDarshan'
    ).slice(0, 2000),
  })
}

export async function updateContact(request, response, next) {
  const updates = {}
  const { status, category, isImportant } = request.body || {}

  if (status !== undefined) {
    if (!statuses.has(status)) {
      return response.status(400).json({ message: 'Invalid contact status' })
    }
    updates.status = status
    if (status === 'Important') updates.isImportant = true
  }
  if (category !== undefined) {
    if (!categories.has(category)) {
      return response.status(400).json({ message: 'Invalid contact category' })
    }
    updates.category = category
  }
  if (isImportant !== undefined) {
    if (typeof isImportant !== 'boolean') {
      return response.status(400).json({ message: 'Importance must be a boolean value' })
    }
    updates.isImportant = isImportant
    if (isImportant) updates.status = 'Important'
    else if (status === undefined) updates.status = 'Read'
  }
  if (!Object.keys(updates).length) {
    return response.status(400).json({ message: 'Provide a status, category, or importance update' })
  }

  try {
    const contact = await ContactMessage.findByIdAndUpdate(
      request.params.id,
      { $set: updates },
      { new: true, runValidators: true },
    ).lean()
    if (!contact) return response.status(404).json({ message: 'Contact not found' })
    response.json({ contact })
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) {
      return response.status(400).json({ message: 'Invalid contact ID' })
    }
    next(error)
  }
}

export async function addContactNote(request, response, next) {
  const content = typeof request.body?.content === 'string'
    ? cleanText(request.body.content, 2000)
    : ''
  if (!content) return response.status(400).json({ message: 'A note is required' })

  try {
    const contact = await ContactMessage.findByIdAndUpdate(
      request.params.id,
      {
        $push: {
          notes: {
            content,
            adminId: request.admin._id,
            createdAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true },
    ).lean()
    if (!contact) return response.status(404).json({ message: 'Contact not found' })
    response.json({ contact })
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) {
      return response.status(400).json({ message: 'Invalid contact ID' })
    }
    next(error)
  }
}

function createSmtpTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env
  const port = Number(SMTP_PORT)
  const hasUser = Boolean(SMTP_USER)
  const hasPassword = Boolean(SMTP_PASSWORD)
  if (
    !SMTP_HOST ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !SMTP_FROM ||
    hasUser !== hasPassword
  ) {
    return null
  }

  return {
    from: SMTP_FROM,
    transport: nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === 'true',
      auth: SMTP_USER && SMTP_PASSWORD ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
      connectionTimeout: 10000,
      socketTimeout: 20000,
    }),
  }
}

export async function sendContactReply(request, response, next) {
  const subject = typeof request.body?.subject === 'string'
    ? cleanText(request.body.subject.replace(/[\r\n]/g, ' '), 200)
    : ''
  const body = typeof request.body?.body === 'string'
    ? cleanText(request.body.body, 10000)
    : ''
  if (!subject || !body) {
    return response.status(400).json({ message: 'Reply subject and message are required' })
  }
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid contact ID' })
  }

  try {
    const contact = await ContactMessage.findById(request.params.id)
    if (!contact) return response.status(404).json({ message: 'Contact not found' })

    let mailer
    try {
      mailer = createSmtpTransport()
    } catch (error) {
      console.error('Contact reply SMTP configuration is invalid:', error.name)
      return response.status(503).json({ message: 'Email reply settings are invalid on the server' })
    }
    if (!mailer) {
      return response.status(503).json({
        message: 'Email replies are not configured. Set SMTP_HOST, SMTP_PORT, and SMTP_FROM.',
      })
    }

    try {
      await mailer.transport.sendMail({
        from: mailer.from,
        to: contact.email,
        subject,
        text: body,
        replyTo: process.env.SMTP_REPLY_TO || mailer.from,
      })
    } catch (error) {
      console.warn('Contact reply email delivery failed:', error.code || error.name)
      contact.replies.push({
        subject,
        body,
        sentAt: new Date(),
        status: 'failed',
        failureReason: 'Email delivery failed',
      })
      try {
        await contact.save()
      } catch (saveError) {
        console.error('Email delivery failed and its attempt history could not be saved:', saveError.name)
        return response.status(503).json({
          message: 'The email could not be sent and its failure could not be recorded.',
        })
      }
      return response.status(502).json({
        message: 'The email service could not send this reply. The failed attempt was recorded.',
        contact,
      })
    }

    contact.replies.push({ subject, body, sentAt: new Date(), status: 'sent' })
    contact.status = 'Replied'
    try {
      await contact.save()
    } catch (error) {
      console.error('Reply email was sent but its contact history could not be saved:', error.name)
      return response.status(503).json({
        message: 'The email was sent, but its reply history could not be saved. Check the contact record before retrying.',
      })
    }
    response.json({ contact, sent: true })
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) {
      return response.status(400).json({ message: 'Invalid contact ID' })
    }
    next(error)
  }
}

export async function bulkUpdateContacts(request, response, next) {
  const { ids, action } = request.body || {}
  const allowedActions = {
    read: { status: 'Read' },
    unread: { status: 'Unread' },
    important: { status: 'Important', isImportant: true },
    archive: { status: 'Archived' },
    restore: { status: 'Read' },
    spam: { status: 'Spam' },
  }
  if (
    !Array.isArray(ids) ||
    ids.length < 1 ||
    ids.length > 100 ||
    ids.some((id) => !mongoose.isValidObjectId(id)) ||
    (action !== 'delete' && !allowedActions[action])
  ) {
    return response.status(400).json({ message: 'Provide valid contact IDs and a supported action' })
  }

  try {
    const result = action === 'delete'
      ? await ContactMessage.deleteMany({ _id: { $in: ids } })
      : await ContactMessage.updateMany(
          { _id: { $in: ids } },
          { $set: allowedActions[action] },
          { runValidators: true },
        )
    response.json({ modified: result.modifiedCount ?? result.deletedCount, action })
  } catch (error) {
    next(error)
  }
}

export async function deleteContact(request, response, next) {
  try {
    const contact = await ContactMessage.findByIdAndDelete(request.params.id).lean()
    if (!contact) return response.status(404).json({ message: 'Contact not found' })
    response.json({ deleted: true })
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) {
      return response.status(400).json({ message: 'Invalid contact ID' })
    }
    next(error)
  }
}

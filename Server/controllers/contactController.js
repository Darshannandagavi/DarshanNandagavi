import ContactMessage from '../models/ContactMessage.js'

export async function createContactMessage(request, response, next) {
  try {
    const { name, email, message, subject, website } = request.body || {}

    if (typeof website === 'string' && website.trim()) {
      return response.status(400).json({ message: 'Unable to accept this submission' })
    }

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof message !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !message.trim() ||
      name.trim().length > 100 ||
      email.trim().length > 254 ||
      message.trim().length > 5000 ||
      (subject !== undefined &&
        (typeof subject !== 'string' || subject.trim().length > 200))
    ) {
      return response.status(400).json({
        message: 'Name, a valid email address, and message are required',
      })
    }

    const contactMessage = await ContactMessage.create({
      name: name.trim().replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 100),
      email: email.trim().toLowerCase().slice(0, 254),
      message: message.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, 5000),
      subject: typeof subject === 'string'
        ? subject.trim().replace(/[\r\n\u0000-\u001F\u007F]/g, ' ').slice(0, 200)
        : '',
      category: 'General Inquiry',
    })

    response.status(201).json({
      message: 'Your message has been received',
      id: contactMessage.id,
    })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return response.status(400).json({ message: 'Please check your message details' })
    }

    next(error)
  }
}

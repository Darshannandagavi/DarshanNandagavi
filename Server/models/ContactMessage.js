import mongoose from 'mongoose'

const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    status: {
      type: String,
      enum: ['New', 'Unread', 'Read', 'Replied', 'Important', 'Archived', 'Spam'],
      default: 'New',
      index: true,
    },
    category: {
      type: String,
      enum: [
        'Job Opportunity',
        'Freelance',
        'Collaboration',
        'General Inquiry',
        'Other',
      ],
      default: 'Other',
      index: true,
    },
    isImportant: {
      type: Boolean,
      default: false,
    },
    notes: [
      {
        content: { type: String, required: true, maxlength: 2000 },
        adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    replies: [
      {
        subject: { type: String, required: true, maxlength: 200 },
        body: { type: String, required: true, maxlength: 10000 },
        sentAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['sent', 'failed'], default: 'sent' },
        failureReason: { type: String, maxlength: 500 },
      },
    ],
  },
  { timestamps: true },
)

contactMessageSchema.index({ createdAt: -1 })
contactMessageSchema.index({ email: 1, createdAt: -1 })
contactMessageSchema.index({ status: 1, createdAt: -1 })

export default mongoose.model('ContactMessage', contactMessageSchema)

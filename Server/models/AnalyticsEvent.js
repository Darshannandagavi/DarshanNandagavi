import mongoose from 'mongoose'

const analyticsEventSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      minlength: 16,
      maxlength: 80,
    },
    event: {
      type: String,
      required: true,
      enum: [
        'visit',
        'page_view',
        'section_view',
        'project_view',
        'resume_download',
        'contact_submission',
        'external_click',
      ],
    },
    path: { type: String, required: true, maxlength: 300 },
    section: { type: String, maxlength: 100 },
    target: { type: String, maxlength: 120 },
    source: { type: String, maxlength: 255 },
    device: { type: String, enum: ['mobile', 'tablet', 'desktop', 'other'], default: 'other' },
    browser: { type: String, maxlength: 40, default: 'Other' },
    operatingSystem: { type: String, maxlength: 40, default: 'Other' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

analyticsEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 63_072_000 })
analyticsEventSchema.index({ visitorId: 1, createdAt: -1 })
analyticsEventSchema.index({ event: 1, createdAt: -1 })

export default mongoose.model('AnalyticsEvent', analyticsEventSchema)

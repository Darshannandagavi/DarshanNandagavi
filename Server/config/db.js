import mongoose from 'mongoose'

export default async function connectDatabase() {
  const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI

  if (!MONGODB_URI) {
    throw new Error('MONGO_URI or MONGODB_URI must be set in an environment file')
  }

  await mongoose.connect(MONGODB_URI)
  console.log('Connected to MongoDB')
}

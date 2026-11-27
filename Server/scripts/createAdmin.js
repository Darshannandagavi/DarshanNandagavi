import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { createInterface } from 'node:readline/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashAdminPassword } from '../config/adminPassword.js'
import connectDatabase from '../config/db.js'
import Admin from '../models/Admin.js'
import Portfolio from '../models/Portfolio.js'
import { createEmptyPortfolioContent } from '../data/emptyPortfolio.js'

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: resolve(backendDirectory, '.env') })
dotenv.config({ path: resolve(backendDirectory, '..', '.env') })

function readHidden(prompt) {
  const input = process.stdin

  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    return Promise.reject(
      new Error('Run this command in an interactive terminal to enter the password securely'),
    )
  }

  process.stdout.write(prompt)
  input.setRawMode(true)
  input.resume()

  return new Promise((resolveInput, rejectInput) => {
    let value = ''

    const cleanup = () => {
      input.removeListener('data', onData)
      input.setRawMode(false)
      process.stdout.write('\n')
    }

    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          cleanup()
          rejectInput(new Error('Admin setup cancelled'))
          return
        }

        if (character === '\r' || character === '\n') {
          cleanup()
          resolveInput(value)
          return
        }

        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1)
        } else if (character >= ' ') {
          value += character
        }
      }
    }

    input.on('data', onData)
  })
}

async function main() {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  })
  const email = (await readline.question('Admin email: ')).trim().toLowerCase()
  readline.close()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address')
  }

  const password = await readHidden('Admin password (minimum 16 characters): ')
  const confirmation = await readHidden('Confirm password: ')

  if (password.length < 16 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password must be at least 16 characters and no more than 72 UTF-8 bytes')
  }

  if (password !== confirmation) {
    throw new Error('Passwords do not match')
  }

  await connectDatabase()

  if (await Admin.exists({})) {
    throw new Error('An admin account already exists; use the admin page to change its password')
  }

  const passwordHash = await hashAdminPassword(password)
  await Admin.create({ email, passwordHash })
  await Portfolio.updateOne(
    { key: 'main' },
    { $setOnInsert: { content: createEmptyPortfolioContent() } },
    { upsert: true, runValidators: true },
  )
  console.log('Admin account created. Sign in at /admin.')
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  })

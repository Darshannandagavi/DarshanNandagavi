import bcrypt from 'bcryptjs'

const BCRYPT_ROUNDS = 12

export function hashAdminPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export function verifyAdminPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash)
}

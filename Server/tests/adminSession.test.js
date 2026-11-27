import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createAdminToken,
  verifyAdminToken,
} from '../config/adminSession.js'
import {
  hashAdminPassword,
  verifyAdminPassword,
} from '../config/adminPassword.js'

test('admin session tokens verify only with their signing secret', () => {
  const admin = {
    _id: 'admin-id',
    sessionVersion: 3,
  }
  const token = createAdminToken(admin, 'a'.repeat(32))
  const payload = verifyAdminToken(token, 'a'.repeat(32))

  assert.equal(payload?.sub, 'admin-id')
  assert.equal(payload?.sessionVersion, 3)
  assert.equal(verifyAdminToken(token, 'b'.repeat(32)), null)
  assert.equal(verifyAdminToken(`${token}tampered`, 'a'.repeat(32)), null)
})

test('admin passwords are stored as hashes and verified with bcrypt', async () => {
  const password = 'a-strong-password-for-testing'
  const passwordHash = await hashAdminPassword(password)

  assert.notEqual(passwordHash, password)
  assert.equal(await verifyAdminPassword(password, passwordHash), true)
  assert.equal(await verifyAdminPassword('incorrect-password', passwordHash), false)
})

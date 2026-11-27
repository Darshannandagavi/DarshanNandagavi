import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createDefaultHeroAppearance,
  normalizeHeroAppearance,
  validateHeroAppearance,
} from '../config/heroAppearance.js'

test('hero appearance defaults preserve the original hero', () => {
  const defaults = createDefaultHeroAppearance()

  assert.equal(defaults.heroStyleEnabled, false)
  assert.equal(defaults.themeSelectorEnabled, false)
  assert.equal(defaults.defaultTheme, 'original')
  assert.deepEqual(defaults.presets.ocean, {
    waveColor: '#2293d5',
    amplitude: 1.8,
    swell: 25,
    lightAngle: 60,
    speed: 0.2,
  })
})

test('hero appearance accepts complete settings and rejects invalid preset values', () => {
  const settings = createDefaultHeroAppearance()
  settings.heroStyleEnabled = true
  settings.defaultTheme = 'aurora'

  assert.deepEqual(validateHeroAppearance(settings), { settings })

  const invalid = createDefaultHeroAppearance()
  invalid.presets.dune.speed = 2.1
  assert.match(validateHeroAppearance(invalid).error, /dune preset/)
})

test('a disabled Gradient Waves feature cannot publish a wave default', () => {
  const invalid = createDefaultHeroAppearance()
  invalid.defaultTheme = 'ocean'

  assert.match(validateHeroAppearance(invalid).error, /Enable Gradient Waves/)
  assert.equal(
    normalizeHeroAppearance({ heroStyleEnabled: false, defaultTheme: 'ocean' }).defaultTheme,
    'original',
  )
})

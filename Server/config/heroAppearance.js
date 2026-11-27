export const HERO_THEME_NAMES = Object.freeze([
  'original',
  'ocean',
  'dune',
  'dusk',
  'silk',
  'aurora',
])

export const HERO_PRESET_NAMES = Object.freeze([
  'ocean',
  'dune',
  'dusk',
  'silk',
  'aurora',
])

export const DEFAULT_HERO_APPEARANCE = Object.freeze({
  heroStyleEnabled: false,
  themeSelectorEnabled: false,
  defaultTheme: 'original',
  presets: Object.freeze({
    ocean: Object.freeze({
      waveColor: '#2293d5',
      amplitude: 1.8,
      swell: 25,
      lightAngle: 60,
      speed: 0.2,
    }),
    dune: Object.freeze({
      waveColor: '#fb923c',
      amplitude: 3.2,
      swell: 40,
      lightAngle: 60,
      speed: 0.2,
    }),
    dusk: Object.freeze({
      waveColor: '#9333ea',
      amplitude: 2.5,
      swell: 35,
      lightAngle: 60,
      speed: 0.2,
    }),
    silk: Object.freeze({
      waveColor: '#d1d5db',
      amplitude: 2.2,
      swell: 30,
      lightAngle: 60,
      speed: 0.2,
    }),
    aurora: Object.freeze({
      waveColor: '#10b981',
      amplitude: 2.6,
      swell: 38,
      lightAngle: 60,
      speed: 0.2,
    }),
  }),
})

const presetFields = ['waveColor', 'amplitude', 'swell', 'lightAngle', 'speed']
const settingFields = [
  'heroStyleEnabled',
  'themeSelectorEnabled',
  'defaultTheme',
  'presets',
]

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function createDefaultHeroAppearance() {
  return {
    ...DEFAULT_HERO_APPEARANCE,
    presets: Object.fromEntries(
      HERO_PRESET_NAMES.map((name) => [
        name,
        { ...DEFAULT_HERO_APPEARANCE.presets[name] },
      ]),
    ),
  }
}

export function normalizeHeroAppearance(value) {
  const source = isRecord(value) ? value : {}
  const settings = createDefaultHeroAppearance()

  if (typeof source.heroStyleEnabled === 'boolean') {
    settings.heroStyleEnabled = source.heroStyleEnabled
  }
  if (typeof source.themeSelectorEnabled === 'boolean') {
    settings.themeSelectorEnabled = source.themeSelectorEnabled
  }
  if (HERO_THEME_NAMES.includes(source.defaultTheme)) {
    settings.defaultTheme = source.defaultTheme
  }

  if (isRecord(source.presets)) {
    for (const name of HERO_PRESET_NAMES) {
      const preset = source.presets[name]
      if (!isRecord(preset)) continue
      if (typeof preset.waveColor === 'string' && /^#[\da-f]{6}$/i.test(preset.waveColor)) {
        settings.presets[name].waveColor = preset.waveColor
      }
      for (const field of ['amplitude', 'swell', 'lightAngle', 'speed']) {
        const bounds = {
          amplitude: [0, 10],
          swell: [0, 100],
          lightAngle: [0, 360],
          speed: [0, 2],
        }[field]
        if (
          Number.isFinite(preset[field]) &&
          preset[field] >= bounds[0] &&
          preset[field] <= bounds[1]
        ) {
          settings.presets[name][field] = preset[field]
        }
      }
    }
  }

  if (
    !settings.heroStyleEnabled &&
    settings.defaultTheme !== 'original'
  ) {
    settings.defaultTheme = 'original'
  }

  return settings
}

export function validateHeroAppearance(value) {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== settingFields.length ||
    !settingFields.every((field) => Object.hasOwn(value, field))
  ) {
    return { error: 'Provide all hero appearance settings.' }
  }
  if (
    typeof value.heroStyleEnabled !== 'boolean' ||
    typeof value.themeSelectorEnabled !== 'boolean' ||
    !HERO_THEME_NAMES.includes(value.defaultTheme)
  ) {
    return { error: 'Hero settings contain an invalid toggle or default theme.' }
  }
  if (!value.heroStyleEnabled && value.defaultTheme !== 'original') {
    return { error: 'Enable Gradient Waves before selecting a wave theme as default.' }
  }
  if (
    !isRecord(value.presets) ||
    Object.keys(value.presets).length !== HERO_PRESET_NAMES.length ||
    !HERO_PRESET_NAMES.every((name) => Object.hasOwn(value.presets, name))
  ) {
    return { error: 'Provide settings for each Gradient Waves preset.' }
  }

  const presets = {}
  for (const name of HERO_PRESET_NAMES) {
    const preset = value.presets[name]
    if (
      !isRecord(preset) ||
      Object.keys(preset).length !== presetFields.length ||
      !presetFields.every((field) => Object.hasOwn(preset, field)) ||
      typeof preset.waveColor !== 'string' ||
      !/^#[\da-f]{6}$/i.test(preset.waveColor) ||
      !Number.isFinite(preset.amplitude) ||
      preset.amplitude < 0 ||
      preset.amplitude > 10 ||
      !Number.isFinite(preset.swell) ||
      preset.swell < 0 ||
      preset.swell > 100 ||
      !Number.isFinite(preset.lightAngle) ||
      preset.lightAngle < 0 ||
      preset.lightAngle > 360 ||
      !Number.isFinite(preset.speed) ||
      preset.speed < 0 ||
      preset.speed > 2
    ) {
      return { error: `The ${name} preset contains invalid values.` }
    }
    presets[name] = { ...preset }
  }

  return {
    settings: {
      heroStyleEnabled: value.heroStyleEnabled,
      themeSelectorEnabled: value.themeSelectorEnabled,
      defaultTheme: value.defaultTheme,
      presets,
    },
  }
}

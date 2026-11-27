export const HERO_THEME_OPTIONS = [
  { id: 'original', label: 'Original', color: null },
  { id: 'ocean', label: 'Ocean', color: '#2293d5' },
  { id: 'dune', label: 'Dune', color: '#fb923c' },
  { id: 'dusk', label: 'Dusk', color: '#9333ea' },
  { id: 'silk', label: 'Silk', color: '#d1d5db' },
  { id: 'aurora', label: 'Aurora', color: '#10b981' },
]

export const HERO_PRESET_NAMES = HERO_THEME_OPTIONS
  .filter(({ id }) => id !== 'original')
  .map(({ id }) => id)

export const DEFAULT_HERO_APPEARANCE = {
  heroStyleEnabled: false,
  themeSelectorEnabled: false,
  defaultTheme: 'original',
  presets: {
    ocean: {
      waveColor: '#2293d5',
      amplitude: 1.8,
      swell: 25,
      lightAngle: 60,
      speed: 0.2,
    },
    dune: {
      waveColor: '#fb923c',
      amplitude: 3.2,
      swell: 40,
      lightAngle: 60,
      speed: 0.2,
    },
    dusk: {
      waveColor: '#9333ea',
      amplitude: 2.5,
      swell: 35,
      lightAngle: 60,
      speed: 0.2,
    },
    silk: {
      waveColor: '#d1d5db',
      amplitude: 2.2,
      swell: 30,
      lightAngle: 60,
      speed: 0.2,
    },
    aurora: {
      waveColor: '#10b981',
      amplitude: 2.6,
      swell: 38,
      lightAngle: 60,
      speed: 0.2,
    },
  },
}

export function cloneHeroAppearance(settings = DEFAULT_HERO_APPEARANCE) {
  return {
    ...settings,
    presets: Object.fromEntries(
      HERO_PRESET_NAMES.map((name) => [
        name,
        { ...settings.presets[name] },
      ]),
    ),
  }
}

export const DEFAULT_THEME = {
  primary: '#10a37f',
  primaryHover: '#0d8c6d',
  bgPrimary: '#171717',
  bgSecondary: '#1b1b1b',
  bgCard: '#1e1e1e',
  textPrimary: '#e8e8e8',
  textSecondary: '#a3a3a3',
  borderColor: '#333333',
}

export const PRESET_THEMES = [
  {
    name: 'Original',
    mode: 'dark',
    description: 'Original emerald palette',
    colors: DEFAULT_THEME,
  },
  {
    name: 'Graphite Mint',
    mode: 'dark',
    description: 'Cool mint on graphite',
    colors: {
      primary: '#63d5b5',
      primaryHover: '#43b996',
      bgPrimary: '#101114',
      bgSecondary: '#15181d',
      bgCard: '#191c21',
      textPrimary: '#eff2f5',
      textSecondary: '#a0a8b3',
      borderColor: '#303640',
    },
  },
  {
    name: 'Google Dark',
    mode: 'dark',
    description: 'Material-inspired blue',
    colors: {
      primary: '#8ab4f8',
      primaryHover: '#aecbfa',
      bgPrimary: '#202124',
      bgSecondary: '#242529',
      bgCard: '#292a2d',
      textPrimary: '#e8eaed',
      textSecondary: '#9aa0a6',
      borderColor: '#3c4043',
    },
  },
  {
    name: 'Midnight Violet',
    mode: 'dark',
    description: 'Soft violet on deep plum',
    colors: {
      primary: '#b8a1ff',
      primaryHover: '#c9b8ff',
      bgPrimary: '#15121e',
      bgSecondary: '#1b1727',
      bgCard: '#201b2d',
      textPrimary: '#f3efff',
      textSecondary: '#b2a9c5',
      borderColor: '#3d354f',
    },
  },
  {
    name: 'Evergreen',
    mode: 'dark',
    description: 'Calm forest green',
    colors: {
      primary: '#80cfae',
      primaryHover: '#9cdec0',
      bgPrimary: '#101a16',
      bgSecondary: '#142119',
      bgCard: '#182720',
      textPrimary: '#e7f2eb',
      textSecondary: '#a2b7aa',
      borderColor: '#31473b',
    },
  },
  {
    name: 'Google Light',
    mode: 'light',
    description: 'Clean Google-inspired blue',
    colors: {
      primary: '#1a73e8',
      primaryHover: '#1557b0',
      bgPrimary: '#f8f9fa',
      bgSecondary: '#f1f3f4',
      bgCard: '#ffffff',
      textPrimary: '#202124',
      textSecondary: '#5f6368',
      borderColor: '#dadce0',
    },
  },
  {
    name: 'Cream & Sage',
    mode: 'light',
    description: 'Warm cream with natural green',
    colors: {
      primary: '#55745f',
      primaryHover: '#405b49',
      bgPrimary: '#f6f1e7',
      bgSecondary: '#eee8dc',
      bgCard: '#fffaf1',
      textPrimary: '#282c25',
      textSecondary: '#72766d',
      borderColor: '#ded6c9',
    },
  },
  {
    name: 'Warm Sand',
    mode: 'light',
    description: 'Soft ivory and terracotta',
    colors: {
      primary: '#bd6b4d',
      primaryHover: '#9f543a',
      bgPrimary: '#fbf5ee',
      bgSecondary: '#f3eae0',
      bgCard: '#ffffff',
      textPrimary: '#302820',
      textSecondary: '#81766a',
      borderColor: '#e8ddd0',
    },
  },
  {
    name: 'Soft Lavender',
    mode: 'light',
    description: 'Airy lavender with violet',
    colors: {
      primary: '#7556c9',
      primaryHover: '#6043ad',
      bgPrimary: '#f6f4fb',
      bgSecondary: '#eeeaf7',
      bgCard: '#ffffff',
      textPrimary: '#282537',
      textSecondary: '#736f82',
      borderColor: '#e2ddef',
    },
  },
  {
    name: 'Paper & Cobalt',
    mode: 'light',
    description: 'Bright paper and rich blue',
    colors: {
      primary: '#3568d4',
      primaryHover: '#2755b4',
      bgPrimary: '#f4f7fb',
      bgSecondary: '#eaf0f8',
      bgCard: '#ffffff',
      textPrimary: '#202a3a',
      textSecondary: '#687386',
      borderColor: '#dce3ed',
    },
  },
  {
    name: 'Apple Minimal Light',
    mode: 'light',
    description: 'Cupertino Clean',
    colors: {
      primary: '#0071E3',
      primaryHover: '#0077ED',
      bgPrimary: '#F5F5F7',
      bgSecondary: '#E8E8ED',
      bgCard: '#FFFFFF',
      textPrimary: '#1D1D1F',
      textSecondary: '#86868B',
      borderColor: '#D2D2D7',
    },
  },
  {
    name: 'Apple Space Gray Dark',
    mode: 'dark',
    description: 'Pro Display',
    colors: {
      primary: '#2997FF',
      primaryHover: '#0071E3',
      bgPrimary: '#161617',
      bgSecondary: '#1D1D1F',
      bgCard: '#242426',
      textPrimary: '#F5F5F7',
      textSecondary: '#A1A1A6',
      borderColor: '#38383A',
    },
  },
  {
    name: 'Apple Midnight Graphite',
    mode: 'dark',
    description: 'Deep black and graphite',
    colors: {
      primary: '#0A84FF',
      primaryHover: '#409CFF',
      bgPrimary: '#000000',
      bgSecondary: '#121212',
      bgCard: '#1C1C1E',
      textPrimary: '#FFFFFF',
      textSecondary: '#8E8E93',
      borderColor: '#2C2C2E',
    },
  },
  {
    name: 'Google Workspace Classic',
    mode: 'light',
    description: 'Workspace blue and clean white',
    colors: {
      primary: '#1A73E8',
      primaryHover: '#1557B0',
      bgPrimary: '#F8F9FA',
      bgSecondary: '#F1F3F4',
      bgCard: '#FFFFFF',
      textPrimary: '#202124',
      textSecondary: '#5F6368',
      borderColor: '#DADCE0',
    },
  },
  {
    name: 'Google Pixel Sage',
    mode: 'light',
    description: 'Material You green',
    colors: {
      primary: '#3B693A',
      primaryHover: '#245124',
      bgPrimary: '#F4F6F0',
      bgSecondary: '#E3E8DE',
      bgCard: '#FFFFFF',
      textPrimary: '#191D17',
      textSecondary: '#5C6356',
      borderColor: '#D4DACD',
    },
  },
  {
    name: 'Google Pixel Coral',
    mode: 'light',
    description: 'Material You tonal warmth',
    colors: {
      primary: '#B83824',
      primaryHover: '#962817',
      bgPrimary: '#FAF3F0',
      bgSecondary: '#F2E4DF',
      bgCard: '#FFFFFF',
      textPrimary: '#241916',
      textSecondary: '#665551',
      borderColor: '#E6D3CD',
    },
  },
  {
    name: 'Google Pixel Slate Dark',
    mode: 'dark',
    description: 'Material dark blue',
    colors: {
      primary: '#8AB4F8',
      primaryHover: '#ADC6FF',
      bgPrimary: '#202124',
      bgSecondary: '#292A2D',
      bgCard: '#303134',
      textPrimary: '#E8EAED',
      textSecondary: '#9AA0A6',
      borderColor: '#3C4043',
    },
  },
  {
    name: 'Google Forest Dark',
    mode: 'dark',
    description: 'Material tonal forest',
    colors: {
      primary: '#A1D39A',
      primaryHover: '#BAE4B4',
      bgPrimary: '#131812',
      bgSecondary: '#1A2118',
      bgCard: '#222B20',
      textPrimary: '#E1E7DE',
      textSecondary: '#9AA497',
      borderColor: '#313B2E',
    },
  },
]

export const THEME_PRESETS = PRESET_THEMES

function getContrastColor(hexColor) {
  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hexColor.slice(offset, offset + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  const luminance =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const lightContrast = 1.05 / (luminance + 0.05)
  const darkContrast = (luminance + 0.05) / 0.05
  return lightContrast >= darkContrast ? '#ffffff' : '#000000'
}

export function normalizeTheme(theme) {
  const legacyTheme = {
    primaryHover: theme?.primary,
    bgPrimary: theme?.background,
    bgSecondary: theme?.card ?? theme?.background,
    bgCard: theme?.card,
    textPrimary: theme?.text,
    textSecondary: theme?.muted,
    borderColor: theme?.border,
  }

  return Object.fromEntries(
    Object.entries(DEFAULT_THEME).map(([key, defaultValue]) => {
      const value = theme?.[key] ?? legacyTheme[key]
      return [
        key,
        typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
          ? value
          : defaultValue,
      ]
    }),
  )
}

export function applyPortfolioTheme(theme) {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  const colors = normalizeTheme(theme)
  root.style.setProperty('--theme-on-primary', getContrastColor(colors.primary))
  root.style.setProperty(
    '--theme-on-primary-hover',
    getContrastColor(colors.primaryHover),
  )
  const cssProperties = {
    primary: ['--theme-primary'],
    primaryHover: ['--theme-primary-hover', '--theme-primary-strong'],
    bgPrimary: ['--theme-bg-primary', '--theme-background'],
    bgSecondary: ['--theme-bg-secondary', '--theme-surface'],
    bgCard: ['--theme-bg-card', '--theme-card'],
    textPrimary: ['--theme-text-primary', '--theme-text'],
    textSecondary: ['--theme-text-secondary', '--theme-muted'],
    borderColor: ['--theme-border-color', '--theme-border'],
  }
  const rgbProperties = {
    primary: ['--theme-primary-rgb'],
    primaryHover: ['--theme-primary-hover-rgb'],
    bgPrimary: ['--theme-bg-primary-rgb', '--theme-background-rgb'],
    bgSecondary: ['--theme-bg-secondary-rgb', '--theme-surface-rgb'],
    bgCard: ['--theme-bg-card-rgb', '--theme-card-rgb'],
    textPrimary: ['--theme-text-primary-rgb', '--theme-text-rgb'],
    textSecondary: ['--theme-text-secondary-rgb', '--theme-muted-rgb'],
    borderColor: ['--theme-border-color-rgb', '--theme-border-rgb'],
  }

  for (const [key, color] of Object.entries(colors)) {
    const red = Number.parseInt(color.slice(1, 3), 16)
    const green = Number.parseInt(color.slice(3, 5), 16)
    const blue = Number.parseInt(color.slice(5, 7), 16)
    for (const property of cssProperties[key]) {
      root.style.setProperty(property, color)
    }
    for (const property of rgbProperties[key]) {
      root.style.setProperty(property, `${red}, ${green}, ${blue}`)
    }
  }
}

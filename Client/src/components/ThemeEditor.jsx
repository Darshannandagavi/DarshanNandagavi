import { PRESET_THEMES } from '../theme'
import './ThemeEditor.css'

const colorLabels = {
  primary: 'Primary accent',
  primaryHover: 'Primary hover',
  bgPrimary: 'Main background',
  bgSecondary: 'Secondary background',
  bgCard: 'Card surface',
  textPrimary: 'Main text',
  textSecondary: 'Secondary text',
  borderColor: 'Borders',
}

const presetGroups = [
  {
    name: 'Dark themes',
    mode: 'dark',
  },
  {
    name: 'Light themes',
    mode: 'light',
  },
]

export default function ThemeEditor({ value, onChange, onSave, onReset, saving }) {
  function updateColor(key, color) {
    onChange({ ...value, [key]: color })
  }

  function isPresetSelected(colors) {
    return Object.keys(colors).every(
      (key) => value[key]?.toLowerCase() === colors[key].toLowerCase(),
    )
  }

  return (
    <div className="theme-editor">
      {presetGroups.map((group) => (
        <section
          aria-label={group.name}
          className="theme-preset-group"
          key={group.mode}
        >
          <h3 className="theme-preset-heading">{group.name}</h3>
          <div className="theme-editor-presets">
            {PRESET_THEMES.filter((preset) => preset.mode === group.mode).map(
              (preset) => (
                <button
                  aria-pressed={isPresetSelected(preset.colors)}
                  className={`theme-preset ${isPresetSelected(preset.colors) ? 'is-selected' : ''}`}
                  key={preset.name}
                  onClick={() => onChange(preset.colors)}
                  style={{
                    '--preset-accent': preset.colors.primary,
                    '--preset-border': preset.colors.borderColor,
                    backgroundColor: preset.colors.bgCard,
                    color: preset.colors.textPrimary,
                  }}
                  type="button"
                >
                  <span className="theme-preset-swatches" aria-hidden="true">
                    {['bgPrimary', 'primary', 'bgCard', 'textPrimary'].map((key) => (
                      <span
                        key={key}
                        style={{ backgroundColor: preset.colors[key] }}
                      />
                    ))}
                  </span>
                  <span className="theme-preset-copy">
                    <strong>{preset.name}</strong>
                    <small>{preset.description}</small>
                  </span>
                </button>
              ),
            )}
          </div>
        </section>
      ))}

      <div className="theme-editor-colors">
        {Object.entries(colorLabels).map(([key, label]) => (
          <label className="theme-color-control" key={key}>
            <span>{label}</span>
            <span className="theme-color-input">
              <input
                aria-label={`${label} color`}
                onChange={(event) => updateColor(key, event.target.value)}
                type="color"
                value={value[key]}
              />
              <code>{value[key].toUpperCase()}</code>
            </span>
          </label>
        ))}
      </div>

      <div className="theme-editor-actions">
        <button
          className="theme-reset-button"
          disabled={saving}
          onClick={onReset}
          type="button"
        >
          Reset to Original
        </button>
        <button
          className="theme-save-button"
          disabled={saving}
          onClick={onSave}
          type="button"
        >
          {saving ? 'Saving...' : 'Save colors'}
        </button>
      </div>
    </div>
  )
}

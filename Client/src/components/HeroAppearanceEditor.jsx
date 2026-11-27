import { lazy, Suspense, useEffect, useState } from 'react'
import {
  cloneHeroAppearance,
  DEFAULT_HERO_APPEARANCE,
  HERO_PRESET_NAMES,
  HERO_THEME_OPTIONS,
} from '../data/heroAppearance'

const GradientWaves = lazy(() => import('./GradientWaves'))

function updatePreset(settings, presetName, field, value) {
  return {
    ...settings,
    presets: {
      ...settings.presets,
      [presetName]: {
        ...settings.presets[presetName],
        [field]: value,
      },
    },
  }
}

function formatPresetValue(field, value) {
  return field === 'speed' ? value.toFixed(2) : value
}

export default function HeroAppearanceEditor({ request, onSettingsSaved }) {
  const [settings, setSettings] = useState(null)
  const [draft, setDraft] = useState(null)
  const [selectedPreset, setSelectedPreset] = useState('ocean')
  const [previewTheme, setPreviewTheme] = useState('ocean')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true

    async function loadSettings() {
      setLoading(true)
      setError('')
      try {
        const result = await request('/hero-appearance')
        if (!active) return
        const loaded = cloneHeroAppearance(result.settings || DEFAULT_HERO_APPEARANCE)
        setSettings(loaded)
        setDraft(loaded)
        if (loaded.defaultTheme !== 'original') {
          setPreviewTheme(loaded.defaultTheme)
          setSelectedPreset(loaded.defaultTheme)
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load hero settings.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSettings()
    return () => {
      active = false
    }
  }, [request])

  function updateDraft(updater) {
    setDraft((current) => updater(current))
    setError('')
    setNotice('')
  }

  function choosePreview(theme) {
    setPreviewTheme(theme)
    if (theme !== 'original') setSelectedPreset(theme)
  }

  async function saveSettings() {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await request('/hero-appearance', {
        method: 'PUT',
        body: JSON.stringify({ settings: draft }),
      })
      const saved = cloneHeroAppearance(result.settings)
      setSettings(saved)
      setDraft(saved)
      onSettingsSaved?.(saved)
      setNotice('Hero appearance settings saved.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to save hero settings.')
    } finally {
      setSaving(false)
    }
  }

  async function resetSettings() {
    if (!window.confirm('Restore the original hero and reset all Gradient Waves settings?')) {
      return
    }

    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await request('/hero-appearance/reset', { method: 'POST' })
      const reset = cloneHeroAppearance(result.settings || DEFAULT_HERO_APPEARANCE)
      setSettings(reset)
      setDraft(reset)
      setPreviewTheme('original')
      setSelectedPreset('ocean')
      onSettingsSaved?.(reset)
      setNotice('Original hero restored. Gradient Waves and the theme selector are off.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to reset hero settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="admin-empty" role="status">Loading hero appearance settings…</p>
  }

  if (!draft) {
    return <p className="admin-alert admin-alert-error" role="alert">{error}</p>
  }

  const selectedPresetSettings = draft.presets[selectedPreset]
  const previewPresetSettings = draft.presets[previewTheme]
  const hasChanges = JSON.stringify(settings) !== JSON.stringify(draft)

  return (
    <section className="admin-panel hero-appearance-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Hero appearance</h2>
          <p className="admin-muted">
            Configure optional Gradient Waves themes. The original hero stays active until you enable this style.
          </p>
        </div>
        <div className="hero-appearance-actions">
          <button
            className="admin-button"
            type="button"
            disabled={saving}
            onClick={resetSettings}
          >
            Reset to original
          </button>
          <button
            className="admin-button admin-button-primary"
            type="button"
            disabled={saving || !hasChanges}
            onClick={saveSettings}
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </div>

      {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
      {notice && <p className="admin-alert admin-alert-success" role="status">{notice}</p>}

      <div className="hero-appearance-toggles">
        <label className="hero-appearance-toggle">
          <span>
            <strong>Enable Gradient Waves</strong>
            <small>Allow the hero to use the configured animated wave themes.</small>
          </span>
          <input
            type="checkbox"
            checked={draft.heroStyleEnabled}
            onChange={(event) =>
              updateDraft((current) => ({
                ...current,
                heroStyleEnabled: event.target.checked,
                defaultTheme: event.target.checked ? current.defaultTheme : 'original',
              }))
            }
          />
        </label>

        <label className="hero-appearance-toggle">
          <span>
            <strong>Show the visitor theme selector</strong>
            <small>Visitors can choose a theme and keep their selection in this browser.</small>
          </span>
          <input
            type="checkbox"
            checked={draft.themeSelectorEnabled}
            onChange={(event) =>
              updateDraft((current) => ({
                ...current,
                themeSelectorEnabled: event.target.checked,
              }))
            }
          />
        </label>
      </div>

      <label className="hero-settings-default">
        <span>Default hero theme</span>
        <select
          value={draft.defaultTheme}
          onChange={(event) =>
            updateDraft((current) => ({
              ...current,
              defaultTheme: event.target.value,
            }))
          }
        >
          {HERO_THEME_OPTIONS
            .filter(({ id }) => id === 'original' || draft.heroStyleEnabled)
            .map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>

      <section className="hero-appearance-preview" aria-label="Hero theme preview">
        <div className="hero-appearance-preview-heading">
          <div>
            <h3>Theme preview</h3>
            <p className="admin-muted">Choose a theme below to preview its current settings before saving.</p>
          </div>
          <span>Preview only · not published</span>
        </div>
        <div
          className={`hero-appearance-preview-canvas${previewTheme === 'original' ? ' is-original' : ''}`}
          style={previewPresetSettings
            ? {
                backgroundImage: `linear-gradient(135deg, ${previewPresetSettings.waveColor}66, transparent 70%)`,
              }
            : undefined}
        >
          {previewPresetSettings ? (
            <Suspense fallback={<span className="hero-preview-fallback">Loading wave preview…</span>}>
              <GradientWaves
                className="hero-preview-waves"
                horizonColor={previewPresetSettings.waveColor}
                waveColor={previewPresetSettings.waveColor}
                amplitude={previewPresetSettings.amplitude}
                swell={previewPresetSettings.swell}
                lightAngle={previewPresetSettings.lightAngle}
                speed={previewPresetSettings.speed}
                quality="low"
                dpr={1}
                intro={false}
                mouseInteraction={false}
                swellOnClick={false}
              />
            </Suspense>
          ) : (
            <span className="hero-preview-original">
              Original hero · remains the default until Gradient Waves is enabled
            </span>
          )}
        </div>
      </section>

      <div className="hero-appearance-theme-grid" aria-label="Available hero themes">
        {HERO_THEME_OPTIONS.map(({ id, label, color }) => (
          <button
            key={id}
            type="button"
            className={`hero-appearance-theme-card${previewTheme === id ? ' is-active' : ''}`}
            aria-pressed={previewTheme === id}
            onClick={() => choosePreview(id)}
          >
            <span
              className="hero-appearance-theme-color"
              style={color ? { '--hero-appearance-color': color } : undefined}
              aria-hidden="true"
            />
            <span>{label}</span>
            {id !== 'original' && (
              <small>
                {draft.presets[id].waveColor.toUpperCase()}
              </small>
            )}
          </button>
        ))}
      </div>

      <section className="hero-preset-editor">
        <div>
          <h3>Gradient Waves presets</h3>
          <p className="admin-muted">Adjust each preset independently. Wave themes cannot be selected publicly until Gradient Waves is enabled.</p>
        </div>

        <label className="hero-settings-default">
          <span>Preset to configure</span>
          <select
            value={selectedPreset}
            onChange={(event) => setSelectedPreset(event.target.value)}
          >
            {HERO_PRESET_NAMES.map((name) => (
              <option key={name} value={name}>
                {HERO_THEME_OPTIONS.find((theme) => theme.id === name)?.label || name}
              </option>
            ))}
          </select>
        </label>

        <div className="hero-preset-controls">
          <label className="hero-preset-color">
            <span>Wave color</span>
            <input
              type="color"
              value={selectedPresetSettings.waveColor}
              onChange={(event) =>
                updateDraft((current) =>
                  updatePreset(current, selectedPreset, 'waveColor', event.target.value),
                )
              }
            />
            <small>{selectedPresetSettings.waveColor.toUpperCase()}</small>
          </label>

          {[
            ['amplitude', 'Amplitude', 0, 10, 0.1],
            ['swell', 'Swell', 0, 100, 1],
            ['lightAngle', 'Light angle', 0, 360, 1],
            ['speed', 'Animation speed', 0, 2, 0.05],
          ].map(([field, label, min, max, step]) => (
            <label className="hero-preset-range" key={field}>
              <span>{label}</span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={selectedPresetSettings[field]}
                onChange={(event) =>
                  updateDraft((current) =>
                    updatePreset(current, selectedPreset, field, Number(event.target.value)),
                  )
                }
              />
              <output>{formatPresetValue(field, selectedPresetSettings[field])}</output>
            </label>
          ))}
        </div>
      </section>
    </section>
  )
}

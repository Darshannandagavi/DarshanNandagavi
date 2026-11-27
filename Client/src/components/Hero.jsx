import { lazy, Suspense, useState } from 'react'
import {
  FiArrowDown,
  FiGithub,
  FiLinkedin,
  FiMail,
} from 'react-icons/fi'
import ParticlesBg from './ParticlesBg'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import { HERO_THEME_OPTIONS } from '../data/heroAppearance'
import '../Styles/Hero.css'
import { trackPortfolioEvent } from '../utils/analytics'

const GradientWaves = lazy(() => import('./GradientWaves'))
const heroThemeStorageKey = 'portfolio-hero-theme'
const heroThemeIds = new Set(HERO_THEME_OPTIONS.map(({ id }) => id))

function readSavedHeroTheme() {
  try {
    const savedTheme = window.localStorage.getItem(heroThemeStorageKey)
    return heroThemeIds.has(savedTheme) ? savedTheme : null
  } catch (error) {
    console.warn('Unable to read the saved hero theme:', error)
    return null
  }
}

export default function Hero({ isSmartEdit = false }) {
  const { portfolio, heroAppearance } = usePortfolio()
  const [visitorTheme, setVisitorTheme] = useState(readSavedHeroTheme)
  const { identity } = portfolio
  const gradientWavesEnabled = heroAppearance?.heroStyleEnabled === true
  const availableThemes = gradientWavesEnabled
    ? HERO_THEME_OPTIONS
    : HERO_THEME_OPTIONS.slice(0, 1)
  const availableThemeIds = new Set(availableThemes.map(({ id }) => id))
  const preferredTheme = availableThemeIds.has(visitorTheme)
    ? visitorTheme
    : heroAppearance?.defaultTheme
  const activeTheme = gradientWavesEnabled &&
    availableThemeIds.has(preferredTheme)
    ? preferredTheme
    : 'original'
  const activePreset = heroAppearance?.presets?.[activeTheme]
  const isGradientWavesActive = activeTheme !== 'original' && Boolean(activePreset)
  const copy = {
    ...portfolioSectionCopyDefaults.hero,
    ...portfolio.sectionCopy?.hero,
  }
  const projectCount = Object.keys(portfolio.projectDetails || {}).length
  const fullNameDetails = identity.preferredName &&
    identity.fullName.startsWith(identity.preferredName)
    ? identity.fullName.slice(identity.preferredName.length).trim()
    : identity.fullName
  const socialProfiles = [
    { label: 'GitHub', url: identity.github, Icon: FiGithub },
    { label: 'LinkedIn', url: identity.linkedin, Icon: FiLinkedin },
    { label: 'Email', url: identity.email ? `mailto:${identity.email}` : '', Icon: FiMail },
  ].filter((profile) => profile.url)

  const scrollToSection = (sectionId) => {
    document
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: 'smooth' })
  }

  const openExternalPage = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  function selectHeroTheme(theme) {
    if (!availableThemeIds.has(theme)) return
    setVisitorTheme(theme)
    try {
      window.localStorage.setItem(heroThemeStorageKey, theme)
    } catch (error) {
      console.warn('Unable to save the selected hero theme:', error)
    }
  }

  return (
    <section
      id="hero"
      className={`hero-section${isGradientWavesActive ? ' hero-section--gradient-waves' : ''}`}
      data-hero-theme={activeTheme}
      aria-labelledby="hero-title"
    >
      <div
        className="hero-bg-container"
        aria-hidden="true"
        style={isGradientWavesActive
          ? {
              backgroundImage: `linear-gradient(135deg, ${activePreset.waveColor}66, transparent 68%)`,
            }
          : undefined}
      >
        {isGradientWavesActive ? (
          <Suspense fallback={null}>
            <GradientWaves
              className="hero-gradient-waves"
              horizonColor={activePreset.waveColor}
              waveColor={activePreset.waveColor}
              amplitude={activePreset.amplitude}
              swell={activePreset.swell}
              lightAngle={activePreset.lightAngle}
              speed={activePreset.speed}
              quality="low"
              dpr={1.25}
              intro={false}
              mouseInteraction={false}
              swellOnClick={false}
            />
          </Suspense>
        ) : (
          <ParticlesBg />
        )}
      </div>

      <div className="hero-content">
        <main className="hero-inner">
          <header className="hero-header">
            {identity.currentStatus && (
              <div className="hero-badge">
                <span className="hero-badge-dot" aria-hidden="true" />
                <span>{identity.currentStatus}</span>
              </div>
            )}

            <h1 id="hero-title" className="hero-heading">
              {identity.preferredName && (
                <span className="hero-line hero-line-1">
                  <span className="hero-line-1-prefix">
                    {copy.greetingPrefix}
                  </span>{' '}
                  <span className="hero-line-1-name">
                    {identity.preferredName}
                  </span>
                </span>
              )}
              {fullNameDetails && (
                <span className="hero-line hero-line-2">{fullNameDetails}</span>
              )}
            </h1>

            {identity.occupation && (
              <p className="hero-subtitle">{identity.occupation}</p>
            )}

            {portfolio.objective && (
              <p className="hero-description">{portfolio.objective}</p>
            )}
          </header>

          <nav className="hero-actions" aria-label="Portfolio actions">
            {identity.resumeUrl && (
              <a
                href={identity.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="hero-button hero-button-primary"
                style={{ textDecoration: 'none' }}
                onClick={() => trackPortfolioEvent('resume_download')}
              >
                Download Resume
              </a>
            )}

            {projectCount > 0 && (
              <button
                type="button"
                className="hero-button hero-button-outline"
                onClick={() => scrollToSection('projects')}
              >
                View my projects
              </button>
            )}
          </nav>

          {heroAppearance?.themeSelectorEnabled === true && (
            <nav className="hero-theme-selector" aria-label="Hero background theme">
              {availableThemes.map(({ id, label, color }) => (
                <button
                  key={id}
                  type="button"
                  className={`hero-theme-option${activeTheme === id ? ' is-active' : ''}`}
                  aria-pressed={activeTheme === id}
                  onClick={() => selectHeroTheme(id)}
                >
                  <span
                    className="hero-theme-swatch"
                    style={color ? { '--hero-theme-swatch': color } : undefined}
                    aria-hidden="true"
                  />
                  {label}
                </button>
              ))}
            </nav>
          )}

          {socialProfiles.length > 0 && (
            <nav className="hero-social-nav" aria-label="Social profiles">
              {socialProfiles.map(({ label, url, Icon }) => (
                <button
                  key={label}
                  type="button"
                  className="hero-social-button"
                  aria-label={label === 'Email' ? 'Send an email' : `Open ${label} profile`}
                  title={label}
                  onClick={() => {
                    trackPortfolioEvent('external_click', { target: label.toLowerCase() })
                    label === 'Email'
                      ? window.location.assign(url)
                      : openExternalPage(url)
                  }}
                >
                  <Icon size={17} aria-hidden="true" />
                </button>
              ))}
            </nav>
          )}
        </main>

        <figure
          className="hero-photo"
          data-smart-edit-section={isSmartEdit ? 'identity' : undefined}
          data-smart-edit-path={isSmartEdit ? 'profileImage' : undefined}
        >
          <div className="hero-photo-glow" aria-hidden="true" />

          {identity.profileImage && (
            <img
              src={identity.profileImage}
              alt={identity.fullName}
              className="hero-photo-img"
              data-smart-edit-section="identity"
              data-smart-edit-path="profileImage"
            />
          )}
          {!identity.profileImage && isSmartEdit && (
            <div
              className="smart-edit-image-drop-target"
              data-smart-edit-section="identity"
              data-smart-edit-path="profileImage"
            >
              Drop or paste profile photo
            </div>
          )}

          {(identity.location || identity.currentStatus) && (
            <figcaption className="hero-photo-caption">
              {identity.location && (
                <span>
                  {copy.locationPrefix}{' '}
                  <span>{identity.location}</span>
                </span>
              )}
              {identity.currentStatus && <strong>{identity.currentStatus}</strong>}
            </figcaption>
          )}
        </figure>
      </div>

      <button
        type="button"
        className="scroll-indicator"
        aria-label="Scroll to the about section"
        onClick={() => scrollToSection("about")}
      >
        <span>Explore</span>
        <FiArrowDown size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
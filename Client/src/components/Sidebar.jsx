import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  FiAward,
  FiBookOpen,
  FiBriefcase,
  FiCode,
  FiCommand,
  FiGithub,
  FiGlobe,
  FiGrid,
  FiHeart,
  FiHome,
  FiLinkedin,
  FiMail,
  FiMenu,
  FiMessageCircle,
  FiTool,
  FiUser,
  FiVolume2,
  FiVolumeX,
  FiX,
} from 'react-icons/fi'
import { usePortfolio } from '../context/PortfolioContext'
import '../Styles/Sidebar.css'
import { trackPortfolioEvent } from '../utils/analytics'
import { isSoundEnabled, playClick, playHover, toggleSound } from '../utils/soundEngine'

const portfolioSidebarLinks = [
  {
    label: 'Home',
    sectionId: 'hero',
    icon: FiHome,
  },
  {
    label: 'About',
    sectionId: 'about',
    icon: FiUser,
  },
  {
    label: 'Experience',
    sectionId: 'experience',
    icon: FiBriefcase,
  },
  {
    label: 'Education',
    sectionId: 'education',
    icon: FiBookOpen,
  },
  {
    label: 'Skills',
    sectionId: 'skills',
    icon: FiCode,
  },
  {
    label: 'Projects',
    sectionId: 'projects',
    icon: FiGrid,
  },
  {
    label: 'Certifications',
    sectionId: 'certifications',
    icon: FiAward,
  },
  {
    label: 'Achievements',
    sectionId: 'achievements',
    icon: FiTool,
  },
  {
    label: 'Languages',
    sectionId: 'languages',
    icon: FiGlobe,
  },
  {
    label: 'Interests',
    sectionId: 'interests',
    icon: FiHeart,
  },
  {
    label: 'Contact',
    sectionId: 'contact',
    icon: FiMessageCircle,
  },
]

export default function Sidebar({ sidebarBehavior = 'mini' }) {
  const { portfolio } = usePortfolio()
  const { identity } = portfolio
  const portfolioSocialLinks = [
    { label: 'GitHub', url: identity.github, icon: FiGithub },
    { label: 'LinkedIn', url: identity.linkedin, icon: FiLinkedin },
  ].filter((social) => social.url)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] =
    useState(false)

  const [activeSection, setActiveSection] =
    useState('hero')
  const [soundOn, setSoundOn] = useState(isSoundEnabled)

  const observerRef = useRef(null)

  useEffect(() => {
    const syncSound = (event) => setSoundOn(Boolean(event.detail))
    window.addEventListener('portfolio-sound-changed', syncSound)
    return () => window.removeEventListener('portfolio-sound-changed', syncSound)
  }, [])

  const closeMobileSidebar = useCallback(() => {
    setIsMobileSidebarOpen(false)
  }, [])

  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen(
      (currentValue) => !currentValue,
    )
  }

  const scrollToSection = useCallback(
    (sectionId) => {
      closeMobileSidebar()
      setActiveSection(sectionId)

      window.setTimeout(() => {
        const section =
          document.getElementById(sectionId)

        if (!section) return

        const mobileHeaderHeight =
          window.innerWidth <= 480
            ? 62
            : window.innerWidth <= 900
              ? 68
              : 0

        const extraSpacing = 18

        const targetPosition =
          section.getBoundingClientRect().top +
          window.scrollY -
          mobileHeaderHeight -
          extraSpacing

        window.scrollTo({
          top: Math.max(0, targetPosition),
          behavior: 'smooth',
        })
      }, 150)
    },
    [closeMobileSidebar],
  )

  const openExternalPage = (url) => {
    trackPortfolioEvent('external_click', { target: 'social-link' })
    window.open(
      url,
      '_blank',
      'noopener,noreferrer',
    )
  }

  const sendEmail = () => {
    trackPortfolioEvent('external_click', { target: 'email' })
    window.location.href =
      `mailto:${identity.email}`
  }

  useEffect(() => {
    const sectionElements =
      portfolioSidebarLinks
        .map((link) =>
          document.getElementById(link.sectionId),
        )
        .filter(Boolean)

    observerRef.current?.disconnect()

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter(
          (entry) => entry.isIntersecting,
        )

        if (!visibleEntries.length) return

        const mostVisible = visibleEntries.reduce(
          (previous, current) =>
            previous.intersectionRatio >
            current.intersectionRatio
              ? previous
              : current,
        )

        setActiveSection(mostVisible.target.id)
      },
      {
        rootMargin: '-15% 0px -65% 0px',
        threshold: [
          0,
          0.1,
          0.2,
          0.3,
          0.4,
          0.5,
        ],
      },
    )

    sectionElements.forEach((element) => {
      observerRef.current?.observe(element)
    })

    return () => {
      observerRef.current?.disconnect()
    }
  }, [])

  useEffect(() => {
    const handleEscapeKey = (event) => {
      if (event.key === 'Escape') {
        closeMobileSidebar()
      }
    }

    document.addEventListener(
      'keydown',
      handleEscapeKey,
    )

    document.body.classList.toggle(
      'portfolio-mobile-navigation-open',
      isMobileSidebarOpen,
    )

    return () => {
      document.removeEventListener(
        'keydown',
        handleEscapeKey,
      )

      document.body.classList.remove(
        'portfolio-mobile-navigation-open',
      )
    }
  }, [isMobileSidebarOpen, closeMobileSidebar])

  return (
    <>
      <header className="portfolio-mobile-header">
        <button
          type="button"
          className="portfolio-mobile-profile"
          onClick={() => scrollToSection('hero')}
          aria-label="Go to home section"
        >
          {identity.profileImage ? (
            <img
              src={identity.profileImage}
              alt=""
              className="portfolio-mobile-profile-image"
            />
          ) : (
            <span aria-hidden="true">
              {identity.preferredName?.charAt(0) || identity.fullName?.charAt(0) || ''}
            </span>
          )}

          <span>
            <strong>{identity.preferredName}</strong>
            <small>{identity.occupation}</small>
          </span>
        </button>

        <button
          type="button"
          className="portfolio-mobile-menu-button"
          aria-label={
            isMobileSidebarOpen
              ? 'Close navigation menu'
              : 'Open navigation menu'
          }
          aria-expanded={isMobileSidebarOpen}
          aria-controls="portfolio-navigation-sidebar"
          onClick={toggleMobileSidebar}
        >
          {isMobileSidebarOpen ? (
            <FiX size={21} aria-hidden="true" />
          ) : (
            <FiMenu size={21} aria-hidden="true" />
          )}
        </button>
      </header>

      <button
        type="button"
        className={`portfolio-sidebar-overlay ${
          isMobileSidebarOpen
            ? 'portfolio-sidebar-overlay-visible'
            : ''
        }`}
        aria-label="Close navigation menu"
        tabIndex={isMobileSidebarOpen ? 0 : -1}
        onClick={closeMobileSidebar}
      />

      <aside
        id="portfolio-navigation-sidebar"
        data-sidebar-behavior={sidebarBehavior}
        className={`portfolio-sidebar ${
          isMobileSidebarOpen
            ? 'portfolio-sidebar-mobile-open'
            : ''
        }`}
        aria-label="Portfolio sidebar"
      >
        <button
          type="button"
          className="portfolio-sidebar-close-button"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
        >
          <FiX size={19} aria-hidden="true" />
        </button>

        <header className="portfolio-sidebar-header">
          <div className="portfolio-sidebar-avatar">
            {identity.profileImage ? (
              <img
                src={identity.profileImage}
                alt={identity.fullName}
                className="portfolio-sidebar-avatar-image"
              />
            ) : (
              <span aria-hidden="true">
                {identity.preferredName?.charAt(0) || identity.fullName?.charAt(0) || ''}
              </span>
            )}
          </div>

          <h1 className="portfolio-sidebar-name">
            {identity.preferredName}
          </h1>

          <p className="portfolio-sidebar-title">
            {identity.occupation}
          </p>

          <nav
            className="portfolio-sidebar-socials"
            aria-label="Social profiles"
          >
            {portfolioSocialLinks.map((social) => {
              const SocialIcon = social.icon

              return (
                <button
                  key={social.label}
                  type="button"
                  className="portfolio-sidebar-social-button"
                  aria-label={`Open ${social.label} profile`}
                  title={social.label}
                  onClick={() =>
                    openExternalPage(social.url)
                  }
                >
                  <SocialIcon
                    size={15}
                    aria-hidden="true"
                  />
                </button>
              )
            })}

            {identity.email && (
              <button
                type="button"
                className="portfolio-sidebar-social-button"
                aria-label={`Send an email to ${identity.preferredName || 'the portfolio owner'}`}
                title="Email"
                onClick={sendEmail}
              >
                <FiMail size={15} aria-hidden="true" />
              </button>
            )}
          </nav>
        </header>

        <nav
          className="portfolio-sidebar-navigation"
          aria-label="Portfolio sections"
        >
          {portfolioSidebarLinks.map((link) => {
            const NavigationIcon = link.icon
            const isActive =
              activeSection === link.sectionId

            return (
              <button
                key={link.sectionId}
                type="button"
                aria-label={link.label}
                title={link.label}
                className={`portfolio-sidebar-navigation-button ${
                  isActive ? 'is-active' : ''
                }`}
                onClick={() =>
                  scrollToSection(link.sectionId)
                }
                aria-current={
                  isActive ? 'location' : undefined
                }
              >
                <NavigationIcon
                  className="portfolio-sidebar-navigation-icon"
                  size={15}
                  aria-hidden="true"
                />

                <span>{link.label}</span>
              </button>
            )
          })}
        </nav>

        <footer className="portfolio-sidebar-footer">
          <div className="portfolio-sidebar-utilities">
            <button
              type="button"
              className={`portfolio-sidebar-util-btn${soundOn ? ' is-active' : ''}`}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundOn ? 'Sound: ON' : 'Sound: OFF'}
              onMouseEnter={playHover}
              onClick={() => {
                const next = toggleSound()
                setSoundOn(next)
                window.dispatchEvent(new CustomEvent('portfolio-sound-changed', { detail: next }))
              }}
            >
              {soundOn ? <FiVolume2 size={12} aria-hidden="true" /> : <FiVolumeX size={12} aria-hidden="true" />}
              <span>{soundOn ? 'Sound ON' : 'Sound OFF'}</span>
            </button>

            <button
              type="button"
              className="portfolio-sidebar-util-btn"
              aria-label="Open command palette"
              title="Command Palette (Ctrl+K)"
              onMouseEnter={playHover}
              onClick={() => {
                playClick()
                window.dispatchEvent(new CustomEvent('open-command-palette'))
              }}
            >
              <FiCommand size={12} aria-hidden="true" />
              <span>⌘K</span>
            </button>
          </div>

          <span>
            &copy; {new Date().getFullYear()}{' '}
            {identity.preferredName}
          </span>

          <span className="portfolio-sidebar-location">
            {identity.location}
          </span>
        </footer>
      </aside>
    </>
  )
}
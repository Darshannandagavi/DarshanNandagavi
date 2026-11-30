import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FiArrowUpRight,
  FiCompass,
  FiCopy,
  FiFileText,
  FiFolder,
  FiSearch,
  FiVolume2,
  FiVolumeX,
} from 'react-icons/fi'
import { usePortfolio } from '../context/PortfolioContext'
import { useRouteTransition } from '../context/RouteTransitionContext'
import { isSoundEnabled, playClick, playHover, toggleSound } from '../utils/soundEngine'
import '../Styles/CommandPalette.css'

const SECTION_ITEMS = [
  { id: 'hero', title: 'Home', group: 'Sections' },
  { id: 'about', title: 'About', group: 'Sections' },
  { id: 'experience', title: 'Experience', group: 'Sections' },
  { id: 'education', title: 'Education', group: 'Sections' },
  { id: 'skills', title: 'Skills', group: 'Sections' },
  { id: 'projects', title: 'Projects', group: 'Sections' },
  { id: 'certifications', title: 'Certifications', group: 'Sections' },
  { id: 'achievements', title: 'Achievements', group: 'Sections' },
  { id: 'contact', title: 'Contact', group: 'Sections' },
]

export default function CommandPalette() {
  const { portfolio } = usePortfolio()
  const { navigateWithCurtain } = useRouteTransition()
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [soundOn, setSoundOn] = useState(isSoundEnabled)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef(null)

  const identity = portfolio?.identity || {}

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsOpen((prev) => {
          const next = !prev
          if (next) playClick()
          return next
        })
      } else if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    const onOpenEvent = () => {
      playClick()
      setIsOpen(true)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('open-command-palette', onOpenEvent)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('open-command-palette', onOpenEvent)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      window.setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [isOpen])

  const allItems = useMemo(() => {
    const projects = Object.values(portfolio?.projectDetails || {}).map((project) => ({
      id: `project-${project.slug}`,
      title: project.title,
      meta: project.category || 'Project',
      group: 'Projects',
      Icon: FiFolder,
      action: () => {
        setIsOpen(false)
        navigateWithCurtain(`/projects/${project.slug}`)
      },
    }))

    const sections = SECTION_ITEMS.map((section) => ({
      id: `section-${section.id}`,
      title: `Jump to ${section.title}`,
      meta: `#${section.id}`,
      group: 'Sections',
      Icon: FiCompass,
      action: () => {
        setIsOpen(false)
        const el = document.getElementById(section.id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' })
        } else {
          navigateWithCurtain('/')
          window.setTimeout(() => {
            document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' })
          }, 520)
        }
      },
    }))

    const actions = [
      {
        id: 'action-sound',
        title: soundOn ? 'Turn Sound Effects Off' : 'Turn Sound Effects On',
        meta: soundOn ? 'ON' : 'OFF',
        group: 'Actions',
        Icon: soundOn ? FiVolume2 : FiVolumeX,
        action: () => {
          const next = toggleSound()
          setSoundOn(next)
          window.dispatchEvent(new CustomEvent('portfolio-sound-changed', { detail: next }))
        },
      },
    ]

    if (identity.email) {
      actions.push({
        id: 'action-copy-email',
        title: copied ? 'Copied Email Address!' : 'Copy Email Address',
        meta: identity.email,
        group: 'Actions',
        Icon: FiCopy,
        action: () => {
          navigator.clipboard?.writeText(identity.email).catch(() => {})
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1800)
        },
      })
    }

    if (identity.resumeUrl) {
      actions.push({
        id: 'action-resume',
        title: 'Open Resume',
        meta: 'PDF',
        group: 'Actions',
        Icon: FiFileText,
        action: () => {
          setIsOpen(false)
          window.open(identity.resumeUrl, '_blank', 'noopener,noreferrer')
        },
      })
    }

    if (identity.github) {
      actions.push({
        id: 'action-github',
        title: 'Open GitHub Profile',
        meta: 'External',
        group: 'Actions',
        Icon: FiArrowUpRight,
        action: () => {
          setIsOpen(false)
          window.open(identity.github, '_blank', 'noopener,noreferrer')
        },
      })
    }

    return [...actions, ...projects, ...sections]
  }, [portfolio?.projectDetails, identity, soundOn, copied, navigateWithCurtain])

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.meta || '').toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    )
  }, [allItems, query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  if (!isOpen) return null

  const handleInputKeyDown = (event) => {
    if (!filteredItems.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const chosen = filteredItems[selectedIndex]
      if (chosen) {
        playClick()
        chosen.action()
      }
    }
  }

  let lastGroup = ''

  return (
    <div
      className="cmd-palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(event) => {
        if (event.target === event.currentTarget) setIsOpen(false)
      }}
    >
      <div className="cmd-palette">
        <div className="cmd-palette__header">
          <FiSearch size={18} className="cmd-palette__search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-palette__input"
            placeholder="Search projects, sections, or actions..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
          />
          <kbd className="cmd-palette__kbd">ESC</kbd>
        </div>

        <div className="cmd-palette__list" role="listbox">
          {filteredItems.length === 0 ? (
            <div className="cmd-palette__empty">No matching commands</div>
          ) : (
            filteredItems.map((item, idx) => {
              const showGroup = item.group !== lastGroup
              lastGroup = item.group
              const Icon = item.Icon
              const isSelected = idx === selectedIndex
              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="cmd-palette__group-label">{item.group}</div>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`cmd-palette__item${isSelected ? ' is-selected' : ''}`}
                    onMouseEnter={() => {
                      setSelectedIndex(idx)
                      playHover()
                    }}
                    onClick={() => {
                      playClick()
                      item.action()
                    }}
                  >
                    <span className="cmd-palette__item-left">
                      <Icon size={15} className="cmd-palette__item-icon" aria-hidden="true" />
                      <span className="cmd-palette__item-title">{item.title}</span>
                    </span>
                    {item.meta && (
                      <span className="cmd-palette__item-meta">{item.meta}</span>
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>

        <div className="cmd-palette__footer">
          <span>↑↓ Navigate &middot; ↵ Select</span>
          <span>Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FiBarChart2,
  FiCode,
  FiDroplet,
  FiEdit2,
  FiFolder,
  FiGithub,
  FiImage,
  FiMail,
  FiMenu,
  FiUser,
  FiX,
} from 'react-icons/fi'
import { portfolioApiUrl, usePortfolio } from '../context/PortfolioContext'
import { applyPortfolioTheme, DEFAULT_THEME, normalizeTheme } from '../theme'
import AdminFields, { humanizeFieldName } from './AdminFields'
import SmartEditPortfolio from './SmartEditPortfolio'
import ThemeEditor from './ThemeEditor'
import AdminWorkspace from './AdminWorkspace'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Sidebar.css'
import './Admin.css'

const adminApiUrl = `${portfolioApiUrl.replace(/\/$/, '')}/admin`
const portfolioDraftStorageKey = 'portfolio-admin-draft'

const contentSectionInfo = {
  identity: {
    title: 'Your profile',
    description: 'Add your name, role, contact details, photo, and profile links.',
  },
  objective: {
    title: 'Introduction',
    description: 'Write a short introduction for the top of your portfolio.',
  },
  about: {
    title: 'About me',
    description: 'Add the paragraphs shown in your About section.',
  },
  sectionCopy: {
    title: 'Section headings and introductions',
    description:
      'Edit section headings, descriptions, skill-group labels, project-category copy, and project detail headings.',
  },
  experience: {
    title: 'Work experience',
    description: 'Add roles, companies, dates, and a few highlights for each role.',
  },
  education: {
    title: 'Education',
    description: 'Add your schools, courses, qualifications, and dates.',
  },
  skills: {
    title: 'Skills',
    description: 'Add skills under the matching group. Each entry is shown separately.',
  },
  summaryStats: {
    title: 'At a glance',
    description: 'Add a few short facts or highlights visitors can scan quickly.',
  },
  certifications: {
    title: 'Certificates and courses',
    description: 'Add certificates, courses, and verification links.',
  },
  achievementDetails: {
    title: 'Achievements',
    description: 'Share awards, milestones, and other accomplishments.',
  },
  languages: {
    title: 'Languages',
    description: 'Add the languages you speak and your comfort level.',
  },
  interests: {
    title: 'Interests',
    description: 'Add interests that help visitors get to know you.',
  },
}

export async function adminRequest(path, options = {}) {
  const headers = new Headers(options.headers)

  if (options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${adminApiUrl}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  })
  const result = await response.json().catch(() => ({}))

  if (!response.ok) {
    const requestError = new Error(result.message || `Request failed (${response.status})`)
    requestError.details = result
    throw requestError
  }

  return result
}

function createEmptyProject() {
  return {
    title: '',
    subtitle: '',
    slug: 'new-project',
    category: 'Independent Projects',
    order: 0,
    year: '',
    role: '',
    overview: '',
    images: [],
    imagePaths: [],
    features: [],
    architecture: [],
    challenges: [],
    stack: [],
    outcomes: [],
    liveUrl: '',
    githubUrl: '',
  }
}

function makeProjectSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function getValueAtPath(value, path) {
  return path.reduce((currentValue, key) => currentValue?.[key], value)
}

function setValueAtPath(value, path, nextValue) {
  if (!path.length) return nextValue

  const [key, ...remainingPath] = path
  const updatedValue = Array.isArray(value)
    ? [...value]
    : typeof key === 'number'
      ? []
      : { ...value }
  updatedValue[key] = setValueAtPath(value?.[key], remainingPath, nextValue)
  return updatedValue
}

function mergePortfolioSectionCopy(savedSectionCopy = {}) {
  return Object.fromEntries(
    Object.entries(portfolioSectionCopyDefaults).map(([section, defaults]) => {
      const savedSection = savedSectionCopy[section]
      const savedValues =
        savedSection && typeof savedSection === 'object' && !Array.isArray(savedSection)
          ? savedSection
          : {}

      return [
        section,
        Object.fromEntries(
          Object.entries(defaults).map(([field, defaultValue]) => {
            const savedValue = savedValues[field]
            if (
              defaultValue &&
              typeof defaultValue === 'object' &&
              !Array.isArray(defaultValue)
            ) {
              const savedObject =
                savedValue &&
                typeof savedValue === 'object' &&
                !Array.isArray(savedValue)
                  ? savedValue
                  : {}
              return [field, { ...defaultValue, ...savedObject }]
            }
            return [field, savedValue ?? defaultValue]
          }),
        ),
      ]
    }),
  )
}

function getOrderedProjectEntries(projectDetails = {}) {
  return Object.entries(projectDetails)
    .map(([key, project], index) => ({
      key,
      project,
      order: Number.isSafeInteger(project.order) ? project.order : index,
      index,
    }))
    .sort((left, right) => left.order - right.order || left.index - right.index)
}

function clonePortfolio(content) {
  return JSON.parse(JSON.stringify(content))
}

const adminNavigationLinks = [
  { label: 'Smart edit', tab: 'smart-edit', icon: FiEdit2 },
  { label: 'Projects', tab: 'projects', icon: FiFolder },
  { label: 'Theme', tab: 'theme', icon: FiDroplet },
  { label: 'Hero appearance', tab: 'hero-appearance', icon: FiImage },
  { label: 'Analytics', tab: 'analytics', icon: FiBarChart2 },
  { label: 'Contacts', tab: 'contacts', icon: FiMail },
  { label: 'GitHub', tab: 'github', icon: FiGithub },
  { label: 'All content', tab: 'content', icon: FiCode },
  { label: 'Account', tab: 'account', icon: FiUser },
]

function AdminSidebar({ portfolio, activeTab, onNavigate, onLogout }) {
  const identity = portfolio?.identity || {}
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  function navigate(tab) {
    setIsMobileSidebarOpen(false)
    onNavigate(tab)
  }

  useEffect(() => {
    function handleEscapeKey(event) {
      if (event.key === 'Escape') setIsMobileSidebarOpen(false)
    }

    document.addEventListener('keydown', handleEscapeKey)
    document.body.classList.toggle(
      'portfolio-mobile-navigation-open',
      isMobileSidebarOpen,
    )

    return () => {
      document.removeEventListener('keydown', handleEscapeKey)
      document.body.classList.remove('portfolio-mobile-navigation-open')
    }
  }, [isMobileSidebarOpen])

  return (
    <>
      <header className="portfolio-mobile-header admin-mobile-header">
        <div className="portfolio-mobile-profile admin-mobile-profile">
          <span className="admin-mobile-profile-mark" aria-hidden="true">A</span>
          <span>
            <strong>Admin panel</strong>
            <small>{identity.preferredName || identity.fullName || 'Portfolio'}</small>
          </span>
        </div>
        <button
          type="button"
          className="portfolio-mobile-menu-button"
          aria-label={isMobileSidebarOpen ? 'Close admin navigation' : 'Open admin navigation'}
          aria-expanded={isMobileSidebarOpen}
          aria-controls="admin-navigation-sidebar"
          onClick={() => setIsMobileSidebarOpen((isOpen) => !isOpen)}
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
          isMobileSidebarOpen ? 'portfolio-sidebar-overlay-visible' : ''
        }`}
        aria-label="Close admin navigation"
        tabIndex={isMobileSidebarOpen ? 0 : -1}
        onClick={() => setIsMobileSidebarOpen(false)}
      />

      <aside
        id="admin-navigation-sidebar"
        className={`portfolio-sidebar admin-navigation-sidebar ${
          isMobileSidebarOpen ? 'portfolio-sidebar-mobile-open' : ''
        }`}
        aria-label="Admin navigation"
      >
        <button
          type="button"
          className="portfolio-sidebar-close-button"
          aria-label="Close admin navigation"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <FiX size={19} aria-hidden="true" />
        </button>

        <header className="portfolio-sidebar-header admin-sidebar-header">
          <div className="portfolio-sidebar-avatar admin-sidebar-avatar">
            {identity.profileImage ? (
              <img
                src={identity.profileImage}
                alt=""
                className="portfolio-sidebar-avatar-image"
              />
            ) : (
              <span aria-hidden="true">
                {identity.preferredName?.charAt(0) ||
                  identity.fullName?.charAt(0) ||
                  'A'}
              </span>
            )}
          </div>
          <h1 className="portfolio-sidebar-name">
            {identity.preferredName || identity.fullName || 'Admin panel'}
          </h1>
          <p className="portfolio-sidebar-title">Portfolio management</p>
        </header>

        <nav
          className="portfolio-sidebar-navigation admin-sidebar-navigation"
          aria-label="Admin sections"
        >
          {adminNavigationLinks.map(({ label, tab, icon: NavigationIcon }) => {
            const isActive = activeTab === tab
            return (
              <button
                key={tab}
                type="button"
                className={`portfolio-sidebar-navigation-button admin-sidebar-navigation-button ${
                  isActive ? 'is-active' : ''
                }`}
                onClick={() => navigate(tab)}
                aria-current={isActive ? 'page' : undefined}
              >
                <NavigationIcon
                  className="portfolio-sidebar-navigation-icon"
                  size={15}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        <footer className="portfolio-sidebar-footer admin-sidebar-footer">
          <Link className="admin-sidebar-footer-link" to="/">View portfolio</Link>
          <button
            type="button"
            className="admin-sidebar-footer-link"
            onClick={onLogout}
          >
            Sign out
          </button>
        </footer>
      </aside>
    </>
  )
}

export default function Admin({ PortfolioView }) {
  const { setHeroAppearance, setPortfolioData } = usePortfolio()
  const fileInputRef = useRef(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [portfolio, setPortfolio] = useState(null)
  const [publishedPortfolio, setPublishedPortfolio] = useState(null)
  const [contentDraft, setContentDraft] = useState(null)
  const [isDraftMode, setIsDraftMode] = useState(true)
  const [history, setHistory] = useState({ undo: [], redo: [] })
  const [activeTab, setActiveTab] = useState('smart-edit')
  const [themeDraft, setThemeDraft] = useState(DEFAULT_THEME)
  const [showThemeEditor, setShowThemeEditor] = useState(false)
  const [selectedContentKey, setSelectedContentKey] = useState('')
  const [selectedFieldPath, setSelectedFieldPath] = useState(null)
  const [sectionDraft, setSectionDraft] = useState(null)
  const [selectedProjectKey, setSelectedProjectKey] = useState('')
  const [projectKey, setProjectKey] = useState('')
  const [projectDraft, setProjectDraft] = useState(null)
  const [isNewProject, setIsNewProject] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadPosition, setUploadPosition] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function applyPortfolioState(content) {
    setPortfolio(content)
    setContentDraft(content)
    setPortfolioData(content)
  }

  useEffect(() => {
    applyPortfolioTheme(
      activeTab === 'theme' || showThemeEditor
        ? themeDraft
        : portfolio?.theme,
    )
  }, [activeTab, portfolio?.theme, showThemeEditor, themeDraft])

  function rememberPortfolioChange(previous, next, label) {
    setHistory((current) => ({
      undo: [
        ...current.undo,
        { content: clonePortfolio(previous), label },
      ].slice(-10),
      redo: [],
    }))
    setNotice(`${label} updated.`)
  }

  function saveLocalDraft(content) {
    try {
      window.localStorage.setItem(portfolioDraftStorageKey, JSON.stringify(content))
    } catch (storageError) {
      throw new Error(`Could not save your local draft: ${storageError.message}`)
    }
  }

  async function loadContent() {
    const result = await adminRequest('/content')
    const content = {
      ...result.content,
      theme: normalizeTheme(result.content.theme),
      sectionCopy: mergePortfolioSectionCopy(result.content.sectionCopy),
    }
    setPublishedPortfolio(content)
    let workingContent = content
    let savedDraft
    try {
      savedDraft = window.localStorage.getItem(portfolioDraftStorageKey)
    } catch (storageError) {
      setError(`Could not access the local draft: ${storageError.message}`)
    }
    if (savedDraft) {
      try {
        const parsedDraft = JSON.parse(savedDraft)
        if (
          parsedDraft &&
          typeof parsedDraft === 'object' &&
          parsedDraft.projectDetails &&
          typeof parsedDraft.projectDetails === 'object'
        ) {
          workingContent = {
            ...content,
            ...parsedDraft,
            theme: normalizeTheme(parsedDraft.theme ?? content.theme),
            sectionCopy: mergePortfolioSectionCopy({
              ...content.sectionCopy,
              ...parsedDraft.sectionCopy,
            }),
          }
        } else {
          throw new Error('Saved draft has an invalid portfolio structure')
        }
      } catch (draftError) {
        setError(`Could not load saved draft: ${draftError.message}`)
      }
    }
    setThemeDraft(normalizeTheme(workingContent.theme))
    applyPortfolioState(workingContent)

    const projects = Object.entries(content.projectDetails || {})

    if (projects.length) {
      const [key, project] = projects[0]
      setSelectedProjectKey(key)
      setProjectKey(key)
      setProjectDraft(project)
      setIsNewProject(false)
    }
  }

  useEffect(() => {
    let active = true

    async function checkSession() {
      try {
        await adminRequest('/session')
        if (!active) return
        await loadContent()
        if (!active) return
        setIsAuthenticated(true)
      } catch (requestError) {
        if (!active) return
        if (requestError.message !== 'Admin login required') {
          setError(requestError.message)
        }
      } finally {
        if (active) setCheckingSession(false)
      }
    }

    checkSession()

    return () => {
      active = false
    }
  }, [])

  const projects = Object.entries(portfolio?.projectDetails || {})
  const hasUnpublishedChanges =
    Boolean(portfolio && publishedPortfolio) &&
    JSON.stringify(portfolio) !== JSON.stringify(publishedPortfolio)

  function openThemeEditor() {
    setThemeDraft(normalizeTheme(portfolio?.theme))
    setShowThemeEditor(true)
    setError('')
    setNotice('')
  }

  function openThemePanel() {
    setThemeDraft(normalizeTheme(portfolio?.theme))
    setActiveTab('theme')
    setError('')
    setNotice('')
  }

  async function handleSaveTheme() {
    setError('')
    try {
      await saveSectionValue('theme', null, normalizeTheme(themeDraft), 'Portfolio theme')
      setShowThemeEditor(false)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleResetTheme() {
    const originalTheme = normalizeTheme(DEFAULT_THEME)
    setThemeDraft(originalTheme)
    setError('')
    try {
      await saveSectionValue('theme', null, originalTheme, 'Portfolio theme')
      setShowThemeEditor(false)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleToggleDraftMode() {
    setError('')
    if (isDraftMode) {
      if (
        hasUnpublishedChanges &&
        !window.confirm('Discard your local draft and switch to the published site?')
      ) {
        return
      }

      try {
        window.localStorage.removeItem(portfolioDraftStorageKey)
      } catch (storageError) {
        setError(`Could not clear the local draft: ${storageError.message}`)
        return
      }
      setIsDraftMode(false)
      setThemeDraft(normalizeTheme(publishedPortfolio.theme))
      applyPortfolioState(publishedPortfolio)
      setHistory({ undo: [], redo: [] })
      setNotice('Showing published content. Changes save directly to the live site.')
      return
    }

    let workingContent = publishedPortfolio
    let savedDraft
    try {
      savedDraft = window.localStorage.getItem(portfolioDraftStorageKey)
    } catch (storageError) {
      setError(`Could not access the local draft: ${storageError.message}`)
      return
    }
    if (savedDraft) {
      try {
        workingContent = JSON.parse(savedDraft)
        if (
          !workingContent ||
          typeof workingContent !== 'object' ||
          Array.isArray(workingContent) ||
          !workingContent.projectDetails ||
          typeof workingContent.projectDetails !== 'object'
        ) {
          throw new Error('Saved draft has an invalid portfolio structure')
        }
        workingContent = {
          ...publishedPortfolio,
          ...workingContent,
          theme: normalizeTheme(workingContent.theme ?? publishedPortfolio.theme),
          sectionCopy: mergePortfolioSectionCopy({
            ...publishedPortfolio.sectionCopy,
            ...workingContent.sectionCopy,
          }),
        }
      } catch (draftError) {
        setError(`Could not load saved draft: ${draftError.message}`)
        return
      }
    }

    setIsDraftMode(true)
    setThemeDraft(normalizeTheme(workingContent.theme))
    applyPortfolioState(workingContent)
    setNotice('Draft mode enabled. Changes stay on this device until published.')
  }

  async function handlePublishDraft() {
    if (!isDraftMode || !hasUnpublishedChanges || isSaving) return

    setIsSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await adminRequest('/content', {
        method: 'PUT',
        body: JSON.stringify({ content: portfolio }),
      })
      setThemeDraft(normalizeTheme(result.content.theme))
      setPublishedPortfolio(result.content)
      applyPortfolioState(result.content)
      try {
        window.localStorage.removeItem(portfolioDraftStorageKey)
      } catch (storageError) {
        setError(`Changes were published, but the local draft could not be cleared: ${storageError.message}`)
      }
      setNotice('All draft changes are now published.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    if (!isAuthenticated) return undefined

    function handleHistoryShortcut(event) {
      const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
      const modifierPressed = isMac ? event.metaKey : event.ctrlKey
      if (!modifierPressed || event.altKey) return

      const target = event.target
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if (isTyping) return

      if (event.key.toLowerCase() === 'z') {
        event.preventDefault()
        applyHistoryChange(event.shiftKey ? 'redo' : 'undo')
      } else if (event.key.toLowerCase() === 'y' && !isMac) {
        event.preventDefault()
        applyHistoryChange('redo')
      }
    }

    document.addEventListener('keydown', handleHistoryShortcut)
    return () => document.removeEventListener('keydown', handleHistoryShortcut)
  }, [isAuthenticated, history, portfolio, isSaving, isDraftMode])

  async function saveSectionValue(section, path, value, label = 'Content') {
    if (!portfolio || !section) return

    if (section === 'projectDetails') {
      const [key, ...projectPath] = path || []
      const currentProject = portfolio.projectDetails?.[key]
      if (!currentProject || !projectPath.length) return

      const updatedProject = setValueAtPath(currentProject, projectPath, value)
      const nextContent = {
        ...portfolio,
        projectDetails: {
          ...portfolio.projectDetails,
          [key]: updatedProject,
        },
      }
      if (isDraftMode) {
        saveLocalDraft(nextContent)
        rememberPortfolioChange(portfolio, nextContent, label)
        applyPortfolioState(nextContent)
        return
      }

      setIsSaving(true)
      applyPortfolioState(nextContent)
      try {
        const result = await adminRequest(`/projects/${encodeURIComponent(key)}`, {
          method: 'PUT',
          body: JSON.stringify({ project: updatedProject }),
        })
        const savedContent = {
          ...nextContent,
          projectDetails: {
            ...nextContent.projectDetails,
            [key]: result.project,
          },
        }
        rememberPortfolioChange(portfolio, savedContent, label)
        applyPortfolioState(savedContent)
        setPublishedPortfolio(savedContent)
      } catch (requestError) {
        applyPortfolioState(portfolio)
        throw requestError
      } finally {
        setIsSaving(false)
      }
      return
    }

    const nextValue = path?.length
      ? setValueAtPath(portfolio[section], path, value)
      : value
    const nextContent = { ...portfolio, [section]: nextValue }

    if (isDraftMode) {
      saveLocalDraft(nextContent)
      rememberPortfolioChange(portfolio, nextContent, label)
      applyPortfolioState(nextContent)
      return
    }

    setIsSaving(true)
    applyPortfolioState(nextContent)
    try {
      const result = await adminRequest(`/content/${encodeURIComponent(section)}`, {
        method: 'PATCH',
        body: JSON.stringify({ value: nextValue }),
      })
      const savedContent = { ...portfolio, [section]: result.value }
      rememberPortfolioChange(portfolio, savedContent, label)
      applyPortfolioState(savedContent)
      setPublishedPortfolio(savedContent)
    } catch (requestError) {
      applyPortfolioState(portfolio)
      throw requestError
    } finally {
      setIsSaving(false)
    }
  }

  async function applyHistoryChange(direction) {
    const source = direction === 'undo' ? 'undo' : 'redo'
    const destination = direction === 'undo' ? 'redo' : 'undo'
    const record = history[source][history[source].length - 1]
    if (!record || !portfolio || isSaving) return

    const nextContent = clonePortfolio(record.content)
    if (JSON.stringify(nextContent.theme) !== JSON.stringify(portfolio.theme)) {
      setThemeDraft(normalizeTheme(nextContent.theme))
    }
    const nextHistory = {
      ...history,
      [source]: history[source].slice(0, -1),
      [destination]: [
        ...history[destination],
        { content: clonePortfolio(portfolio), label: record.label },
      ].slice(-10),
    }

    if (isDraftMode) {
      try {
        saveLocalDraft(nextContent)
      } catch (draftError) {
        setError(draftError.message)
        return
      }
      setHistory(nextHistory)
      applyPortfolioState(nextContent)
      setNotice(`${direction === 'undo' ? 'Undid' : 'Redid'} ${record.label.toLowerCase()}.`)
      return
    }

    setIsSaving(true)
    setError('')
    const previousContent = portfolio
    applyPortfolioState(nextContent)
    try {
      const result = await adminRequest('/content', {
        method: 'PUT',
        body: JSON.stringify({ content: nextContent }),
      })
      setHistory(nextHistory)
      applyPortfolioState(result.content)
      setPublishedPortfolio(result.content)
      setNotice(`${direction === 'undo' ? 'Undid' : 'Redid'} ${record.label.toLowerCase()}.`)
    } catch (requestError) {
      applyPortfolioState(previousContent)
      setThemeDraft(normalizeTheme(previousContent.theme))
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSaving(true)

    try {
      await adminRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setPassword('')
      await loadContent()
      setIsAuthenticated(true)
      setNotice('Signed in. Your portfolio is ready to edit.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleLogout() {
    setError('')
    try {
      await adminRequest('/logout', { method: 'POST' })
      setIsAuthenticated(false)
      setPortfolio(null)
      setNotice('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (newPassword.length < 16) {
      setError('Your new password must be at least 16 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }

    setIsSaving(true)

    try {
      await adminRequest('/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNotice('Password changed. Other admin sessions have been signed out.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveContent(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      if (isDraftMode) {
        saveLocalDraft(contentDraft)
        rememberPortfolioChange(portfolio, contentDraft, 'Portfolio content')
        applyPortfolioState(contentDraft)
        return
      }

      setIsSaving(true)
      applyPortfolioState(contentDraft)
      const result = await adminRequest('/content', {
        method: 'PUT',
        body: JSON.stringify({ content: contentDraft }),
      })
      rememberPortfolioChange(portfolio, result.content, 'Portfolio content')
      applyPortfolioState(result.content)
      setPublishedPortfolio(result.content)
      const selectedProject = result.content.projectDetails?.[selectedProjectKey]
      if (selectedProject) {
        setProjectDraft(selectedProject)
      }
      setNotice('Portfolio content published.')
    } catch (requestError) {
      if (!isDraftMode) applyPortfolioState(portfolio)
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  function openSectionEditor(section) {
    setSelectedContentKey(section)
    setSelectedFieldPath(null)
    setSectionDraft(contentDraft?.[section])
    setError('')
    setNotice('')
  }

  function openInlineFieldEditor(section, path) {
    setSelectedContentKey(section)
    setSelectedFieldPath(path)
    setSectionDraft(getValueAtPath(contentDraft?.[section], path))
    setError('')
    setNotice('')
  }

  function openProjectEditor(key) {
    const project = portfolio?.projectDetails?.[key]
    if (!project) return

    setSelectedProjectKey(key)
    setProjectKey(key)
    setProjectDraft(project)
    setIsNewProject(false)
    setActiveTab('projects')
    setError('')
    setNotice('')
  }

  async function handleSaveSection(event) {
    event.preventDefault()
    setError('')

    try {
      await saveSectionValue(
        selectedContentKey,
        selectedFieldPath,
        sectionDraft,
        contentSectionInfo[selectedContentKey]?.title || humanizeFieldName(selectedContentKey),
      )
      setSelectedContentKey('')
      setSelectedFieldPath(null)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleInlineSave(section, path, value) {
    setError('')
    try {
      const field = path?.length ? String(path[path.length - 1]) : section
      await saveSectionValue(section, path, value, humanizeFieldName(field))
    } catch (requestError) {
      setError(requestError.message)
      throw requestError
    }
  }

  async function handleRemoveArrayItem(section, path) {
    const itemIndex = path?.[path.length - 1]
    if (!Number.isInteger(itemIndex)) return
    const arrayPath = path.slice(0, -1)
    const currentArray = getValueAtPath(portfolio?.[section], arrayPath)
    if (!Array.isArray(currentArray)) return
    try {
      await saveSectionValue(
        section,
        arrayPath,
        currentArray.filter((_, index) => index !== itemIndex),
        `${humanizeFieldName(section)} item removed`,
      )
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleReorderArray(section, arrayPath, fromIndex, toIndex) {
    const currentArray = getValueAtPath(portfolio?.[section], arrayPath)
    if (
      !Array.isArray(currentArray) ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= currentArray.length ||
      toIndex >= currentArray.length
    ) {
      return
    }

    const nextArray = [...currentArray]
    const [item] = nextArray.splice(fromIndex, 1)
    nextArray.splice(toIndex, 0, item)
    try {
      await saveSectionValue(
        section,
        arrayPath,
        nextArray,
        `${humanizeFieldName(section)} order`,
      )
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function handleSelectProject(event) {
    const key = event.target.value
    const project = portfolio?.projectDetails?.[key]
    setSelectedProjectKey(key)
    setProjectKey(key)
    setProjectDraft(project || null)
    setIsNewProject(false)
    setError('')
    setNotice('')
  }

  function handleAddProject() {
    const existingKeys = new Set(projects.map(([key]) => key))
    let key = 'new-project'
    let suffix = 2

    while (existingKeys.has(key)) {
      key = `new-project-${suffix}`
      suffix += 1
    }

    const project = {
      ...createEmptyProject(),
      slug: key,
      order: getOrderedProjectEntries(portfolio?.projectDetails).length,
    }
    setSelectedProjectKey('')
    setProjectKey(key)
    setProjectDraft(project)
    setIsNewProject(true)
    setError('')
    setNotice('')
  }

  async function handleSaveProject(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    const title = projectDraft.title?.trim()
    if (!title) {
      setError('Add a project name before saving.')
      return
    }
    const category = projectDraft.category?.trim()
    if (!category || category.length > 80) {
      setError('Choose or enter a project category (up to 80 characters).')
      return
    }

    const existingProjects = Object.entries(portfolio?.projectDetails || {})
      .filter(([key]) => key !== projectKey)
    const baseSlug = isNewProject
      ? makeProjectSlug(title)
      : projectDraft.slug

    if (!baseSlug) {
      setError('Use a project name with at least one letter or number.')
      return
    }

    let slug = baseSlug
    let suffix = 2
    while (
      isNewProject &&
      existingProjects.some(([, project]) => project.slug === slug)
    ) {
      slug = `${baseSlug}-${suffix}`
      suffix += 1
    }

    let saveKey = isNewProject ? slug : projectKey
    suffix = 2
    while (
      isNewProject &&
      existingProjects.some(([key]) => key === saveKey)
    ) {
      saveKey = `${slug}-${suffix}`
      suffix += 1
    }

    const orderedProjects = getOrderedProjectEntries(portfolio?.projectDetails)
    const existingOrder = orderedProjects.findIndex(({ key }) => key === projectKey)
    const projectToSave = {
      ...projectDraft,
      title,
      category,
      slug,
      order: isNewProject
        ? orderedProjects.length
        : Number.isSafeInteger(projectDraft.order)
          ? projectDraft.order
          : existingOrder,
    }

    if (isDraftMode) {
      const nextContent = {
        ...portfolio,
        projectDetails: {
          ...portfolio.projectDetails,
          [saveKey]: projectToSave,
        },
      }
      try {
        saveLocalDraft(nextContent)
      } catch (draftError) {
        setError(draftError.message)
        return
      }
      rememberPortfolioChange(portfolio, nextContent, 'Project details')
      applyPortfolioState(nextContent)
      setSelectedProjectKey(saveKey)
      setProjectKey(saveKey)
      setProjectDraft(projectToSave)
      setIsNewProject(false)
      return
    }

    setIsSaving(true)

    try {
      const result = await adminRequest(
        `/projects/${encodeURIComponent(saveKey)}`,
        {
          method: 'PUT',
          body: JSON.stringify({ project: projectToSave }),
        },
      )
      const nextPortfolio = {
        ...portfolio,
        projectDetails: {
          ...portfolio.projectDetails,
          [saveKey]: result.project,
        },
      }

      rememberPortfolioChange(portfolio, nextPortfolio, 'Project details')
      applyPortfolioState(nextPortfolio)
      setPublishedPortfolio(nextPortfolio)
      setSelectedProjectKey(saveKey)
      setProjectKey(saveKey)
      setProjectDraft(result.project)
      setIsNewProject(false)
      setNotice('Project saved.')
    } catch (requestError) {
      applyPortfolioState(portfolio)
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleReorderProjects(
    sourceKey,
    targetKey,
    targetCategory,
    insertAfter = false,
  ) {
    if (!sourceKey || sourceKey === targetKey || isSaving) return

    const orderedProjects = getOrderedProjectEntries(portfolio?.projectDetails)
    const sourceIndex = orderedProjects.findIndex(({ key }) => key === sourceKey)
    if (sourceIndex < 0) return

    const [movingProject] = orderedProjects.splice(sourceIndex, 1)
    movingProject.project = {
      ...movingProject.project,
      category: targetCategory || movingProject.project.category,
    }

    let targetIndex
    if (targetKey) {
      targetIndex = orderedProjects.findIndex(({ key }) => key === targetKey)
      if (targetIndex < 0) return
      if (insertAfter) targetIndex += 1
    } else {
      const lastCategoryIndex = orderedProjects.reduce(
        (lastIndex, project, index) =>
          project.project.category === movingProject.project.category
            ? index
            : lastIndex,
        -1,
      )
      targetIndex =
        lastCategoryIndex < 0 ? orderedProjects.length : lastCategoryIndex + 1
    }

    orderedProjects.splice(targetIndex, 0, movingProject)
    orderedProjects.forEach((project, index) => {
      project.project = { ...project.project, order: index }
    })
    const items = orderedProjects.map(({ key, project }) => ({
      key,
      category: project.category,
    }))

    if (isDraftMode) {
      const nextContent = {
        ...portfolio,
        projectDetails: Object.fromEntries(
          orderedProjects.map(({ key, project }) => [key, project]),
        ),
      }
      try {
        saveLocalDraft(nextContent)
      } catch (draftError) {
        setError(draftError.message)
        return
      }
      rememberPortfolioChange(portfolio, nextContent, 'Project order')
      applyPortfolioState(nextContent)
      return
    }

    setError('')
    setNotice('')
    setIsSaving(true)
    const previousPortfolio = portfolio
    const optimisticPortfolio = {
      ...previousPortfolio,
      projectDetails: Object.fromEntries(
        orderedProjects.map(({ key, project }) => [key, project]),
      ),
    }
    applyPortfolioState(optimisticPortfolio)

    try {
      const result = await adminRequest('/projects/reorder', {
        method: 'PUT',
        body: JSON.stringify({ items }),
      })
      const nextPortfolio = {
        ...previousPortfolio,
        projectDetails: result.projectDetails,
      }

      rememberPortfolioChange(previousPortfolio, nextPortfolio, 'Project order')
      applyPortfolioState(nextPortfolio)
      setPublishedPortfolio(nextPortfolio)
      if (selectedProjectKey && result.projectDetails[selectedProjectKey]) {
        setProjectDraft(result.projectDetails[selectedProjectKey])
      }
      setNotice('Project order and categories saved.')
    } catch (requestError) {
      applyPortfolioState(previousPortfolio)
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteProject() {
    const selectedProject = portfolio?.projectDetails?.[selectedProjectKey]

    if (!selectedProjectKey || !selectedProject) {
      return
    }

    if (!window.confirm(`Delete "${selectedProject.title}"?`)) {
      return
    }

    setError('')
    setNotice('')
    if (isDraftMode) {
      const nextProjects = { ...portfolio.projectDetails }
      delete nextProjects[selectedProjectKey]
      const nextContent = { ...portfolio, projectDetails: nextProjects }
      try {
        saveLocalDraft(nextContent)
      } catch (draftError) {
        setError(draftError.message)
        return
      }
      rememberPortfolioChange(portfolio, nextContent, 'Project deletion')
      applyPortfolioState(nextContent)
      const nextSelection = Object.entries(nextProjects)[0]
      setSelectedProjectKey(nextSelection?.[0] || '')
      setProjectKey(nextSelection?.[0] || '')
      setProjectDraft(nextSelection ? nextSelection[1] : null)
      return
    }

    setIsSaving(true)

    try {
      await adminRequest(
        `/projects/${encodeURIComponent(selectedProjectKey)}`,
        { method: 'DELETE' },
      )
      const nextProjects = { ...portfolio.projectDetails }
      delete nextProjects[selectedProjectKey]
      const nextPortfolio = { ...portfolio, projectDetails: nextProjects }
      const nextSelection = Object.entries(nextProjects)[0]

      rememberPortfolioChange(portfolio, nextPortfolio, 'Project deletion')
      applyPortfolioState(nextPortfolio)
      setPublishedPortfolio(nextPortfolio)
      setSelectedProjectKey(nextSelection?.[0] || '')
      setProjectKey(nextSelection?.[0] || '')
      setProjectDraft(nextSelection ? nextSelection[1] : null)
      setNotice('Project deleted.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleImageUpload(file, onUploaded, targetRect = null) {
    if (!file) return
    setError('')
    setNotice('')

    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Images must be 10 MB or smaller.')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    if (targetRect) {
      setUploadPosition({
        left: targetRect.left,
        top: targetRect.top,
        width: targetRect.width,
        height: targetRect.height,
      })
    }

    try {
      const signature = await adminRequest('/uploads/signature', {
        method: 'POST',
      })
      const formData = new FormData()
      Object.entries(signature.params).forEach(([key, value]) => {
        formData.append(key, String(value))
      })
      formData.append('api_key', signature.apiKey)
      formData.append('signature', signature.signature)
      formData.append('file', file)

      const uploadResult = await new Promise((resolve, reject) => {
        const request = new XMLHttpRequest()
        request.open(
          'POST',
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`,
        )
        request.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            setUploadProgress((event.loaded / event.total) * 100)
          }
        })
        request.addEventListener('error', () => reject(new Error('Cloudinary image upload failed')))
        request.addEventListener('load', () => {
          let result
          try {
            result = JSON.parse(request.responseText)
          } catch {
            reject(new Error('Cloudinary returned an invalid upload response'))
            return
          }
          if (request.status < 200 || request.status >= 300 || !result.secure_url) {
            reject(new Error(result.error?.message || 'Cloudinary image upload failed'))
            return
          }
          resolve(result)
        })
        request.send(formData)
      })

      if (onUploaded) await onUploaded(uploadResult.secure_url)
      setNotice(isDraftMode
        ? 'Image added to your local draft. Publish to make it live.'
        : 'Image uploaded and saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsUploading(false)
      setUploadPosition(null)
      setUploadProgress(0)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleSmartImageUpload(file, section, path, rect) {
    return handleImageUpload(
      file,
      (imageUrl) => handleInlineSave(section, path, imageUrl, 'Image'),
      rect,
    )
  }

  function handleProjectGalleryUpload(file) {
    if (!file) return

    const label = file.name.replace(/\.[^.]+$/, '')

    handleImageUpload(file, (imageUrl) => {
      setProjectDraft((draft) => ({
        ...draft,
        images: [...(Array.isArray(draft.images) ? draft.images : []), label],
        imagePaths: [
          ...(Array.isArray(draft.imagePaths) ? draft.imagePaths : []),
          imageUrl,
        ],
      }))
    })
  }

  function removeProjectGalleryImage(index) {
    setProjectDraft((draft) => ({
      ...draft,
      images: (draft.images || []).filter((_, itemIndex) => itemIndex !== index),
      imagePaths: (draft.imagePaths || []).filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  if (checkingSession) {
    return <main className="admin-screen" role="status">Checking admin session...</main>
  }

  if (!isAuthenticated) {
    return (
      <main className="admin-screen">
        <section className="admin-login-card">
          <Link className="admin-back-link" to="/">← Back to portfolio</Link>
          <p className="admin-eyebrow">Portfolio management</p>
          <h1>Admin sign in</h1>
          <p className="admin-muted">Sign in to edit portfolio content and projects.</p>
          {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
          <form className="admin-form" onSubmit={handleLogin}>
            <label>
              Email
              <input
                autoComplete="username"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                autoComplete="current-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <button className="admin-button admin-button-primary" disabled={isSaving}>
              {isSaving ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  if (activeTab === 'smart-edit') {
    return (
      <main className="admin-screen admin-screen-smart-edit admin-has-sidebar">
        <AdminSidebar
          portfolio={portfolio}
          activeTab={showThemeEditor ? 'theme' : activeTab}
          onNavigate={(tab) => {
            if (tab === 'theme') openThemeEditor()
            else setActiveTab(tab)
          }}
          onLogout={handleLogout}
        />
        <nav className="admin-smart-edit-toolbar" aria-label="Admin tools">
          <span className="admin-smart-edit-hint">Click text to edit · Ctrl/⌘+S saves · Ctrl/⌘+Z undo</span>
          <button
            type="button"
            className={`admin-button ${isDraftMode ? 'admin-button-primary' : ''}`}
            onClick={handleToggleDraftMode}
            disabled={isSaving}
          >
            {isDraftMode ? 'Draft mode' : 'Live site'}
          </button>
          {isDraftMode && hasUnpublishedChanges && (
            <button
              type="button"
              className="admin-button admin-button-primary"
              onClick={handlePublishDraft}
              disabled={isSaving}
            >
              {isSaving ? 'Publishing…' : 'Publish all changes'}
            </button>
          )}
          <button
            type="button"
            className="admin-button"
            onClick={() => applyHistoryChange('undo')}
            disabled={isSaving || history.undo.length === 0}
            title="Undo (Ctrl+Z)"
          >
            Undo
          </button>
          <button
            type="button"
            className="admin-button"
            onClick={() => applyHistoryChange('redo')}
            disabled={isSaving || history.redo.length === 0}
            title="Redo (Ctrl+Y)"
          >
            Redo
          </button>
        </nav>

        {error && <p className="admin-alert admin-alert-error smart-edit-alert" role="alert">{error}</p>}
        {notice && <p className="admin-alert admin-alert-success smart-edit-alert" role="status">{notice}</p>}
        {history.undo.length > 0 && (
          <div className="smart-edit-toast" role="status">
            <span>Updated {history.undo[history.undo.length - 1].label}</span>
            <button type="button" onClick={() => applyHistoryChange('undo')}>
              Undo (Ctrl+Z)
            </button>
          </div>
        )}

        <SmartEditPortfolio
          PortfolioView={PortfolioView}
          content={portfolio}
          onEditSection={openSectionEditor}
          onEditProjects={() => setActiveTab('projects')}
          onEditProject={openProjectEditor}
          onReorderProjects={handleReorderProjects}
          onEditField={openInlineFieldEditor}
          onSaveInline={handleInlineSave}
          onRemoveArrayItem={handleRemoveArrayItem}
          onReorderArray={handleReorderArray}
          onImageUpload={handleSmartImageUpload}
          uploadProgress={uploadProgress}
          uploadPosition={uploadPosition}
        />

        {showThemeEditor && (
          <div
            className="smart-edit-dialog-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowThemeEditor(false)
              }
            }}
          >
            <section
              className="smart-edit-dialog admin-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="smart-edit-theme-title"
            >
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">Smart edit</p>
                  <h2 id="smart-edit-theme-title">Portfolio colors</h2>
                  <p className="admin-muted">
                    Preview the palette on the portfolio, then save it to this device’s draft or live site.
                  </p>
                </div>
                <button
                  type="button"
                  className="admin-button"
                  onClick={() => setShowThemeEditor(false)}
                >
                  Close
                </button>
              </div>
              <ThemeEditor
                value={themeDraft}
                onChange={setThemeDraft}
                onSave={handleSaveTheme}
                onReset={handleResetTheme}
                saving={isSaving}
              />
            </section>
          </div>
        )}

        {selectedContentKey && (
          <div
            className="smart-edit-dialog-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedContentKey('')
                setSelectedFieldPath(null)
              }
            }}
          >
            <section
              className="smart-edit-dialog admin-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="smart-edit-dialog-title"
            >
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">Smart edit</p>
                  <h2 id="smart-edit-dialog-title">
                    {selectedFieldPath
                      ? selectedFieldPath
                          .map((key) =>
                            typeof key === 'number'
                              ? `Entry ${key + 1}`
                              : humanizeFieldName(key),
                          )
                          .join(' / ')
                      : contentSectionInfo[selectedContentKey]?.title ||
                        humanizeFieldName(selectedContentKey)}
                  </h2>
                </div>
                <button
                  type="button"
                  className="admin-button"
                  onClick={() => {
                    setSelectedContentKey('')
                    setSelectedFieldPath(null)
                  }}
                >
                  Close
                </button>
              </div>
              <form className="admin-form" onSubmit={handleSaveSection}>
                {selectedFieldPath ? (
                  <>
                    <p className="admin-muted">
                      This edits the value you double-clicked in the portfolio preview.
                    </p>
                    <AdminFields
                      fieldName={String(selectedFieldPath[selectedFieldPath.length - 1])}
                      label={humanizeFieldName(
                        String(selectedFieldPath[selectedFieldPath.length - 1]),
                      )}
                      value={sectionDraft}
                      onChange={setSectionDraft}
                      onUploadImage={handleImageUpload}
                      isUploading={isUploading}
                    />
                  </>
                ) : (
                  <AdminFields
                    fieldName={selectedContentKey}
                    label={contentSectionInfo[selectedContentKey]?.title ||
                      humanizeFieldName(selectedContentKey)}
                    value={sectionDraft}
                    onChange={setSectionDraft}
                    onUploadImage={handleImageUpload}
                    isUploading={isUploading}
                  />
                )}
                <div className="admin-editor-actions">
                  <button
                    className="admin-button admin-button-primary"
                    disabled={isSaving || isUploading}
                  >
                    {isSaving ? 'Saving…' : 'Save section'}
                  </button>
                  <button
                    type="button"
                    className="admin-button"
                    onClick={() => {
                      setSelectedContentKey('')
                      setSelectedFieldPath(null)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    )
  }

  return (
    <main className="admin-screen admin-has-sidebar">
      <AdminSidebar
        portfolio={portfolio}
        activeTab={activeTab}
        onNavigate={(tab) => {
          if (tab === 'theme') openThemePanel()
          else setActiveTab(tab)
        }}
        onLogout={handleLogout}
      />
      <div className="admin-shell">
        <header className="admin-header">
          <div>
            <p className="admin-eyebrow">Portfolio management</p>
            <h1>Content studio</h1>
          </div>
        </header>

        {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
        {notice && <p className="admin-alert admin-alert-success" role="status">{notice}</p>}

        <div className="admin-editor-mode-toolbar" aria-label="Publishing controls">
          <button
            type="button"
            className={`admin-button ${isDraftMode ? 'admin-button-primary' : ''}`}
            onClick={handleToggleDraftMode}
            disabled={isSaving}
          >
            {isDraftMode ? 'Draft mode' : 'Live site'}
          </button>
          {isDraftMode && hasUnpublishedChanges && (
            <button
              type="button"
              className="admin-button admin-button-primary"
              onClick={handlePublishDraft}
              disabled={isSaving}
            >
              {isSaving ? 'Publishing…' : 'Publish all changes'}
            </button>
          )}
          <button
            type="button"
            className="admin-button"
            onClick={() => applyHistoryChange('undo')}
            disabled={isSaving || history.undo.length === 0}
          >
            Undo
          </button>
          <button
            type="button"
            className="admin-button"
            onClick={() => applyHistoryChange('redo')}
            disabled={isSaving || history.redo.length === 0}
          >
            Redo
          </button>
        </div>

        {['analytics', 'contacts', 'github', 'hero-appearance'].includes(activeTab) ? (
          <AdminWorkspace
            section={activeTab}
            request={adminRequest}
            apiUrl={adminApiUrl}
            onHeroAppearanceSaved={setHeroAppearance}
          />
        ) : activeTab === 'theme' ? (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Portfolio colors</h2>
                <p className="admin-muted">
                  Choose colors for the site, preview them immediately, then save to your draft or live site.
                </p>
              </div>
            </div>
            <ThemeEditor
              value={themeDraft}
              onChange={setThemeDraft}
              onSave={handleSaveTheme}
              onReset={handleResetTheme}
              saving={isSaving}
            />
          </section>
        ) : activeTab === 'projects' ? (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Manage projects</h2>
                <p className="admin-muted">Edit a project’s overview, gallery, features, architecture, challenges, technologies, and results. Its website address is created from the project name.</p>
              </div>
              <button className="admin-button admin-button-primary" type="button" onClick={handleAddProject}>
                Add project
              </button>
            </div>

            {projects.length > 0 && (
              <label className="admin-project-picker">
                Choose a project to edit
                <select value={selectedProjectKey} onChange={handleSelectProject}>
                  {isNewProject && <option value="">New project draft</option>}
                  {projects.map(([key, project]) => (
                    <option key={key} value={key}>{project.title || key}</option>
                  ))}
                </select>
              </label>
            )}

            {projectDraft ? (
              <form className="admin-form" onSubmit={handleSaveProject}>
                <p className="admin-muted">
                  {isNewProject
                    ? 'Start with the project name, then add a description and any useful details.'
                    : 'Update the details visitors see on your portfolio.'}
                </p>
                <section className="admin-gallery-editor" aria-label="Project screenshots">
                  <div>
                    <h3>Screenshots</h3>
                    <p className="admin-muted">Upload images to show what your project looks like.</p>
                  </div>
                  {projectDraft.images?.length > 0 ? (
                    <div className="admin-gallery-list">
                      {projectDraft.images.map((image, index) => (
                        <div className="admin-gallery-item" key={`${image}-${index}`}>
                          {projectDraft.imagePaths?.[index] && (
                            <img src={projectDraft.imagePaths[index]} alt="" />
                          )}
                          <input
                            aria-label={`Screenshot ${index + 1} label`}
                            value={image}
                            onChange={(event) =>
                              setProjectDraft((draft) => {
                                const images = [...(draft.images || [])]
                                images[index] = event.target.value
                                return { ...draft, images }
                              })
                            }
                          />
                          <label className="admin-button admin-upload-button">
                            Replace image
                            <input
                              accept="image/*"
                              type="file"
                              disabled={isUploading}
                              onChange={(event) => {
                                const file = event.target.files?.[0]
                                if (file) {
                                  handleImageUpload(file, (imageUrl) =>
                                    setProjectDraft((draft) => {
                                      const imagePaths = [...(draft.imagePaths || [])]
                                      imagePaths[index] = imageUrl
                                      return { ...draft, imagePaths }
                                    }),
                                  )
                                }
                                event.target.value = ''
                              }}
                            />
                          </label>
                          <button
                            className="admin-remove-button"
                            type="button"
                            onClick={() => removeProjectGalleryImage(index)}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="admin-empty">No screenshots added yet.</p>
                  )}
                  <label className="admin-button admin-upload-button">
                    {isUploading ? 'Uploading…' : 'Upload screenshot'}
                    <input
                      ref={fileInputRef}
                      accept="image/*"
                      type="file"
                      disabled={isUploading}
                      onChange={(event) => handleProjectGalleryUpload(event.target.files?.[0])}
                    />
                  </label>
                </section>
                <label className="admin-control">
                  <span>Project category</span>
                  <input
                    list="admin-project-categories"
                    value={projectDraft.category || ''}
                    onChange={(event) =>
                      setProjectDraft((draft) => ({
                        ...draft,
                        category: event.target.value,
                      }))
                    }
                    placeholder="Choose a category or type a new one"
                  />
                  <datalist id="admin-project-categories">
                    {[...new Set(projects.map(([, project]) => project.category).filter(Boolean))]
                      .map((category) => <option key={category} value={category} />)}
                  </datalist>
                </label>
                <AdminFields
                  fieldName="project"
                  label="Project information"
                  value={Object.fromEntries(
                    Object.entries(projectDraft).filter(
                      ([key]) =>
                        !['slug', 'order', 'category', 'images', 'imagePaths'].includes(key),
                    ),
                  )}
                  onChange={(updatedProject) =>
                    setProjectDraft((currentProject) => ({
                      ...currentProject,
                      ...updatedProject,
                    }))
                  }
                  onUploadImage={handleImageUpload}
                  isUploading={isUploading}
                />
                <div className="admin-editor-actions">
                  <button className="admin-button admin-button-primary" disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Save project'}
                  </button>
                  {!isNewProject && (
                    <button
                      className="admin-button admin-button-danger"
                      type="button"
                      disabled={isSaving}
                      onClick={handleDeleteProject}
                    >
                      Delete project
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <p className="admin-empty">No projects yet. Add one to get started.</p>
            )}
          </section>
        ) : activeTab === 'content' ? (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
              <h2>Edit your portfolio</h2>
              <p className="admin-muted">Choose a section, fill in the details, and save. No code or website paths needed.</p>
              </div>
            </div>
            <form className="admin-form" onSubmit={handleSaveContent}>
              <div className="admin-content-sections">
                {contentDraft &&
                  [
                    ...Object.keys(contentSectionInfo),
                    ...Object.keys(contentDraft).filter(
                      (key) =>
                        key !== 'projectDetails' &&
                        key !== 'theme' &&
                        !contentSectionInfo[key],
                    ),
                  ]
                    .filter(
                      (key) =>
                        key in contentDraft &&
                        key !== 'projectDetails' &&
                        key !== 'theme',
                    )
                    .map((key, index) => {
                      const value = contentDraft[key]
                      const sectionInfo = contentSectionInfo[key] || {
                        title: humanizeFieldName(key),
                        description: 'Add or update this information for your portfolio.',
                      }
                      return (
                        <details className="admin-content-section" key={key} open={index === 0}>
                          <summary>
                            <span>{sectionInfo.title}</span>
                            <small>{sectionInfo.description}</small>
                          </summary>
                          <AdminFields
                            fieldName={key}
                            label={sectionInfo.title}
                            value={value}
                            onChange={(nextValue) =>
                              setContentDraft((draft) => ({
                                ...draft,
                                [key]: nextValue,
                              }))
                            }
                            onUploadImage={handleImageUpload}
                            isUploading={isUploading}
                          />
                        </details>
                      )
                    })}
              </div>
              <button className="admin-button admin-button-primary" disabled={isSaving}>
                {isSaving ? 'Saving…' : 'Save portfolio content'}
              </button>
            </form>
          </section>
        ) : (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Change admin password</h2>
                <p className="admin-muted">Your password is stored as a hash in MongoDB.</p>
              </div>
            </div>
            <form className="admin-form" onSubmit={handlePasswordChange}>
              <label>
                Current password
                <input
                  autoComplete="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </label>
              <label>
                New password
                <input
                  autoComplete="new-password"
                  type="password"
                  minLength={16}
                  maxLength={72}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </label>
              <label>
                Confirm new password
                <input
                  autoComplete="new-password"
                  type="password"
                  minLength={16}
                  maxLength={72}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </label>
              <button className="admin-button admin-button-primary" disabled={isSaving}>
                {isSaving ? 'Changing password…' : 'Change password'}
              </button>
            </form>
          </section>
        )}
      </div>
    </main>
  )
}

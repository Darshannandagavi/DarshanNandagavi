import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiCheck, FiEdit2, FiX } from 'react-icons/fi'

const editableTags = 'h1, h2, h3, h4, p, li, strong, time, span'
const sectionActions = [
  {
    id: 'hero',
    actions: [
      { label: 'Edit profile', section: 'identity' },
      { label: 'Edit introduction', section: 'objective' },
      { label: 'Edit greeting', copySection: 'hero' },
    ],
  },
  {
    id: 'about',
    actions: [
      { label: 'Edit introduction', section: 'objective' },
      { label: 'Edit highlights', section: 'summaryStats' },
      { label: 'Edit contact details', section: 'identity' },
      { label: 'Edit section headings', copySection: 'about' },
    ],
  },
  {
    id: 'experience',
    actions: [
      { label: 'Edit experience', section: 'experience' },
      { label: 'Edit section headings', copySection: 'experience' },
    ],
  },
  {
    id: 'education',
    actions: [
      { label: 'Edit education', section: 'education' },
      { label: 'Edit section headings', copySection: 'education' },
    ],
  },
  {
    id: 'skills',
    actions: [
      { label: 'Edit technologies & expertise', section: 'skills' },
      { label: 'Edit heading and intro', copySection: 'skills' },
    ],
  },
  {
    id: 'projects',
    actions: [
      { label: 'Manage projects', projects: true },
      { label: 'Edit section and category copy', copySection: 'projects' },
      { label: 'Edit project page headings', copySection: 'projectPage' },
    ],
  },
  {
    id: 'certifications',
    actions: [
      { label: 'Edit certifications', section: 'certifications' },
      { label: 'Edit heading and intro', copySection: 'certifications' },
    ],
  },
  {
    id: 'achievements',
    actions: [
      { label: 'Edit achievements', section: 'achievementDetails' },
      { label: 'Edit heading and intro', copySection: 'achievements' },
    ],
  },
  {
    id: 'languages',
    actions: [
      { label: 'Edit languages', section: 'languages' },
      { label: 'Edit heading and intro', copySection: 'languages' },
    ],
  },
  {
    id: 'interests',
    actions: [
      { label: 'Edit interests', section: 'interests' },
      { label: 'Edit heading and intro', copySection: 'interests' },
    ],
  },
  {
    id: 'contact',
    actions: [
      { label: 'Edit contact details', section: 'identity' },
      { label: 'Edit heading and intro', copySection: 'contact' },
    ],
  },
]

const sectionContentKeys = {
  hero: ['identity', 'objective', 'sectionCopy'],
  about: ['identity', 'objective', 'summaryStats', 'about', 'sectionCopy'],
  experience: ['experience', 'sectionCopy'],
  education: ['education', 'sectionCopy'],
  skills: ['skills', 'sectionCopy'],
  projects: ['projectDetails', 'sectionCopy'],
  certifications: ['certifications', 'sectionCopy'],
  achievements: ['achievementDetails', 'sectionCopy'],
  languages: ['languages', 'sectionCopy'],
  interests: ['interests', 'sectionCopy'],
  contact: ['identity', 'sectionCopy'],
}

function findMatchingValue(value, displayedText, path = []) {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).trim() === displayedText.trim() ? path : null
  }

  if (!value || typeof value !== 'object') return null

  for (const [key, childValue] of Object.entries(value)) {
    const match = findMatchingValue(childValue, displayedText, [
      ...path,
      Array.isArray(value) ? Number(key) : key,
    ])
    if (match) return match
  }

  return null
}

function getImageTarget(target, content) {
  const image = target.closest('[data-smart-edit-section][data-smart-edit-path], img')
  if (!image) return null

  const explicitSection = image.dataset.smartEditSection
  const explicitPath = image.dataset.smartEditPath
  if (explicitSection && explicitPath) {
    return {
      section: explicitSection,
      path: explicitPath.split('.').map((part) =>
        /^\d+$/.test(part) ? Number(part) : part,
      ),
      element: image,
    }
  }

  if (!image.src) return null
  const imageUrl = new URL(image.currentSrc || image.src, window.location.href)
  let match = null

  function walk(value, path = []) {
    if (match) return
    if (typeof value === 'string' && /(image|photo|avatar|src|path)/i.test(String(path.at(-1))) ) {
      try {
        const candidate = new URL(value, window.location.href)
        if (candidate.href === imageUrl.href || candidate.pathname === imageUrl.pathname) {
          match = { path, value }
        }
      } catch {
        return
      }
      return
    }
    if (!value || typeof value !== 'object') return
    for (const [key, child] of Object.entries(value)) {
      walk(child, [...path, Array.isArray(value) ? Number(key) : key])
    }
  }

  walk(content)
  if (!match) return null
  const [section, ...path] = match.path
  return { section, path, element: image }
}

function getFieldTarget(target, content) {
  const sectionElement = target.closest('section[id]')
  const sectionId = sectionElement?.id
  const sectionKeys = sectionContentKeys[sectionId]
  if (!sectionKeys) return null

  const heroLine = target.closest('.hero-line')
  if (sectionId === 'hero' && heroLine?.classList.contains('hero-line-1')) {
    if (target.closest('.hero-line-1-prefix')) {
      return {
        section: 'sectionCopy',
        path: ['hero', 'greetingPrefix'],
        label: 'Greeting prefix',
      }
    }
    if (target.closest('.hero-line-1-name')) {
      return {
        section: 'identity',
        path: ['preferredName'],
        label: 'Preferred name',
      }
    }
    return null
  }

  if (sectionId === 'hero' && heroLine?.classList.contains('hero-line-2')) {
    return {
      section: 'identity',
      path: ['fullName'],
      label: 'Full name',
      toStoredValue: (value) => {
        const preferredName = content?.identity?.preferredName?.trim()
        if (
          preferredName &&
          content?.identity?.fullName?.startsWith(preferredName)
        ) {
          return [preferredName, value.trim()].filter(Boolean).join(' ')
        }
        return value
      },
    }
  }

  const textElement = target.cloneNode(true)
  textElement.querySelectorAll('button').forEach((button) => button.remove())
  const displayedText = textElement.textContent?.trim()
  if (!displayedText) return null

  for (const section of sectionKeys) {
    const path = findMatchingValue(content?.[section], displayedText)
    if (!path) continue
    if (section === 'projectDetails') {
      return { section, path, label: String(path.at(-1)) }
    }
    return {
      section,
      path,
      label: String(path.at(-1) ?? section).replace(/([a-z])([A-Z])/g, '$1 $2'),
    }
  }
  return null
}

export default function SmartEditPortfolio({
  PortfolioView,
  content,
  onEditSection,
  onEditProjects,
  onEditProject,
  onReorderProjects,
  onEditField,
  onSaveInline,
  onRemoveArrayItem,
  onReorderArray,
  onImageUpload,
  uploadProgress = 0,
  uploadPosition,
}) {
  const [targets, setTargets] = useState([])
  const [hovered, setHovered] = useState(null)
  const [editing, setEditing] = useState(null)
  const [draftValue, setDraftValue] = useState('')
  const editorRef = useRef(null)
  const editingRef = useRef(null)

  function stopEditing(restoreOriginal) {
    const current = editingRef.current
    if (current?.element) {
      current.element.contentEditable = 'false'
      current.element.removeAttribute('data-smart-edit-active')
      if (restoreOriginal) current.element.textContent = current.original
    }
    editingRef.current = null
    editorRef.current = null
    setEditing(null)
    setHovered(null)
  }

  async function saveEditing() {
    const current = editingRef.current
    if (!current) return
    const value = current.element.textContent?.trim() ?? ''
    if (value === current.original) {
      stopEditing(false)
      return
    }

    try {
      const savedValue = current.toStoredValue
        ? current.toStoredValue(value)
        : value
      await onSaveInline(current.section, current.path, savedValue, current.label)
      current.element.textContent = value
      stopEditing(false)
    } catch {
      current.element.focus()
    }
  }

  function beginEditing(element, field) {
    const original = element.textContent?.trim() ?? ''
    if (!original || element.closest('button, a, input, textarea, select, [role="dialog"]')) {
      return
    }
    const current = {
      ...field,
      element,
      original,
      rect: element.getBoundingClientRect(),
    }
    editingRef.current = current
    editorRef.current = element
    setEditing(current)
    setDraftValue(original)
    setHovered(null)
  }

  useEffect(() => {
    if (!editing) return undefined

    const element = editing.element
    element.contentEditable = 'plaintext-only'
    element.dataset.smartEditActive = 'true'
    element.focus()

    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(element)
    range.collapse(false)
    selection?.removeAllRanges()
    selection?.addRange(range)

    function handleInput() {
      setDraftValue(element.textContent ?? '')
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        stopEditing(true)
      } else if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        saveEditing()
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        saveEditing()
      }
    }
    function handleBlur(event) {
      if (event.relatedTarget?.closest('.smart-edit-micro-toolbar')) return
      window.setTimeout(() => {
        if (editingRef.current?.element === element && !element.matches(':focus')) {
          saveEditing()
        }
      }, 0)
    }
    function updateRect() {
      if (editingRef.current?.element === element) {
        const rect = element.getBoundingClientRect()
        setEditing((current) =>
          current &&
          (current.rect.left !== rect.left ||
            current.rect.top !== rect.top ||
            current.rect.bottom !== rect.bottom)
            ? { ...current, rect }
            : current,
        )
      }
    }

    element.addEventListener('input', handleInput)
    element.addEventListener('keydown', handleKeyDown)
    element.addEventListener('blur', handleBlur)
    window.addEventListener('resize', updateRect)
    window.addEventListener('scroll', updateRect, true)
    updateRect()

    return () => {
      element.removeEventListener('input', handleInput)
      element.removeEventListener('keydown', handleKeyDown)
      element.removeEventListener('blur', handleBlur)
      window.removeEventListener('resize', updateRect)
      window.removeEventListener('scroll', updateRect, true)
      element.contentEditable = 'false'
      element.removeAttribute('data-smart-edit-active')
    }
  }, [editing])

  function handleClickCapture(event) {
    if (editingRef.current) return
    if (event.target.closest('button, a, input, textarea, select, [role="dialog"]')) return

    const element = event.target.closest(editableTags)
    if (!element) return
    const field = getFieldTarget(element, content)
    if (!field) return

    event.preventDefault()
    beginEditing(element, field)
  }

  function handlePointerOver(event) {
    if (editingRef.current || event.target.closest('button, a, input, textarea, select')) return
    const element = event.target.closest(editableTags)
    if (!element) return
    const field = getFieldTarget(element, content)
    if (!field) return
    const rect = element.getBoundingClientRect()
    setHovered({ ...field, element, rect })
  }

  function handleDragOver(event) {
    if (!event.dataTransfer?.types?.includes('Files')) return
    if (!getImageTarget(event.target, content)) return
    event.preventDefault()
  }

  function handleDrop(event) {
    const file = [...(event.dataTransfer?.files || [])].find((item) =>
      item.type.startsWith('image/'),
    )
    if (!file) return
    const imageTarget = getImageTarget(event.target, content)
    if (!imageTarget) return
    event.preventDefault()
    event.stopPropagation()
    onImageUpload(file, imageTarget.section, imageTarget.path, imageTarget.element.getBoundingClientRect())
  }

  useEffect(() => {
    setTargets(
      sectionActions
        .map((item) => ({
          ...item,
          target: document.getElementById(item.id),
        }))
        .filter((item) => item.target),
    )
  }, [])

  useEffect(() => {
    function updateHoveredImage(event) {
      const imageTarget = getImageTarget(event.target, content)
      setHovered((current) => {
        if (imageTarget) {
          return {
            ...(current || {
              section: imageTarget.section,
              path: imageTarget.path,
              label: 'Image',
            }),
            imageTarget: {
              ...imageTarget,
              rect: imageTarget.element.getBoundingClientRect(),
            },
          }
        }
        return current?.imageTarget
          ? { ...current, imageTarget: null }
          : current
      })
    }
    document.addEventListener('mouseover', updateHoveredImage, true)
    return () => document.removeEventListener('mouseover', updateHoveredImage, true)
  }, [content])

  useEffect(() => {
    function handlePaste(event) {
      if (!hovered?.imageTarget) return
      const file = [...(event.clipboardData?.items || [])]
        .find((item) => item.type.startsWith('image/'))
        ?.getAsFile()
      if (!file) return
      event.preventDefault()
      const { section, path, rect } = hovered.imageTarget
      onImageUpload(file, section, path, rect)
    }

    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [hovered, onImageUpload])

  return (
    <div
      className="smart-edit-portfolio"
      onClickCapture={handleClickCapture}
      onPointerOverCapture={handlePointerOver}
      onDragOverCapture={handleDragOver}
      onDropCapture={handleDrop}
    >
      <PortfolioView
        isSmartEdit
        onEditProject={onEditProject}
        onReorderProjects={onReorderProjects}
        onSaveInline={onSaveInline}
        onRemoveArrayItem={onRemoveArrayItem}
        onReorderArray={onReorderArray}
      />
      {targets.map(({ id, actions, target }) =>
        createPortal(
          <div className="smart-edit-section-actions" key={id}>
            {actions.map((action) => (
              <button
                className="admin-button"
                key={action.label}
                type="button"
                onClick={() => {
                  if (action.projects) onEditProjects()
                  else if (action.copySection) onEditField('sectionCopy', [action.copySection])
                  else onEditSection(action.section)
                }}
              >
                {action.label}
              </button>
            ))}
          </div>,
          target,
          id,
        ),
      )}
      {!editing && hovered && (
        <div
          className="smart-edit-hover-badge"
          style={{
            left: `${Math.max(8, Math.min(hovered.rect.left, window.innerWidth - 190))}px`,
            top: `${Math.max(hovered.rect.top - 32, 4)}px`,
          }}
        >
          <FiEdit2 aria-hidden="true" />
          {hovered.imageTarget
            ? 'Drop or paste image'
            : hovered.label || 'Edit text'}
          {typeof hovered.path?.at(-1) === 'number' && (
            <button
              type="button"
              className="smart-edit-inline-remove"
              aria-label="Remove this item"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() =>
                onRemoveArrayItem(hovered.section, hovered.path)
              }
            >
              ×
            </button>
          )}
        </div>
      )}
      {editing && (
        <div
          className="smart-edit-micro-toolbar"
          style={{
            left: `${Math.max(8, Math.min(editing.rect.left, window.innerWidth - 360))}px`,
            top: `${Math.max(editing.rect.bottom + 8, 8)}px`,
          }}
        >
          <span>{editing.label}</span>
          <button type="button" aria-label="Save edit" onMouseDown={(event) => event.preventDefault()} onClick={saveEditing}>
            <FiCheck aria-hidden="true" /> Save
          </button>
          <button type="button" aria-label="Discard edit" onMouseDown={(event) => event.preventDefault()} onClick={() => stopEditing(true)}>
            <FiX aria-hidden="true" /> Discard
          </button>
          <small>{draftValue.length} characters</small>
        </div>
      )}
      {uploadPosition && (
        <div
          className="smart-edit-upload-progress"
          role="status"
          aria-label={`Uploading image: ${Math.round(uploadProgress)} percent`}
          style={{
            left: `${uploadPosition.left + uploadPosition.width / 2}px`,
            top: `${uploadPosition.top + uploadPosition.height / 2}px`,
            '--upload-progress': `${uploadProgress}%`,
          }}
        >
          <span>{Math.round(uploadProgress)}%</span>
        </div>
      )}
    </div>
  )
}

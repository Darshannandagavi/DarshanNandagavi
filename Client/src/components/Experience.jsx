import { useEffect, useRef, useState } from 'react'
import { FiBriefcase, FiCalendar, FiMapPin, FiMenu } from 'react-icons/fi'
import { AnimatedCircle } from './SvgDecorations'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Experience.css'

export default function Experience({
  isSmartEdit = false,
  onReorderArray,
}) {
  const { portfolio } = usePortfolio()
  const [activeIndex, setActiveIndex] = useState(0)
  const cardsContainerRef = useRef(null)
  const copy = {
    ...portfolioSectionCopyDefaults.experience,
    ...portfolio.sectionCopy?.experience,
  }
  const experiences = portfolio.experience || []
  const activeExperience = experiences[activeIndex] || experiences[0]

  useEffect(() => {
    const container = cardsContainerRef.current
    if (!container || typeof IntersectionObserver === 'undefined') return undefined

    const cards = Array.from(container.querySelectorAll('.experience-card'))
    if (!cards.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const idx = Number(entry.target.getAttribute('data-exp-index'))
          if (!Number.isNaN(idx)) {
            setActiveIndex(idx)
          }
        })
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: 0.1 },
    )

    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [experiences.length])

  return (
    <section
      className="experience-section"
      id="experience"
      aria-labelledby="experience-title"
    >
      <AnimatedCircle />

      <div className="experience-decoration" aria-hidden="true" />

      <div className="experience-container">
        <header className="experience-section-header">
          <p className="experience-section-label">{copy.label}</p>

          <h2 id="experience-title" className="experience-section-title">
            {copy.title}
          </h2>
        </header>

        <div className="experience-split">
          {activeExperience && (
            <aside className="experience-sticky-rail" aria-hidden="true">
              <div className="experience-sticky-index">
                {String(activeIndex + 1).padStart(2, '0')}
                <span className="experience-sticky-total">
                  / {String(experiences.length).padStart(2, '0')}
                </span>
              </div>
              <p className="experience-sticky-company">{activeExperience.company}</p>
              <h3 className="experience-sticky-role">{activeExperience.role}</h3>
              <p className="experience-sticky-period">{activeExperience.period}</p>
              <div className="experience-sticky-dots">
                {experiences.map((item, idx) => (
                  <span
                    key={`${item.company}-${item.role}-dot`}
                    className={`experience-sticky-dot${idx === activeIndex ? ' is-active' : ''}`}
                  />
                ))}
              </div>
            </aside>
          )}

          <div ref={cardsContainerRef} className="experience-cards-col">
        {experiences.map((experience, index) => (
        <article
          key={`${experience.company}-${experience.role}`}
          data-exp-index={index}
          className={`reveal experience-card${index === activeIndex ? ' is-active-milestone' : ''}`}
          onDragOver={isSmartEdit ? (event) => event.preventDefault() : undefined}
          onDrop={isSmartEdit ? (event) => {
            event.preventDefault()
            const fromIndex = Number(event.dataTransfer.getData('text/plain'))
            onReorderArray('experience', [], fromIndex, index)
          } : undefined}
        >
          {isSmartEdit && (
            <button
              type="button"
              className="smart-edit-drag-handle"
              draggable
              aria-label={`Reorder ${experience.role}`}
              title="Drag to reorder"
              onDragStart={(event) => {
                event.dataTransfer.setData('text/plain', String(index))
                event.dataTransfer.effectAllowed = 'move'
              }}
            >
              <FiMenu aria-hidden="true" />
            </button>
          )}
          <header className="experience-card-header">
            <div className="experience-icon-wrapper" aria-hidden="true">
              <FiBriefcase size={22} />
            </div>

            <div className="experience-heading-content">
              <h3 className="experience-role">
                {experience.role}
              </h3>

              <p className="experience-company">
                {experience.company}
              </p>

              <div className="experience-meta">
                <span className="experience-meta-item">
                  <FiCalendar size={13} aria-hidden="true" />
                  {experience.period}
                </span>

                <span className="experience-meta-item">
                  <FiMapPin size={13} aria-hidden="true" />
                  {experience.location}
                </span>
              </div>
            </div>
          </header>

          <section
            className="experience-details"
            aria-label="Role responsibilities"
          >
            <ul className="experience-list">
              {experience.details.map((responsibility) => (
                <li
                  key={responsibility}
                  className="experience-list-item"
                >
                  {responsibility}
                </li>
              ))}
            </ul>
          </section>

          <footer className="experience-tags" aria-label="Technologies used">
            {(experience.technologies || []).map((technology) => (
              <span key={technology} className="experience-tag">
                {technology}
              </span>
            ))}
          </footer>
        </article>
        ))}
          </div>
        </div>
      </div>
    </section>
  )
}
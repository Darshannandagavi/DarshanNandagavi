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
  const copy = {
    ...portfolioSectionCopyDefaults.experience,
    ...portfolio.sectionCopy?.experience,
  }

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

        {portfolio.experience.map((experience, index) => (
        <article
          key={`${experience.company}-${experience.role}`}
          className="reveal experience-card"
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
    </section>
  )
}
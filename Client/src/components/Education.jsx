import { FiBookOpen, FiCalendar, FiAward, FiMenu } from 'react-icons/fi'
import { AnimatedCircle } from './SvgDecorations'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Education.css'

export default function Education({
  isSmartEdit = false,
  onReorderArray,
}) {
  const { portfolio } = usePortfolio()
  const copy = {
    ...portfolioSectionCopyDefaults.education,
    ...portfolio.sectionCopy?.education,
  }

  return (
    <section
      className="education-section"
      id="education"
      aria-labelledby="education-title"
    >
      <AnimatedCircle />

      <div className="education-decoration" aria-hidden="true" />

      <div className="education-container">
        <header className="education-section-header">
          <p className="education-section-label">{copy.label}</p>

          <h2 id="education-title" className="education-section-title">
            {copy.title}
          </h2>
        </header>

        <div className="education-timeline">
          {portfolio.education.map((item, index) => (
            <article
              key={`${item.qualification}-${item.period}`}
              className="reveal-left education-item"
              onDragOver={isSmartEdit ? (event) => event.preventDefault() : undefined}
              onDrop={isSmartEdit ? (event) => {
                event.preventDefault()
                const fromIndex = Number(event.dataTransfer.getData('text/plain'))
                onReorderArray('education', [], fromIndex, index)
              } : undefined}
            >
              <span className="education-timeline-dot" aria-hidden="true" />

              <div className="education-card">
                {isSmartEdit && (
                  <button
                    type="button"
                    className="smart-edit-drag-handle"
                    draggable
                    aria-label={`Reorder ${item.qualification}`}
                    title="Drag to reorder"
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', String(index))
                      event.dataTransfer.effectAllowed = 'move'
                    }}
                  >
                    <FiMenu aria-hidden="true" />
                  </button>
                )}
                <div className="education-icon" aria-hidden="true">
                  <FiBookOpen size={19} />
                </div>

                <div className="education-content">
                  <header className="education-card-header">
                    <div>
                      <h3 className="education-degree">{item.qualification}</h3>
                      <p className="education-school">{item.institution}</p>
                    </div>

                    <div className="education-result">
                      <FiAward size={13} aria-hidden="true" />
                      <span>{item.result}</span>
                    </div>
                  </header>

                  <p className="education-year">
                    <FiCalendar size={12} aria-hidden="true" />
                    <span>{item.period}</span>
                  </p>

                  <p className="education-description">
                    {item.description || item.result}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
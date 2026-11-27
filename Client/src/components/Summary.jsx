import { FiMail, FiPhone, FiMapPin } from 'react-icons/fi'
import { AnimatedGrid, AnimatedLines } from './SvgDecorations'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Summary.css'

export default function Summary() {
  const { portfolio } = usePortfolio()
  const { identity } = portfolio
  const copy = {
    ...portfolioSectionCopyDefaults.about,
    ...portfolio.sectionCopy?.about,
  }
  const aboutParagraphs =
    Array.isArray(portfolio.about) && portfolio.about.length
      ? portfolio.about
      : [portfolio.objective].filter(Boolean)

  return (
    <section id="about" className="summary-section" aria-labelledby="about-title">
      <AnimatedGrid />
      <AnimatedLines />

      <div className="summary-background-glow" aria-hidden="true" />

      <div className="summary-container">
        <header className="summary-header">
          <p className="summary-section-label">{copy.label}</p>
          <h2 id="about-title" className="summary-section-title">
            {copy.title}
          </h2>
        </header>

        <div className="summary-grid">
          <article className="summary-content">
            {aboutParagraphs.map((paragraph, index) => (
              <p className="summary-text" key={`${index}-${paragraph}`}>
                {paragraph}
              </p>
            ))}

            <address className="summary-contacts">
              <button
                type="button"
                className="summary-contact-item"
                onClick={() => {
                  window.location.href =
                    `mailto:${identity.email}`
                }}
              >
                <FiMail
                  size={15}
                  className="summary-contact-icon"
                  aria-hidden="true"
                />
                <span>{identity.email}</span>
              </button>

              <button
                type="button"
                className="summary-contact-item"
                onClick={() => {
                  window.location.href = `tel:${identity.phone}`
                }}
              >
                <FiPhone
                  size={15}
                  className="summary-contact-icon"
                  aria-hidden="true"
                />
                <span>{identity.phone}</span>
              </button>

              <div className="summary-contact-item summary-location">
                <FiMapPin
                  size={15}
                  className="summary-contact-icon"
                  aria-hidden="true"
                />
                <span>{identity.location}</span>
              </div>
            </address>
          </article>

          <aside className="summary-stats" aria-label="Professional highlights">
            {portfolio.summaryStats.map((stat) => (
              <article
                key={stat.label}
                className="reveal-stagger-scale summary-stat-card"
              >
                <strong className="summary-stat-number">{stat.value}</strong>
                <span className="summary-stat-label">{stat.label}</span>
              </article>
            ))}
          </aside>
        </div>
      </div>
    </section>
  )
}
import {
  FiBookOpen,
  FiCode,
  FiCpu,
  FiTarget,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi'
import { AnimatedGrid } from './SvgDecorations'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Interests.css'


export default function Interests() {
  const { portfolio } = usePortfolio()
  const copy = {
    ...portfolioSectionCopyDefaults.interests,
    ...portfolio.sectionCopy?.interests,
  }
  const interestIcons = {
    code: FiCode,
    cpu: FiCpu,
    target: FiTarget,
    book: FiBookOpen,
    trending: FiTrendingUp,
    users: FiUsers,
  }
  const interests = portfolio.interests

  return (
    <section
      className="interests-section"
      id="interests"
      aria-labelledby="interests-title"
    >
      <AnimatedGrid />

      <div className="interests-decoration" aria-hidden="true" />

      <div className="interests-container">
        <header className="section-head interests-header">
          <p className="section-label">{copy.label}</p>

          <h2 id="interests-title" className="section-title-text">
            {copy.title}
          </h2>

          <p className="interests-intro">
            {copy.description}
          </p>
        </header>

        <div className="interests-grid">
          {interests.map((interest) => {
            const Icon = interestIcons[interest.icon] || FiCode

            return (
              <article key={interest.title} className="reveal interest-card">
                <div className="interest-icon" aria-hidden="true">
                  <Icon size={19} />
                </div>

                <h3 className="interest-title">{interest.title}</h3>

                <p className="interest-description">
                  {interest.description}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
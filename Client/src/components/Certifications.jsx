import {
  FiAward,
  FiCalendar,
  FiDownload,
  FiExternalLink,
} from 'react-icons/fi'
import { AnimatedGrid } from './SvgDecorations'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Certifications.css'

export default function Certifications() {
  const { portfolio } = usePortfolio()
  const certifications = portfolio.certifications
  const copy = {
    ...portfolioSectionCopyDefaults.certifications,
    ...portfolio.sectionCopy?.certifications,
  }

  const openVerification = (url) => {
    if (!url) return

    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const downloadCertificate = (file, name) => {
    if (!file) return

    const downloadLink = document.createElement('a')

    downloadLink.href = file
    downloadLink.download = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-certificate`

    document.body.appendChild(downloadLink)
    downloadLink.click()
    downloadLink.remove()
  }

  return (
    <section
      className="portfolio-certifications-section"
      id="certifications"
      aria-labelledby="portfolio-certifications-title"
    >
      <AnimatedGrid />

      <div
        className="portfolio-certifications-decoration parallax-slow"
        aria-hidden="true"
      />

      <div className="portfolio-certifications-container">
        <header className="section-head portfolio-certifications-header">
          <p className="section-label">{copy.label}</p>

          <h2
            id="portfolio-certifications-title"
            className="section-title-text"
          >
            {copy.title}
          </h2>

          <p className="portfolio-certifications-introduction">
            {copy.description}
          </p>
        </header>

        <div className="portfolio-certifications-grid">
          {certifications.map((certificate, certificateIndex) => (
            <article
              key={certificate.name}
              className="reveal portfolio-certificate-card"
              data-smart-edit-section="certifications"
              data-smart-edit-path={`${certificateIndex}.image`}
            >
              <figure className="portfolio-certificate-image-wrapper">
                <img
                  src={certificate.image}
                  alt={`${certificate.name} certificate from ${certificate.provider}`}
                  className="portfolio-certificate-image"
                  loading="lazy"
                  data-smart-edit-section="certifications"
                  data-smart-edit-path={`${certificateIndex}.image`}
                  onError={(event) => {
                    event.currentTarget.parentElement.classList.add(
                      'portfolio-certificate-image-missing',
                    )
                  }}
                />

                <div
                  className="portfolio-certificate-image-placeholder"
                  aria-hidden="true"
                >
                  <FiAward size={27} />
                  <span>Certificate image</span>
                </div>

                <figcaption className="portfolio-certificate-provider-badge">
                  {certificate.provider}
                </figcaption>
              </figure>

              <div className="portfolio-certificate-content">
                <div className="portfolio-certificate-heading">
                  <div
                    className="portfolio-certificate-award-icon"
                    aria-hidden="true"
                  >
                    <FiAward size={18} />
                  </div>

                  <div>
                    <p>{certificate.provider}</p>
                    <h3>{certificate.name}</h3>
                  </div>
                </div>

                <div className="portfolio-certificate-date">
                  <FiCalendar size={13} aria-hidden="true" />
                  <time>{certificate.date}</time>
                </div>

                {certificate.certificateId && (
                  <p className="portfolio-certificate-id">
                    <span>Certificate ID</span>
                    <strong>{certificate.certificateId}</strong>
                  </p>
                )}

                <footer className="portfolio-certificate-actions">
                  {certificate.verificationUrl && (
                    <button
                      type="button"
                      className="portfolio-certificate-button portfolio-certificate-verify-button"
                      onClick={() =>
                        openVerification(
                          certificate.verificationUrl,
                        )
                      }
                    >
                      <FiExternalLink
                        size={14}
                        aria-hidden="true"
                      />
                      Verify
                    </button>
                  )}

                  <button
                    type="button"
                    className="portfolio-certificate-button portfolio-certificate-download-button"
                    onClick={() =>
                      downloadCertificate(
                        certificate.downloadFile,
                        certificate.name,
                      )
                    }
                  >
                    <FiDownload size={14} aria-hidden="true" />
                    Download
                  </button>
                </footer>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
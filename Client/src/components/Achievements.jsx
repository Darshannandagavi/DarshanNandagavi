import { useEffect, useRef, useState } from 'react'
import {
  FiAward,
  FiCalendar,
  FiCode,
  FiMaximize2,
  FiUsers,
  FiX,
} from 'react-icons/fi'
import { AnimatedLines } from './SvgDecorations'
import Carousel from './Carousel'
import { usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Achievements.css'

function getAchievementImages(achievement) {
  return (Array.isArray(achievement?.images) ? achievement.images : [])
    .map((image, sourceIndex) => ({ image, sourceIndex }))
    .filter(({ image }) => typeof image?.src === 'string' && image.src.trim())
}

export default function Achievements({
  isSmartEdit = false,
  onRemoveArrayItem,
}) {
  const { portfolio } = usePortfolio()
  const achievements = Array.isArray(portfolio.achievementDetails)
    ? portfolio.achievementDetails
    : []
  const copy = {
    ...portfolioSectionCopyDefaults.achievements,
    ...portfolio.sectionCopy?.achievements,
  }
  const achievementIcons = {
    code: FiCode,
    award: FiAward,
    users: FiUsers,
  }
  const [modalImage, setModalImage] = useState(null)
  const modalRef = useRef(null)
  const modalReturnFocusRef = useRef(null)

  const openImageModal = (
    achievementIndex,
    imageIndex,
  ) => {
    modalReturnFocusRef.current = document.activeElement
    setModalImage({
      achievementIndex,
      imageIndex,
    })
  }

  const closeImageModal = () => {
    setModalImage(null)
  }

  const changeModalImage = (direction) => {
    setModalImage((currentModal) => {
      if (!currentModal) return currentModal

      const images = getAchievementImages(
        achievements[currentModal.achievementIndex],
      )

      if (!images.length) return currentModal

      return {
        ...currentModal,
        imageIndex:
          (currentModal.imageIndex + direction + images.length) %
          images.length,
      }
    })
  }

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!modalImage) return

      if (event.key === 'Escape') {
        event.preventDefault()
        closeImageModal()
      }

      if (event.key === 'ArrowLeft') {
        if (
          event.target instanceof Element &&
          event.target.closest('.portfolio-achievement-modal-carousel')
        ) {
          return
        }

        event.preventDefault()
        changeModalImage(-1)
      }

      if (event.key === 'ArrowRight') {
        if (
          event.target instanceof Element &&
          event.target.closest('.portfolio-achievement-modal-carousel')
        ) {
          return
        }

        event.preventDefault()
        changeModalImage(1)
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    document.body.classList.toggle(
      'portfolio-achievement-modal-open',
      Boolean(modalImage),
    )

    return () => {
      document.removeEventListener(
        'keydown',
        handleKeyDown,
      )

      document.body.classList.remove(
        'portfolio-achievement-modal-open',
      )
    }
  }, [modalImage])

  useEffect(() => {
    if (modalImage) {
      modalRef.current?.focus()
      return
    }

    modalReturnFocusRef.current?.focus?.()
    modalReturnFocusRef.current = null
  }, [Boolean(modalImage)])

  const activeModalAchievement = modalImage
    ? achievements[modalImage.achievementIndex]
    : null

  const activeModalImages = activeModalAchievement
    ? getAchievementImages(activeModalAchievement)
    : []
  const activeModalImage = modalImage
    ? activeModalImages[modalImage.imageIndex]?.image
    : null
  const modalCarouselItems = activeModalImages.map(
    ({ image, sourceIndex }, imageIndex) => (
      <div
        key={`${image.src}-${sourceIndex}`}
        className="portfolio-achievement-modal-slide"
      >
        <img
          src={image.src}
          alt={image.alt || ''}
          loading={imageIndex === modalImage?.imageIndex ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          data-smart-edit-section="achievementDetails"
          data-smart-edit-path={`${modalImage?.achievementIndex}.images.${sourceIndex}.src`}
        />
      </div>
    ),
  )

  return (
    <section
      className="portfolio-achievements-section"
      id="achievements"
      aria-labelledby="portfolio-achievements-title"
    >
      <AnimatedLines />

      <div
        className="portfolio-achievements-decoration parallax-med"
        aria-hidden="true"
      />

      <div className="portfolio-achievements-container">
        <header className="section-head portfolio-achievements-header">
          <p className="section-label">{copy.label}</p>

          <h2
            id="portfolio-achievements-title"
            className="section-title-text"
          >
            {copy.title}
          </h2>

          <p className="portfolio-achievements-introduction">{copy.description}</p>
        </header>

        <div className="portfolio-achievements-grid">
          {achievements.map(
            (achievement, achievementIndex) => {
              const Icon = achievementIcons[achievement.icon] || FiAward
              const images = getAchievementImages(achievement)
              const preview = images[0]

              return (
                <article
                  key={achievement.title}
                  className="reveal portfolio-achievement-card"
                >
                  {preview && (
                    <div className="portfolio-achievement-carousel">
                      <button
                        type="button"
                        className="portfolio-achievement-main-image-button"
                        aria-label={`View ${achievement.title} images`}
                        onClick={() =>
                          openImageModal(achievementIndex, 0)
                        }
                      >
                        <img
                          src={preview.image.src}
                          alt={preview.image.alt || ''}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className="portfolio-achievement-image"
                          data-smart-edit-section="achievementDetails"
                          data-smart-edit-path={`${achievementIndex}.images.${preview.sourceIndex}.src`}
                        />

                        <span className="portfolio-achievement-expand-label">
                          <FiMaximize2 size={16} aria-hidden="true" />
                          View image
                        </span>
                      </button>

                      {images.length > 1 && (
                        <span className="portfolio-achievement-image-counter">
                          1 / {images.length}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="portfolio-achievement-content">
                    <header className="portfolio-achievement-card-header">
                      <div
                        className="portfolio-achievement-icon"
                        aria-hidden="true"
                      >
                        <Icon size={18} />
                      </div>

                      <div className="portfolio-achievement-heading">
                        <p>{achievement.type}</p>
                        <h3>{achievement.title}</h3>
                      </div>
                    </header>

                    <p className="portfolio-achievement-subtitle">
                      {achievement.subtitle}
                    </p>

                    <div className="portfolio-achievement-meta">
                      <span>
                        <FiUsers size={13} />
                        {achievement.organization}
                      </span>

                      <span>
                        <FiCalendar size={13} />
                        {achievement.date}
                      </span>
                    </div>

                    <p className="portfolio-achievement-description">
                      {achievement.description}
                    </p>

                    <section className="portfolio-achievement-responsibilities">
                      <h4>{copy.highlightsLabel}</h4>

                      <ul>
                        {achievement.highlights.map(
                          (highlight, highlightIndex) => (
                            <li key={`${highlight}-${highlightIndex}`}>
                              <span>{highlight}</span>
                              {isSmartEdit && (
                                <button
                                  type="button"
                                  className="smart-edit-array-remove"
                                  aria-label="Remove highlight"
                                  onClick={() =>
                                    onRemoveArrayItem('achievementDetails', [
                                      achievementIndex,
                                      'highlights',
                                      highlightIndex,
                                    ])
                                  }
                                >
                                  ×
                                </button>
                              )}
                            </li>
                          ),
                        )}
                      </ul>
                    </section>

                    <footer className="portfolio-achievement-technologies">
                      {achievement.technologies.map(
                        (technology) => (
                          <span key={technology}>
                            {technology}
                          </span>
                        ),
                      )}
                    </footer>
                  </div>
                </article>
              )
            },
          )}
        </div>
      </div>

      {activeModalAchievement && activeModalImage && (
        <div
          ref={modalRef}
          className="portfolio-achievement-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeModalAchievement.title} image gallery`}
          tabIndex={-1}
          onClick={closeImageModal}
        >
          <button
            type="button"
            className="portfolio-achievement-modal-close"
            aria-label="Close image gallery"
            onClick={closeImageModal}
          >
            <FiX size={21} />
          </button>

          <figure
            className="portfolio-achievement-modal-content"
            onClick={(event) => event.stopPropagation()}
          >
            <Carousel
              items={modalCarouselItems}
              baseWidth={860}
              aspectRatio={1.6}
              peek={34}
              gap={14}
              radius={14}
              frame={false}
              effect="scale"
              indicator="dots"
              arrows
              loop
              activeIndex={modalImage.imageIndex}
              onChange={(imageIndex) =>
                setModalImage((currentModal) =>
                  currentModal &&
                  currentModal.imageIndex !== imageIndex
                    ? { ...currentModal, imageIndex }
                    : currentModal,
                )
              }
              ariaLabel={`${activeModalAchievement.title} images`}
              className="portfolio-achievement-modal-carousel"
              style={{
                '--carousel-tile': 'var(--theme-card)',
                '--carousel-tile-edge': 'var(--theme-border)',
                '--carousel-tile-highlight': 'var(--theme-surface-strong)',
                '--carousel-tile-shadow': '0 10px 24px rgba(0, 0, 0, 0.14)',
                '--carousel-ink': 'var(--theme-text)',
                '--carousel-muted': 'var(--theme-muted)',
                '--carousel-faint': 'var(--theme-border-strong)',
                '--carousel-soft': 'var(--theme-primary)',
                '--carousel-hover': 'brightness(1.04)',
                '--carousel-press': 'brightness(0.94)',
              }}
            />

            <figcaption>
              <span>{activeModalAchievement.type}</span>

              <h2>{activeModalAchievement.title}</h2>

              <p>
                Image {modalImage.imageIndex + 1} of{' '}
                {activeModalImages.length}
              </p>
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  )
}
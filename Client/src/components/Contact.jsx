import { useState } from 'react'
import {
  FiSend,
  FiMail,
  FiPhone,
  FiMapPin,
} from 'react-icons/fi'
import { AnimatedDots } from './SvgDecorations'
import { portfolioApiUrl, usePortfolio } from '../context/PortfolioContext'
import { portfolioSectionCopyDefaults } from '../data/portfolioSectionCopy'
import '../Styles/Contact.css'
import { trackPortfolioEvent } from '../utils/analytics'

const initialForm = {
  name: '',
  email: '',
  subject: '',
  message: '',
  website: '',
}

export default function Contact() {
  const { portfolio } = usePortfolio()
  const copy = {
    ...portfolioSectionCopyDefaults.contact,
    ...portfolio.sectionCopy?.contact,
  }
  const [form, setForm] = useState(initialForm)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const contactDetails = [
    {
      icon: FiMail,
      label: 'Email',
      value: portfolio.identity.email,
      action: `mailto:${portfolio.identity.email}`,
    },
    {
      icon: FiPhone,
      label: 'Phone',
      value: portfolio.identity.phone,
      action: `tel:${portfolio.identity.phone.replace(/\s+/g, '')}`,
    },
    {
      icon: FiMapPin,
      label: 'Location',
      value: portfolio.identity.location,
      action: null,
    },
  ].filter((item) => item.value)

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }))
  }

  const handleContactAction = (action) => {
    if (action) {
      trackPortfolioEvent('external_click', {
        target: action.startsWith('mailto:') ? 'email' : 'phone',
      })
      window.location.href = action
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setSubmitError('')

    try {
      const response = await fetch(`${portfolioApiUrl}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Unable to send your message')
      }

      setSubmitted(true)
      trackPortfolioEvent('contact_submission')
      setForm(initialForm)
      window.setTimeout(() => setSubmitted(false), 3000)
    } catch (error) {
      setSubmitError(error.message || 'Unable to send your message')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section
      className="contact-section"
      id="contact"
      aria-labelledby="contact-title"
    >
      <AnimatedDots />

      <div
        className="contact-background-glow parallax-slow"
        aria-hidden="true"
      />

      <div className="contact-container">
        <header className="section-head contact-header">
          <p className="section-label">{copy.label}</p>

          <h2 id="contact-title" className="section-title-text">
            {copy.title}
          </h2>

          <p className="contact-introduction">{copy.description}</p>
        </header>

        <div className="contact-grid">
          <aside
            className="contact-information"
            aria-label="Contact information"
          >
            {contactDetails.map((item) => {
              const Icon = item.icon
              const isInteractive = Boolean(item.action)

              return (
                <article
                  key={item.label}
                  className="reveal-left contact-information-card"
                >
                  <div
                    className="contact-information-icon"
                    aria-hidden="true"
                  >
                    <Icon size={17} />
                  </div>

                  <div className="contact-information-content">
                    <p className="contact-information-label">
                      {item.label}
                    </p>

                    {isInteractive ? (
                      <button
                        type="button"
                        className="contact-information-value contact-information-button"
                        onClick={() =>
                          handleContactAction(item.action)
                        }
                      >
                        {item.value}
                      </button>
                    ) : (
                      <p className="contact-information-value">
                        {item.value}
                      </p>
                    )}
                  </div>
                </article>
              )
            })}
          </aside>

          <form
            className="reveal contact-form"
            onSubmit={handleSubmit}
          >
            <div className="contact-form-group">
              <label htmlFor="contact-name">Your name</label>

              <input
                id="contact-name"
                name="name"
                type="text"
                className="contact-form-input"
                placeholder="Enter your name"
                value={form.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />
            </div>

            <div className="contact-form-group">
              <label htmlFor="contact-email">Email address</label>

              <input
                id="contact-email"
                name="email"
                type="email"
                className="contact-form-input"
                placeholder="Enter your email"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="contact-form-group">
              <label htmlFor="contact-subject">Subject</label>

              <input
                id="contact-subject"
                name="subject"
                type="text"
                className="contact-form-input"
                placeholder="What would you like to discuss?"
                value={form.subject}
                onChange={handleChange}
                maxLength={200}
              />
            </div>

            <div className="contact-form-group">
              <label htmlFor="contact-message">Message</label>

              <textarea
                id="contact-message"
                name="message"
                className="contact-form-input contact-form-textarea"
                placeholder="Tell me about your project or opportunity"
                rows={5}
                value={form.message}
                onChange={handleChange}
                required
              />
            </div>

            <input
              aria-hidden="true"
              autoComplete="off"
              name="website"
              onChange={handleChange}
              style={{ position: 'absolute', left: '-10000px' }}
              tabIndex="-1"
              type="text"
              value={form.website}
            />

            {submitError && (
              <p role="alert" className="contact-submit-error">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              className="contact-submit-button"
              disabled={isSubmitting}
            >
              {submitted ? (
                <span>Message sent successfully</span>
              ) : isSubmitting ? (
                <span>Sending message...</span>
              ) : (
                <>
                  <FiSend size={15} aria-hidden="true" />
                  <span>Send message</span>
                </>
              )}
            </button>
          </form>
        </div>

        <footer className="contact-footer">
          <p>
            &copy; {new Date().getFullYear()}
            {portfolio.identity.fullName && ` ${portfolio.identity.fullName}`}
            {' - Built with care.'}
          </p>
        </footer>
      </div>
    </section>
  )
}
import { useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext'
import { RouteTransitionProvider } from './context/RouteTransitionContext'

import Sidebar from './components/Sidebar'
import Hero from './components/Hero'
import Summary from './components/Summary'
import Experience from './components/Experience'
import Education from './components/Education'
import Skills from './components/Skills'
import Projects from './components/Projects'
import Languages from './components/Languages'
import Interests from './components/Interests'
import Contact from './components/Contact'

import './App.css'
import Certifications from './components/Certifications'
import Achievements from './components/Achievements'
import FridayPortfolioAssistant from './components/FridayPortfolioAssistant'
import ProjectRoute from './components/Projects/ProjectRoute'
import Admin from './components/Admin'
import PageLoader from './components/PageLoader'
import CommandPalette from './components/CommandPalette'
import { trackPortfolioEvent } from './utils/analytics'

gsap.registerPlugin(ScrollTrigger)

const mobileNavigation = [
  { label: 'Home', sectionId: 'hero' },
  { label: 'About', sectionId: 'about' },
  { label: 'Experience', sectionId: 'experience' },
  { label: 'Skills', sectionId: 'skills' },
  { label: 'Projects', sectionId: 'projects' },
  { label: 'Contact', sectionId: 'contact' },
]

function PortfolioHome({
  isSmartEdit = false,
  onEditProject,
  onReorderProjects,
  onSaveInline,
  onRemoveArrayItem,
  onReorderArray,
}) {
  const mainRef = useRef(null)
  const lenisRef = useRef(null)
  const location = useLocation()
  const { portfolio } = usePortfolio()
  const { identity } = portfolio
  const sidebarBehavior = identity.sidebarBehavior || 'mini'
  const sidebarModeClass = isSmartEdit
    ? ''
    : `sidebar-mode-${sidebarBehavior}`

  const scrollToSection = (sectionId) => {
    const target = document.getElementById(sectionId)
    if (!target) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target)
      return
    }
    target.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    if (isSmartEdit) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      anchors: true,
    })
    lenisRef.current = lenis

    const skewTargets = gsap.utils.toArray(
      '.portfolio-project-card, .portfolio-achievement-card',
      mainRef.current,
    )
    const skewSetters = skewTargets.map((target) => ({
      skew: gsap.quickTo(target, 'skewY', { duration: 2, ease: 'power2.out' }),
      glow: gsap.quickTo(target, '--scroll-glow', { duration: 0.32, ease: 'power2.out' }),
    }))

    lenis.on('scroll', ({ velocity }) => {
      ScrollTrigger.update()
      if (!skewSetters.length) return
      const targetSkew = Math.max(-10, Math.min(14, velocity * 0.2))
      const targetGlow = Math.min(1, Math.abs(velocity) / 24)
      skewSetters.forEach(({ skew, glow }) => {
        skew(targetSkew)
        glow(targetGlow)
      })
    })

    const updateLenis = (time) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(updateLenis)
    gsap.ticker.lagSmoothing(0)

    return () => {
      lenisRef.current = null
      gsap.ticker.remove(updateLenis)
      lenis.destroy()
      if (skewTargets.length) {
        gsap.set(skewTargets, { clearProps: 'skewY,--scroll-glow' })
      }
    }
  }, [isSmartEdit])

  useEffect(() => {
    trackPortfolioEvent('page_view', { path: location.pathname })
  }, [location.pathname])

  useEffect(() => {
    const root = mainRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return undefined

    const observed = new Set()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const section = entry.target
          if (!entry.isIntersecting || observed.has(section.id)) return
          observed.add(section.id)
          trackPortfolioEvent('section_view', { section: section.id })
        })
      },
      { threshold: 0.35 },
    )
    root.querySelectorAll('section[id]').forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const triggers = []
    const parallaxTweens = []
    const context = mainRef.current

    const fadeUp = (selector, extra = {}) => {
      gsap.utils.toArray(selector, context).forEach((element) => {
        const trigger = ScrollTrigger.create({
          trigger: element,
          start: 'top 88%',
          onEnter: () => {
            gsap.to(element, {
              y: 0,
              opacity: 1,
              duration: 1,
              ease: 'power2.out',
              ...extra,
              overwrite: 'auto',
            })
          },
          once: true,
        })

        triggers.push(trigger)
      })
    }

    const fadeUpStagger = (selector, extra = {}) => {
      const elements = gsap.utils.toArray(selector, context)

      if (!elements.length) return

      const trigger = ScrollTrigger.create({
        trigger: elements[0].parentElement || elements[0],
        start: 'top 88%',
        onEnter: () => {
          gsap.to(elements, {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.08,
            ease: 'power2.out',
            ...extra,
            overwrite: 'auto',
          })
        },
        once: true,
      })

      triggers.push(trigger)
    }

    const scaleIn = (selector, extra = {}) => {
      gsap.utils.toArray(selector, context).forEach((element) => {
        const trigger = ScrollTrigger.create({
          trigger: element,
          start: 'top 88%',
          onEnter: () => {
            gsap.to(element, {
              scale: 1,
              opacity: 1,
              duration: 0.9,
              ease: 'power2.out',
              ...extra,
              overwrite: 'auto',
            })
          },
          once: true,
        })

        triggers.push(trigger)
      })
    }

    fadeUp('.reveal')
    fadeUp('.reveal-left', { x: 0 })
    fadeUp('.reveal-right', { x: 0 })
    scaleIn('.reveal-scale')
    fadeUpStagger('.reveal-stagger')
    fadeUpStagger('.reveal-stagger-scale', { scale: 1 })

    gsap.utils.toArray('.section-head', context).forEach((element) => {
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: 'top 90%',
        onEnter: () => {
          const label = element.querySelector('.section-label')
          const title = element.querySelector('.section-title-text')
          const timeline = gsap.timeline({ overwrite: 'auto' })

          if (label) {
            timeline.fromTo(
              label,
              { y: 20, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.6,
                ease: 'power2.out',
              },
            )
          }

          if (title) {
            timeline.fromTo(
              title,
              { y: 30, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power2.out',
              },
              '-=0.3',
            )
          }
        },
        once: true,
      })

      triggers.push(trigger)
    })

    gsap.utils.toArray('.parallax-slow', context).forEach((element) => {
      const tween = gsap.to(element, {
        y: () => element.offsetHeight * 0.3,
        ease: 'none',
        scrollTrigger: {
          trigger: element.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.5,
        },
      })

      parallaxTweens.push(tween)
    })

    gsap.utils.toArray('.parallax-med', context).forEach((element) => {
      const tween = gsap.to(element, {
        y: () => element.offsetHeight * 0.15,
        ease: 'none',
        scrollTrigger: {
          trigger: element.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.2,
        },
      })

      parallaxTweens.push(tween)
    })

    const heroPhoto = context?.querySelector('.hero-photo')
    const heroSection = context?.querySelector('.hero-section')

    if (heroPhoto && heroSection) {
      const tween = gsap.to(heroPhoto, {
        y: 30,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      })

      parallaxTweens.push(tween)
    }

    ScrollTrigger.refresh()

    return () => {
      triggers.forEach((trigger) => trigger.kill())

      parallaxTweens.forEach((tween) => {
        tween.scrollTrigger?.kill()
        tween.kill()
      })
    }
  }, [])

  return (
    <div
      className={`app-layout ${sidebarModeClass} ${
        isSmartEdit ? 'app-layout-smart-edit' : ''
      }`}
    >
      {!isSmartEdit && (
        <Sidebar sidebarBehavior={sidebarBehavior} />
      )}

      {!isSmartEdit && (
        <header className="mobile-nav">
        <div className="mobile-nav-inner">
          <div className="mobile-nav-left">
            <div className="mobile-avatar">
              {identity.profileImage ? (
                <img
                  src={identity.profileImage}
                  alt=""
                  className="mobile-avatar-img"
                />
              ) : (
                <span aria-hidden="true">
                  {identity.preferredName?.charAt(0) || identity.fullName?.charAt(0) || ''}
                </span>
              )}
            </div>

            <span className="mobile-name">{identity.preferredName}</span>
          </div>

          <nav
            className="mobile-nav-links"
            aria-label="Mobile portfolio navigation"
          >
            {mobileNavigation.map((item) => (
              <button
                key={item.sectionId}
                type="button"
                className="mobile-nav-link"
                onClick={() => scrollToSection(item.sectionId)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
        </header>
      )}

      <main ref={mainRef} className="main-content">
        <Hero isSmartEdit={isSmartEdit} />
        <Summary />
        <Experience
          isSmartEdit={isSmartEdit}
          onReorderArray={onReorderArray}
        />
        <Education
          isSmartEdit={isSmartEdit}
          onReorderArray={onReorderArray}
        />
        <Skills
          isSmartEdit={isSmartEdit}
          onSaveInline={onSaveInline}
          onRemoveArrayItem={onRemoveArrayItem}
        />
        <Projects
          isSmartEdit={isSmartEdit}
          onEditProject={onEditProject}
          onReorderProjects={onReorderProjects}
          onSaveInline={onSaveInline}
          onRemoveArrayItem={onRemoveArrayItem}
        />
        <Certifications />
        <Achievements
          isSmartEdit={isSmartEdit}
          onRemoveArrayItem={onRemoveArrayItem}
        />
        <Languages
          isSmartEdit={isSmartEdit}
          onRemoveArrayItem={onRemoveArrayItem}
        />
        <Interests />
        <Contact />
      </main>
    </div>
  )
}

function PortfolioContent() {
  const { portfolio, error, isLoading, reload } = usePortfolio()
  const [loaderDone, setLoaderDone] = useState(false)

  if (error || (!isLoading && !portfolio)) {
    return (
      <main role="alert">
        <p>Portfolio content could not be loaded: {error}</p>
        <button type="button" onClick={reload}>Try again</button>
      </main>
    )
  }

  return (
    <>
      {!loaderDone && (
        <PageLoader
          isReady={!isLoading && Boolean(portfolio)}
          name={portfolio?.identity?.fullName}
          onFinish={() => setLoaderDone(true)}
        />
      )}
      {!isLoading && portfolio && (
        <>
          <Routes>
            <Route path="/" element={<PortfolioHome />} />
            <Route path="/projects/:projectSlug" element={<ProjectRoute />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <FridayPortfolioAssistant />
        </>
      )}
    </>
  );
}

function AppContent() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={<Admin PortfolioView={PortfolioHome} />}
      />
      <Route
        path="*"
        element={(
          <RouteTransitionProvider>
            <PortfolioContent />
            <CommandPalette />
          </RouteTransitionProvider>
        )}
      />
    </Routes>
  )
}

export default function App() {
  return (
    <PortfolioProvider>
      <AppContent />
    </PortfolioProvider>
  )
}
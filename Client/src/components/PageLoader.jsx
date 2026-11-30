import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import '../Styles/PageLoader.css'

const STATUS_STAGES = [
  { threshold: 0, text: 'Initializing' },
  { threshold: 30, text: 'Loading Assets' },
  { threshold: 68, text: 'Preparing Experience' },
  { threshold: 100, text: 'Ready' },
]

function getStatusText(value) {
  let current = STATUS_STAGES[0].text
  for (const stage of STATUS_STAGES) {
    if (value >= stage.threshold) {
      current = stage.text
    }
  }
  return current
}

function splitBrandLines(fullName) {
  const cleaned = (fullName || 'Darshan Nandagavi').trim()
  const parts = cleaned.split(/\s+/)
  if (parts.length <= 1) {
    return [cleaned, 'Portfolio']
  }
  return [parts[0], parts.slice(1).join(' ')]
}

export default function PageLoader({
  isReady = false,
  onFinish,
  name,
}) {
  const rootRef = useRef(null)
  const barRef = useRef(null)
  const textFillRef = useRef(null)
  const counterValueRef = useRef(null)
  const progressState = useRef({ value: 0 })
  const hasStartedExit = useRef(false)
  const isMountedAt = useRef(Date.now())
  const [statusText, setStatusText] = useState(STATUS_STAGES[0].text)

  const [firstLine, secondLine] = splitBrandLines(name)
  const currentYear = new Date().getFullYear()

  const updateProgressUI = (rawValue) => {
    const val = Math.round(rawValue)
    if (counterValueRef.current) {
      counterValueRef.current.textContent = String(val).padStart(2, '0')
    }
    if (barRef.current) {
      barRef.current.style.transform = `scaleX(${rawValue / 100})`
    }
    if (textFillRef.current) {
      textFillRef.current.style.clipPath = `inset(0 ${100 - rawValue}% 0 0)`
    }
    setStatusText(getStatusText(val))
  }

  // Lock body scroll while the full-screen loader is active
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  // Entrance & initial 0 -> 88% progress tween
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      updateProgressUI(100)
      return undefined
    }

    const ctx = gsap.context(() => {
      gsap.from('.page-loader__title', {
        yPercent: 115,
        duration: 0.85,
        stagger: 0.08,
        ease: 'power4.out',
      })

      gsap.from(
        ['.page-loader__meta', '.page-loader__status-wrap', '.page-loader__counter'],
        {
          y: 16,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          delay: 0.1,
        },
      )

      gsap.to(progressState.current, {
        value: 88,
        duration: 1.5,
        ease: 'power2.out',
        onUpdate: () => updateProgressUI(progressState.current.value),
      })
    }, root)

    return () => ctx.revert()
  }, [])

  // Finish to 100% and run the staggered 5-column curtain reveal once data is ready
  useEffect(() => {
    if (!isReady || hasStartedExit.current) return undefined

    const root = rootRef.current
    if (!root) return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      hasStartedExit.current = true
      const tween = gsap.to(root, {
        opacity: 0,
        duration: 0.25,
        onComplete: () => onFinish?.(),
      })
      return () => tween.kill()
    }

    const elapsed = Date.now() - isMountedAt.current
    const minShowcaseMs = 900
    const delayMs = Math.max(0, minShowcaseMs - elapsed)

    let exitTimeline = null
    let finishTween = null

    const timer = window.setTimeout(() => {
      if (hasStartedExit.current) return
      hasStartedExit.current = true

      gsap.killTweensOf(progressState.current)

      finishTween = gsap.to(progressState.current, {
        value: 100,
        duration: 0.5,
        ease: 'power3.out',
        onUpdate: () => updateProgressUI(progressState.current.value),
        onComplete: () => {
          setStatusText('Ready')

          const mainEl = document.querySelector('.main-content')
          if (mainEl) {
            gsap.set(mainEl, {
              scale: 1.06,
              filter: 'brightness(0.7)',
              transformOrigin: 'center center',
            })
          }

          exitTimeline = gsap.timeline({
            onComplete: () => {
              document.body.style.overflow = ''
              onFinish?.()
            },
          })

          exitTimeline
            .to({}, { duration: 0.14 })
            .to(
              '.page-loader__title',
              {
                yPercent: -115,
                duration: 0.45,
                stagger: 0.04,
                ease: 'power3.in',
              },
              'exit',
            )
            .to(
              '.page-loader__counter',
              {
                yPercent: -115,
                duration: 0.42,
                ease: 'power3.in',
              },
              'exit',
            )
            .to(
              [
                '.page-loader__top',
                '.page-loader__track',
                '.page-loader__status-wrap',
              ],
              {
                opacity: 0,
                y: -14,
                duration: 0.38,
                ease: 'power2.in',
              },
              'exit',
            )
            .set(root, { pointerEvents: 'none' })
            .addLabel('curtain', '-=0.12')
            .to(
              '.page-loader__col',
              {
                yPercent: -102,
                duration: 0.9,
                stagger: {
                  each: 0.065,
                  from: 'center',
                },
                ease: 'power4.inOut',
              },
              'curtain',
            )
            .to(
              '.page-loader__accent-col',
              {
                yPercent: -102,
                duration: 0.9,
                stagger: {
                  each: 0.065,
                  from: 'center',
                },
                ease: 'power4.inOut',
              },
              'curtain+=0.09',
            )

          if (mainEl) {
            exitTimeline.to(
              mainEl,
              {
                scale: 1,
                filter: 'brightness(1)',
                duration: 1.05,
                ease: 'power4.out',
                clearProps: 'transform,filter',
              },
              'curtain+=0.08',
            )
          }
        },
      })
    }, delayMs)

    return () => {
      window.clearTimeout(timer)
      finishTween?.kill()
      exitTimeline?.kill()
    }
  }, [isReady, onFinish])

  return (
    <div
      ref={rootRef}
      className="page-loader"
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
    >
      <div className="page-loader__accent-curtain" aria-hidden="true">
        <div className="page-loader__accent-col" />
        <div className="page-loader__accent-col" />
        <div className="page-loader__accent-col" />
        <div className="page-loader__accent-col" />
        <div className="page-loader__accent-col" />
      </div>

      <div className="page-loader__curtain" aria-hidden="true">
        <div className="page-loader__col" />
        <div className="page-loader__col" />
        <div className="page-loader__col" />
        <div className="page-loader__col" />
        <div className="page-loader__col" />
      </div>

      <div className="page-loader__inner">
        <div className="page-loader__top">
          <span className="page-loader__meta">
            <span className="page-loader__pulse" aria-hidden="true" />
            Portfolio // {currentYear}
          </span>
          <span className="page-loader__meta">Interactive Experience</span>
        </div>

        <div className="page-loader__center">
          <div className="page-loader__brand">
            <div className="page-loader__line-mask">
              <span className="page-loader__title">{firstLine}</span>
            </div>
            <div className="page-loader__line-mask">
              <div className="page-loader__title-stack">
                <span className="page-loader__title page-loader__title--accent">
                  {secondLine}
                </span>
                <span
                  ref={textFillRef}
                  className="page-loader__title page-loader__title--fill"
                  aria-hidden="true"
                >
                  {secondLine}
                </span>
              </div>
            </div>
          </div>

          <div className="page-loader__track" aria-hidden="true">
            <div ref={barRef} className="page-loader__bar" />
          </div>
        </div>

        <div className="page-loader__bottom">
          <div className="page-loader__status-wrap">
            <span className="page-loader__status-label">System Status</span>
            <span className="page-loader__status">{statusText}</span>
          </div>

          <div className="page-loader__counter-mask">
            <div className="page-loader__counter">
              <span ref={counterValueRef}>00</span>
              <span className="page-loader__percent">%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

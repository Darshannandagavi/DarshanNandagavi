import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { playCurtain } from '../utils/soundEngine'
import '../Styles/RouteTransition.css'

const RouteTransitionContext = createContext(null)

export function RouteTransitionProvider({ children }) {
  const navigate = useNavigate()
  const curtainRef = useRef(null)
  const timelineRef = useRef(null)
  const isAnimatingRef = useRef(false)
  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    return () => {
      timelineRef.current?.kill()
    }
  }, [])

  const navigateWithCurtain = useCallback(
    (to) => {
      if (!to || isAnimatingRef.current) return

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const curtain = curtainRef.current

      if (reducedMotion || !curtain) {
        navigate(to)
        window.scrollTo(0, 0)
        return
      }

      isAnimatingRef.current = true
      setIsActive(true)
      playCurtain()
      timelineRef.current?.kill()

      const cols = curtain.querySelectorAll('.route-curtain__col')
      const accentCols = curtain.querySelectorAll('.route-curtain__accent-col')

      gsap.set([cols, accentCols], { yPercent: 102 })

      const tl = gsap.timeline({
        onComplete: () => {
          isAnimatingRef.current = false
          setIsActive(false)
        },
      })
      timelineRef.current = tl

      tl.addLabel('in', 0)
        .to(
          accentCols,
          {
            yPercent: 0,
            duration: 0.34,
            stagger: { each: 0.03, from: 'start' },
            ease: 'power4.inOut',
          },
          'in',
        )
        .to(
          cols,
          {
            yPercent: 0,
            duration: 0.36,
            stagger: { each: 0.03, from: 'start' },
            ease: 'power4.inOut',
          },
          'in+=0.05',
        )
        .add(() => {
          navigate(to)
          window.scrollTo(0, 0)
        })
        .to({}, { duration: 0.06 })
        .addLabel('out')
        .to(
          cols,
          {
            yPercent: -102,
            duration: 0.42,
            stagger: { each: 0.03, from: 'center' },
            ease: 'power4.inOut',
          },
          'out',
        )
        .to(
          accentCols,
          {
            yPercent: -102,
            duration: 0.42,
            stagger: { each: 0.03, from: 'center' },
            ease: 'power4.inOut',
          },
          'out+=0.05',
        )
    },
    [navigate],
  )

  return (
    <RouteTransitionContext.Provider value={{ navigateWithCurtain }}>
      {children}
      <div
        ref={curtainRef}
        className={`route-curtain${isActive ? ' route-curtain--active' : ''}`}
        aria-hidden="true"
      >
        <div className="route-curtain__accent-grid">
          <div className="route-curtain__accent-col" />
          <div className="route-curtain__accent-col" />
          <div className="route-curtain__accent-col" />
          <div className="route-curtain__accent-col" />
          <div className="route-curtain__accent-col" />
        </div>
        <div className="route-curtain__grid">
          <div className="route-curtain__col" />
          <div className="route-curtain__col" />
          <div className="route-curtain__col" />
          <div className="route-curtain__col" />
          <div className="route-curtain__col" />
        </div>
      </div>
    </RouteTransitionContext.Provider>
  )
}

export function useRouteTransition() {
  const ctx = useContext(RouteTransitionContext)
  const navigate = useNavigate()

  if (!ctx) {
    return {
      navigateWithCurtain: (to) => {
        navigate(to)
        window.scrollTo(0, 0)
      },
    }
  }

  return ctx
}

import { createContext, useContext, useEffect, useState } from 'react'
import { applyPortfolioTheme } from '../theme'
import { DEFAULT_HERO_APPEARANCE } from '../data/heroAppearance'

const PortfolioContext = createContext(null)
const apiBaseUrl = import.meta.env.VITE_API_URL || '/api'

export function PortfolioProvider({ children }) {
  const [portfolio, setPortfolio] = useState(null)
  const [heroAppearance, setHeroAppearance] = useState(DEFAULT_HERO_APPEARANCE)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadPortfolio() {
      setIsLoading(true)
      setError('')

      try {
        const response = await fetch(`${apiBaseUrl}/portfolio`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Portfolio request failed (${response.status})`)
        }

        const content = await response.json()
        setPortfolio(content)
        setHeroAppearance(content.heroAppearance || DEFAULT_HERO_APPEARANCE)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to load portfolio content')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadPortfolio()

    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    applyPortfolioTheme(portfolio?.theme)
  }, [portfolio?.theme])

  const reload = () => setReloadKey((key) => key + 1)
  const setPortfolioData = (content) => {
    setPortfolio(content)
    setError('')
    setIsLoading(false)
  }

  return (
    <PortfolioContext.Provider
      value={{
        portfolio,
        heroAppearance,
        error,
        isLoading,
        reload,
        setHeroAppearance,
        setPortfolioData,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  )
}

export function usePortfolio() {
  const context = useContext(PortfolioContext)

  if (!context) {
    throw new Error('usePortfolio must be used within PortfolioProvider')
  }

  return context
}

export const portfolioApiUrl = apiBaseUrl

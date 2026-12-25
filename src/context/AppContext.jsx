import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getToken } from '../api/client'
import { udyogApi } from '../api/udyogApi'

const AppContext = createContext(null)

const ONBOARDING_KEY = 'us_onboarding_completed'
const COMPANY_KEY = 'us_active_company'

function readStoredCompany() {
  try {
    const raw = localStorage.getItem(COMPANY_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function AppProvider({ children }) {
  const [company, setCompanyState] = useState(readStoredCompany)
  const [sidebarOpen, setSidebarOpen] = useState(false) // mobile drawer
  const [toasts, setToasts] = useState([])
  const [language, setLanguage] = useState('hi')
  const [onboardingCompleted, setOnboardingCompletedState] = useState(
    () => localStorage.getItem(ONBOARDING_KEY) === 'true'
  )

  const setCompany = useCallback((data) => {
    const next = data || {}
    setCompanyState(next)
    if (data && Object.keys(data).length > 0) {
      localStorage.setItem(COMPANY_KEY, JSON.stringify(next))
    } else {
      localStorage.removeItem(COMPANY_KEY)
    }
  }, [])

  const setOnboardingCompleted = useCallback((value) => {
    localStorage.setItem(ONBOARDING_KEY, value ? 'true' : 'false')
    setOnboardingCompletedState(value)
  }, [])

  // Hydrate active company from backend whenever a valid JWT token exists
  useEffect(() => {
    if (!getToken()) return
    let active = true
    udyogApi.getCompany()
      .then((res) => {
        if (!active || !res) return
        setCompany(res)
        if (res.onboarding_completed) {
          setOnboardingCompleted(true)
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [setCompany, setOnboardingCompleted])

  const pushToast = useCallback((message, tone = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id))
    }, 3200)
  }, [])

  const value = useMemo(
    () => ({
      company,
      setCompany,
      sidebarOpen,
      setSidebarOpen,
      toasts,
      pushToast,
      language,
      setLanguage,
      onboardingCompleted,
      setOnboardingCompleted,
    }),
    [company, setCompany, sidebarOpen, toasts, pushToast, language, onboardingCompleted, setOnboardingCompleted]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
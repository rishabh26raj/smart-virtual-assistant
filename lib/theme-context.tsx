'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

type Theme = 'light' | 'dark' | 'system'
type Device = 'mobile' | 'tablet' | 'desktop' | 'auto'

interface ThemeContextType {
  theme: Theme
  device: Device
  setTheme: (theme: Theme) => void
  setDevice: (device: Device) => void
  isDark: boolean
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system')
  const [device, setDeviceState] = useState<Device>('auto')
  const [isDark, setIsDark] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Initialize from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme | null
    const savedDevice = localStorage.getItem('device') as Device | null
    
    setThemeState(savedTheme || 'system')
    setDeviceState(savedDevice || 'auto')
    setMounted(true)
  }, [])

  // Handle theme changes
  useEffect(() => {
    if (!mounted) return

    const htmlElement = document.documentElement
    let isDarkMode = false

    if (theme === 'system') {
      // Check system preference
      isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches
    } else {
      isDarkMode = theme === 'dark'
    }

    // Update HTML class and localStorage
    if (isDarkMode) {
      htmlElement.classList.add('dark')
    } else {
      htmlElement.classList.remove('dark')
    }

    setIsDark(isDarkMode)
    localStorage.setItem('theme', theme)
  }, [theme, mounted])

  // Handle device preference changes
  useEffect(() => {
    if (!mounted) return
    localStorage.setItem('device', device)
  }, [device, mounted])

  // Listen to system theme changes
  useEffect(() => {
    if (theme !== 'system' || !mounted) return

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => {
      setIsDark(mediaQuery.matches)
      const htmlElement = document.documentElement
      if (mediaQuery.matches) {
        htmlElement.classList.add('dark')
      } else {
        htmlElement.classList.remove('dark')
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme, mounted])

  const value: ThemeContextType = {
    theme,
    device,
    setTheme: (newTheme: Theme) => setThemeState(newTheme),
    setDevice: (newDevice: Device) => setDeviceState(newDevice),
    isDark,
  }

  if (!mounted) {
    return <>{children}</>
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}

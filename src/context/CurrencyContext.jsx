import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CurrencyContext = createContext(null)

const symbols = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  AED: 'د.إ',
  SGD: 'S$',
}

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState(() => {
    if (typeof window === 'undefined') return 'INR'
    return localStorage.getItem('ddai_currency') || 'INR'
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ddai_currency', currency)
    }
  }, [currency])

  const formatCurrency = (value) => {
    const symbol = symbols[currency] || currency
    if (typeof value === 'number') {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(value)
    }
    if (typeof value === 'string') {
      // replace leading currency symbol/code with selected symbol
      const trimmed = value.trim()
      const withoutSymbol = trimmed.replace(/^[₹$€]|^(INR|USD|EUR|AED|SGD)\s*/i, '').trim()
      return `${symbol} ${withoutSymbol}`
    }
    return value
  }

  const value = useMemo(() => ({ currency, setCurrency, formatCurrency }), [currency])

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export const useCurrency = () => useContext(CurrencyContext)


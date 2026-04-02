/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from 'react'
import { useAuth } from './AuthContext.jsx'

const RoleContext = createContext(null)

const STORAGE_KEY = 'ddai_active_mode'

const readStoredMode = () => {
  if (typeof window === 'undefined') return null
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'seller' || saved === 'buyer' ? saved : null
}

const resolveInitialMode = (user) => {
  const stored = readStoredMode()
  const userRole = user?.activeRole?.toLowerCase?.()
  const allowedStored = stored && user?.roles?.includes(stored.toUpperCase())
  const next = allowedStored ? stored : userRole || 'buyer'
  if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, next)
  return next
}

const RoleProviderInner = ({ user, apiSwitchRole, apiAddRole, children }) => {
  const [activeRole, setActiveRole] = useState(() => resolveInitialMode(user))

  const toggleRole = async () => {
    const hasSeller = user?.roles?.includes('SELLER')
    if (!hasSeller && apiAddRole) {
      try {
        await apiAddRole('SELLER')
      } catch {
        return activeRole
      }
    }
    const next = activeRole === 'buyer' ? 'SELLER' : 'BUYER'
    await apiSwitchRole(next)
    const nextLower = next.toLowerCase()
    setActiveRole(nextLower)
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, nextLower)
      // clear mode-scoped caches to avoid mixing data
      sessionStorage.removeItem('ddai_messages_cache')
      sessionStorage.removeItem('ddai_orders_cache')
      sessionStorage.removeItem('ddai_products_cache')
      sessionStorage.removeItem('ddai_analytics_cache')
      localStorage.removeItem('ddai_cache_dashboard_buyer')
      localStorage.removeItem('ddai_cache_dashboard_seller')
    }
    return nextLower
  }

  return <RoleContext.Provider value={{ activeRole, setActiveRole, toggleRole }}>{children}</RoleContext.Provider>
}

export const RoleProvider = ({ children }) => {
  const { user, switchRole: apiSwitchRole, addRole: apiAddRole } = useAuth()
  return (
    <RoleProviderInner key={user?.id || 'anon'} user={user} apiSwitchRole={apiSwitchRole} apiAddRole={apiAddRole}>
      {children}
    </RoleProviderInner>
  )
}

export const useRole = () => useContext(RoleContext)


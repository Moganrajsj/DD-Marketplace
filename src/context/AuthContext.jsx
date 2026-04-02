import { createContext, useContext, useEffect, useState } from 'react'
import { fetchMe, loginUser, registerUser, apiSwitchRole, apiAddRole } from '../services/api.js'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('ddai_token') : null))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      if (!token) {
        setLoading(false)
        return
      }
      try {
        const me = await fetchMe(token)
        setUser(me)
      } catch (err) {
        setUser(null)
        setToken(null)
        localStorage.removeItem('ddai_token')
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [token])

  const login = async ({ email, password }) => {
    const res = await loginUser({ email, password })
    setToken(res.token)
    localStorage.setItem('ddai_token', res.token)
    setUser(res.user)
  }

  const signup = async ({ name, email, password, asSeller = false }) => {
    const res = await registerUser({ name, email, password, asSeller })
    setToken(res.token)
    localStorage.setItem('ddai_token', res.token)
    setUser(res.user)
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('ddai_token')
  }

  const switchRole = async (role) => {
    if (!token) return
    const res = await apiSwitchRole(role, token)
    if (res.token) {
      setToken(res.token)
      localStorage.setItem('ddai_token', res.token)
    }
    setUser(res.user)
  }

  const addRole = async (role) => {
    if (!token) throw new Error('Not authenticated')
    const res = await apiAddRole(role, token)
    if (res.token) {
      setToken(res.token)
      localStorage.setItem('ddai_token', res.token)
    }
    setUser(res.user)
    return res.user
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, switchRole, addRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)


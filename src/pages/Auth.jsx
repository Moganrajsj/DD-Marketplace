import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, Lock, Mail, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const normalizeErrorMessage = (err) => {
  const msg = err?.message || 'Authentication failed'
  try {
    const parsed = JSON.parse(msg)
    if (parsed?.error) return parsed.error
  } catch {
    // ignore
  }
  return msg
}

function Auth() {
  const [isLogin, setIsLogin] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', password: '', asSeller: false })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login, signup } = useAuth()

  const onChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (isLogin) {
        await login({ email: form.email, password: form.password })
      } else {
        await signup({ name: form.name, email: form.email, password: form.password, asSeller: form.asSeller })
      }
      // Buyer is the default active role; sellers can toggle after login if enabled.
      navigate('/buyer')
    } catch (err) {
      setError(normalizeErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-4xl items-center gap-8 px-4 py-10 sm:px-6">
      <div className="space-y-3 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Sparkles className="h-4 w-4" />
          Secure sign-in
        </span>
        <h1 className="text-3xl font-semibold text-slate-900">{isLogin ? 'Login' : 'Create account'}</h1>
        <p className="text-slate-600">One account. Switch between Buyer and Seller when enabled.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-100 bg-white p-6 shadow-soft sm:p-8">
        {!isLogin && (
          <label className="space-y-2 text-left text-sm font-semibold text-slate-700">
            Full name
            <input
              value={form.name}
              onChange={(e) => onChange('name', e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
              required
            />
          </label>
        )}

        <label className="space-y-2 text-left text-sm font-semibold text-slate-700">
          Email
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Mail className="h-4 w-4 text-slate-500" />
            <input
              value={form.email}
              onChange={(e) => onChange('email', e.target.value)}
              placeholder="you@company.com"
              className="w-full border-none bg-transparent text-sm text-slate-800 outline-none"
              required
              autoComplete="email"
            />
          </div>
        </label>

        <label className="space-y-2 text-left text-sm font-semibold text-slate-700">
          Password
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Lock className="h-4 w-4 text-slate-500" />
            <input
              type="password"
              value={form.password}
              onChange={(e) => onChange('password', e.target.value)}
              placeholder="••••••••"
              className="w-full border-none bg-transparent text-sm text-slate-800 outline-none"
              required
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
          </div>
        </label>

        {!isLogin && (
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={form.asSeller} onChange={(e) => onChange('asSeller', e.target.checked)} />
            Also enable Seller role (optional)
            <Briefcase className="h-4 w-4 text-slate-500" />
          </label>
        )}

        {error && <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-600 disabled:opacity-60"
        >
          {loading ? 'Please wait…' : isLogin ? 'Login' : 'Create account'}
        </button>

        <button
          type="button"
          onClick={() => setIsLogin((p) => !p)}
          className="w-full text-center text-sm font-semibold text-brand-700 hover:text-brand-800"
        >
          {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Login'}
        </button>
      </form>
    </div>
  )
}

export default Auth



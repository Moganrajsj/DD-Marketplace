import { useEffect, useMemo, useState } from 'react'
import Sidebar from '../../components/Sidebar.jsx'
import { BarChart3, LineChart, PieChart, Sparkles, TrendingUp, Clock3, ShieldCheck } from 'lucide-react'
import MotionCard from '../../components/MotionCard.jsx'
import { useCurrency } from '../../context/CurrencyContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { getSellerAnalytics } from '../../services/api.js'

const navItems = [
  { labelKey: 'nav_overview', path: '/seller', icon: 'home' },
  { labelKey: 'nav_products', path: '/seller/products', icon: 'products' },
  { labelKey: 'nav_leads', path: '/seller/leads', icon: 'leads' },
  { labelKey: 'nav_messages', path: '/seller/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/seller/orders', icon: 'orders' },
  { labelKey: 'nav_analytics', path: '/seller/analytics', icon: 'revenue' },
]

function SellerAnalytics() {
  const { formatCurrency } = useCurrency()
  const { token } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setError(null)
    try {
      const resp = await getSellerAnalytics({ range: '30d', token })
      setData(resp || null)
    } catch (err) {
      setError(err.message || 'Failed to load analytics')
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      load()
      const id = setInterval(load, 60_000)
      return () => clearInterval(id)
    }
    return undefined
  }, [token])

  const analytics = useMemo(
    () => ({
      revenue: data?.revenue || 0,
      revenueChangePct: data?.revenueChangePct ?? 0,
      conversion: data?.conversion ?? 0,
      onTimeDispatch: data?.onTimeDispatch ?? 0,
      revenueTrend: data?.revenueTrend || [],
      topRegions: data?.topRegions || [],
      productMix: data?.productMix || [],
      alerts: data?.alerts || [],
    }),
    [data],
  )

  const pctText = (v) => `${(v || 0).toFixed(1)}%`
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex gap-6 max-lg:flex-col">
        <Sidebar navItems={navItems} title="Seller Workspace" />

        <main className="flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-soft">
            <div>
              <p className="text-sm font-semibold text-slate-500">Analytics</p>
              <h2 className="text-2xl font-semibold text-slate-900">Sales & ops overview</h2>
              <p className="text-sm text-slate-600">{loading ? 'Loading analytics...' : 'Live sales & ops performance.'}</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <Sparkles className="h-4 w-4" />
              AI highlights anomalies
            </div>
          </div>

          {/* KPI strip */}
          <div className="grid gap-3 md:grid-cols-3">
            <MotionCard className="space-y-2 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                Revenue
              </div>
              <p className="text-2xl font-semibold text-slate-900">{formatCurrency(analytics.revenue)}</p>
              <p className={`text-xs ${analytics.revenueChangePct >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {analytics.revenueChangePct >= 0 ? '+' : ''}
                {analytics.revenueChangePct.toFixed(1)}% vs prior period
              </p>
            </MotionCard>
            <MotionCard className="space-y-2 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-brand-600" />
                Conversion
              </div>
              <p className="text-2xl font-semibold text-slate-900">{pctText(analytics.conversion)}</p>
              <p className="text-xs text-slate-600">Completed orders / total leads</p>
            </MotionCard>
            <MotionCard className="space-y-2 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Clock3 className="h-4 w-4 text-amber-600" />
                On-time dispatch
              </div>
              <p className="text-2xl font-semibold text-slate-900">{pctText(analytics.onTimeDispatch)}</p>
              <p className="text-xs text-amber-700">Completed within 7-day SLA</p>
            </MotionCard>
          </div>

          {/* Charts row */}
          <div className="grid gap-4 md:grid-cols-2">
            <MotionCard className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                <div className="flex items-center gap-2">
                  <LineChart className="h-4 w-4 text-brand-600" />
                  Revenue trend
                </div>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                  {analytics.revenueTrend.length > 15 ? 'Weekly' : 'Daily'}
                </span>
              </div>
              <div className="h-48 space-y-2 overflow-auto rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3 text-xs text-slate-700">
                {analytics.revenueTrend.length === 0 && <div>No revenue in this range.</div>}
                {analytics.revenueTrend.map((pt) => (
                  <div key={pt.period} className="flex items-center justify-between">
                    <span>{pt.period}</span>
                    <span className="font-semibold">{formatCurrency(pt.value)}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-600">Trend by period; auto-refreshes every minute.</p>
            </MotionCard>

            <MotionCard className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-brand-600" />
                  Region performance
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">Top 3</span>
              </div>
              <div className="h-48 space-y-2 overflow-auto rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3 text-xs text-slate-700">
                {analytics.topRegions.length === 0 && <div>No region data yet.</div>}
                {analytics.topRegions.map((r) => (
                  <div key={r.region} className="flex items-center justify-between">
                    <span>{r.region}</span>
                    <span className="font-semibold">{formatCurrency(r.revenue || 0)}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-700">
                {analytics.topRegions.slice(0, 3).map((r) => (
                  <span key={r.region} className="rounded-full bg-slate-100 px-2 py-1">
                    {r.region}
                  </span>
                ))}
              </div>
            </MotionCard>
          </div>

          {/* Mix & actions */}
          <div className="grid gap-4 md:grid-cols-2">
            <MotionCard className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <PieChart className="h-4 w-4 text-brand-600" />
                Product mix
              </div>
              <div className="h-40 space-y-2 overflow-auto rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-3 text-xs text-slate-700">
                {analytics.productMix.length === 0 && <div>No product mix yet.</div>}
                {analytics.productMix.map((p) => (
                  <div key={p.productId} className="flex items-center justify-between">
                    <span>{p.name}</span>
                    <span className="font-semibold">{p.count}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-700">
                {analytics.productMix.slice(0, 3).map((p) => (
                  <span key={p.productId} className="rounded-full bg-slate-100 px-2 py-1">
                    {p.name}
                  </span>
                ))}
              </div>
            </MotionCard>

            <MotionCard className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-brand-600" />
                Alerts & next steps
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                {analytics.alerts.length === 0 && <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">No alerts right now.</div>}
                {analytics.alerts.map((a, idx) => (
                  <div key={idx} className="rounded-xl border border-amber-100 bg-amber-50 px-3 py-2">
                    {a}
                  </div>
                ))}
              </div>
            </MotionCard>
          </div>

        </main>
      </div>
    </div>
  )
}

export default SellerAnalytics


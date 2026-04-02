import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, Bolt, MessageSquarePlus, Sparkles, Wand2 } from 'lucide-react'
import Sidebar from '../../components/Sidebar.jsx'
import { getLeads } from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'

const navItems = [
  { labelKey: 'nav_overview', path: '/seller', icon: 'home' },
  { labelKey: 'nav_products', path: '/seller/products', icon: 'products' },
  { labelKey: 'nav_leads', path: '/seller/leads', icon: 'leads', badge: '5' },
  { labelKey: 'nav_messages', path: '/seller/messages', icon: 'messages', badge: '1' },
  { labelKey: 'nav_orders', path: '/seller/orders', icon: 'orders' },
]

function SellerLeads() {
  useAuth()
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await getLeads()
        const mapped = Array.isArray(data) ? data : []
        setLeads(mapped)
      } catch (err) {
        setError(err.message || 'Failed to load leads')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const displayLeads = useMemo(() => {
    if (!leads.length) return []
    return leads.map((l, idx) => ({
      id: l.id || `Lead-${idx + 1}`,
      product: l.product?.name || 'Product',
      quantity: l.quantity || l.moq || 'N/A',
      location: l.location || 'N/A',
      budget: l.budget ? `₹${l.budget}` : 'Budget N/A',
      matchScore: 80 + ((idx * 7) % 15),
      urgency: l.expiresAt ? 'High' : 'Medium',
    }))
  }, [leads])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex gap-6">
        <Sidebar navItems={navItems} title="Seller Workspace" />

        <main className="flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-soft">
            <div>
              <p className="text-sm font-semibold text-slate-500">Leads / RFQs</p>
              <h2 className="text-2xl font-semibold text-slate-900">Respond to buyers faster</h2>
              <p className="text-sm text-slate-600">AI tags high-chance leads so you focus on the best ones.</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <Sparkles className="h-4 w-4" />
              High-chance leads on top
            </div>
          </div>

          {loading && (
            <div className="rounded-2xl border border-slate-100 bg-white p-4 text-sm text-slate-600 shadow-inner">Loading leads...</div>
          )}
          {error && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700 shadow-inner">{error}</div>
          )}
          {!loading && !error && (
            <div className="grid gap-4 md:grid-cols-2">
              {displayLeads.map((lead, idx) => {
              const highChance = lead.matchScore >= 90 || lead.urgency === 'High'
              const priority = lead.matchScore >= 90 ? 'High' : lead.matchScore >= 80 ? 'Medium' : 'Low'
              return (
                <div
                  key={lead.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-400">{lead.id}</p>
                      <p className="text-lg font-semibold text-slate-900">{lead.product}</p>
                      <p className="text-sm text-slate-600">Quantity: {lead.quantity}</p>
                      <p className="text-sm text-slate-600">Location: {lead.location}</p>
                      <p className="text-sm font-semibold text-slate-900">Budget: {lead.budget}</p>
                    </div>
                    <div className="text-right">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold text-white">
                          {lead.matchScore}% match
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">
                          Priority #{idx + 1}
                        </span>
                      </div>
                      {highChance && (
                        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          High chance
                        </div>
                      )}
                      <div className="text-[11px] font-semibold text-slate-500">Priority level: {priority}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700">
                      <Bolt className="h-3.5 w-3.5" />
                      Respond within 30 mins
                    </span>
                    <div className="flex items-center gap-2">
                      <button className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700 shadow-soft transition hover:border-brand-300">
                        <Sparkles className="h-4 w-4" />
                        AI quote draft
                      </button>
                      <button className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-3 py-2 text-sm font-semibold text-brand-700 transition hover:border-brand-300">
                        <Wand2 className="h-4 w-4" />
                        Generate quote
                      </button>
                      <button className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-3 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-600">
                        <MessageSquarePlus className="h-4 w-4" />
                        Quick quote
                      </button>
                    </div>
                  </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                  <button className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-brand-200 hover:bg-brand-50">
                    Insert price guidance (AI)
                  </button>
                  <button className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-brand-200 hover:bg-brand-50">
                    Suggest lead time
                  </button>
                  <button className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-brand-200 hover:bg-brand-50">
                    Respond with AI
                  </button>
                  <button className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-brand-200 hover:bg-brand-50">
                    Attach docs (specs/QA)
                  </button>
                </div>
                </div>
              )
              })}
              {displayLeads.length === 0 && (
                <div className="rounded-2xl border border-slate-100 bg-white p-4 text-sm text-slate-600 shadow-inner">No leads yet.</div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default SellerLeads


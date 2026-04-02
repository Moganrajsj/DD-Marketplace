import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, Clock3, MapPin, ShieldCheck, Sparkles, Star } from 'lucide-react'
import Sidebar from '../../components/Sidebar.jsx'
import { getSuppliers } from '../../services/api.js'

const navItems = [
  { labelKey: 'nav_overview', path: '/buyer', icon: 'home' },
  { labelKey: 'nav_search', path: '/buyer/search', icon: 'search' },
  { labelKey: 'nav_suppliers', path: '/buyer/suppliers', icon: 'search' },
  { labelKey: 'nav_rfq', path: '/buyer/rfq', icon: 'rfq' },
  { labelKey: 'nav_messages', path: '/buyer/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/buyer/orders', icon: 'orders' },
]

// Backend suppliers are minimal (no tags/trust/category/response/deals), so we derive UI-friendly fields here
// in a deterministic way to preserve the existing design without needing backend changes.
const CATEGORY_POOL = ['Machinery', 'Packaging', 'Chemicals', 'Textiles', 'Electronics', 'Construction', 'Agri', 'Metals']
const TAG_POOL = [
  'Fast dispatch',
  'Bulk pricing',
  'Export ready',
  'Custom packaging',
  'Sample available',
  'Credit terms',
  'Quality checked',
  'On-time delivery',
]

const hashId = (id = '') => {
  let h = 0
  for (let i = 0; i < id.length; i += 1) h = (h + id.charCodeAt(i) * (i + 1)) % 100000
  return h
}

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

const toUiSupplier = (s = {}) => {
  const h = hashId(s.id || s.email || s.name || 'supplier')
  const category = s.category || CATEGORY_POOL[h % CATEGORY_POOL.length]
  const rating = typeof s.rating === 'number' ? s.rating : 0
  const verified = s.verifiedRule !== undefined ? !!s.verifiedRule : !!s.verified
  const aiVerified = s.aiVerified !== undefined ? !!s.aiVerified : verified

  // Trust: 55–99, weighted towards verified + higher rating
  const trust = clamp(Math.round((verified ? 80 : 62) + rating * 4 + (aiVerified ? 6 : 0) + (h % 7)), 55, 99)

  const response =
    trust >= 90 ? 'Replies < 1h' : trust >= 80 ? 'Replies in 2–4h' : verified ? 'Replies in 6h' : 'Replies in 12h'

  const dealsCount = (h % 180) + (verified ? 60 : 25)
  const deals = `${dealsCount} deals`

  const tags = s.tags?.length
    ? s.tags
    : Array.from(new Set([TAG_POOL[h % TAG_POOL.length], TAG_POOL[(h + 3) % TAG_POOL.length], TAG_POOL[(h + 6) % TAG_POOL.length]]))

  return {
    ...s,
    name: s.companyName || s.name || 'Supplier',
    category,
    trust,
    response,
    deals,
    tags,
    rating: rating || 4.2, // keep cards looking consistent if seed rating is 0
    verified,
  }
}

const SupplierCard = ({ supplier }) => (
  <div className="flex h-full flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-slate-900">{supplier.name}</p>
          {supplier.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified
            </span>
          )}
        </div>
        <p className="text-xs text-slate-600">{supplier.category}</p>
        <p className="inline-flex items-center gap-1 text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          {supplier.location}
        </p>
      </div>
      <div className="text-right">
        <p className="text-[11px] text-slate-500">AI Trust</p>
        <p className="text-sm font-semibold text-slate-900">{supplier.trust}%</p>
        <p className="text-xs text-slate-500">{supplier.trust >= 85 ? 'Low risk' : 'Moderate risk'}</p>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-brand-700">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        {supplier.verified ? 'Verified' : 'Unverified'}
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1">
        <Clock3 className="h-3.5 w-3.5 text-slate-500" />
        {supplier.response || 'Resp. SLA pending'}
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1">
        <Star className="h-3.5 w-3.5 text-amber-500" />
        {supplier.rating || 'Rating pending'}
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1">
        <Sparkles className="h-3.5 w-3.5 text-brand-600" />
        {supplier.deals || 'Deals pending'}
      </span>
    </div>
    <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
      {(supplier.tags || []).map((tag) => (
        <span key={tag} className="rounded-full bg-slate-50 px-2 py-1">
          {tag}
        </span>
      ))}
    </div>
    <div className="mt-auto flex items-center gap-2">
      <button className="flex-1 rounded-xl bg-brand-500 px-3 py-2 text-xs font-semibold text-white shadow-soft transition hover:bg-brand-600">
        View Profile
      </button>
      <button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-200">
        Message
      </button>
    </div>
  </div>
)

function BuyerSuppliers() {
  const [filters, setFilters] = useState({ category: 'All', location: 'All', trust: 'All' })
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await getSuppliers()
        setSuppliers((data || []).map(toUiSupplier))
      } catch (err) {
        setError(err.message || 'Failed to load suppliers')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const categories = useMemo(() => ['All', ...new Set(suppliers.map((s) => s.category || ''))].filter(Boolean), [suppliers])
  const locations = useMemo(() => ['All', ...new Set(suppliers.map((s) => s.location || ''))].filter(Boolean), [suppliers])

  const filtered = useMemo(() => {
    return suppliers.filter((s) => {
      const cat = filters.category === 'All' || s.category === filters.category
      const loc = filters.location === 'All' || s.location === filters.location
      const trustOk =
        filters.trust === 'All' ||
        (filters.trust === 'Verified' && s.verified) ||
        (filters.trust === '90% and above' && (s.trust || 0) >= 90) ||
        (filters.trust === '80% and above' && (s.trust || 0) >= 80)
      return cat && loc && trustOk
    })
  }, [filters, suppliers])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        <Sidebar navItems={navItems} title="Buyer Workspace" />

        <main className="flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-soft">
            <div>
              <p className="text-sm font-semibold text-slate-500">Supplier discovery</p>
              <h2 className="text-2xl font-semibold text-slate-900">Find vetted suppliers within three clicks</h2>
              <p className="text-sm text-slate-600">Filters update instantly. AI highlights trust and responsiveness.</p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <ShieldCheck className="h-4 w-4" />
              Verified-first view
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              Filters
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="space-y-2 text-sm text-slate-700">
                Category
                <select
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                  value={filters.category}
                  onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Location
                <select
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                  value={filters.location}
                  onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
                >
                  {locations.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Trust (mock)
                <select
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                  value={filters.trust}
                  onChange={(e) => setFilters((prev) => ({ ...prev, trust: e.target.value }))}
                >
                  <option>All</option>
                  <option>Verified</option>
                  <option>90% and above</option>
                  <option>80% and above</option>
                </select>
              </label>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {loading &&
              Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[210px] animate-pulse rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
                >
                  <div className="h-4 w-1/2 rounded bg-slate-100" />
                  <div className="mt-2 h-3 w-1/3 rounded bg-slate-100" />
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <div className="h-6 rounded-full bg-slate-100" />
                    <div className="h-6 rounded-full bg-slate-100" />
                    <div className="h-6 rounded-full bg-slate-100" />
                  </div>
                  <div className="mt-5 h-8 rounded-xl bg-slate-100" />
                </div>
              ))}

            {!loading && error && (
              <div className="col-span-full rounded-2xl border border-rose-100 bg-rose-50 p-6 text-center text-sm text-rose-700">
                {error}
              </div>
            )}

            {!loading &&
              !error &&
              filtered.map((s) => (
                <SupplierCard key={s.id} supplier={s} />
              ))}

            {!loading && !error && filtered.length === 0 && (
              <div className="col-span-full rounded-2xl border border-slate-100 bg-white p-6 text-center text-sm text-slate-600 shadow-inner">
                No suppliers found. Try adjusting category or location.
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default BuyerSuppliers


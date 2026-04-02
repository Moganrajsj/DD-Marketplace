import { useEffect, useState } from 'react'
import { AlertTriangle, BarChart3, Eye, Image, Sparkles, Upload, Wand2 } from 'lucide-react'
import MotionCard from '../../components/MotionCard.jsx'
import Sidebar from '../../components/Sidebar.jsx'
import { categories } from '../../data/categories.js'
import { createProductApi, getProducts } from '../../services/api.js'
import { useAuth } from '../../context/AuthContext.jsx'

const navItems = [
  { labelKey: 'nav_overview', path: '/seller', icon: 'home' },
  { labelKey: 'nav_products', path: '/seller/products', icon: 'products' },
  { labelKey: 'nav_leads', path: '/seller/leads', icon: 'leads' },
  { labelKey: 'nav_messages', path: '/seller/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/seller/orders', icon: 'orders' },
]

function SellerProducts() {
  const { user, token } = useAuth()
  const [description, setDescription] = useState('Describe your product. AI can rewrite for clarity.')
  const [name, setName] = useState('')
  const [category, setCategory] = useState(categories[0]?.name || 'General')
  const [price, setPrice] = useState('')
  const [moq, setMoq] = useState('')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await getProducts()
        const scoped = user?.id ? data.filter((p) => p?.supplier?.userId === user.id) : data
        const mapped = (scoped || []).map(mapProductForUi)
        setProducts(mapped)
      } catch (err) {
        setError(err.message || 'Failed to load products')
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [user?.id])

  const handleSave = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      const priceNum = parseFloat(price)
      const moqNum = parseInt(moq, 10)
      const payload = {
        name: name?.trim(),
        description: description?.trim(),
        price: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : 1,
        moq: Number.isFinite(moqNum) && moqNum > 0 ? moqNum : 1,
        category: category || 'General',
        images: [],
      }
      const created = await createProductApi({ ...payload, token })
      setProducts((prev) => [mapProductForUi(created), ...prev])
    } catch (err) {
      setError(err.message || 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  const aiGenerate = () => {
    setDescription(
      'High-precision CNC milling machine with 4-axis control, suitable for automotive tooling. Lead time: 18 days. Warranty: 12 months.',
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex gap-6">
        <Sidebar navItems={navItems} title="Seller Workspace" />

        <main className="flex-1 space-y-6">
          <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500">Products</p>
                <h2 className="text-2xl font-semibold text-slate-900">Add / Manage products</h2>
                <p className="text-sm text-slate-600">Keep price, MOQ, and lead time updated for faster conversions.</p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                <Sparkles className="h-4 w-4" />
                AI will suggest pricing
              </div>
            </div>

            <form className="mt-6 grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2" onSubmit={handleSave}>
              <label className="space-y-2 text-sm text-slate-700">
                Product name
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                >
                  {categories.map((cat) => (
                    <option key={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Price
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                  placeholder="$ per unit"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                MOQ
                <input
                  value={moq}
                  onChange={(e) => setMoq(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                  placeholder="Minimum order quantity"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Delivery time
                <input className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100" placeholder="e.g., 10 days" />
              </label>
              <label className="space-y-2 text-sm text-slate-700 sm:col-span-2">
                Product description
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={aiGenerate}
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 transition hover:border-brand-300"
                >
                  <Sparkles className="h-4 w-4" />
                  Auto-generate description
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-600 disabled:opacity-60"
                >
                  Save product (mock)
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
                >
                  <Upload className="h-4 w-4" />
                  Add images (mock)
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4" />
              AI pricing suggestion
            </div>
            <p className="mt-1">
              Based on similar listings in {categories[0].name}, target price for your next product is <strong>$2,100 - $2,350</strong>
              with MOQ of <strong>5 units</strong>. Update if it matches your margins.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-800">Your products</p>
              <span className="text-xs text-slate-500">AI suggests updating prices weekly</span>
            </div>
            {loading && (
              <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600 shadow-inner">
                Loading products...
              </div>
            )}
            {error && (
              <div className="mt-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700 shadow-inner">
                {error}
              </div>
            )}
            {!loading && !error && (
              <>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  {products.slice(0, 3).map((product) => (
                    <ProductAnalyticsCard key={product.id} product={product} />
                  ))}
                  {products.length === 0 && (
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600 shadow-inner">
                      No products found yet.
                    </div>
                  )}
                </div>
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  AI flags if pricing is too high/low vs market benchmarks.
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default SellerProducts

const mapProductForUi = (p) => {
  const image = p.image || p.images?.[0]
  return {
    ...p,
    image,
  }
}

const ProductAnalyticsCard = ({ product }) => {
  const [flipped, setFlipped] = useState(false)
  const toggle = () => setFlipped((p) => !p)
  return (
    <MotionCard
      className="group relative h-full rounded-xl border border-slate-100 bg-slate-50 p-4 shadow-sm transition hover:shadow-soft"
      onClick={toggle}
    >
      {!flipped && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-900">{product.name}</p>
            <span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-slate-700">{product.category}</span>
          </div>
          <p className="text-sm text-slate-600">Price: {product.price}</p>
          <p className="text-sm text-slate-600">MOQ: {product.moq}</p>
          {product.leadTime && <p className="text-sm text-slate-600">Lead time: {product.leadTime}</p>}
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Eye className="h-3.5 w-3.5 text-slate-500" />
            1.2k views (mock)
            <BarChart3 className="h-3.5 w-3.5 text-slate-500" />
            CTR 3.4% (mock)
          </div>
          <p className="text-[11px] text-slate-500">Tap to view analytics</p>
        </div>
      )}
      {flipped && (
        <div className="space-y-2 rounded-lg bg-white p-3">
          <p className="text-sm font-semibold text-slate-900">Analytics (mock)</p>
          <div className="h-24 rounded-lg border border-slate-100 bg-slate-50 p-2 text-[11px] text-slate-500">
            Sparkline / mini chart placeholder
          </div>
          <ul className="space-y-1 text-xs text-slate-700">
            <li>Views last 7d: 1.2k</li>
            <li>Quote requests: 24</li>
            <li>Top region: Delhi NCR</li>
          </ul>
          <p className="text-[11px] text-slate-500">Tap to go back</p>
        </div>
      )}
    </MotionCard>
  )
}


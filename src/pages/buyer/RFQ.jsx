import { useState } from 'react'
import { AlertTriangle, ClipboardCheck, Loader, MapPin, Sparkles } from 'lucide-react'
import Sidebar from '../../components/Sidebar.jsx'
import AIHelper from '../../components/AIHelper.jsx'

const navItems = [
  { labelKey: 'nav_overview', path: '/buyer', icon: 'home' },
  { labelKey: 'nav_search', path: '/buyer/search', icon: 'search' },
  { labelKey: 'nav_rfq', path: '/buyer/rfq', icon: 'rfq' },
  { labelKey: 'nav_messages', path: '/buyer/messages', icon: 'messages' },
  { labelKey: 'nav_orders', path: '/buyer/orders', icon: 'orders' },
]

function BuyerRFQ() {
  const [form, setForm] = useState({
    product: 'Ready-mix concrete M40',
    quantity: '50 cubic meters',
    budget: '$4,500',
    location: 'Delhi NCR, India',
    notes: 'Need pour in two batches over 48 hours. Pump requirement onsite.',
  })
  const [improved, setImproved] = useState(false)

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const improveNotes = () => {
    setForm((prev) => ({
      ...prev,
      notes:
        'Strength: M40, Slump: 120mm, Delivery window: within 48 hours, Site access: pump truck, Quality: include batch reports.',
    }))
    setImproved(true)
  }

  const matchedSellers = 14

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex gap-6">
        <Sidebar navItems={navItems} title="Buyer Workspace" />

        <main className="flex-1 space-y-6">
          <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-soft">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500">Post Buy Requirement</p>
                <h2 className="text-2xl font-semibold text-slate-900">RFQ form</h2>
                <p className="text-sm text-slate-600">Structured details help sellers respond faster.</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <MapPin className="h-4 w-4" />
                {matchedSellers} matched sellers near you
              </span>
            </div>

            <form className="mt-6 grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-700 sm:col-span-2">
                Product name
                <input
                  value={form.product}
                  onChange={(e) => updateField('product', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Quantity
                <input
                  value={form.quantity}
                  onChange={(e) => updateField('quantity', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700">
                Budget
                <input
                  value={form.budget}
                  onChange={(e) => updateField('budget', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700 sm:col-span-2">
                Delivery location
                <input
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-700 sm:col-span-2">
                Notes
                <textarea
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  rows={4}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-brand-200 focus:ring-2 focus:ring-brand-100"
                />
              </label>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button className="rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-600">
                Submit RFQ (mock)
              </button>
              <button
                onClick={improveNotes}
                type="button"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-100"
              >
                <Sparkles className="h-4 w-4" />
                Improve with AI
              </button>
              {improved && (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <ClipboardCheck className="h-4 w-4" />
                  Improved for clarity
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                <Sparkles className="h-4 w-4" />
                AI RFQ optimizer enabled
              </span>
            </div>
          </div>

          <AIHelper
            title="AI preview"
            description="We rewrote your RFQ for clarity and compliance. You can still edit anything before sharing with sellers. AI will compare quotes side-by-side once suppliers respond."
            badge="RFQ optimizer"
            actions={[
              { label: 'Add alternate specs', onClick: () => {} },
              { label: 'Show 3 nearest suppliers', onClick: () => {} },
            ]}
          />

          <div className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
            <AlertTriangle className="h-4 w-4" />
            AI trust note: prefer AI-verified suppliers; avoid advance payment to new vendors.
          </div>
        </main>
      </div>
    </div>
  )
}

export default BuyerRFQ


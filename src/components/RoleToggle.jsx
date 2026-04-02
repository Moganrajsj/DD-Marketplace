import { ToggleLeft, ToggleRight } from 'lucide-react'
import { useRole } from '../context/RoleContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const RoleToggle = () => {
  const { user } = useAuth()
  const { activeRole, toggleRole } = useRole()
  const isBuyer = activeRole === 'buyer'
  const canToggle = user?.roles?.includes('seller')
  if (!canToggle) return null

  return (
    <button
      onClick={toggleRole}
      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-brand-200 hover:bg-brand-50"
      type="button"
    >
      {isBuyer ? <ToggleRight className="h-4 w-4 text-brand-600" /> : <ToggleLeft className="h-4 w-4 text-brand-600" />}
      {isBuyer ? 'Buyer mode' : 'Seller mode'}
    </button>
  )
}

export default RoleToggle


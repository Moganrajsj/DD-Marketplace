import { useLocation, Link } from 'react-router-dom'
import {
  BarChart3,
  Boxes,
  ClipboardList,
  Home,
  MessageSquare,
  Package,
  Search,
  Sparkles,
  Users2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'

const iconMap = {
  home: Home,
  search: Search,
  rfq: ClipboardList,
  messages: MessageSquare,
  orders: Package,
  leads: Users2,
  products: Boxes,
  revenue: BarChart3,
  ai: Sparkles,
}

function Sidebar({ navItems, title }) {
  const location = useLocation()
  const { user } = useAuth()
  const { activeRole } = useRole()
  const { t } = useLanguage()

  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-24 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-soft">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">{title}</p>
          <p className="text-sm font-medium text-slate-900">{user ? activeRole.toUpperCase() : 'Guest'}</p>
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = iconMap[item.icon] || Home
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-brand-50 text-brand-700 shadow-inner'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.labelKey ? t(item.labelKey) : item.label}
                {item.badge && (
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </div>
    </aside>
  )
}

export default Sidebar


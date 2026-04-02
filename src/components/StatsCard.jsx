import { ArrowUpRight, BadgeCheck, Sparkles } from 'lucide-react'

const StatsCard = ({ title, value, subtext, trend, highlight, badge }) => {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm shadow-slate-100 transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="text-2xl font-semibold text-slate-900">{value}</p>
          {subtext && <p className="text-sm text-slate-500">{subtext}</p>}
        </div>
        <div className="space-y-1 text-right">
          {highlight && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">
              <Sparkles className="h-3.5 w-3.5" />
              {highlight}
            </span>
          )}
          {badge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              {badge}
            </span>
          )}
        </div>
      </div>
      {trend && (
        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
          <ArrowUpRight className="h-4 w-4" />
          {trend}
        </div>
      )}
    </div>
  )
}

export default StatsCard


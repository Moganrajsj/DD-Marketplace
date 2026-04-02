import { BadgeCheck, Lightbulb, Sparkles } from 'lucide-react'

const AIHelper = ({ title = 'AI Suggestion', description, actions = [], badge }) => {
  return (
    <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4 shadow-sm shadow-brand-100/50">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-white p-2 text-brand-600 shadow-inner">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            {badge && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" />
                {badge}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600">{description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {actions.map((action) => (
              <button
                key={action.label}
                onClick={action.onClick}
                className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-sm transition hover:border-brand-300"
                type="button"
              >
                <Lightbulb className="h-4 w-4" />
                {action.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIHelper


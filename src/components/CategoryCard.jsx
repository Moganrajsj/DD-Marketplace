import {
  Building2,
  Cpu,
  FlaskConical,
  Shirt,
  Sprout,
  Wrench,
} from 'lucide-react'

const iconMap = {
  Machinery: Wrench,
  Chemicals: FlaskConical,
  Electronics: Cpu,
  Textiles: Shirt,
  Construction: Building2,
  Agriculture: Sprout,
}

const CategoryCard = ({ category }) => {
  const Icon = iconMap[category.name] || Wrench
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm shadow-slate-100 ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-soft">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-white text-brand-600 shadow-inner">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-900">{category.name}</p>
        <p className="text-sm text-slate-600">{category.description}</p>
      </div>
    </div>
  )
}

export default CategoryCard


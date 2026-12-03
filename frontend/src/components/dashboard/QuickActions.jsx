import { Link } from 'react-router-dom'
import { ArrowUpRight, ClipboardList, ScanLine, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const actions = [
  {
    id: 'soil',
    to: '/recommend',
    icon: ClipboardList,
    accent: 'bg-leaf-100 text-leaf-700',
  },
  {
    id: 'report',
    to: '/scan',
    icon: ScanLine,
    accent: 'bg-cream text-bark/70',
  },
  {
    id: 'prices',
    to: '/market',
    icon: TrendingUp,
    accent: 'bg-forest-900/[0.06] text-forest-700',
  },
]

export default function QuickActions() {
  const { t } = useTranslation('dashboard')

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {actions.map(({ id, to, icon: Icon, accent }) => (
        <Link
          key={id}
          to={to}
          className="group flex flex-col rounded-2xl border border-forest-900/10 bg-white p-4 transition duration-300 hover:-translate-y-0.5 hover:border-leaf-400/50 hover:shadow-soft sm:p-5"
        >
          <div className="flex items-start justify-between">
            <span className={`grid h-9 w-9 place-items-center rounded-xl ${accent}`}>
              <Icon className="h-4 w-4" strokeWidth={2.1} />
            </span>
            <ArrowUpRight className="h-4 w-4 text-forest-900/25 transition group-hover:text-forest-900/60" />
          </div>
          <p className="mt-4 text-[13.5px] font-semibold text-forest-950">
            {t(`quick.${id}Title`)}
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-forest-900/55">
            {t(`quick.${id}Body`)}
          </p>
        </Link>
      ))}
    </div>
  )
}

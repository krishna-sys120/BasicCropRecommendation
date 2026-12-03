import { ArrowRight, Droplets, Thermometer, Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../ui/Badge'
import ScoreRing from '../ui/ScoreRing'
import { cropName } from '../../lib/localize'

const example = [
  { name: 'Rice', score: 94, reason: 'reasonRice' },
  { name: 'Maize', score: 88, reason: 'reasonMaize' },
  { name: 'Groundnut', score: 82, reason: 'reasonGroundnut' },
]

export default function ExampleRecommendation() {
  const { t } = useTranslation(['dashboard', 'landing'])

  return (
    <div className="overflow-hidden rounded-2xl border border-forest-900/10 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-forest-900/10 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[13.5px] font-semibold text-forest-950">
              {t('dashboard:recent.topFive')}
            </p>
            <Badge tone="sand">{t('dashboard:recent.example')}</Badge>
          </div>
          <p className="mt-1 text-[11.5px] text-forest-900/50">
            {t('dashboard:recent.sampleReport')} · Nashik, Maharashtra
          </p>
        </div>
        <div className="flex gap-3 text-[11px] text-forest-900/50">
          <span className="inline-flex items-center gap-1">
            <Thermometer className="h-3.5 w-3.5" /> 27°C
          </span>
          <span className="inline-flex items-center gap-1">
            <Droplets className="h-3.5 w-3.5" /> 82%
          </span>
        </div>
      </div>

      <ul className="divide-y divide-forest-900/[0.07]">
        {example.map((crop, index) => (
          <li
            key={crop.name}
            className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-cream/40"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest-900/[0.05] text-[11px] font-semibold text-forest-700">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-forest-950">
                {cropName(crop.name, t)}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-forest-900/50">
                {t(`landing:hero.${crop.reason}`)}
              </p>
            </div>
            <ScoreRing value={crop.score} size={42} stroke={4} />
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/10 bg-cream/30 px-5 py-3">
        <p className="text-[10.5px] leading-relaxed text-forest-900/45">
          {t('dashboard:recent.note')}
        </p>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest-700">
          <Sprout className="h-3.5 w-3.5" />
          {t('dashboard:recent.more')}
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </div>
  )
}

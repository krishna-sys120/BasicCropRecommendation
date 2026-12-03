import { Lightbulb, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const tips = ['tip1', 'tip2']

export default function FarmInsight() {
  const { t } = useTranslation('dashboard')

  return (
    <div className="rounded-2xl border border-forest-900/10 bg-cream/50 p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-clay ring-1 ring-inset ring-forest-900/[0.06]">
          <Lightbulb className="h-4 w-4" strokeWidth={2.1} />
        </span>
        <p className="text-[13.5px] font-semibold text-forest-950">{t('insights.title')}</p>
      </div>

      <div className="mt-4 space-y-4">
        {tips.map((tip) => (
          <div key={tip} className="border-l-2 border-leaf-400/50 pl-3">
            <p className="text-[12px] font-semibold text-forest-900">
              {t(`insights.${tip}Title`)}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-forest-900/55">
              {t(`insights.${tip}Body`)}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-4 flex items-start gap-1.5 border-t border-forest-900/10 pt-3 text-[10.5px] leading-relaxed text-forest-900/40">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t('insights.note')}
      </p>
    </div>
  )
}

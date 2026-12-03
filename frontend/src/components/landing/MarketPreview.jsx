import { ArrowUpRight, CalendarDays, Info, MapPin, Store, Tags } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Reveal from '../ui/Reveal'
import SectionHeading from '../ui/SectionHeading'
import Badge from '../ui/Badge'

const attributes = [
  { icon: Tags, key: 'attrPrice' },
  { icon: Store, key: 'attrMarket' },
  { icon: MapPin, key: 'attrLocation' },
  { icon: CalendarDays, key: 'attrDate' },
]

export default function MarketPreview() {
  const { t } = useTranslation('landing')

  return (
    <section className="border-t border-forest-900/10 bg-cream/50 py-20 sm:py-28">
      <div className="shell grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <SectionHeading
          eyebrow={t('market.eyebrow')}
          title={t('market.title')}
          body={t('market.body')}
        />

        <Reveal delay={0.1}>
          <div className="rounded-3xl border border-forest-900/10 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-forest-950">
                {t('market.recordTitle')}
              </p>
              <Badge tone="sand">{t('market.sourceLinked')}</Badge>
            </div>

            <div className="mt-4 rounded-2xl border border-dashed border-forest-900/15 bg-cream/40 p-5">
              <p className="font-display text-[26px] font-semibold text-forest-900/25">
                ₹ — , —
              </p>
              <p className="mt-1 text-[12px] text-forest-900/40">
                {t('market.perQuintal')}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {attributes.map(({ icon: Icon, key }) => (
                  <span
                    key={key}
                    className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-[11.5px] font-medium text-forest-900/60 ring-1 ring-inset ring-forest-900/[0.06]"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
                    {t(`market.${key}`)}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50/70 px-3.5 py-3 ring-1 ring-inset ring-amber-600/15">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="text-[11.5px] leading-relaxed text-amber-900/80">
                {t('market.staleNote')}
              </p>
            </div>

            <a
              href="https://agmarknet.gov.in"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest-800 underline decoration-leaf-500/50 underline-offset-4 hover:text-leaf-700"
            >
              {t('market.sourceLink')}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

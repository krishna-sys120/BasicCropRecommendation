import { useState } from 'react'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Lightbulb,
  MapPin,
  Store,
  TrendingUp,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../ui/Badge'
import ScoreRing from '../ui/ScoreRing'
import GuidanceSection from './GuidanceSection'
import { cn } from '../../lib/cn'
import { formatDate, formatNumber, formatPrice } from '../../lib/format'
import {
  cropName,
  factorLabel,
  factorRangeText,
  localizeExplanation,
  soilName,
} from '../../lib/localize'

function unitSuffix(factor) {
  return factor.unit === 'pH' ? '' : factor.unit
}

function factorValue(factor) {
  if (typeof factor.value === 'string') return factor.value
  return `${formatNumber(factor.value)}${unitSuffix(factor) ? ` ${unitSuffix(factor)}` : ''}`
}

function MarketBlock({ price }) {
  const { t } = useTranslation('common')

  if (!price) {
    return (
      <div className="rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-3.5 py-3">
        <p className="text-[11.5px] font-semibold text-forest-900/60">
          {t('market.noPriceTitle')}
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-forest-900/45">
          {t('market.noPriceBody')}
        </p>
        <a
          href="https://agmarknet.gov.in"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest-800 hover:text-leaf-700"
        >
          {t('market.checkAgmarknet')}
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-forest-900/10 bg-cream/30 px-3.5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-[20px] font-semibold text-forest-950">
          {formatPrice(price.modal_price ?? price.price_per_quintal, price.currency)}
          <span className="ml-1 font-sans text-[10.5px] font-medium text-forest-900/45">
            {t('market.perQuintal')}
          </span>
        </p>
        <Badge tone={price.historical || price.stale ? 'amber' : 'leaf'}>
          {price.historical
            ? t('market.historical')
            : price.stale
              ? t('market.stale')
              : t('market.current')}
        </Badge>
      </div>
      {price.min_price !== null && price.min_price !== undefined && (
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] text-forest-900/55">
          <span>
            {t('market.min')}: {formatPrice(price.min_price, price.currency)}
          </span>
          <span>
            {t('market.max')}: {formatPrice(price.max_price, price.currency)}
          </span>
          <span>
            {t('market.modal')}: {formatPrice(price.modal_price, price.currency)}
          </span>
        </p>
      )}
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-forest-900/55">
        <span className="inline-flex items-center gap-1">
          <Store className="h-3 w-3 shrink-0" />
          {price.market_name}
        </span>
        {price.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 shrink-0" />
            {price.location}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="h-3 w-3 shrink-0" />
          {formatDate(price.price_date)}
        </span>
      </p>
      <p className="mt-1.5 text-[10.5px] text-forest-900/40">
        {t('market.source')}: {price.source}
        {price.source_url && (
          <a
            href={price.source_url}
            target="_blank"
            rel="noreferrer"
            className="ml-1 inline-flex items-center gap-0.5 font-semibold text-forest-800 hover:underline"
          >
            {t('market.open')}
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
      </p>
    </div>
  )
}

export default function CropResultCard({ crop, defaultOpen = false }) {
  const { t } = useTranslation(['results', 'common'])
  const [open, setOpen] = useState(defaultOpen)
  const market = crop.market_price
  const isTop = crop.rank === 1
  const matched = crop.factors.filter((factor) => factor.status === 'match').length

  return (
    <article
      className={cn(
        'overflow-hidden rounded-2xl border bg-white transition',
        isTop
          ? 'border-leaf-400/50 shadow-soft'
          : 'border-forest-900/10 hover:border-forest-900/20',
      )}
    >
      <div className="flex items-start gap-3 p-5 sm:gap-4 sm:p-6">
        <span
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-[13px] font-semibold',
            isTop
              ? 'bg-leaf-400 text-forest-950'
              : 'bg-forest-900/[0.05] text-forest-700',
          )}
        >
          {crop.rank}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[19px] font-semibold leading-tight text-forest-950 sm:text-[21px]">
              {cropName(crop.crop_name, t)}
            </h3>
            {isTop && <Badge tone="leaf">{t('results:topMatch')}</Badge>}
          </div>

          <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-forest-900/60">
            {crop.reasons[0]
              ? localizeExplanation(crop.reasons[0], t)
              : t('common:compatibility')}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-forest-900/45">
            <span>
              {t('results:factorsMatch', {
                matched,
                total: crop.factors.length,
              })}
            </span>
            {crop.limitations.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
                {t('results:limitationCount', { count: crop.limitations.length })}
              </span>
            )}
          </div>
        </div>

        <ScoreRing value={crop.score} size={60} stroke={5} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest-900/[0.07] bg-cream/20 px-5 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-forest-900/55">
          <TrendingUp className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
          {market ? (
            <span className="truncate">
              {formatPrice(market.price_per_quintal, market.currency)}{' '}
              {t('common:market.perQuintal')} · {market.market_name}
              {market.stale && ` (${t('common:market.stale')})`}
            </span>
          ) : (
            <span>{t('common:market.noPriceShort')}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest-900/12 bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-forest-800 transition hover:border-forest-900/25"
        >
          {open ? t('common:actions.hideDetails') : t('common:actions.viewDetails')}
          <ChevronDown
            className={cn('h-3.5 w-3.5 transition duration-200', open && 'rotate-180')}
          />
        </button>
      </div>

      {open && (
        <div className="border-t border-forest-900/[0.07] px-5 py-5 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-forest-900/40">
                {t('results:factorByFactor')}
              </h4>
              <div className="mt-3 space-y-3">
                {crop.factors.map((factor) => (
                  <div key={factor.factor}>
                    <div className="flex items-baseline justify-between gap-3 text-[11.5px]">
                      <span className="min-w-0 font-medium text-forest-900">
                        {factorLabel(factor, t)}
                      </span>
                      <span className="shrink-0 text-right text-forest-900/45">
                        {factor.factor === 'soil_type'
                          ? soilName(factor.value, t)
                          : factorValue(factor)}
                        {factor.factor !== 'soil_type' && (
                          <span className="ml-1.5 text-forest-900/30">
                            {t('results:target', { range: factorRangeText(factor, t) })}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-forest-900/[0.07]"
                        role="presentation"
                      >
                        <div
                          className={cn(
                            'h-full rounded-full',
                            factor.status === 'match' && 'bg-leaf-500',
                            factor.status === 'partial' && 'bg-amber-400',
                            factor.status === 'mismatch' && 'bg-rose-400',
                          )}
                          style={{ width: `${factor.score}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-[10.5px] font-semibold text-forest-900/50">
                        {Math.round(factor.score)}%
                      </span>
                    </div>
                    {factor.factor === 'soil_type' && (
                      <p className="mt-1 text-[10.5px] text-forest-900/40">
                        {t('results:preferred', { soils: factorRangeText(factor, t) })}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {crop.limitations.length > 0 && (
                <div>
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-forest-900/40">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    {t('results:limitations')}
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {crop.limitations.map((item, index) => (
                      <li
                        key={`limitation-${index}`}
                        className="text-[11.5px] leading-relaxed text-forest-900/60"
                      >
                        {localizeExplanation(item, t)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {crop.suggestions.length > 0 && (
                <div>
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-forest-900/40">
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
                    {t('results:improvements')}
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {crop.suggestions.map((item, index) => (
                      <li
                        key={`suggestion-${index}`}
                        className="text-[11.5px] leading-relaxed text-forest-900/60"
                      >
                        {localizeExplanation(item, t)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {crop.reasons.length > 1 && (
                <div>
                  <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-forest-900/40">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
                    {t('results:whyFits')}
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {crop.reasons.slice(1).map((item, index) => (
                      <li
                        key={`reason-${index}`}
                        className="text-[11.5px] leading-relaxed text-forest-900/60"
                      >
                        {localizeExplanation(item, t)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <GuidanceSection crop={crop} />

          <div className="mt-4">
            <MarketBlock price={market} />
          </div>
        </div>
      )}
    </article>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CloudOff, Loader2, Printer, Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../lib/api'
import { formatDate, formatNumber, formatPrice } from '../lib/format'
import {
  cropName,
  factorLabel,
  factorRangeText,
  localizeExplanation,
  soilName,
} from '../lib/localize'

/**
 * A print-first report. The browser's own "Save as PDF" produces the download,
 * so no server-side PDF dependency or paid service is involved.
 */
export default function ReportPrint() {
  const { id } = useParams()
  const { t } = useTranslation(['report', 'common', 'results', 'guidance'])
  const [state, setState] = useState({ status: 'loading', data: null })

  useEffect(() => {
    const controller = new AbortController()
    api
      .getRecommendation(id, controller.signal)
      .then((data) => setState({ status: 'ready', data }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ status: 'error', data: null, error })
      })
    return () => controller.abort()
  }, [id])

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-white text-[13px] text-forest-900/60">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t('common:loading')}
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <CloudOff className="mx-auto h-8 w-8 text-forest-900/30" />
        <h1 className="mt-3 text-[18px] font-semibold text-forest-950">
          {t('results:notFoundTitle')}
        </h1>
        <Link to="/history" className="mt-4 inline-block text-[12px] font-semibold text-forest-800 underline">
          {t('report:back')}
        </Link>
      </div>
    )
  }

  const data = state.data
  const soil = data.soil_report
  const top = data.crops[0]

  return (
    <div className="min-h-screen bg-white">
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-forest-900/10 bg-cream/60 px-4 py-3 backdrop-blur">
        <Link
          to={`/recommendations/${data.id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest-900/60 hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('report:back')}
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-forest-900/45">{t('report:printHint')}</span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest-900 px-4 py-2 text-[12px] font-semibold text-ivory"
          >
            <Printer className="h-4 w-4" />
            {t('report:print')}
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[820px] px-6 py-8 print:px-0 print:py-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-forest-900 pb-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-leaf-700">
              <Sprout className="h-4 w-4" />
              {t('common:appName')}
            </p>
            <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight text-forest-950">
              {t('report:title')}
            </h1>
            <p className="mt-1 text-[12px] text-forest-900/60">
              {t('report:subtitle', { id: data.id })}
            </p>
          </div>
          <div className="text-right text-[11px] leading-relaxed text-forest-900/60">
            <p className="font-semibold text-forest-950">{formatDate(data.created_at)}</p>
            <p>{t('report:engine', { engine: data.engine_version })}</p>
            <p>
              {soil.district || t('results:districtNotGiven')}
              {soil.state ? `, ${soil.state}` : ''}
            </p>
          </div>
        </header>

        {top && (
          <section className="mt-5 rounded-xl border border-leaf-500/40 bg-leaf-50/60 px-4 py-3">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-leaf-800/70">
              {t('results:bestFit')}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-[22px] font-semibold text-forest-950">
                {cropName(top.crop_name, t)}
              </p>
              <p className="text-[13px] font-semibold text-leaf-800">
                {t('report:score', { score: Math.round(top.score) })}
              </p>
            </div>
          </section>
        )}

        <section className="mt-5">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-forest-900/50">
            {t('report:soilTitle')}
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] sm:grid-cols-3">
            {[
              [t('common:factors.nitrogen'), `${formatNumber(soil.nitrogen)} kg/ha`],
              [t('common:factors.phosphorus'), `${formatNumber(soil.phosphorus)} kg/ha`],
              [t('common:factors.potassium'), `${formatNumber(soil.potassium)} kg/ha`],
              [t('common:factors.ph'), formatNumber(soil.ph)],
              [t('report:soilType'), soilName(soil.soil_type, t)],
              [
                t('report:ec'),
                soil.ec === null || soil.ec === undefined ? t('report:notRecorded') : `${soil.ec} dS/m`,
              ],
              [
                t('report:organicCarbon'),
                soil.organic_carbon === null || soil.organic_carbon === undefined
                  ? t('report:notRecorded')
                  : `${soil.organic_carbon} %`,
              ],
            ].map(([label, value]) => (
              <p key={label} className="flex justify-between gap-2 border-b border-dotted border-forest-900/15 py-1">
                <span className="text-forest-900/55">{label}</span>
                <span className="font-semibold text-forest-950">{value}</span>
              </p>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12px] sm:grid-cols-3">
            {[
              [t('common:factors.temperature'), `${formatNumber(soil.temperature)} °C`],
              [t('common:factors.humidity'), `${formatNumber(soil.humidity)} %`],
              [t('common:factors.rainfall'), `${formatNumber(soil.rainfall)} mm`],
            ].map(([label, value]) => (
              <p key={label} className="flex justify-between gap-2 border-b border-dotted border-forest-900/15 py-1">
                <span className="text-forest-900/55">{label}</span>
                <span className="font-semibold text-forest-950">{value}</span>
              </p>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-forest-900/50">
            {t('report:cropsTitle')}
          </h2>
          <div className="mt-2 space-y-4">
            {data.crops.slice(0, 3).map((crop) => (
              <article key={crop.rank} className="break-inside-avoid border-t border-forest-900/15 pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-[17px] font-semibold text-forest-950">
                    {crop.rank}. {cropName(crop.crop_name, t)}
                  </h3>
                  <span className="text-[12px] font-semibold text-leaf-800">
                    {t('report:score', { score: Math.round(crop.score) })}
                  </span>
                </div>

                <div className="mt-1.5 grid gap-2 text-[11.5px] leading-relaxed sm:grid-cols-2">
                  <div>
                    <p className="font-semibold text-forest-900/60">{t('results:whyFits')}</p>
                    <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-forest-900/70">
                      {crop.reasons.slice(0, 3).map((item, index) => (
                        <li key={`r-${index}`}>{localizeExplanation(item, t)}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-forest-900/60">{t('results:limitations')}</p>
                    {crop.limitations.length ? (
                      <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-forest-900/70">
                        {crop.limitations.map((item, index) => (
                          <li key={`l-${index}`}>{localizeExplanation(item, t)}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-0.5 text-forest-900/50">{t('report:noLimitations')}</p>
                    )}
                  </div>
                </div>

                {crop.guidance && (
                  <div className="mt-2 grid gap-2 text-[11.5px] leading-relaxed text-forest-900/70 sm:grid-cols-2">
                    <p>
                      <span className="font-semibold text-forest-900/60">{t('report:sowing')}: </span>
                      {crop.guidance.sow_months
                        ?.map((month) =>
                          new Intl.DateTimeFormat(undefined, { month: 'short' }).format(
                            new Date(2024, month - 1, 1),
                          ),
                        )
                        .join(' – ')}
                      {' · '}
                      {crop.guidance.seed_rate
                        ? `${crop.guidance.seed_rate.value} ${crop.guidance.seed_rate.unit}`
                        : ''}
                    </p>
                    <p>
                      <span className="font-semibold text-forest-900/60">{t('report:irrigation')}: </span>
                      {t('guidance:irrigationValue', {
                        days: crop.guidance.irrigation_interval_days,
                      })}
                    </p>
                  </div>
                )}

                {crop.market_price && (
                  <p className="mt-2 rounded-lg bg-cream/40 px-2.5 py-1.5 text-[11px] text-forest-900/65">
                    <span className="font-semibold">{t('report:market')}: </span>
                    {formatPrice(
                      crop.market_price.modal_price ?? crop.market_price.price_per_quintal,
                      crop.market_price.currency,
                    )}{' '}
                    {t('common:market.perQuintal')} · {crop.market_price.market_name} ·{' '}
                    {formatDate(crop.market_price.price_date)}
                  </p>
                )}

                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10.5px] text-forest-900/55">
                  {crop.factors.map((factor) => (
                    <p key={factor.factor} className="flex justify-between gap-1">
                      <span>{factorLabel(factor, t)}</span>
                      <span className="font-semibold text-forest-900/70">
                        {Math.round(factor.score)}% · {factorRangeText(factor, t)}
                      </span>
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-6 space-y-2 border-t border-forest-900/15 pt-3 text-[10px] leading-relaxed text-forest-900/50">
          <p>{t('results:disclaimer')}</p>
          <p>{t('report:sourceNote')}</p>
          <p>{t('report:generated', { date: formatDate(new Date().toISOString()) })}</p>
        </footer>
      </main>
    </div>
  )
}

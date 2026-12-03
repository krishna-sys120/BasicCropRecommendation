import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CloudOff,
  Download,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import ScoreRing from '../components/ui/ScoreRing'
import CropResultCard from '../components/results/CropResultCard'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'
import { cropName, localizeExplanation, soilName } from '../lib/localize'

function ResultSkeleton() {
  const { t } = useTranslation('results')
  return (
    <div className="space-y-4" aria-label={t('loading')}>
      <div className="h-56 animate-pulse rounded-3xl bg-forest-900/10" />
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-32 animate-pulse rounded-2xl bg-white/70 ring-1 ring-forest-900/5" />
      ))}
    </div>
  )
}

export default function RecommendationResult() {
  const { t } = useTranslation(['results', 'common', 'history'])
  const { id } = useParams()
  const location = useLocation()
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading', data: null, error: null })

    api
      .getRecommendation(id, controller.signal)
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ status: 'error', data: null, error })
      })

    return () => controller.abort()
  }, [id, attempt])

  if (state.status === 'loading') {
    return (
      <div className="mx-auto max-w-4xl">
        <ResultSkeleton />
      </div>
    )
  }

  if (state.status === 'error') {
    const notFound = state.error.status === 404
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl border border-forest-900/10 bg-white p-7 text-center shadow-soft">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-cream text-bark/70">
            <CloudOff className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-[20px] font-semibold text-forest-950 sm:text-[21px]">
            {notFound ? t('notFoundTitle') : t('errorTitle')}
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-forest-900/60">
            {notFound ? t('notFoundBody') : state.error.message}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={reload} icon={RefreshCw} variant="outline">
              {t('common:actions.retry')}
            </Button>
            <Button to="/history" variant="ghost">
              {t('common:nav.history')}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const recommendation = state.data
  const top = recommendation.crops[0]
  const soil = recommendation.soil_report

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-4">
      {location.state?.saved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-leaf-500/30 bg-leaf-50 px-4 py-3">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-leaf-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-leaf-600" />
            {t('savedBanner')}
          </p>
          <Link
            to="/history"
            className="text-[11.5px] font-semibold text-leaf-800 underline decoration-leaf-500/40 underline-offset-2"
          >
            {t('viewAll')}
          </Link>
        </div>
      )}

      <section className="relative overflow-hidden rounded-3xl bg-forest-900 px-5 py-7 text-ivory shadow-lift sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-leaf-400/12 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-clay/15 blur-3xl" />
          <div className="grain absolute inset-0 opacity-[0.15]" />
        </div>

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Badge tone="light" icon={CheckCircle2}>
              {t('recommendationNumber', { id: recommendation.id })}
            </Badge>
            <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ivory/45">
              {t('bestFit')}
            </p>
            <h1 className="mt-1 font-display text-[30px] font-semibold leading-tight sm:text-[44px]">
              {top ? cropName(top.crop_name, t) : '—'}
            </h1>
            <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-ivory/60">
              {top?.reasons?.[0]
                ? localizeExplanation(top.reasons[0], t)
                : t('rankedSubtitle', { engine: recommendation.engine_version })}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-ivory/55">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {soil.district || t('districtNotGiven')}
                {soil.state ? `, ${soil.state}` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                {formatDate(recommendation.created_at)}
              </span>
              <span className="rounded-full border border-ivory/15 px-2.5 py-0.5 text-[10.5px]">
                {t('history:soilSuffix', { soil: soilName(soil.soil_type, t) })}
              </span>
            </div>
          </div>

          {top && (
            <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:gap-1">
              <ScoreRing value={top.score} size={88} stroke={7} tone="light" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory/40">
                {t('compatibility')}
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold text-forest-950">{t('rankedTitle')}</h2>
          <p className="mt-0.5 text-[11.5px] text-forest-900/50">
            {t('rankedSubtitle', { engine: recommendation.engine_version })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            to={`/recommendations/${recommendation.id}/report`}
            size="sm"
            variant="outline"
            icon={Download}
          >
            {t('downloadReport')}
          </Button>
          <Button
            to={`/market?crops=${recommendation.crops.map((crop) => crop.crop_name).join(',')}`}
            size="sm"
            variant="outline"
            icon={TrendingUp}
          >
            {t('comparePrices')}
          </Button>
          <Button to="/recommend" size="sm" variant="ghost" icon={Plus}>
            {t('common:actions.new')}
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {recommendation.crops.map((crop) => (
          <CropResultCard key={crop.rank} crop={crop} defaultOpen={crop.rank === 1} />
        ))}
      </div>

      <section className="rounded-2xl border border-forest-900/10 bg-white p-5">
        <div className="flex flex-wrap gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-[12px] font-semibold text-forest-950">
              {t('soilClimate')}
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-forest-900/55">
              <span>N {soil.nitrogen} kg/ha</span>
              <span>P {soil.phosphorus} kg/ha</span>
              <span>K {soil.potassium} kg/ha</span>
              <span>pH {soil.ph}</span>
              <span>{soil.temperature} °C</span>
              <span>
                {soil.humidity}% {t('common:factors.humidity')}
              </span>
              <span>
                {soil.rainfall} mm {t('common:factors.rainfall')}
              </span>
              {soil.ec !== null && soil.ec !== undefined && <span>EC {soil.ec} dS/m</span>}
              {soil.organic_carbon !== null && soil.organic_carbon !== undefined && (
                <span>{t('results:organicCarbon')} {soil.organic_carbon}%</span>
              )}
            </div>
          </div>
          <p className="text-[10.5px] leading-relaxed text-forest-900/35">
            {t('savedWith', { engine: recommendation.engine_version })}
          </p>
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-amber-600/20 bg-amber-50/60 p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <h2 className="text-[13px] font-semibold text-amber-950">
            {t('disclaimerTitle')}
          </h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-amber-950/75">
            {t('disclaimer')}
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-amber-900/60">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            {t('marketNote')}
          </p>
        </div>
      </section>
    </div>
  )
}

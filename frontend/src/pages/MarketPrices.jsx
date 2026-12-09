import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  CloudOff,
  ExternalLink,
  Info,
  LineChart,
  Loader2,
  MapPin,
  RefreshCw,
  Store,
  TrendingUp,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import PriceTrendChart from '../components/market/PriceTrendChart'
import { API_OFFLINE_HINT, api } from '../lib/api'
import { cn } from '../lib/cn'
import { formatDate, formatPrice } from '../lib/format'
import { cropName } from '../lib/localize'

function Select({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-900/45">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-11 w-full rounded-xl border border-forest-900/15 bg-white px-3 text-[13px] font-medium text-forest-950 outline-none transition focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200"
      >
        {children}
      </select>
    </label>
  )
}

function MarketTable({ crop, t }) {
  if (!crop) {
    return (
      <p className="rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-4 py-4 text-[12px] text-forest-900/50">
        {t('noDataGeneric')}
      </p>
    )
  }

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl bg-cream/50 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wide text-forest-900/40">{t('min')}</p>
          <p className="mt-0.5 text-[14px] font-semibold text-forest-950">
            {formatPrice(crop.min_price)}
          </p>
        </div>
        <div className="rounded-xl bg-cream/50 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wide text-forest-900/40">{t('max')}</p>
          <p className="mt-0.5 text-[14px] font-semibold text-forest-950">
            {formatPrice(crop.max_price)}
          </p>
        </div>
        <div className="rounded-xl bg-leaf-50 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wide text-leaf-800/60">{t('modal')}</p>
          <p className="mt-0.5 text-[14px] font-semibold text-leaf-900">
            {formatPrice(crop.modal_price)}
          </p>
        </div>
        <div className="rounded-xl bg-cream/50 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wide text-forest-900/40">{t('latest')}</p>
          <p className="mt-0.5 text-[12.5px] font-semibold text-forest-950">
            {formatDate(crop.latest_date)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-forest-900/10 text-[10px] uppercase tracking-wide text-forest-900/40">
              <th className="py-2 pr-3 font-semibold">{t('mandi')}</th>
              <th className="py-2 pr-3 font-semibold">{t('district')}</th>
              <th className="py-2 pr-3 text-right font-semibold">{t('min')}</th>
              <th className="py-2 pr-3 text-right font-semibold">{t('max')}</th>
              <th className="py-2 pr-3 text-right font-semibold">{t('modal')}</th>
              <th className="py-2 text-right font-semibold">{t('date')}</th>
            </tr>
          </thead>
          <tbody>
            {crop.markets.map((row) => (
              <tr
                key={`${row.market_name}-${row.price_date}`}
                className="border-b border-forest-900/[0.06] last:border-0"
              >
                <td className="py-2 pr-3 text-[12px] font-medium text-forest-950">
                  <span className="inline-flex items-center gap-1.5">
                    <Store className="h-3 w-3 shrink-0 text-forest-900/35" />
                    {row.market_name}
                  </span>
                </td>
                <td className="py-2 pr-3 text-[11.5px] text-forest-900/55">
                  {row.district || '—'}
                  {row.state ? `, ${row.state}` : ''}
                </td>
                <td className="py-2 pr-3 text-right text-[11.5px] text-forest-900/60">
                  {formatPrice(row.min_price)}
                </td>
                <td className="py-2 pr-3 text-right text-[11.5px] text-forest-900/60">
                  {formatPrice(row.max_price)}
                </td>
                <td className="py-2 pr-3 text-right text-[11.5px] font-semibold text-forest-950">
                  {formatPrice(row.modal_price)}
                </td>
                <td className="py-2 text-right text-[11px] text-forest-900/50">
                  {formatDate(row.price_date)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[10.5px] text-forest-900/40">
        {t('perQuintal')} · {t('source')}: {crop.markets[0]?.source}
      </p>
    </>
  )
}

export default function MarketPrices() {
  const { t } = useTranslation(['market', 'common'])
  const [searchParams] = useSearchParams()
  const requestedCrops = useMemo(
    () => (searchParams.get('crops') || '').split(',').filter(Boolean),
    [searchParams],
  )

  const [locations, setLocations] = useState(null)
  const [coverage, setCoverage] = useState(null)
  const [state, setState] = useState('')
  const [district, setDistrict] = useState('')
  const [selectedCrops, setSelectedCrops] = useState([])
  const [activeCrop, setActiveCrop] = useState(null)
  const [months, setMonths] = useState(12)
  const [comparison, setComparison] = useState({ status: 'idle', data: null, error: null })
  const [trend, setTrend] = useState({ status: 'idle', data: null })
  const [attempt, setAttempt] = useState(0)

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      api.marketLocations(controller.signal),
      api.marketCoverage(controller.signal),
    ])
      .then(([locationData, coverageData]) => {
        setLocations(locationData)
        setCoverage(coverageData)
        const available = locationData.crops || []
        const initial = requestedCrops.filter((crop) => available.includes(crop))
        setSelectedCrops(initial.length ? initial.slice(0, 5) : available.slice(0, 3))
        setActiveCrop(initial[0] || available[0] || null)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setComparison({ status: 'error', data: null, error })
        }
      })
    return () => controller.abort()
  }, [requestedCrops, attempt])

  useEffect(() => {
    if (!selectedCrops.length) {
      setComparison({ status: 'idle', data: null, error: null })
      return
    }
    const controller = new AbortController()
    setComparison((current) => ({ ...current, status: 'loading' }))

    api
      .marketCompare(
        { crops: selectedCrops, state, district, perCrop: 8 },
        controller.signal,
      )
      .then((data) => {
        setComparison({ status: 'ready', data, error: null })
        if (!activeCrop || !selectedCrops.includes(activeCrop)) {
          setActiveCrop(data.crops[0]?.crop_name || null)
        }
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setComparison({ status: 'error', data: null, error })
      })

    return () => controller.abort()
    // activeCrop is intentionally excluded: changing it must not refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrops, state, district, attempt])

  useEffect(() => {
    if (!activeCrop) return
    const controller = new AbortController()
    setTrend({ status: 'loading', data: null })

    api
      .marketTrends({ crop: activeCrop, state, district, months }, controller.signal)
      .then((data) => setTrend({ status: 'ready', data }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setTrend({ status: 'error', data: null })
      })

    return () => controller.abort()
  }, [activeCrop, state, district, months])

  const districts = useMemo(() => {
    if (!state) return []
    return locations?.states.find((entry) => entry.state === state)?.districts || []
  }, [locations, state])

  const availableCrops = locations?.crops || []

  const toggleCrop = (crop) => {
    setSelectedCrops((current) => {
      if (current.includes(crop)) {
        return current.length === 1 ? current : current.filter((item) => item !== crop)
      }
      return [...current, crop].slice(0, 5)
    })
    setActiveCrop(crop)
  }

  const cropCards = comparison.data?.crops || []
  const activeCropData = cropCards.find((crop) => crop.crop_name === activeCrop)

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Badge tone="leaf" icon={TrendingUp}>
            {t('market:badge')}
          </Badge>
          <h1 className="mt-3 text-[24px] font-semibold leading-tight text-forest-950 sm:text-[30px]">
            {t('market:title')}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-forest-900/55">
            {t('market:subtitle')}
          </p>
        </div>
        <Link
          to="/dashboard"
          className="text-[12px] font-semibold text-forest-900/55 transition hover:text-forest-900"
        >
          {t('common:nav.dashboard')}
        </Link>
      </div>

      {coverage && (
        <div className="flex flex-wrap items-start gap-3 rounded-2xl border border-amber-600/25 bg-amber-50/60 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-amber-950">
              {t('market:datasetBanner.title')}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-amber-950/75">
              {t('market:datasetBanner.body', {
                date: coverage.latest_date ? formatDate(coverage.latest_date) : '—',
                count: coverage.records,
              })}
            </p>
            <p className="mt-1 text-[10.5px] text-amber-900/55">
              {t('market:source')}: {coverage.source || '—'} ·{' '}
              {t('market:coverage.records', { count: coverage.records })} ·{' '}
              {t('market:coverage.states', { count: coverage.state_count })} ·{' '}
              {t('market:coverage.markets', { count: coverage.market_count })}
            </p>
          </div>
          <a
            href="https://agmarknet.gov.in"
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-700/25 bg-white/60 px-3 py-1.5 text-[10.5px] font-semibold text-amber-900"
          >
            {t('market:agmarknet')}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      <section className="rounded-2xl border border-forest-900/10 bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label={t('market:state')} value={state} onChange={(value) => { setState(value); setDistrict('') }}>
            <option value="">{t('market:allStates')}</option>
            {(locations?.states || []).map((entry) => (
              <option key={entry.state} value={entry.state}>
                {entry.state}
              </option>
            ))}
          </Select>
          <Select label={t('market:district')} value={district} onChange={setDistrict}>
            <option value="">{t('market:allDistricts')}</option>
            {districts.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
          <div className="flex items-end">
            <p className="pb-2 text-[10.5px] leading-relaxed text-forest-900/45">
              {state === 'Karnataka' ? t('market:karnatakaFirst') : t('market:selectCropHint')}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-900/45">
            {t('market:crops')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {availableCrops.map((crop) => {
              const active = selectedCrops.includes(crop)
              return (
                <button
                  key={crop}
                  type="button"
                  onClick={() => toggleCrop(crop)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition',
                    active
                      ? 'border-leaf-500 bg-leaf-500 text-forest-950'
                      : 'border-forest-900/12 bg-white text-forest-900/60 hover:border-forest-900/25',
                  )}
                >
                  {cropName(crop, t)}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {comparison.status === 'error' && (
        <div className="rounded-2xl border border-forest-900/10 bg-white p-6 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-cream text-bark/70">
            <CloudOff className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-forest-950">
            {t('market:errorTitle')}
          </p>
          <p className="mt-1 text-[12px] text-forest-900/55">{t('market:errorBody')}</p>
          {API_OFFLINE_HINT && comparison.error?.status === 0 && (
            <p className="mx-auto mt-2 max-w-md rounded-xl bg-cream px-3 py-2 text-[11.5px] leading-relaxed text-bark/80">
              {API_OFFLINE_HINT}
            </p>
          )}
          <Button onClick={reload} variant="outline" size="sm" icon={RefreshCw} className="mt-4">
            {t('common:actions.retry')}
          </Button>
        </div>
      )}

      {comparison.status === 'loading' && (
        <p className="flex items-center gap-2 rounded-2xl border border-forest-900/10 bg-white px-4 py-3 text-[12px] text-forest-900/55">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('market:loading')}
        </p>
      )}

      {comparison.status === 'ready' && (
        <>
          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-forest-950">
                  {t('market:compareTitle')}
                </h2>
                <p className="mt-0.5 text-[11.5px] text-forest-900/50">
                  {t('market:compareBody')}
                </p>
              </div>
              <p className="shrink-0 text-[10.5px] text-forest-900/40">
                {t('market:limitNote', { count: 8 })}
              </p>
            </div>

            <div className="space-y-3">
              {selectedCrops.map((crop) => {
                const data = cropCards.find((entry) => entry.crop_name === crop)
                return (
                  <article
                    key={crop}
                    className={cn(
                      'rounded-2xl border bg-white p-4 transition sm:p-5',
                      activeCrop === crop
                        ? 'border-leaf-400/60 shadow-soft'
                        : 'border-forest-900/10',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCrop(crop)}
                      className="mb-3 flex w-full items-center justify-between gap-2 text-left"
                    >
                      <span className="flex items-center gap-2">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-leaf-100 text-leaf-700">
                          <LineChart className="h-4 w-4" />
                        </span>
                        <span>
                          <span className="block text-[14px] font-semibold text-forest-950">
                            {cropName(crop, t)}
                          </span>
                          <span className="block text-[10.5px] text-forest-900/45">
                            {data ? t('market:markets', { count: data.market_count }) : '—'}
                          </span>
                        </span>
                      </span>
                      <ChevronRight
                        className={cn(
                          'h-4 w-4 shrink-0 text-forest-900/25 transition',
                          activeCrop === crop && 'rotate-90 text-leaf-700',
                        )}
                      />
                    </button>

                    {data ? (
                      <MarketTable crop={data} t={t} />
                    ) : (
                      <div className="rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-4 py-4">
                        <p className="text-[12px] font-semibold text-forest-900/65">
                          {t('market:noDataTitle', { crop: cropName(crop, t) })}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-forest-900/45">
                          {t('market:noDataBody', {
                            crop: cropName(crop, t),
                            place: district || state || t('market:allStates'),
                          })}
                        </p>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-forest-900/10 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-forest-950">
                  {t('market:trendTitle')}
                  {activeCrop ? ` · ${cropName(activeCrop, t)}` : ''}
                </h2>
                <p className="mt-0.5 text-[11.5px] text-forest-900/50">{t('market:trendBody')}</p>
              </div>
              <div className="flex gap-1.5">
                {[6, 12, 24].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMonths(value)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition',
                      months === value
                        ? 'border-forest-800 bg-forest-800 text-ivory'
                        : 'border-forest-900/12 text-forest-900/55',
                    )}
                  >
                    {t(`market:months${value}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              {trend.status === 'loading' && (
                <p className="flex items-center gap-2 text-[12px] text-forest-900/50">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('market:loading')}
                </p>
              )}
              {trend.status === 'error' && (
                <p className="text-[12px] text-forest-900/55">
                  {t('market:errorBody')}
                </p>
              )}
              {trend.status === 'ready' && <PriceTrendChart points={trend.data.points} />}
              {trend.status === 'ready' && activeCropData?.latest_date && (
                <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-forest-900/40">
                  <CalendarDays className="h-3 w-3" />
                  {t('market:latest')}: {formatDate(trend.data.latest_date)} · {t('market:source')}:{' '}
                  {activeCropData.markets[0]?.source}
                </p>
              )}
            </div>
          </section>

          {comparison.data?.missing_crops?.length > 0 && (
            <p className="flex items-start gap-2 rounded-xl border border-forest-900/10 bg-cream/40 px-4 py-3 text-[11.5px] leading-relaxed text-forest-900/55">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              {t('market:noDataGeneric')}{' '}
              {comparison.data.missing_crops.map((crop) => cropName(crop, t)).join(', ')}
            </p>
          )}
        </>
      )}

      <p className="flex items-start gap-2 px-1 text-[10.5px] leading-relaxed text-forest-900/40">
        <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
        {t('market:footerNote')}
      </p>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CloudOff,
  CloudSun,
  Droplets,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { api } from '../lib/api'
import { formatNumber } from '../lib/format'
import { loadLocation, saveLocation } from '../lib/location'

function weatherIcon(code) {
  if (['clear', 'mainlyClear'].includes(code)) return '☀️'
  if (['partlyCloudy', 'overcast', 'fog'].includes(code)) return '⛅'
  if (['drizzle', 'rain', 'showers', 'heavyRain', 'thunderstorm'].includes(code)) return '🌧️'
  if (code === 'snow') return '❄️'
  return '🌤️'
}

export default function Weather() {
  const { t } = useTranslation(['weather', 'common'])
  const navigate = useNavigate()
  const saved = loadLocation()
  const [district, setDistrict] = useState(saved.district)
  const [state, setState] = useState(saved.state)
  const [result, setResult] = useState({ status: 'idle', data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  const load = useCallback(
    (nextDistrict, nextState) => {
      if (!nextDistrict.trim() && !nextState.trim()) {
        setResult({ status: 'error', data: null, error: { code: 'locationRequired' } })
        return
      }
      const controller = new AbortController()
      setResult({ status: 'loading', data: null, error: null })
      saveLocation({ district: nextDistrict, state: nextState })

      api
        .weather({ district: nextDistrict, state: nextState }, controller.signal)
        .then((data) => setResult({ status: 'ready', data, error: null }))
        .catch((error) => {
          if (error.name === 'AbortError') return
          setResult({
            status: 'error',
            data: null,
            error: { code: error.status === 404 ? 'locationNotFound' : 'unavailable' },
          })
        })
      return () => controller.abort()
    },
    [],
  )

  useEffect(() => {
    if (saved.district || saved.state) load(saved.district, saved.state)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  const submit = (event) => {
    event.preventDefault()
    load(district, state)
  }

  const useConditions = () => {
    const current = result.data?.current
    if (!current) return
    navigate('/recommend', {
      state: {
        prefill: {
          temperature:
            current.temperature === null || current.temperature === undefined
              ? ''
              : String(Math.round(current.temperature * 10) / 10),
          humidity:
            current.humidity === null || current.humidity === undefined
              ? ''
              : String(Math.round(current.humidity)),
        },
      },
    })
  }

  const data = result.data

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-6">
      <div className="min-w-0">
        <Badge tone="leaf" icon={CloudSun}>
          {t('weather:badge')}
        </Badge>
        <h1 className="mt-3 text-[24px] font-semibold leading-tight text-forest-950 sm:text-[30px]">
          {t('weather:title')}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-forest-900/55">
          {t('weather:subtitle')}
        </p>
      </div>

      <form
        onSubmit={submit}
        className="grid gap-3 rounded-2xl border border-forest-900/10 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5"
      >
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-900/45">
            {t('weather:district')}
          </span>
          <input
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            placeholder={t('weather:districtPlaceholder')}
            className="mt-1.5 h-11 w-full rounded-xl border border-forest-900/15 px-3 text-[13.5px] text-forest-950 outline-none focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200"
          />
        </label>
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-forest-900/45">
            {t('weather:state')}
          </span>
          <input
            value={state}
            onChange={(event) => setState(event.target.value)}
            placeholder={t('weather:statePlaceholder')}
            className="mt-1.5 h-11 w-full rounded-xl border border-forest-900/15 px-3 text-[13.5px] text-forest-950 outline-none focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200"
          />
        </label>
        <Button type="submit" icon={RefreshCw} className="h-11">
          {t('weather:check')}
        </Button>
      </form>

      {result.status === 'loading' && (
        <p className="flex items-center gap-2 rounded-2xl border border-forest-900/10 bg-white px-4 py-3 text-[12px] text-forest-900/55">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('weather:loading')}
        </p>
      )}

      {result.status === 'error' && (
        <div className="rounded-2xl border border-forest-900/10 bg-white p-6 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-cream text-bark/70">
            <CloudOff className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-forest-950">{t('weather:errorTitle')}</p>
          <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-forest-900/55">
            {t(`weather:errors.${result.error?.code || 'unavailable'}`)}
          </p>
          <Button onClick={() => setAttempt((value) => value + 1)} variant="outline" size="sm" icon={RefreshCw} className="mt-4">
            {t('common:actions.retry')}
          </Button>
        </div>
      )}

      {result.status === 'ready' && data && (
        <>
          <section className="overflow-hidden rounded-3xl bg-forest-900 text-ivory shadow-lift">
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-7">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[11px] text-ivory/55">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {data.location.name}
                  {data.location.state ? `, ${data.location.state}` : ''}
                  {data.location.country ? ` · ${data.location.country}` : ''}
                </p>
                <div className="mt-2 flex items-end gap-3">
                  <span className="text-[34px] leading-none">
                    {weatherIcon(data.current.code)}
                  </span>
                  <p className="font-display text-[38px] font-semibold leading-none">
                    {data.current.temperature !== null
                      ? `${formatNumber(data.current.temperature)}°C`
                      : '—'}
                  </p>
                </div>
                <p className="mt-2 text-[12.5px] text-ivory/65">
                  {t(`weather:conditions.${data.current.code}`, { defaultValue: '' })}
                  {data.current.time ? ` · ${data.current.time.replace('T', ' ')}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-[12px]">
                <div className="rounded-xl bg-ivory/10 px-3 py-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-ivory/50">
                    <Droplets className="h-3 w-3" />
                    {t('weather:humidity')}
                  </p>
                  <p className="mt-1 font-semibold">
                    {data.current.humidity !== null ? `${formatNumber(data.current.humidity)}%` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-ivory/10 px-3 py-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-ivory/50">
                    <CloudSun className="h-3 w-3" />
                    {t('weather:rain')}
                  </p>
                  <p className="mt-1 font-semibold">
                    {data.current.rain !== null ? `${formatNumber(data.current.rain)} mm` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-ivory/10 px-3 py-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-ivory/50">
                    <Wind className="h-3 w-3" />
                    {t('weather:wind')}
                  </p>
                  <p className="mt-1 font-semibold">
                    {data.current.wind !== null ? `${formatNumber(data.current.wind)} km/h` : '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ivory/10 px-5 py-3 text-[10.5px] text-ivory/50 sm:px-7">
              <span>
                {t('weather:source')}:{' '}
                <a
                  href={data.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-leaf-300 hover:underline"
                >
                  {data.source}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </span>
              <Button variant="ghost" size="sm" className="text-ivory hover:bg-white/10" onClick={useConditions} iconRight={ArrowRight}>
                {t('weather:useConditions')}
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-forest-900/10 bg-white p-4 sm:p-5">
            <h2 className="text-[15px] font-semibold text-forest-950">{t('weather:forecast')}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {data.daily.map((day) => (
                <div key={day.date} className="rounded-xl border border-forest-900/10 bg-cream/25 px-2.5 py-3 text-center">
                  <p className="text-[10.5px] font-semibold text-forest-900/55">
                    {new Intl.DateTimeFormat(undefined, {
                      weekday: 'short',
                    }).format(new Date(day.date))}
                  </p>
                  <p className="mt-1 text-[18px]">{weatherIcon(day.code)}</p>
                  <p className="mt-1 text-[11.5px] font-semibold text-forest-950">
                    {day.max !== null ? Math.round(day.max) : '—'}°
                    <span className="ml-1 font-normal text-forest-900/45">
                      {day.min !== null ? Math.round(day.min) : '—'}°
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-forest-900/45">
                    {day.rain !== null ? `${formatNumber(day.rain)} mm` : '—'}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-forest-900/40">
              <Thermometer className="mt-0.5 h-3 w-3 shrink-0" />
              {t('weather:dataNote')}
            </p>
          </section>
        </>
      )}
    </div>
  )
}

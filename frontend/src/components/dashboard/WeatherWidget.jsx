import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CloudSun, Droplets, Loader2, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api } from '../../lib/api'
import { formatNumber } from '../../lib/format'
import { loadLocation } from '../../lib/location'

export default function WeatherWidget() {
  const { t } = useTranslation(['weather', 'dashboard'])
  const [state, setState] = useState({ status: 'idle', data: null })
  const saved = loadLocation()

  useEffect(() => {
    if (!saved.district && !saved.state) {
      setState({ status: 'empty', data: null })
      return
    }
    const controller = new AbortController()
    setState({ status: 'loading', data: null })
    api
      .weather(saved, controller.signal)
      .then((data) => setState({ status: 'ready', data }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ status: 'error', data: null })
      })
    return () => controller.abort()
    // The saved location is read once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="rounded-2xl border border-forest-900/10 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-leaf-100 text-leaf-700">
            <CloudSun className="h-4 w-4" strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold text-forest-950">
              {t('weather:title')}
            </p>
            <p className="truncate text-[10.5px] text-forest-900/45">
              {saved.district || saved.state
                ? `${saved.district}${saved.district && saved.state ? ', ' : ''}${saved.state}`
                : t('weather:noLocationShort')}
            </p>
          </div>
        </div>
        <Link to="/weather" className="shrink-0 text-[11px] font-semibold text-leaf-700 hover:underline">
          {t('dashboard:market.viewAll')}
        </Link>
      </div>

      <div className="mt-3">
        {state.status === 'loading' && (
          <p className="flex items-center gap-2 text-[11.5px] text-forest-900/50">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t('weather:loading')}
          </p>
        )}

        {state.status === 'empty' && (
          <div className="rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-3.5 py-3">
            <p className="text-[11.5px] font-semibold text-forest-900/60">
              {t('weather:noLocationTitle')}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-forest-900/45">
              {t('weather:noLocationBody')}
            </p>
            <Link
              to="/weather"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest-800 hover:underline"
            >
              {t('weather:addLocation')}
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        )}

        {state.status === 'error' && (
          <p className="text-[11.5px] leading-relaxed text-forest-900/50">
            {t('weather:errors.unavailable')}
          </p>
        )}

        {state.status === 'ready' && state.data && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-cream/30 px-3.5 py-3">
            <div>
              <p className="font-display text-[26px] font-semibold leading-none text-forest-950">
                {state.data.current.temperature !== null
                  ? `${formatNumber(state.data.current.temperature)}°C`
                  : '—'}
              </p>
              <p className="mt-1 text-[10.5px] text-forest-900/50">
                {t(`weather:conditions.${state.data.current.code}`, { defaultValue: '' })}
              </p>
            </div>
            <div className="text-right text-[10.5px] text-forest-900/50">
              <p className="inline-flex items-center gap-1">
                <Droplets className="h-3 w-3" />
                {state.data.current.humidity !== null
                  ? `${formatNumber(state.data.current.humidity)}%`
                  : '—'}
              </p>
              <p className="mt-1 inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {state.data.location.name}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Info, Loader2, Store, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import EmptyState from '../ui/EmptyState'
import { api } from '../../lib/api'
import { formatDate, formatPrice } from '../../lib/format'
import { cropName } from '../../lib/localize'

export default function MarketHighlights() {
  const { t } = useTranslation(['dashboard', 'common'])
  const [state, setState] = useState({ status: 'loading', data: null })

  useEffect(() => {
    const controller = new AbortController()
    api
      .marketCoverage(controller.signal)
      .then((coverage) => {
        if (!coverage.records) {
          setState({ status: 'empty', data: null })
          return null
        }
        return api.marketPrices({ limit: 3 }).then((prices) =>
          setState({ status: 'ready', data: { coverage, prices } }),
        )
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ status: 'error', data: null })
      })
    return () => controller.abort()
  }, [])

  return (
    <div className="rounded-2xl border border-forest-900/10 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-leaf-100 text-leaf-700">
            <TrendingUp className="h-4 w-4" strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold text-forest-950">
              {t('dashboard:market.title')}
            </p>
            <p className="line-clamp-2 text-[10.5px] leading-snug text-forest-900/45">
              {t('dashboard:market.subtitle')}
            </p>
          </div>
        </div>
        <Link to="/market" className="shrink-0 text-[11px] font-semibold text-leaf-700 hover:underline">
          {t('dashboard:market.viewAll')}
        </Link>
      </div>

      <div className="mt-4">
        {state.status === 'loading' && (
          <p className="flex items-center gap-2 text-[11.5px] text-forest-900/50">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t('common:loading')}
          </p>
        )}

        {(state.status === 'empty' || state.status === 'error') && (
          <EmptyState
            compact
            title={t('dashboard:market.emptyTitle')}
            body={t('dashboard:market.emptyBody')}
            className="border-forest-900/10 bg-cream/30"
          />
        )}

        {state.status === 'ready' && (
          <>
            <ul className="space-y-2">
              {state.data.prices.items.slice(0, 3).map((price) => (
                <li
                  key={price.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-cream/30 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-semibold text-forest-950">
                      {cropName(price.crop_name, t)}
                    </p>
                    <p className="flex items-center gap-1 truncate text-[10px] text-forest-900/45">
                      <Store className="h-2.5 w-2.5 shrink-0" />
                      {price.market_name} · {formatDate(price.price_date)}
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-[12px] font-semibold text-forest-950">
                    {formatPrice(price.modal_price ?? price.price_per_quintal, price.currency)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-forest-900/40">
              {t('dashboard:market.latestRecord', {
                date: formatDate(state.data.coverage.latest_date),
              })}
            </p>
          </>
        )}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-forest-900/40">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t('dashboard:market.note')}
      </p>

      <a
        href="https://agmarknet.gov.in"
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-forest-800 hover:text-leaf-700"
      >
        Agmarknet
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  )
}

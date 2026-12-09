import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CloudOff,
  History as HistoryIcon,
  Plus,
  RefreshCw,
  Sprout,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import ScoreRing from '../components/ui/ScoreRing'
import { API_OFFLINE_HINT } from '../lib/api'
import { useRecommendations } from '../lib/useRecommendations'
import { formatDate } from '../lib/format'
import { cropName, soilName } from '../lib/localize'

function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="h-9 w-9 animate-pulse rounded-lg bg-forest-900/[0.06]" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-32 animate-pulse rounded bg-forest-900/[0.07]" />
        <div className="h-2.5 w-48 animate-pulse rounded bg-forest-900/[0.05]" />
      </div>
      <div className="h-9 w-9 animate-pulse rounded-full bg-forest-900/[0.06]" />
    </div>
  )
}

export default function History() {
  const { t } = useTranslation(['history', 'common'])
  const { status, items, error, reload } = useRecommendations(50)

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Badge tone="forest" icon={HistoryIcon}>
            {t('badge')}
          </Badge>
          <h1 className="mt-3 text-[24px] font-semibold leading-tight text-forest-950 sm:text-[30px]">
            {t('title')}
          </h1>
          <p className="mt-1.5 max-w-lg text-[13px] leading-relaxed text-forest-900/55">
            {t('body')}
          </p>
        </div>
        <Button to="/recommend" icon={Plus} size="md">
          {t('new')}
        </Button>
      </div>

      {status === 'error' ? (
        <div className="rounded-3xl border border-forest-900/10 bg-white p-6 text-center shadow-soft">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-cream text-bark/70">
            <CloudOff className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-forest-950">{t('errorTitle')}</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-forest-900/55">
            {t('errorBody')}
          </p>
          {API_OFFLINE_HINT && error?.status === 0 && (
            <p className="mx-auto mt-2 max-w-sm rounded-xl bg-cream px-3 py-2 text-[11.5px] leading-relaxed text-bark/80">
              {API_OFFLINE_HINT}
            </p>
          )}
          <Button onClick={reload} variant="outline" size="sm" icon={RefreshCw} className="mt-4">
            {t('common:actions.retry')}
          </Button>
        </div>
      ) : status === 'loading' ? (
        <div className="divide-y divide-forest-900/[0.07] rounded-3xl border border-forest-900/10 bg-white">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-forest-900/10 bg-white p-4 shadow-soft">
          <EmptyState
            icon={Sprout}
            title={t('emptyTitle')}
            body={t('emptyBody')}
            action={
              <Button to="/recommend" icon={Plus} size="sm">
                {t('start')}
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-forest-900/45">
            <span>{t('count', { count: items.length })}</span>
            <span>{t('newest')}</span>
          </div>

          <div className="divide-y divide-forest-900/[0.07] overflow-hidden rounded-3xl border border-forest-900/10 bg-white shadow-soft">
            {items.map((item) => (
              <Link
                key={item.id}
                to={`/recommendations/${item.id}`}
                className="group flex items-center gap-3 px-4 py-4 transition hover:bg-cream/40 sm:gap-4 sm:px-5"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                  <Sprout className="h-[18px] w-[18px]" strokeWidth={2.1} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14px] font-semibold text-forest-950">
                      {item.top_crop ? cropName(item.top_crop, t) : t('title')}
                    </p>
                    <Badge tone="sand">{t('cropsCount', { count: item.crop_count })}</Badge>
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-forest-900/50 sm:truncate">
                    {item.district || t('districtNotGiven')} ·{' '}
                    {t('soilSuffix', { soil: soilName(item.soil_type, t) })} ·{' '}
                    {formatDate(item.created_at)}
                  </p>
                </div>

                {typeof item.top_score === 'number' && (
                  <ScoreRing value={Math.round(item.top_score)} size={42} stroke={4} />
                )}

                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-forest-900/10 text-forest-900/30 transition group-hover:border-forest-900/25 group-hover:text-forest-900/70">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

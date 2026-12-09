import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  ChevronRight,
  CloudOff,
  FileText,
  FolderOpen,
  History,
  Plus,
  RefreshCw,
  Sprout,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import GreetingCard from '../components/dashboard/GreetingCard'
import ScanHero from '../components/dashboard/ScanHero'
import QuickActions from '../components/dashboard/QuickActions'
import WeatherWidget from '../components/dashboard/WeatherWidget'
import ExampleRecommendation from '../components/dashboard/ExampleRecommendation'
import MarketHighlights from '../components/dashboard/MarketHighlights'
import FarmInsight from '../components/dashboard/FarmInsight'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import Reveal from '../components/ui/Reveal'
import ScoreRing from '../components/ui/ScoreRing'
import { API_OFFLINE_HINT } from '../lib/api'
import { useRecommendations } from '../lib/useRecommendations'
import { formatDate } from '../lib/format'
import { cropName, soilName } from '../lib/localize'

function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-forest-950">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-[11.5px] text-forest-900/50">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  )
}

function RecentList({ items }) {
  const { t } = useTranslation(['dashboard', 'common'])

  return (
    <div className="overflow-hidden rounded-2xl border border-forest-900/10 bg-white">
      <ul className="divide-y divide-forest-900/[0.07]">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={`/recommendations/${item.id}`}
              className="group flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-cream/40"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-leaf-100 text-leaf-700">
                <Sprout className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-forest-950">
                  {item.top_crop ? cropName(item.top_crop, t) : t('recent.title')}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-forest-900/50">
                  {item.district || t('common:notGiven')} ·{' '}
                  {soilName(item.soil_type, t)} · {formatDate(item.created_at)}
                </p>
              </div>
              {typeof item.top_score === 'number' && (
                <ScoreRing value={Math.round(item.top_score)} size={40} stroke={4} />
              )}
              <ChevronRight className="h-4 w-4 shrink-0 text-forest-900/25 transition group-hover:text-forest-900/60" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/10 bg-cream/30 px-5 py-3">
        <p className="text-[10.5px] text-forest-900/45">{t('recent.savedWith')}</p>
        <Link
          to="/history"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest-700 hover:underline"
        >
          {t('recent.allHistory')}
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  )
}

function RecentLoading() {
  return (
    <div className="space-y-2 rounded-2xl border border-forest-900/10 bg-white p-4">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="h-9 w-9 animate-pulse rounded-lg bg-forest-900/[0.06]" />
          <div className="flex-1 space-y-2">
            <div className="h-2.5 w-28 animate-pulse rounded bg-forest-900/[0.07]" />
            <div className="h-2 w-44 animate-pulse rounded bg-forest-900/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { t } = useTranslation(['dashboard', 'common'])
  const recent = useRecommendations(5)
  const hasSaved = recent.items.length > 0

  return (
    <div className="space-y-6">
      <Reveal y={12}>
        <GreetingCard savedReports={recent.items.length} />
      </Reveal>

      <Reveal y={12} delay={0.03}>
        <ScanHero />
      </Reveal>

      <Reveal y={12} delay={0.05}>
        <QuickActions />
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <Reveal y={12}>
            <section>
              <SectionHeader
                title={t('recent.title')}
                subtitle={t('recent.subtitle')}
                action={
                  <Link
                    to="/history"
                    className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-leaf-700 hover:underline"
                  >
                    <History className="h-3.5 w-3.5" />
                    {t('recent.history')}
                  </Link>
                }
              />

              {recent.status === 'loading' ? (
                <RecentLoading />
              ) : recent.status === 'error' ? (
                <div className="rounded-2xl border border-forest-900/10 bg-white p-4">
                  <EmptyState
                    compact
                    icon={CloudOff}
                    title={t('recent.errorTitle')}
                    body={
                      API_OFFLINE_HINT && recent.error?.status === 0
                        ? API_OFFLINE_HINT
                        : t('common:errors.network')
                    }
                    action={
                      <Button onClick={recent.reload} variant="outline" size="sm" icon={RefreshCw}>
                        {t('common:actions.retry')}
                      </Button>
                    }
                  />
                </div>
              ) : hasSaved ? (
                <RecentList items={recent.items} />
              ) : (
                <>
                  <ExampleRecommendation />
                  <div className="mt-3">
                    <EmptyState
                      compact
                      icon={Plus}
                      title={t('recent.emptyTitle')}
                      body={t('recent.emptyBody')}
                      action={
                        <Button to="/recommend" variant="outline" size="sm" icon={Plus}>
                          {t('common:actions.startNow')}
                        </Button>
                      }
                    />
                  </div>
                </>
              )}
            </section>
          </Reveal>

          <Reveal y={12}>
            <section>
              <SectionHeader
                title={t('reports.title')}
                subtitle={t('reports.subtitle')}
                action={
                  <Link
                    to="/history"
                    className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-leaf-700 hover:underline"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    {t('reports.open')}
                  </Link>
                }
              />
              <div className="rounded-2xl border border-forest-900/10 bg-white p-4">
                {hasSaved ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cream text-bark/70">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-forest-950">
                          {t('reports.count', { count: recent.items.length })}
                        </p>
                        <p className="text-[11px] text-forest-900/50">{t('reports.hint')}</p>
                      </div>
                    </div>
                    <Button to="/history" variant="ghost" size="sm" iconRight={ArrowUpRight}>
                      {t('reports.review')}
                    </Button>
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={FileText}
                    title={t('reports.emptyTitle')}
                    body={t('reports.emptyBody')}
                    action={
                      <Button to="/recommend" size="sm" variant="outline" icon={Plus}>
                        {t('reports.add')}
                      </Button>
                    }
                  />
                )}
              </div>
            </section>
          </Reveal>
        </div>

        <div className="space-y-5">
          <Reveal y={12} delay={0.08}>
            <MarketHighlights />
          </Reveal>
          <Reveal y={12} delay={0.12}>
            <WeatherWidget />
          </Reveal>
          <Reveal y={12} delay={0.16}>
            <FarmInsight />
          </Reveal>
        </div>
      </div>

      <Reveal y={12}>
        <section className="rounded-2xl border border-forest-900/10 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-forest-900/40">
                {t('next.eyebrow')}
              </p>
              <p className="mt-2 text-[14px] font-semibold text-forest-950">
                {t('next.title')}
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-forest-900/55">
                {t('next.body')}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button to="/about" variant="outline" size="sm">
                {t('next.methodology')}
              </Button>
              <Button to="/" variant="ghost" size="sm">
                {t('next.home')}
              </Button>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  )
}

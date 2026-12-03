import { ArrowRight, Sprout, CloudOff, FlaskConical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../ui/Button'
import Badge from '../ui/Badge'

export default function GreetingCard({ savedReports = 0 }) {
  const { t } = useTranslation(['dashboard', 'common'])
  const hour = new Date().getHours()
  const greeting =
    hour < 12
      ? t('dashboard:greetingMorning')
      : hour < 17
        ? t('dashboard:greetingAfternoon')
        : t('dashboard:greetingEvening')

  return (
    <section className="relative overflow-hidden rounded-3xl bg-forest-900 px-6 py-8 text-ivory shadow-lift sm:px-8 sm:py-9">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-leaf-400/12 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-clay/15 blur-3xl" />
        <div className="grain absolute inset-0 opacity-[0.15]" />
      </div>

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <Badge tone="light" icon={Sprout}>
            {t('dashboard:farmerDashboard')}
          </Badge>
          <h1 className="mt-4 text-balance text-[24px] font-semibold leading-[1.18] sm:text-[30px]">
            {t('dashboard:welcome', { greeting })}
          </h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ivory/60 sm:text-[14px]">
            {t('dashboard:welcomeBody')}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Button to="/recommend" variant="leaf" iconRight={ArrowRight}>
              {t('dashboard:startNew')}
            </Button>
            <Button to="/recommend" variant="light" icon={FlaskConical}>
              {t('dashboard:uploadReport')}
            </Button>
          </div>
        </div>

        <div className="shrink-0 rounded-2xl border border-ivory/12 bg-ivory/[0.04] px-4 py-3.5">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ivory/45">
            <CloudOff className="h-3.5 w-3.5" />
            {t('dashboard:dataStatus')}
          </p>
          <p className="mt-1.5 text-[12.5px] font-medium text-ivory/80">
            {savedReports > 0
              ? t('dashboard:reportsSaved', { count: savedReports })
              : t('dashboard:noReport')}
          </p>
          <p className="mt-0.5 text-[11px] text-ivory/40">
            {savedReports > 0
              ? t('dashboard:savedReportBody')
              : t('dashboard:noReportBody')}
          </p>
        </div>
      </div>
    </section>
  )
}

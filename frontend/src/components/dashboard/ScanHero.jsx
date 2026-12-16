import { Link } from 'react-router-dom'
import { ArrowRight, FileText, ScanLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** The dashboard card that opens the report upload and manual entry page. */
export default function ScanHero() {
  const { t } = useTranslation('dashboard')

  return (
    <section className="relative overflow-hidden rounded-3xl bg-forest-900 text-ivory shadow-lift">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-leaf-400/15 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-clay/15 blur-3xl" />
        <div className="grain absolute inset-0 opacity-[0.12]" />
      </div>

      <div className="relative flex flex-col gap-6 px-5 py-6 sm:px-7 sm:py-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-leaf-300">
            <ScanLine className="h-3.5 w-3.5" />
            {t('scan.badge')}
          </span>
          <h2 className="mt-3 font-display text-[22px] font-semibold leading-tight sm:text-[27px]">
            {t('scan.title')}
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ivory/60">
            {t('scan.body')}
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2 sm:max-w-[260px]">
          <Link
            to="/scan"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-leaf-400 px-5 text-[13.5px] font-semibold text-forest-950 transition hover:bg-leaf-300"
          >
            <FileText className="h-4 w-4" />
            {t('scan.open')}
            <ArrowRight className="ml-auto h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}

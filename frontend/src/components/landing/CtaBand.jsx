import { ArrowRight, FlaskConical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../ui/Button'
import Reveal from '../ui/Reveal'

export default function CtaBand() {
  const { t } = useTranslation(['landing', 'common'])

  return (
    <section className="bg-ivory pb-20 pt-4 sm:pb-28">
      <div className="shell">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-forest-900 px-6 py-12 text-center sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -left-10 top-0 h-64 w-64 rounded-full bg-leaf-400/10 blur-3xl" />
              <div className="absolute -right-10 bottom-0 h-64 w-64 rounded-full bg-clay/15 blur-3xl" />
              <div className="grain absolute inset-0 opacity-[0.18]" />
            </div>

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-ivory/15 bg-ivory/5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-leaf-300">
                <FlaskConical className="h-3.5 w-3.5" />
                {t('landing:cta.eyebrow')}
              </span>
              <h2 className="mt-5 text-balance text-[28px] font-semibold leading-[1.12] text-ivory sm:text-[40px]">
                {t('landing:cta.title1')}
                <br className="hidden sm:block" /> {t('landing:cta.title2')}
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-[14.5px] leading-relaxed text-ivory/60">
                {t('landing:cta.body')}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button to="/dashboard" variant="leaf" size="lg" iconRight={ArrowRight}>
                  {t('landing:cta.dashboard')}
                </Button>
                <Button to="/about" variant="light" size="lg">
                  {t('landing:cta.methodology')}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

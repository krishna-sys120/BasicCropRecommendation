import { ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Reveal from '../ui/Reveal'
import SectionHeading from '../ui/SectionHeading'
import { steps } from '../../lib/content'

export default function HowItWorks() {
  const { t } = useTranslation('landing')

  return (
    <section id="how-it-works" className="scroll-mt-24 border-t border-forest-900/10 bg-ivory py-20 sm:py-28">
      <div className="shell">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow={t('how.eyebrow')}
            title={t('how.title')}
            body={t('how.body')}
          />
          <Reveal delay={0.1}>
            <p className="max-w-[220px] text-[13px] leading-relaxed text-forest-900/50">
              {t('how.sideNote')}
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon
            return (
              <Reveal key={step.id} delay={index * 0.08}>
                <div className="group relative h-full overflow-hidden rounded-3xl border border-forest-900/10 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7">
                  <span className="absolute right-5 top-4 font-display text-[44px] font-semibold leading-none text-forest-900/[0.06]">
                    0{index + 1}
                  </span>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-900 text-leaf-300">
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <h3 className="mt-6 text-[17px] font-semibold text-forest-950">
                    {t(`how.${step.id}Title`)}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-forest-900/60">
                    {t(`how.${step.id}Body`)}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-semibold text-leaf-700 opacity-0 transition group-hover:opacity-100">
                    {t('how.stepLabel', { number: index + 1 })}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

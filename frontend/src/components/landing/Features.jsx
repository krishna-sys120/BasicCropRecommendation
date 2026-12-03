import { useTranslation } from 'react-i18next'
import Reveal from '../ui/Reveal'
import SectionHeading from '../ui/SectionHeading'
import { features } from '../../lib/content'

export default function Features() {
  const { t } = useTranslation('landing')

  return (
    <section className="border-t border-forest-900/10 bg-cream/50 py-20 sm:py-28">
      <div className="shell">
        <SectionHeading
          align="center"
          eyebrow={t('features.eyebrow')}
          title={t('features.title')}
          body={t('features.body')}
        />

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <Reveal key={feature.id} delay={(index % 3) * 0.07}>
                <article className="group h-full rounded-3xl border border-forest-900/10 bg-white p-6 transition duration-300 hover:border-leaf-400/50 hover:shadow-soft">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-leaf-100 text-leaf-700 transition group-hover:bg-forest-900 group-hover:text-leaf-300">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
                  </span>
                  <h3 className="mt-5 text-[15.5px] font-semibold text-forest-950">
                    {t(`features.items.${feature.id}.title`)}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-forest-900/60">
                    {t(`features.items.${feature.id}.body`)}
                  </p>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

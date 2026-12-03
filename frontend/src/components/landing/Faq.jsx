import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Accordion from '../ui/Accordion'
import Reveal from '../ui/Reveal'
import { faqs } from '../../lib/content'

export default function Faq() {
  const { t } = useTranslation('landing')
  const items = faqs.map((id) => ({ q: t(`faq.q${id}`), a: t(`faq.a${id}`) }))

  return (
    <section className="border-t border-forest-900/10 bg-ivory py-20 sm:py-28">
      <div className="shell grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
        <Reveal>
          <span className="eyebrow">{t('faq.eyebrow')}</span>
          <h2 className="mt-4 text-balance text-[30px] font-semibold leading-[1.12] text-forest-950 sm:text-[36px]">
            {t('faq.title')}
          </h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-forest-900/60">
            {t('faq.body')}
          </p>
          <Link
            to="/about"
            className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest-800 underline decoration-leaf-500/50 underline-offset-4 hover:text-leaf-700"
          >
            {t('faq.link')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Reveal>

        <Reveal delay={0.08}>
          <Accordion items={items} />
        </Reveal>
      </div>
    </section>
  )
}

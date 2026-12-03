import { useTranslation } from 'react-i18next'
import Hero from '../components/landing/Hero'
import HowItWorks from '../components/landing/HowItWorks'
import Features from '../components/landing/Features'
import DataEntry from '../components/landing/DataEntry'
import MarketPreview from '../components/landing/MarketPreview'
import Faq from '../components/landing/Faq'
import CtaBand from '../components/landing/CtaBand'
import Reveal from '../components/ui/Reveal'
import { stats } from '../lib/content'

function StatsStrip() {
  const { t } = useTranslation('landing')

  return (
    <section className="border-y border-forest-900/10 bg-white/50">
      <div className="shell grid grid-cols-2 divide-forest-900/10 sm:grid-cols-4 sm:divide-x">
        {stats.map((stat, index) => (
          <Reveal
            key={stat.key}
            delay={index * 0.06}
            className={
              index % 2 === 1
                ? 'border-l border-forest-900/10 py-6 pl-5 sm:border-l-0 sm:px-6 sm:py-8'
                : 'py-6 pr-4 sm:px-6 sm:py-8'
            }
          >
            <p className="font-display text-[26px] font-semibold text-forest-900 sm:text-[30px]">
              {stat.value}
            </p>
            <p className="mt-1 text-[11.5px] font-medium leading-snug text-forest-900/50">
              {t(`stats.${stat.key}`)}
            </p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export default function Landing() {
  return (
    <>
      <Hero />
      <StatsStrip />
      <HowItWorks />
      <Features />
      <DataEntry />
      <MarketPreview />
      <Faq />
      <CtaBand />
    </>
  )
}

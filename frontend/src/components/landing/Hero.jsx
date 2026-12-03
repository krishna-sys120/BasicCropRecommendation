import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  Sprout,
  ScanLine,
  MapPin,
  ShieldCheck,
  CalendarDays,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../ui/Button'
import ScoreRing from '../ui/ScoreRing'
import Badge from '../ui/Badge'
import { cropName } from '../../lib/localize'

const preview = [
  { name: 'Rice', score: 94, reason: 'reasonRice' },
  { name: 'Maize', score: 88, reason: 'reasonMaize' },
  { name: 'Groundnut', score: 82, reason: 'reasonGroundnut' },
]

const promises = ['noSignup', 'everyScore', 'builtForMobile']

const EASE = [0.22, 1, 0.36, 1]

export default function Hero() {
  const { t } = useTranslation(['landing', 'common'])

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 -top-24 h-[420px] w-[420px] rounded-full bg-leaf-200/45 blur-[100px]" />
        <div className="absolute -right-20 top-40 h-[380px] w-[380px] rounded-full bg-clay/15 blur-[110px]" />
        <div className="grain absolute inset-0 opacity-[0.35]" />
      </div>

      <div className="shell grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-24">
        <div className="min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-leaf-500" />
              {t('landing:hero.eyebrow')}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.06, ease: EASE }}
            className="mt-6 text-balance text-[34px] font-semibold leading-[1.06] tracking-[-0.03em] text-forest-950 sm:text-[48px] lg:text-[56px]"
          >
            {t('landing:hero.title1')}
            <br />
            <span className="text-forest-700">{t('landing:hero.title2')}</span>{' '}
            <span className="italic text-leaf-600">{t('landing:hero.title3')}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.14, ease: EASE }}
            className="mt-6 max-w-xl text-[15.5px] leading-relaxed text-forest-900/65 sm:text-[17px]"
          >
            {t('landing:hero.body')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: EASE }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button to="/dashboard" size="lg" iconRight={ArrowRight}>
              {t('common:actions.startRecommendation')}
            </Button>
            <Button as="a" href="#how-it-works" variant="outline" size="lg" icon={Sprout}>
              {t('common:actions.seeHowItWorks')}
            </Button>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.34 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] font-medium text-forest-900/55"
          >
            {promises.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-leaf-600" strokeWidth={3} />
                {t(`landing:hero.${item}`)}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
          className="relative mx-auto w-full max-w-[480px] min-w-0 lg:max-w-none"
        >
          <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-leaf-300/30 via-transparent to-clay/20 blur-2xl" />

          <div className="overflow-hidden rounded-[2rem] border border-forest-950/40 bg-forest-900 shadow-lift">
            <div className="flex items-center justify-between gap-3 border-b border-ivory/10 px-6 py-5">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-leaf-300/80">
                  {t('landing:hero.yourField')}
                </p>
                <p className="mt-1 flex items-center gap-1.5 truncate text-[13px] font-medium text-ivory/85">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-ivory/40" />
                  Nashik, Maharashtra
                </p>
              </div>
              <Badge tone="light" icon={CalendarDays}>
                {t('landing:hero.today')}
              </Badge>
            </div>

            <div className="px-6 pt-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[18px] font-medium text-ivory">
                  {t('landing:hero.topMatches')}
                </h2>
                <span className="shrink-0 text-[11px] font-medium text-ivory/40">
                  {t('landing:hero.ofCrops')}
                </span>
              </div>

              <div className="mt-4 divide-y divide-ivory/10">
                {preview.map((crop, index) => (
                  <motion.div
                    key={crop.name}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.5 + index * 0.12, ease: EASE }}
                    className="flex items-center gap-3 py-3.5 sm:gap-4"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ivory/15 text-[11px] font-semibold text-ivory/60">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-semibold text-ivory">
                        {cropName(crop.name, t)}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] text-ivory/45">
                        {t(`landing:hero.${crop.reason}`)}
                      </p>
                    </div>
                    <ScoreRing
                      value={crop.score}
                      size={44}
                      stroke={4}
                      tone="light"
                      showValue={false}
                    />
                    <span className="w-10 shrink-0 text-right font-display text-[14px] font-semibold text-leaf-300">
                      {crop.score}%
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-ivory/10 bg-ivory/[0.03] px-6 py-4">
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ivory/50">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-300/70" />
                {t('landing:hero.scoreNote')}
              </p>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-ivory/25">
                {t('landing:hero.illustrative')}
              </p>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.6 }}
            className="absolute -bottom-6 -left-3 hidden w-[208px] rounded-2xl border border-forest-900/10 bg-white p-3.5 shadow-lift sm:block"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                <ScanLine className="h-4 w-4" strokeWidth={2.2} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-forest-950">
                  {t('landing:hero.labReportRead')}
                </p>
                <p className="text-[10.5px] text-forest-900/50">
                  {t('landing:hero.valuesNeedCheck')}
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

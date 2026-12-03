import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  Database,
  ScaleIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Reveal from '../components/ui/Reveal'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { cropName } from '../lib/localize'

const weights = [
  { factor: 'rainfall', weight: '18%' },
  { factor: 'temperature', weight: '16%' },
  { factor: 'ph', weight: '15%' },
  { factor: 'nitrogen', weight: '13%' },
  { factor: 'phosphorus', weight: '11%' },
  { factor: 'potassium', weight: '10%' },
  { factor: 'humidity', weight: '9%' },
  { factor: 'soil_type', weight: '8%' },
]

const crops = [
  'Rice', 'Wheat', 'Maize', 'Ragi', 'Jowar', 'Bajra', 'Cotton', 'Sugarcane',
  'Groundnut', 'Soybean', 'Chickpea', 'Pigeon pea', 'Mustard', 'Potato', 'Tomato',
]

const steps = ['one', 'two', 'three', 'four']

export default function About() {
  const { t } = useTranslation(['about', 'common'])

  return (
    <div className="pb-8">
      <section className="relative overflow-hidden border-b border-forest-900/10">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-leaf-200/40 blur-[100px]" />
          <div className="grain absolute inset-0 opacity-30" />
        </div>
        <div className="shell py-16 sm:py-20">
          <Reveal>
            <Badge tone="leaf" icon={BookOpen}>
              {t('about:badge')}
            </Badge>
            <h1 className="mt-5 max-w-3xl text-balance text-[30px] font-semibold leading-[1.1] text-forest-950 sm:text-[48px]">
              {t('about:title')}
            </h1>
            <p className="mt-5 max-w-2xl text-[14.5px] leading-relaxed text-forest-900/65 sm:text-[15px]">
              {t('about:intro')}
            </p>
          </Reveal>
        </div>
      </section>

      <div className="shell grid gap-12 py-14 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16 sm:py-16">
        <div className="space-y-14">
          <Reveal>
            <section>
              <h2 className="text-[20px] font-semibold text-forest-950 sm:text-[22px]">
                {t('about:stepsTitle')}
              </h2>
              <ol className="mt-5 space-y-4">
                {steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex gap-3.5 rounded-2xl border border-forest-900/10 bg-white p-5 sm:gap-4"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest-900 font-display text-[13px] font-semibold text-leaf-300">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-forest-950">
                        {t(`about:steps.${step}.title`)}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-forest-900/60">
                        {t(`about:steps.${step}.body`)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>

          <Reveal>
            <section>
              <div className="flex items-center gap-2">
                <ScaleIcon className="h-5 w-5 shrink-0 text-leaf-700" />
                <h2 className="text-[20px] font-semibold text-forest-950 sm:text-[22px]">
                  {t('about:weightsTitle')}
                </h2>
              </div>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-forest-900/60">
                {t('about:weightsNote')}
              </p>
              <div className="mt-5 overflow-x-auto rounded-2xl border border-forest-900/10 bg-white">
                <table className="w-full min-w-[340px] text-left text-[13px]">
                  <thead className="bg-cream/50 text-[10.5px] uppercase tracking-[0.12em] text-forest-900/45">
                    <tr>
                      <th className="px-4 py-3 font-semibold sm:px-5">{t('about:tableFactor')}</th>
                      <th className="px-4 py-3 font-semibold sm:px-5">{t('about:tableWeight')}</th>
                      <th className="hidden px-5 py-3 font-semibold sm:table-cell">
                        {t('about:tableWhy')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-forest-900/[0.07]">
                    {weights.map((row) => (
                      <tr key={row.factor}>
                        <td className="px-4 py-3 font-medium text-forest-900 sm:px-5">
                          {t(`common:factors.${row.factor}`)}
                        </td>
                        <td className="px-4 py-3 font-display font-semibold text-forest-700 sm:px-5">
                          {row.weight}
                        </td>
                        <td className="hidden px-5 py-3 text-forest-900/55 sm:table-cell">
                          {t(`about:weightWhy.${row.factor}`)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section>
              <h2 className="text-[20px] font-semibold text-forest-950 sm:text-[22px]">
                {t('about:cropsTitle')}
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-forest-900/60">
                {t('about:cropsBody')}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {crops.map((crop) => (
                  <span
                    key={crop}
                    className="rounded-full border border-forest-900/10 bg-white px-3.5 py-1.5 text-[12px] font-medium text-forest-800"
                  >
                    {cropName(crop, t)}
                  </span>
                ))}
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section className="rounded-2xl border border-amber-600/20 bg-amber-50/60 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h2 className="text-[16px] font-semibold text-amber-950">
                    {t('about:notTitle')}
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-amber-950/75">
                    <li>{t('about:not1')}</li>
                    <li>{t('about:not2')}</li>
                    <li>{t('about:not3')}</li>
                    <li>{t('about:not4')}</li>
                  </ul>
                </div>
              </div>
            </section>
          </Reveal>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <div className="rounded-2xl border border-forest-900/10 bg-white p-5">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-leaf-700" />
                <p className="text-[13px] font-semibold text-forest-950">
                  {t('about:exampleTitle')}
                </p>
              </div>
              <div className="mt-3 space-y-2 text-[12px]">
                {[
                  ['exampleRain', '+18'],
                  ['exampleTemp', '+16'],
                  ['examplePh', '+9 / 15'],
                  ['exampleN', '+5 / 13'],
                ].map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 border-b border-dashed border-forest-900/10 pb-2 last:border-0"
                  >
                    <span className="min-w-0 text-forest-900/60">{t(`about:${key}`)}</span>
                    <span className="shrink-0 font-display font-semibold text-forest-800">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 rounded-lg bg-leaf-50 px-3 py-2 text-[11px] leading-relaxed text-leaf-800">
                {t('about:exampleNote')}
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="rounded-2xl border border-forest-900/10 bg-white p-5">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-leaf-700" />
                <p className="text-[13px] font-semibold text-forest-950">
                  {t('about:sourcesTitle')}
                </p>
              </div>
              <ul className="mt-3 space-y-2 text-[12px]">
                {[
                  ['sourceSoil', 'https://soilhealth.dac.gov.in'],
                  ['sourceAgmarknet', 'https://agmarknet.gov.in'],
                  ['sourceIcar', 'https://icar.org.in'],
                ].map(([key, href]) => (
                  <li key={key}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-forest-800 underline decoration-leaf-500/40 underline-offset-4 hover:text-leaf-700"
                    >
                      {t(`about:${key}`)}
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-2xl bg-forest-900 p-5 text-ivory">
              <p className="text-[13px] font-semibold">{t('about:readyTitle')}</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ivory/55">
                {t('about:readyBody')}
              </p>
              <Button to="/dashboard" variant="leaf" size="sm" className="mt-4 w-full">
                {t('common:actions.goToDashboard')}
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-forest-900/45">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
              {t('about:footnote')}
            </div>
          </Reveal>
        </aside>
      </div>

      <div className="shell">
        <p className="border-t border-forest-900/10 pt-6 text-[11.5px] text-forest-900/45">
          <Link to="/" className="font-medium text-forest-800 hover:underline">
            ← {t('about:backHome')}
          </Link>
          {'  ·  '}
          {t('common:footer.note')}
        </p>
      </div>
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { CalendarRange, Droplets, FlaskConical, Sprout, Waves } from 'lucide-react'
import { formatMonthList, formatNumber } from '../../lib/format'
import { factorRangeText } from '../../lib/localize'

const STAGE_KEYS = [
  'tillering',
  'panicleInitiation',
  'flowering',
  'grainFilling',
  'crownRootInitiation',
  'kneeHigh',
  'tasselling',
  'silking',
  'bootLeaf',
  'squareFormation',
  'bollDevelopment',
  'grandGrowth',
  'maturity',
  'pegging',
  'podFormation',
  'podFilling',
  'seedFilling',
  'branching',
  'rosette',
  'siliquaFormation',
  'tuberInitiation',
  'tuberBulking',
  'fruitSet',
  'fruitDevelopment',
]

const NUTRIENTS = [
  { key: 'nitrogen', status: 'nitrogen_status' },
  { key: 'phosphorus', status: 'phosphorus_status' },
  { key: 'potassium', status: 'potassium_status' },
]

export default function GuidanceSection({ crop }) {
  const { t } = useTranslation(['guidance', 'common'])
  const guidance = crop.guidance
  if (!guidance) return null

  const factors = new Map(crop.factors.map((factor) => [factor.factor, factor]))
  const rangeFor = (key) => {
    const factor = factors.get(key)
    return factor ? factorRangeText(factor, t) : ''
  }

  const stages = (guidance.critical_stages || [])
    .map((stage) =>
      STAGE_KEYS.includes(stage) ? t(`guidance:stages.${stage}`) : stage,
    )
    .join(', ')

  return (
    <div className="mt-5 rounded-2xl border border-forest-900/10 bg-cream/25 p-4 sm:p-5">
      <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-forest-900/40">
        <Sprout className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
        {t('guidance:title')}
      </h4>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-white px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-forest-900/40">
            <CalendarRange className="h-3 w-3" />
            {t('guidance:sowingWindow')}
          </p>
          <p className="mt-1 text-[12.5px] font-semibold text-forest-950">
            {formatMonthList(guidance.sow_months)}
          </p>
          <p className="mt-1.5 text-[10.5px] text-forest-900/45">
            {t('guidance:harvestWindow')}: {formatMonthList(guidance.harvest_months)}
          </p>
        </div>

        <div className="rounded-xl bg-white px-3.5 py-3">
          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-forest-900/40">
            {t('guidance:seedRate')}
          </p>
          <p className="mt-1 text-[12.5px] font-semibold text-forest-950">
            {guidance.seed_rate
              ? t('guidance:seedRateValue', {
                  value: formatNumber(guidance.seed_rate.value),
                  unit: guidance.seed_rate.unit,
                })
              : '—'}
          </p>
          <p className="mt-1.5 text-[10.5px] text-forest-900/45">
            {t('guidance:spacing')}:{' '}
            {guidance.spacing
              ? t('guidance:spacingValue', {
                  row: guidance.spacing.row_cm,
                  plant: guidance.spacing.plant_cm,
                })
              : '—'}
          </p>
        </div>

        <div className="rounded-xl bg-white px-3.5 py-3 sm:col-span-2">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-forest-900/40">
            <Droplets className="h-3 w-3" />
            {t('guidance:irrigation')}
          </p>
          <p className="mt-1 text-[12.5px] text-forest-900/70">
            {t('guidance:irrigationValue', { days: guidance.irrigation_interval_days })}
          </p>
          {stages && (
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-forest-900/45">
              {t('guidance:criticalStages')}: {stages}
            </p>
          )}
          <p className="mt-2 text-[11px] leading-relaxed text-forest-900/60">
            {t(`guidance:water.${guidance.water_status}`, {
              range: rangeFor('rainfall'),
            })}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-white px-3.5 py-3">
        <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-forest-900/40">
          <FlaskConical className="h-3 w-3" />
          {t('guidance:nutrients')}
        </p>
        <ul className="mt-2 space-y-1.5">
          {NUTRIENTS.map(({ key, status }) => (
            <li key={key} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-forest-900/65">
              <span
                className={
                  guidance[status] === 'ok'
                    ? 'mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf-500'
                    : guidance[status] === 'low'
                      ? 'mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500'
                      : 'mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500'
                }
              />
              {t(`guidance:nutrient.${guidance[status]}`, {
                nutrient: t(`common:factors.${key}`),
                range: rangeFor(key),
              })}
            </li>
          ))}
        </ul>

        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-forest-900/60">
          <Waves className="mt-0.5 h-3 w-3 shrink-0 text-forest-900/40" />
          {t(`guidance:ph.${guidance.ph_status}`, { range: rangeFor('ph') })}
        </p>
      </div>

      <p className="mt-2.5 text-[10px] leading-relaxed text-forest-900/40">
        {t('guidance:indicative')}
      </p>
    </div>
  )
}

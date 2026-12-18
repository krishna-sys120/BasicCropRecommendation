import { FlaskConical, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NumberField, ReportSourceNote, SelectField } from './fields'
import { NUMBER_FIELDS, soilTypes } from '../../lib/soilForm'
import { SOIL_KEYS, soilName } from '../../lib/localize'

const CONDITION_FALLBACK = [
  { value: 'Well drained', key: 'wellDrained' },
  { value: 'Moderately drained', key: 'moderatelyDrained' },
  { value: 'Poorly drained', key: 'poorlyDrained' },
  { value: 'Waterlogged', key: 'waterlogged' },
  { value: 'Dry', key: 'dry' },
]

const REQUIRED_FIELDS = ['soil_type', 'nitrogen', 'phosphorus', 'potassium', 'ph']

export default function SoilStep({ form, errors, onChange, fromReport = null }) {
  const { t } = useTranslation(['wizard', 'common'])

  const fieldLabel = (key) =>
    key === 'soil_type'
      ? t('soil.typeLabel')
      : key === 'soil_condition'
        ? t('soil.conditionLabel')
        : t(`fields.${key}.label`)
  const isFilled = (key) => String(form[key] ?? '').trim() !== ''
  const reportFields = fromReport
    ? [...REQUIRED_FIELDS, 'soil_condition'].filter(
        (key) => fromReport.has(key) && isFilled(key),
      )
    : []
  const missingFields = REQUIRED_FIELDS.filter((key) => !isFilled(key))

  const soilOptions = soilTypes.map((value) => ({ value, label: soilName(value, t) }))
  const conditionOptions = CONDITION_FALLBACK.map(({ value, key }) => ({
    value,
    label: t(`wizard:conditions.${key}`),
  }))

  const soilHint = SOIL_KEYS[form.soil_type]
    ? t(`soil.hints.${SOIL_KEYS[form.soil_type]}`)
    : t('soil.typeHint')

  return (
    <div className="space-y-6">
      <header>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-100 text-leaf-700">
          <FlaskConical className="h-5 w-5" strokeWidth={2} />
        </span>
        <h2 className="mt-4 text-[20px] font-semibold text-forest-950 sm:text-[22px]">
          {t('soil.title')}
        </h2>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-forest-900/60 sm:text-[13.5px]">
          {t('soil.body')}
        </p>
      </header>

      {fromReport && (
        <ReportSourceNote
          fromReport={reportFields.map(fieldLabel)}
          stillToEnter={missingFields.map(fieldLabel)}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="soil_type"
          label={t('soil.typeLabel')}
          placeholder={t('soil.typePlaceholder')}
          value={form.soil_type}
          options={soilOptions}
          error={errors.soil_type}
          hint={soilHint}
          fromReport={fromReport?.has('soil_type') && isFilled('soil_type')}
          onChange={onChange}
        />
        <SelectField
          id="soil_condition"
          label={t('soil.conditionLabel')}
          placeholder={t('soil.conditionPlaceholder')}
          value={form.soil_condition}
          options={conditionOptions}
          hint={t('soil.conditionHint')}
          required={false}
          fromReport={fromReport?.has('soil_condition') && isFilled('soil_condition')}
          onChange={onChange}
        />
      </div>

      <div className="rounded-2xl border border-forest-900/10 bg-cream/30 p-4 sm:p-5">
        <div className="mb-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-forest-900/55">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" />
          {t('soil.nutrientNote')}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {['nitrogen', 'phosphorus', 'potassium', 'ph'].map((key) => (
            <NumberField
              key={key}
              id={key}
              spec={NUMBER_FIELDS[key]}
              value={form[key]}
              error={errors[key]}
              fromReport={fromReport?.has(key) && isFilled(key)}
              onChange={onChange}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

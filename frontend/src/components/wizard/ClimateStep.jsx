import { CloudSun, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NumberField, ReportSourceNote, TextField } from './fields'
import { NUMBER_FIELDS } from '../../lib/soilForm'

const REQUIRED_FIELDS = ['temperature', 'humidity', 'rainfall']
const REPORT_FIELDS = ['temperature', 'humidity', 'rainfall', 'district', 'state']

export default function ClimateStep({ form, errors, onChange, fromReport = null }) {
  const { t } = useTranslation('wizard')

  const fieldLabel = (key) =>
    key === 'district'
      ? t('climate.districtLabel')
      : key === 'state'
        ? t('climate.stateLabel')
        : t(`fields.${key}.label`)
  const isFilled = (key) => String(form[key] ?? '').trim() !== ''
  const reportFields = fromReport
    ? REPORT_FIELDS.filter((key) => fromReport.has(key) && isFilled(key))
    : []
  const missingFields = REQUIRED_FIELDS.filter((key) => !isFilled(key))

  return (
    <div className="space-y-6">
      <header>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-cream text-bark/70 ring-1 ring-inset ring-forest-900/[0.06]">
          <CloudSun className="h-5 w-5" strokeWidth={2} />
        </span>
        <h2 className="mt-4 text-[20px] font-semibold text-forest-950 sm:text-[22px]">
          {t('climate.title')}
        </h2>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-forest-900/60 sm:text-[13.5px]">
          {t('climate.body')}
        </p>
      </header>

      {fromReport && (
        <ReportSourceNote
          fromReport={reportFields.map(fieldLabel)}
          stillToEnter={missingFields.map(fieldLabel)}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {['temperature', 'humidity', 'rainfall'].map((key) => (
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

      <div className="rounded-2xl border border-forest-900/10 bg-cream/30 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-leaf-700" />
          <p className="text-[12px] font-semibold text-forest-900">
            {t('climate.locationTitle')}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="district"
            label={t('climate.districtLabel')}
            placeholder={t('climate.districtPlaceholder')}
            value={form.district}
            error={errors.district}
            hint={t('climate.districtHint')}
            fromReport={fromReport?.has('district') && isFilled('district')}
            onChange={onChange}
          />
          <TextField
            id="state"
            label={t('climate.stateLabel')}
            placeholder={t('climate.statePlaceholder')}
            value={form.state}
            error={errors.state}
            hint={t('climate.stateHint')}
            fromReport={fromReport?.has('state') && isFilled('state')}
            onChange={onChange}
          />
        </div>
      </div>
    </div>
  )
}

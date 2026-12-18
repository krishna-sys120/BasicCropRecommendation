import { AlertTriangle, ClipboardCheck, Info, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NUMBER_FIELDS } from '../../lib/soilForm'
import { conditionName, soilName } from '../../lib/localize'
import { ReportBadge } from './fields'

function Row({ label, value, fromReport = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-dashed border-forest-900/10 py-2 last:border-0">
      <dt className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-forest-900/55">
        {label}
        {fromReport && <ReportBadge />}
      </dt>
      <dd className="text-right text-[13px] font-medium text-forest-900">{value}</dd>
    </div>
  )
}

function Section({ title, editLabel, onEdit, children }) {
  return (
    <section className="rounded-2xl border border-forest-900/10 bg-white p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-forest-950">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-leaf-700 transition hover:bg-leaf-50"
        >
          <Pencil className="h-3 w-3" />
          {editLabel}
        </button>
      </div>
      <dl>{children}</dl>
    </section>
  )
}

export default function ReviewStep({ form, onEdit, fromReport = null }) {
  const { t } = useTranslation(['wizard', 'common'])

  const missing = []
  if (!form.soil_condition) missing.push(t('soil.conditionLabel'))
  if (!form.district) missing.push(t('climate.districtLabel'))
  const isFromReport = (key) =>
    Boolean(fromReport?.has(key) && String(form[key] ?? '').trim())

  return (
    <div className="space-y-6">
      <header>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-900 text-leaf-300">
          <ClipboardCheck className="h-5 w-5" strokeWidth={2} />
        </span>
        <h2 className="mt-4 text-[20px] font-semibold text-forest-950 sm:text-[22px]">
          {t('review.title')}
        </h2>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-forest-900/60 sm:text-[13.5px]">
          {t('review.body')}
        </p>
      </header>

      {fromReport && fromReport.size > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-leaf-600/20 bg-leaf-50/60 px-4 py-3 text-[12px] leading-relaxed text-forest-900/75">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-700" />
          {t('review.sourceNote')}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Section
          title={t('review.soilReport')}
          editLabel={t('common:actions.edit')}
          onEdit={() => onEdit(0)}
        >
          <Row
            label={t('soil.typeLabel')}
            value={form.soil_type ? soilName(form.soil_type, t) : '—'}
            fromReport={isFromReport('soil_type')}
          />
          <Row
            label={t('soil.conditionLabel')}
            value={form.soil_condition ? conditionName(form.soil_condition, t) : t('common:notGiven')}
            fromReport={isFromReport('soil_condition')}
          />
          {['nitrogen', 'phosphorus', 'potassium', 'ph'].map((key) => (
            <Row
              key={key}
              label={t(`fields.${key}.label`)}
              fromReport={isFromReport(key)}
              value={
                <>
                  {form[key]}{' '}
                  <span className="text-[11px] text-forest-900/40">
                    {NUMBER_FIELDS[key].unit === 'pH' ? '' : NUMBER_FIELDS[key].unit}
                  </span>
                </>
              }
            />
          ))}
        </Section>

        <Section
          title={t('review.climate')}
          editLabel={t('common:actions.edit')}
          onEdit={() => onEdit(1)}
        >
          {['temperature', 'humidity', 'rainfall'].map((key) => (
            <Row
              key={key}
              label={t(`fields.${key}.label`)}
              fromReport={isFromReport(key)}
              value={
                <>
                  {form[key]}{' '}
                  <span className="text-[11px] text-forest-900/40">
                    {NUMBER_FIELDS[key].unit}
                  </span>
                </>
              }
            />
          ))}
          <Row
            label={t('climate.districtLabel')}
            value={form.district || t('common:notGiven')}
            fromReport={isFromReport('district')}
          />
          <Row
            label={t('climate.stateLabel')}
            value={form.state || t('common:notGiven')}
            fromReport={isFromReport('state')}
          />
        </Section>
      </div>

      {missing.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-600/20 bg-amber-50/60 px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="text-[12px] leading-relaxed text-amber-950/80">
            {t('review.optionalWarning', { fields: missing.join(', ') })}
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-forest-900/10 bg-cream/30 px-4 py-3">
        <p className="text-[11.5px] leading-relaxed text-forest-900/55">
          {t('review.savedNote')}
        </p>
      </div>
    </div>
  )
}

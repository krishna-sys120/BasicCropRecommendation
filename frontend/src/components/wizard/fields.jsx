import { AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'

export function ReportBadge({ className = '' }) {
  const { t } = useTranslation('wizard')
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full bg-leaf-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-leaf-700',
        className,
      )}
    >
      {t('fromReport')}
    </span>
  )
}

function FieldShell({ id, label, unit, hint, error, children, required = true, aside, fromReport = false }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="field-label mb-0">
          {label}
          {required && <span className="text-clay"> *</span>}
          {fromReport && <ReportBadge className="ml-1.5 align-middle" />}
        </label>
        {aside && (
          <span className="shrink-0 text-[10.5px] font-medium text-forest-900/40">
            {aside}
          </span>
        )}
      </div>
      <div className="relative">
        {children}
        {unit && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-forest-900/40">
            {unit}
          </span>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] font-medium text-red-600">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        hint && (
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-forest-900/45">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

const inputClasses = (error, extra) =>
  cn(
    'field-input',
    extra,
    error &&
      'border-red-400 focus:border-red-500 focus:ring-red-500/20',
  )

export function NumberField({ id, spec, value, error, onChange, fromReport = false }) {
  const { t } = useTranslation('wizard')

  return (
    <FieldShell
      id={id}
      label={t(`fields.${id}.label`)}
      unit={spec.unit}
      hint={t(`fields.${id}.hint`)}
      error={error}
      fromReport={fromReport}
      aside={`${spec.min}–${spec.max} ${spec.unit === 'pH' ? '' : spec.unit}`.trim()}
    >
      <input
        id={id}
        name={id}
        type="number"
        inputMode="decimal"
        min={spec.min}
        max={spec.max}
        step={spec.step}
        placeholder={t(`fields.${id}.placeholder`)}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClasses(error, 'pr-16')}
      />
    </FieldShell>
  )
}

export function SelectField({
  id,
  label,
  value,
  options,
  error,
  onChange,
  hint,
  placeholder,
  required = true,
  fromReport = false,
}) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={required} fromReport={fromReport}>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        aria-invalid={Boolean(error)}
        className={inputClasses(error, value ? '' : 'text-forest-900/45')}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

export function ReportSourceNote({ fromReport, stillToEnter }) {
  const { t } = useTranslation('wizard')

  return (
    <div className="rounded-2xl border border-leaf-600/20 bg-leaf-50/60 px-4 py-3 text-[12px] leading-relaxed text-forest-900/75">
      {fromReport.length > 0 && (
        <p>
          <span className="font-semibold text-leaf-800">{t('source.fromReportLabel')}:</span>{' '}
          {fromReport.join(', ')}
        </p>
      )}
      {stillToEnter.length > 0 ? (
        <p className={fromReport.length > 0 ? 'mt-1' : undefined}>
          <span className="font-semibold text-amber-800">{t('source.stillToEnterLabel')}:</span>{' '}
          {stillToEnter.join(', ')}
        </p>
      ) : (
        <p className={fromReport.length > 0 ? 'mt-1' : undefined}>{t('source.allRequired')}</p>
      )}
    </div>
  )
}

export function TextField({
  id,
  label,
  value,
  error,
  onChange,
  hint,
  placeholder,
  required = false,
  fromReport = false,
}) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={required} fromReport={fromReport}>
      <input
        id={id}
        name={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(id, event.target.value)}
        aria-invalid={Boolean(error)}
        className={inputClasses(error)}
      />
    </FieldShell>
  )
}

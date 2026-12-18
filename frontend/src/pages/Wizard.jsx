import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import StepProgress from '../components/wizard/StepProgress'
import SoilStep from '../components/wizard/SoilStep'
import ClimateStep from '../components/wizard/ClimateStep'
import ReviewStep from '../components/wizard/ReviewStep'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { api } from '../lib/api'
import { saveLocation } from '../lib/location'
import {
  buildPayload,
  CLIMATE_STEP_FIELDS,
  emptySoilForm,
  hasErrors,
  NUMBER_FIELDS,
  SOIL_STEP_FIELDS,
  validateFields,
} from '../lib/soilForm'

const EASE = [0.22, 1, 0.36, 1]
const STEP_FIELDS = [SOIL_STEP_FIELDS, CLIMATE_STEP_FIELDS, []]

export default function Wizard() {
  const { t } = useTranslation(['wizard', 'common'])
  const navigate = useNavigate()
  const location = useLocation()
  const [prefill] = useState(() => {
    const data = location.state?.extracted
    if (!data || typeof data !== 'object') return null
    const values = {}
    for (const key of Object.keys(NUMBER_FIELDS)) {
      const raw = data[key]
      if (raw === null || raw === undefined || raw === '') continue
      const number = Number(raw)
      if (!Number.isFinite(number)) continue
      values[key] = String(number)
    }
    const text = {}
    for (const key of ['district', 'state', 'soil_type', 'soil_condition']) {
      const raw = location.state?.[key]
      if (typeof raw === 'string' && raw.trim()) text[key] = raw.trim()
    }
    const count = Object.keys(values).length + Object.keys(text).length
    if (count === 0) return null
    const converted = Array.isArray(location.state?.converted) ? location.state.converted : []
    return { values, text, count, converted }
  })
  const fromReport = useMemo(
    () =>
      prefill
        ? new Set([...Object.keys(prefill.values), ...Object.keys(prefill.text)])
        : null,
    [prefill],
  )
  const [form, setForm] = useState(() => ({
    ...emptySoilForm,
    ...(prefill?.values || {}),
    ...(prefill?.text || {}),
  }))
  const [errors, setErrors] = useState({})
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const totalValues = SOIL_STEP_FIELDS.length + CLIMATE_STEP_FIELDS.length
  const filledCount = useMemo(
    () => SOIL_STEP_FIELDS.concat(CLIMATE_STEP_FIELDS).filter((key) => form[key]).length,
    [form],
  )

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setSubmitError(null)
  }

  const goToStep = (next) => {
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const next = () => {
    const stepErrors = validateFields(form, STEP_FIELDS[step], t)
    if (hasErrors(stepErrors)) {
      setErrors(stepErrors)
      return
    }
    goToStep(Math.min(step + 1, 2))
  }

  const submit = async (event) => {
    event.preventDefault()

    const allErrors = validateFields(
      form,
      [...SOIL_STEP_FIELDS, ...CLIMATE_STEP_FIELDS],
      t,
    )
    if (hasErrors(allErrors)) {
      setErrors(allErrors)
      const soilInvalid = SOIL_STEP_FIELDS.some((key) => allErrors[key])
      goToStep(soilInvalid ? 0 : 1)
      return
    }

    setSubmitting(true)
    setSubmitError(null)
    try {
      const result = await api.createRecommendation(buildPayload(form))
      saveLocation({ district: form.district, state: form.state })
      navigate(`/recommendations/${result.id}`, { state: { saved: true } })
    } catch (error) {
      setSubmitError(error)
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Badge tone="leaf" icon={Sparkles}>
            {t('wizard:badge')}
          </Badge>
          <h1 className="mt-3 text-[24px] font-semibold leading-tight text-forest-950 sm:text-[30px]">
            {t('wizard:title')}
          </h1>
          <p className="mt-1.5 text-[13px] text-forest-900/55">{t('wizard:subtitle')}</p>
        </div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest-900/55 transition hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('wizard:dashboard')}
        </Link>
      </div>

      {prefill && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-leaf-600/20 bg-leaf-50 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf-700" />
          <div className="text-[12.5px] leading-relaxed text-forest-900/80">
            <p>{t('wizard:prefilled', { count: prefill.count })}</p>
            {prefill.converted.length > 0 && (
              <p className="mt-1">{t('wizard:convertedUnits')}</p>
            )}
          </div>
        </div>
      )}

      <StepProgress current={step} onGoTo={goToStep} />

      <form
        onSubmit={submit}
        className="rounded-3xl border border-forest-900/10 bg-white p-5 shadow-soft sm:p-7"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            {step === 0 && (
              <SoilStep
                form={form}
                errors={errors}
                onChange={updateField}
                fromReport={fromReport}
              />
            )}
            {step === 1 && (
              <ClimateStep
                form={form}
                errors={errors}
                onChange={updateField}
                fromReport={fromReport}
              />
            )}
            {step === 2 && (
              <ReviewStep form={form} onEdit={goToStep} fromReport={fromReport} />
            )}
          </motion.div>
        </AnimatePresence>

        {submitError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
          >
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="text-[12.5px] font-semibold text-red-900">
                {t('wizard:errorTitle')}
              </p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-red-800/80">
                {submitError.message}
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-forest-900/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-[11px] text-forest-900/40">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-leaf-600" />
            {step === 2
              ? t('wizard:savedAutomatically')
              : t('wizard:valuesEntered', { filled: filledCount, total: totalValues })}
          </p>

          <div className="flex items-center gap-2.5">
            {step > 0 && (
              <Button variant="outline" onClick={() => goToStep(step - 1)} icon={ArrowLeft}>
                {t('common:actions.back')}
              </Button>
            )}
            {step < 2 ? (
              <Button onClick={next} iconRight={ArrowRight} className="flex-1 sm:flex-none">
                {t('common:actions.continue')}
              </Button>
            ) : (
              <Button type="submit" disabled={submitting} className="flex-1 sm:flex-none">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('common:actions.scoring')}
                  </>
                ) : (
                  <>
                    {t('common:actions.getRecommendation')}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </form>

      <p className="px-1 text-center text-[11px] leading-relaxed text-forest-900/40">
        {t('wizard:footerNote')}
      </p>
    </div>
  )
}

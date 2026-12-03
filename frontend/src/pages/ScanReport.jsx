import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Info,
  Loader2,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import CameraCapture from '../components/scan/CameraCapture'
import { api } from '../lib/api'
import { soilTypes } from '../lib/content'
import { soilName } from '../lib/localize'
import { imageFileToPage, pdfToImages, recognisePages } from '../lib/ocr'
import { NUMBER_FIELDS } from '../lib/soilForm'

const REVIEW_FIELDS = ['nitrogen', 'phosphorus', 'potassium', 'ph', 'ec', 'organic_carbon']
const REQUIRED_FIELDS = ['nitrogen', 'phosphorus', 'potassium', 'ph']

const FIELD_LABEL_KEY = {
  nitrogen: 'wizard:fields.nitrogen.label',
  phosphorus: 'wizard:fields.phosphorus.label',
  potassium: 'wizard:fields.potassium.label',
  ph: 'wizard:fields.ph.label',
  ec: 'scan:ec',
  organic_carbon: 'scan:organicCarbon',
}

const FIELD_UNIT = {
  nitrogen: 'kg/ha',
  phosphorus: 'kg/ha',
  potassium: 'kg/ha',
  ph: 'pH',
  ec: 'dS/m',
  organic_carbon: '%',
}

const FIELD_LIMITS = {
  ec: { min: 0, max: 25, step: '0.01' },
  organic_carbon: { min: 0, max: 15, step: '0.01' },
}

function FieldRow({ field, extracted, value, onChange, invalid, t }) {
  const spec = NUMBER_FIELDS[field] || FIELD_LIMITS[field]
  const missing = !extracted?.detected

  return (
    <div
      className={`rounded-xl border px-3.5 py-3 ${
        extracted?.suspicious
          ? 'border-amber-400/60 bg-amber-50/40'
          : 'border-forest-900/10 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <label
          htmlFor={`ocr-${field}`}
          className="text-[12px] font-semibold leading-snug text-forest-900"
        >
          {t(FIELD_LABEL_KEY[field])}
        </label>
        <span className="shrink-0 text-[10.5px] font-medium text-forest-900/40">
          {FIELD_UNIT[field]}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <input
          id={`ocr-${field}`}
          type="number"
          inputMode="decimal"
          step={spec?.step || 'any'}
          min={spec?.min}
          max={spec?.max}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={missing ? t('scan:notDetected') : ''}
          className={`h-11 w-full rounded-lg border px-3 text-[14px] font-medium text-forest-950 outline-none transition focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200 ${
            invalid ? 'border-red-400' : 'border-forest-900/15'
          }`}
        />
      </div>

      {missing ? (
        <p className="mt-1.5 text-[10.5px] text-forest-900/45">{t('scan:notDetected')}</p>
      ) : (
        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-forest-900/45">
          <span
            className={
              extracted.confidence === 'high'
                ? 'text-leaf-700'
                : extracted.confidence === 'medium'
                  ? 'text-forest-900/60'
                  : 'text-amber-700'
            }
          >
            {t(`scan:confidence.${extracted.confidence}`)}
          </span>
          {extracted.converted && extracted.original_unit && (
            <span className="rounded bg-cream px-1.5 py-0.5">
              {t('scan:converted', {
                value: extracted.raw_value,
                unit: extracted.original_unit,
              })}
            </span>
          )}
        </p>
      )}

      {extracted?.suspicious && (
        <p className="mt-1.5 flex items-start gap-1 text-[10.5px] leading-relaxed text-amber-800">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
          {t('scan:suspiciousHint')}
        </p>
      )}

      {extracted?.note &&
        extracted.note
          .split(',')
          .filter(Boolean)
          .map((note) => (
            <p key={note} className="mt-1 text-[10px] leading-relaxed text-forest-900/40">
              {t(`scan:notes.${note}`, { defaultValue: '' })}
            </p>
          ))}

      {extracted?.line && (
        <p className="mt-1.5 truncate text-[10px] italic text-forest-900/35">
          {t('scan:detectedFrom', { line: extracted.line })}
        </p>
      )}
    </div>
  )
}

export default function ScanReport() {
  const { t } = useTranslation(['scan', 'common', 'wizard'])
  const navigate = useNavigate()
  const imageInput = useRef(null)
  const pdfInput = useRef(null)

  const [pages, setPages] = useState([])
  const [cameraOpen, setCameraOpen] = useState(false)
  const [phase, setPhase] = useState('capture')
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [result, setResult] = useState(null)
  const [values, setValues] = useState({})
  const [soilType, setSoilType] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [showErrors, setShowErrors] = useState(false)

  const detectedCount = useMemo(
    () => Object.values(result?.fields || {}).filter((field) => field.detected).length,
    [result],
  )

  const invalidFields = useMemo(() => {
    const invalid = {}
    for (const field of REQUIRED_FIELDS) {
      const raw = (values[field] ?? '').trim()
      const spec = NUMBER_FIELDS[field]
      if (!raw) {
        invalid[field] = true
        continue
      }
      const number = Number(raw)
      if (Number.isNaN(number) || number < spec.min || number > spec.max) {
        invalid[field] = true
      }
    }
    if (!soilType) invalid.soil_type = true
    return invalid
  }, [values, soilType])

  // Keep the camera open after a shot so several pages can be captured in one
  // session; the farmer dismisses it with the close/done control.
  const addPage = (page) => {
    setPages((current) => [...current, page])
  }

  const handleImages = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    setError(null)
    try {
      const added = []
      for (const file of files.slice(0, 8)) {
        added.push(await imageFileToPage(file))
      }
      setPages((current) => [...current, ...added])
    } catch {
      setError(t('scan:fileError'))
    }
  }

  const handlePdf = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    setNotice(null)
    try {
      const { images, truncated } = await pdfToImages(file)
      if (!images.length) {
        setError(t('scan:fileError'))
        return
      }
      setPages((current) => [...current, ...images])
      if (truncated) setNotice(t('scan:pdfTruncated', { count: images.length }))
    } catch {
      setError(t('scan:fileError'))
    }
  }

  const removePage = (id) =>
    setPages((current) => current.filter((page) => page.id !== id))

  const extract = async () => {
    if (!pages.length) return
    setPhase('working')
    setError(null)
    setProgress({ stage: 'loading', progress: 0 })

    try {
      const { text, pageCount } = await recognisePages(pages, setProgress)
      const parsed = await api.parseOcr(text, { pages: pageCount })
      const initial = {}
      for (const field of REVIEW_FIELDS) {
        const extracted = parsed.fields[field]
        initial[field] = extracted?.detected ? String(extracted.value) : ''
      }
      setResult(parsed)
      setValues(initial)
      setSoilType(parsed.soil_type?.value || '')
      setConfirmed(false)
      setShowErrors(false)
      setPhase('review')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (caught) {
      setError(caught?.message === 'imageLoadFailed' ? t('scan:fileError') : t('scan:extractError'))
      setPhase('capture')
    }
  }

  const useValues = () => {
    setShowErrors(true)
    if (Object.keys(invalidFields).length > 0 || !confirmed) return

    const prefill = {
      soil_type: soilType,
      nitrogen: values.nitrogen,
      phosphorus: values.phosphorus,
      potassium: values.potassium,
      ph: values.ph,
      ec: values.ec || '',
      organic_carbon: values.organic_carbon || '',
      source: 'ocr',
    }
    navigate('/recommend', { state: { prefill, fromScan: true } })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Badge tone="leaf" icon={ScanLine}>
            {t('scan:badge')}
          </Badge>
          <h1 className="mt-3 text-[24px] font-semibold leading-tight text-forest-950 sm:text-[30px]">
            {t('scan:title')}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-forest-900/55">
            {t('scan:subtitle')}
          </p>
        </div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest-900/55 transition hover:text-forest-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('common:nav.dashboard')}
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {['capture', 'extract', 'review'].map((step, index) => {
          const active =
            (step === 'capture' && phase === 'capture') ||
            (step === 'extract' && phase === 'working') ||
            (step === 'review' && phase === 'review')
          const done =
            (step === 'capture' && phase !== 'capture') ||
            (step === 'extract' && phase === 'review')
          return (
            <div
              key={step}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-[12px] font-semibold ${
                active
                  ? 'border-leaf-400/60 bg-leaf-50 text-leaf-900'
                  : done
                    ? 'border-forest-900/10 bg-white text-forest-900/70'
                    : 'border-forest-900/10 bg-white/60 text-forest-900/40'
              }`}
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-[11px] ${
                  done ? 'bg-leaf-500 text-white' : active ? 'bg-leaf-400 text-forest-950' : 'bg-forest-900/[0.06]'
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : index + 1}
              </span>
              {t(`scan:steps.${step}`)}
            </div>
          )
        })}
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="text-[12.5px] leading-relaxed text-red-900">{error}</p>
        </div>
      )}
      {notice && (
        <p className="rounded-xl border border-forest-900/10 bg-cream/50 px-4 py-2.5 text-[12px] text-forest-900/65">
          {notice}
        </p>
      )}

      {phase === 'capture' && (
        <>
          <section className="overflow-hidden rounded-3xl border border-forest-900/10 bg-white shadow-soft">
            <div className="relative bg-forest-900 px-5 py-8 text-ivory sm:px-8">
              <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-leaf-400/15 blur-3xl" />
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-ivory/10 text-leaf-300">
                <Camera className="h-5 w-5" />
              </span>
              <h2 className="relative mt-4 font-display text-[21px] font-semibold sm:text-[25px]">
                {t('scan:emptyTitle')}
              </h2>
              <p className="relative mt-1.5 max-w-lg text-[12.5px] leading-relaxed text-ivory/60">
                {t('scan:emptyBody')}
              </p>
              <div className="relative mt-5 flex flex-wrap gap-2.5">
                <Button onClick={() => setCameraOpen(true)} icon={Camera}>
                  {t('scan:cameraOpen')}
                </Button>
                <Button
                  variant="light"
                  icon={ImagePlus}
                  onClick={() => imageInput.current?.click()}
                >
                  {t('scan:uploadImage')}
                </Button>
                <Button
                  variant="ghost"
                  icon={FileText}
                  className="text-ivory hover:bg-white/10"
                  onClick={() => pdfInput.current?.click()}
                >
                  {t('scan:uploadPdf')}
                </Button>
              </div>
              <p className="relative mt-3 flex items-center gap-1.5 text-[10.5px] text-ivory/45">
                <Info className="h-3 w-3 shrink-0" />
                {t('scan:uploadHint')}
              </p>
            </div>

            <div className="px-5 py-5 sm:px-8">
              <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-forest-900/55">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                {t('scan:engineNote')}
              </p>

              {pages.length > 0 ? (
                <>
                  <div className="mt-5 flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-forest-950">
                      {t('scan:pages', { count: pages.length })}
                    </p>
                    <p className="text-[11px] text-forest-900/45">{t('scan:retakeHint')}</p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {pages.map((page, index) => (
                      <figure
                        key={page.id}
                        className="group relative overflow-hidden rounded-xl border border-forest-900/10 bg-cream/30"
                      >
                        <img
                          src={page.dataUrl}
                          alt={`${t('scan:pageLabel', { page: index + 1 })}`}
                          className="h-36 w-full object-cover"
                        />
                        <figcaption className="flex items-center justify-between gap-1 px-2.5 py-2">
                          <span className="truncate text-[10.5px] font-medium text-forest-900/60">
                            {t('scan:pageLabel', { page: index + 1 })}
                          </span>
                          <button
                            type="button"
                            onClick={() => removePage(page.id)}
                            aria-label={t('scan:removePage')}
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-forest-900/40 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Button onClick={extract} icon={ScanLine}>
                      {t('scan:scanExtract')}
                    </Button>
                    <Button variant="outline" onClick={() => setCameraOpen(true)} icon={Camera}>
                      {t('scan:cameraOpen')}
                    </Button>
                    <Button variant="ghost" onClick={() => imageInput.current?.click()} icon={ImagePlus}>
                      {t('scan:uploadImage')}
                    </Button>
                  </div>
                </>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-4 py-3 text-[12px] text-forest-900/50">
                  {t('scan:emptyBody')}
                </p>
              )}
            </div>
          </section>

          <p className="px-1 text-center text-[11.5px] text-forest-900/45">
            {t('scan:noReportNeeded')}{' '}
            <Link to="/recommend" className="font-semibold text-forest-800 hover:underline">
              {t('scan:manual')}
            </Link>
          </p>
        </>
      )}

      {phase === 'working' && (
        <section className="rounded-3xl border border-forest-900/10 bg-white p-7 text-center shadow-soft sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-leaf-100 text-leaf-700">
            <Loader2 className="h-6 w-6 animate-spin" />
          </span>
          <h2 className="mt-4 text-[18px] font-semibold text-forest-950">{t('scan:scanning')}</h2>
          <p className="mt-1.5 text-[12.5px] text-forest-900/55">
            {progress?.stage === 'loading'
              ? t('scan:ocrLoading')
              : progress?.page
                ? t('scan:ocrProgress', {
                    page: progress.page,
                    pages: progress.pages || pages.length,
                    percent: Math.round((progress.progress || 0) * 100),
                  })
                : t('scan:ocrPage')}
          </p>
          <div className="mx-auto mt-5 h-2 w-full max-w-sm overflow-hidden rounded-full bg-forest-900/[0.07]">
            <div
              className="h-full rounded-full bg-leaf-500 transition-all"
              style={{
                width:
                  progress?.stage === 'loading'
                    ? '8%'
                    : `${Math.max(
                        8,
                        ((progress?.page || 1) - 1 + (progress?.progress || 0)) /
                          Math.max(pages.length, 1) *
                          100,
                      )}%`,
              }}
            />
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-forest-900/40">{t('scan:engineNote')}</p>
        </section>
      )}

      {phase === 'review' && result && (
        <section className="rounded-3xl border border-forest-900/10 bg-white p-5 shadow-soft sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Badge tone="leaf" icon={Sparkles}>
                {t('scan:reviewTitle')}
              </Badge>
              <h2 className="mt-2.5 text-[20px] font-semibold text-forest-950">
                {t('scan:reviewTitle')}
              </h2>
              <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-forest-900/55">
                {t('scan:reviewBody')}
              </p>
            </div>
            <p className="rounded-full border border-forest-900/10 px-3 py-1 text-[11px] font-semibold text-forest-900/55">
              {t('scan:pageCount', { count: pages.length })}
            </p>
          </div>

          {result.warnings?.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {result.warnings.map((warning) => (
                <li
                  key={warning}
                  className="flex items-start gap-2 rounded-lg bg-amber-50/70 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {t(`scan:warnings.${warning}`, { defaultValue: '' })}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-4 text-[11px] text-forest-900/45">{t('scan:editHint')}</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {REVIEW_FIELDS.map((field) => (
              <FieldRow
                key={field}
                field={field}
                extracted={result.fields[field]}
                value={values[field] ?? ''}
                onChange={(value) => {
                  setValues((current) => ({ ...current, [field]: value }))
                  setConfirmed(false)
                }}
                invalid={showErrors && invalidFields[field]}
                t={t}
              />
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-forest-900/10 bg-white px-3.5 py-3">
              <label htmlFor="ocr-soil" className="text-[12px] font-semibold text-forest-900">
                {t('scan:soilType')}
              </label>
              <select
                id="ocr-soil"
                value={soilType}
                onChange={(event) => {
                  setSoilType(event.target.value)
                  setConfirmed(false)
                }}
                className={`mt-2 h-11 w-full rounded-lg border bg-white px-3 text-[13.5px] font-medium text-forest-950 outline-none focus:border-leaf-500 focus:ring-2 focus:ring-leaf-200 ${
                  showErrors && !soilType ? 'border-red-400' : 'border-forest-900/15'
                }`}
              >
                <option value="">{t('scan:soilTypeNotDetected')}</option>
                {soilTypes.map((type) => (
                  <option key={type} value={type}>
                    {soilName(type, t)}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-forest-900/45">
                {result.soil_type?.value
                  ? t('scan:soilTypeHint')
                  : t('scan:warnings.noSoilType')}
              </p>
            </div>

            <div className="rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-forest-900/65">
                <Info className="h-3.5 w-3.5 shrink-0" />
                {t('scan:extraNote')}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-forest-900/45">
                {t('scan:detectedCount', { count: detectedCount })}
              </p>
            </div>
          </div>

          {showErrors && Object.keys(invalidFields).length > 0 && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-800">
              {t('scan:requiredMissing')}
            </p>
          )}

          <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-forest-900/10 bg-cream/30 px-3.5 py-3">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-leaf-600"
            />
            <span className="text-[12px] leading-relaxed text-forest-900/70">
              {t('scan:confirm')}
            </span>
          </label>
          {showErrors && !confirmed && (
            <p className="mt-1.5 text-[11px] text-red-700">{t('scan:confirmFirst')}</p>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-forest-900/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="ghost" onClick={() => setPhase('capture')} icon={RefreshCw}>
              {t('scan:retake')}
            </Button>
            <Button onClick={useValues} iconRight={ArrowRight}>
              {t('scan:useValues')}
            </Button>
          </div>
        </section>
      )}

      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleImages}
      />
      <input
        ref={pdfInput}
        type="file"
        accept="application/pdf"
        hidden
        onChange={handlePdf}
      />

      {cameraOpen && (
        <CameraCapture
          onCapture={addPage}
          onClose={() => setCameraOpen(false)}
          pagesCaptured={pages.length}
        />
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  FileText,
  ImagePlus,
  Info,
  Loader2,
  PencilLine,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { api } from '../lib/api'

const ACCEPTED = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*'

function fileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isPdf(file) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

export default function ScanReport() {
  const { t } = useTranslation(['scan', 'common'])
  const navigate = useNavigate()
  const input = useRef(null)
  const requestId = useRef(0)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [extracting, setExtracting] = useState(false)
  const [extracted, setExtracted] = useState(null)
  const [converted, setConverted] = useState([])
  const [places, setPlaces] = useState({
    district: '',
    state: '',
    soil_type: '',
    soil_condition: '',
  })
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (!preview) return undefined
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  const chooseFile = (event) => {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (!picked) return

    requestId.current += 1
    const current = requestId.current
    if (preview) URL.revokeObjectURL(preview)
    setFile(picked)
    setPreview(picked.type.startsWith('image/') ? URL.createObjectURL(picked) : null)
    setExtracted(null)
    setConverted([])
    setPlaces({ district: '', state: '', soil_type: '', soil_condition: '' })
    setNotice(null)
    setExtracting(false)

    if (!isPdf(picked)) {
      setNotice('imageNotRead')
      return
    }

    setExtracting(true)
    api
      .extractSoilReport(picked)
      .then((result) => {
        if (requestId.current !== current) return
        const values = result?.values || {}
        const convertedFields = result?.converted || []
        const foundPlaces = {
          district: result?.district || '',
          state: result?.state || '',
          soil_type: result?.soil_type || '',
          soil_condition: result?.soil_condition || '',
        }
        const hasPlaces = Boolean(
          foundPlaces.district ||
            foundPlaces.state ||
            foundPlaces.soil_type ||
            foundPlaces.soil_condition,
        )
        if (Object.keys(values).length > 0 || hasPlaces) {
          setExtracted(values)
          setConverted(convertedFields)
          setPlaces(foundPlaces)
          navigate('/recommend', {
            state: {
              extracted: values,
              converted: convertedFields,
              ...foundPlaces,
              reportName: picked.name,
            },
          })
        } else {
          setNotice('noValues')
        }
      })
      .catch(() => {
        if (requestId.current !== current) return
        setNotice('extractFailed')
      })
      .finally(() => {
        if (requestId.current === current) setExtracting(false)
      })
  }

  const removeFile = () => {
    requestId.current += 1
    if (preview) URL.revokeObjectURL(preview)
    setFile(null)
    setPreview(null)
    setExtracted(null)
    setConverted([])
    setPlaces({ district: '', state: '', soil_type: '', soil_condition: '' })
    setNotice(null)
    setExtracting(false)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Badge tone="leaf" icon={FileText}>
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

      <section className="overflow-hidden rounded-3xl border border-forest-900/10 bg-white shadow-soft">
        <div className="px-5 py-6 sm:px-7">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-leaf-100 text-leaf-700">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold text-forest-950">
                {t('scan:attachTitle')}
              </h2>
              <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-forest-900/55">
                {t('scan:attachBody')}
              </p>
            </div>
          </div>

          <input
            ref={input}
            type="file"
            accept={ACCEPTED}
            onChange={chooseFile}
            className="hidden"
          />

          {!file ? (
            <div className="mt-5 rounded-2xl border border-dashed border-forest-900/15 bg-cream/30 px-4 py-6 text-center">
              <p className="text-[12.5px] text-forest-900/55">{t('scan:noFile')}</p>
              <Button
                className="mt-3"
                icon={ImagePlus}
                onClick={() => input.current?.click()}
              >
                {t('scan:chooseFile')}
              </Button>
            </div>
          ) : (
            <div className="mt-5 space-y-3 rounded-2xl border border-forest-900/10 bg-cream/30 p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {preview ? (
                  <img
                    src={preview}
                    alt={file.name}
                    className="h-28 w-full rounded-xl border border-forest-900/10 object-cover sm:h-20 sm:w-28"
                  />
                ) : (
                  <span className="grid h-28 w-full shrink-0 place-items-center rounded-xl bg-white text-forest-900/45 ring-1 ring-inset ring-forest-900/10 sm:h-20 sm:w-28">
                    <FileText className="h-7 w-7" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-forest-950">
                    {file.name}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-forest-900/50">
                    {fileSize(file.size)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {extracting ? (
                    <Button size="sm" disabled>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('scan:reading')}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      to="/recommend"
                      state={
                        extracted
                          ? { extracted, converted, ...places, reportName: file.name }
                          : undefined
                      }
                      iconRight={ArrowRight}
                    >
                      {t('scan:continueToForm')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    icon={RefreshCw}
                    onClick={() => input.current?.click()}
                  >
                    {t('scan:replaceFile')}
                  </Button>
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={removeFile}>
                    {t('scan:removeFile')}
                  </Button>
                </div>
              </div>
              <p className="flex items-start gap-2 rounded-xl bg-white/70 px-3 py-2 text-[12px] leading-relaxed text-forest-900/70 ring-1 ring-inset ring-forest-900/10">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf-700" />
                <span>{t('scan:readNote')}</span>
              </p>
            </div>
          )}
        </div>
      </section>

      {notice && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-600/20 bg-amber-50/60 px-4 py-3"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="text-[12.5px] leading-relaxed text-amber-950/80">
            {t(`scan:${notice}`)}
          </p>
        </div>
      )}

      <section className="rounded-3xl border border-forest-900/10 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-forest-900 text-leaf-300">
            <PencilLine className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold text-forest-950">
              {t('scan:manualTitle')}
            </h2>
            <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-forest-900/55">
              {t('scan:manualBody')}
            </p>
            <Button to="/recommend" className="mt-4">
              {t('scan:manual')}
            </Button>
          </div>
        </div>
      </section>

      <p className="px-1 text-center text-[11.5px] text-forest-900/45">
        {t('scan:noReportNeeded')}
      </p>
    </div>
  )
}

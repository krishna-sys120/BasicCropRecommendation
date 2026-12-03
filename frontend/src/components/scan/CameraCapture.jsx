import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Loader2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../ui/Button'

/**
 * Live camera preview with a document guide. Uses getUserMedia with the rear
 * camera preferred, which works on Android Chrome / iOS Safari and desktop
 * webcams over HTTPS or localhost. Each failure (no permission, no camera,
 * insecure origin, camera busy) degrades to the upload path.
 *
 * The <video> element is always mounted so the stream can be attached as soon
 * as getUserMedia resolves — on phones the element must exist before play().
 */
export default function CameraCapture({ onCapture, onClose, pagesCaptured = 0 }) {
  const { t } = useTranslation('scan')
  const videoRef = useRef(null)
  // 'starting' | 'live' | 'unsupported' | 'insecure' | 'permission' | 'noCamera' | 'busy' | 'generic'
  const [status, setStatus] = useState('starting')

  useEffect(() => {
    let cancelled = false
    let stream = null

    async function start() {
      // getUserMedia only exists in a secure context; on a plain-HTTP address
      // (a phone opening the laptop's LAN IP) browsers hide it entirely.
      if (!window.isSecureContext) {
        setStatus('insecure')
        return
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unsupported')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => {})
        }
        if (!cancelled) setStatus('live')
      } catch (error) {
        if (cancelled) return
        const name = error?.name
        setStatus(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'permission'
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? 'noCamera'
              : name === 'NotReadableError' || name === 'AbortError'
                ? 'busy'
                : 'generic',
        )
      }
    }

    start()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  const capture = () => {
    const video = videoRef.current
    // play() has resolved by the time status is 'live', so this is a guard
    // against a size-less frame rather than an expected path.
    if (!video?.videoWidth) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)

    onCapture({
      id: `camera-${Date.now()}`,
      dataUrl: canvas.toDataURL('image/jpeg', 0.92),
      label: t('camera.title'),
      width: canvas.width,
      height: canvas.height,
    })
  }

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-forest-950/95 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-ivory">
        <p className="text-[13px] font-semibold">
          {t('camera.title')}
          {pagesCaptured > 0 && (
            <span className="ml-2 font-normal text-ivory/60">
              {t('camera.pagesAdded', { count: pagesCaptured })}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('camera.close')}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="h-full w-full object-contain"
        />

        {status === 'live' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div className="relative aspect-[210/297] w-full max-w-[min(92vw,540px)] rounded-lg border-2 border-dashed border-leaf-300/80">
              <span className="absolute -top-7 left-0 rounded-full bg-forest-950/70 px-2.5 py-1 text-[10.5px] font-semibold text-leaf-200">
                {t('camera.guide')}
              </span>
              <span className="absolute left-2 top-2 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-leaf-300" />
              <span className="absolute right-2 top-2 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-leaf-300" />
              <span className="absolute bottom-2 left-2 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-leaf-300" />
              <span className="absolute bottom-2 right-2 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-leaf-300" />
            </div>
          </div>
        )}

        {status !== 'live' && (
          <div className="absolute inset-0 flex items-center justify-center px-6">
            <div className="max-w-sm rounded-2xl bg-white p-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-cream text-bark/70">
                {status === 'starting' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <CameraOff className="h-5 w-5" />
                )}
              </span>
              <p className="mt-3 text-[14px] font-semibold text-forest-950">
                {status === 'starting'
                  ? t('camera.starting')
                  : status === 'unsupported'
                    ? t('camera.unsupportedTitle')
                    : t(`camera.errors.${status}`)}
              </p>
              {status !== 'starting' && (
                <>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-forest-900/60">
                    {t('camera.fallback')}
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button variant="outline" size="sm" onClick={onClose}>
                      {t('camera.useUpload')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3 px-4 py-5">
        <Button variant="ghost" onClick={onClose} className="text-ivory hover:bg-white/10">
          {t('camera.close')}
        </Button>
        <button
          type="button"
          onClick={capture}
          disabled={status !== 'live'}
          aria-label={t('camera.capture')}
          className="grid h-16 w-16 place-items-center rounded-full border-4 border-ivory bg-leaf-400 text-forest-950 shadow-lift transition active:scale-95 disabled:opacity-40"
        >
          <Camera className="h-6 w-6" strokeWidth={2.2} />
        </button>
        <span className="w-[68px] text-center text-[10.5px] leading-tight text-ivory/60">
          {t('camera.capture')}
        </span>
      </div>
    </div>
  )
}

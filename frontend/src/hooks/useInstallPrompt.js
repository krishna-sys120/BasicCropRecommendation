import { useCallback, useEffect, useState } from 'react'

function isStandalone() {
  if (typeof window === 'undefined') return false

  const modes = ['(display-mode: standalone)', '(display-mode: window-controls-overlay)']
  if (modes.some((query) => window.matchMedia?.(query).matches)) return true

  // iOS Safari reports installed web apps through a non-standard flag.
  return window.navigator.standalone === true
}

function listenToDisplayMode(onChange) {
  const media = window.matchMedia?.('(display-mode: standalone)')
  if (!media) return () => {}

  if (media.addEventListener) {
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }

  media.addListener(onChange)
  return () => media.removeListener(onChange)
}

/**
 * Tracks whether the browser currently offers an install prompt.
 * The control must only render while `canInstall` is true, because Chrome
 * fires `beforeinstallprompt` once it considers the app installable and never
 * on browsers that cannot install web apps.
 */
export default function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onBeforeInstallPrompt = (event) => {
      // Keep the event so the install action can be user-initiated later.
      event.preventDefault()
      setDeferredPrompt(event)
    }

    const onInstalled = () => {
      setInstalled(true)
      setDeferredPrompt(null)
    }

    const onDisplayModeChange = (event) => {
      if (!event.matches) return
      setInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)
    const stopWatchingDisplayMode = listenToDisplayMode(onDisplayModeChange)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      stopWatchingDisplayMode()
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return 'unavailable'

    // A prompt event can only be used once; the browser fires a new one if the
    // app remains installable.
    const prompt = deferredPrompt
    setDeferredPrompt(null)

    try {
      prompt.prompt()
      const choice = await prompt.userChoice
      return choice?.outcome || 'dismissed'
    } catch {
      return 'unavailable'
    }
  }, [deferredPrompt])

  return {
    canInstall: Boolean(deferredPrompt) && !installed,
    installed,
    promptInstall,
  }
}

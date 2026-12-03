import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useInstallPrompt from '../../hooks/useInstallPrompt'
import { cn } from '../../lib/cn'

/**
 * Shows an install action only while the browser is offering one.
 * Renders nothing when the app is installed or the browser cannot install it.
 */
export default function InstallButton({ className }) {
  const { t } = useTranslation('common')
  const { canInstall, promptInstall } = useInstallPrompt()

  if (!canInstall) return null

  return (
    <button
      type="button"
      onClick={promptInstall}
      aria-label={t('install.aria')}
      title={t('install.action')}
      className={cn(
        'inline-flex h-10 items-center gap-1.5 rounded-full border border-forest-900/12 bg-white/70 px-3 text-[12px] font-semibold text-forest-900 transition hover:border-forest-900/25',
        className,
      )}
    >
      <Download className="h-4 w-4 shrink-0 text-leaf-600" strokeWidth={2.1} />
      <span className="hidden sm:inline">{t('install.action')}</span>
    </button>
  )
}

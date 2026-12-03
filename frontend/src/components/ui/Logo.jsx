import { Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'

export default function Logo({ tone = 'dark', compact = false, className }) {
  const { t } = useTranslation('common')
  const dark = tone === 'dark'

  return (
    <Link
      to="/"
      aria-label={`${t('appName')} — ${t('nav.home')}`}
      className={cn('group inline-flex items-center gap-2.5', className)}
    >
      <span
        className={cn(
          'grid h-9 w-9 place-items-center rounded-xl shadow-inset transition group-hover:scale-[1.04]',
          dark ? 'bg-forest-800' : 'bg-ivory',
        )}
      >
        <Sprout
          className={cn('h-[18px] w-[18px]', dark ? 'text-leaf-300' : 'text-forest-800')}
          strokeWidth={2.4}
        />
      </span>
      <span className="leading-none">
        <span
          className={cn(
            'block font-display text-[19px] font-semibold tracking-tight',
            dark ? 'text-forest-900' : 'text-ivory',
          )}
        >
          {t('appName')}
        </span>
        {!compact && (
          <span
            className={cn(
              'mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em]',
              dark ? 'text-forest-700/60' : 'text-ivory/50',
            )}
          >
            {t('tagline')}
          </span>
        )}
      </span>
    </Link>
  )
}

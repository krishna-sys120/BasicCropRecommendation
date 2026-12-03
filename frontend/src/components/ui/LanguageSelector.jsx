import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Languages } from 'lucide-react'
import { LANGUAGES } from '../../lib/languages'
import { cn } from '../../lib/cn'

/**
 * Language selector used in both the marketing header and the app shell.
 * The chosen language is applied immediately by i18next and persisted there.
 */
export default function LanguageSelector({ tone = 'light', className }) {
  const { i18n, t } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const current =
    LANGUAGES.find((language) => language.code === i18n.resolvedLanguage) || LANGUAGES[0]

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const select = (code) => {
    i18n.changeLanguage(code)
    setOpen(false)
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t('language.choose')}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition',
          tone === 'dark'
            ? 'border-ivory/20 bg-ivory/5 text-ivory hover:bg-ivory/10'
            : 'border-forest-900/12 bg-white/70 text-forest-900 hover:border-forest-900/25',
        )}
      >
        <Languages className="h-4 w-4 text-leaf-600" strokeWidth={2.1} />
        <span lang={current.code}>{current.native}</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 opacity-50 transition', open && 'rotate-180')}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-forest-900/10 bg-white p-1.5 shadow-lift"
          >
            <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-forest-900/40">
              {t('language.label')}
            </p>
            <ul role="listbox" aria-label={t('language.choose')} className="space-y-0.5">
              {LANGUAGES.map((language) => {
                const selected = language.code === current.code
                return (
                  <li key={language.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => select(language.code)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition',
                        selected ? 'bg-leaf-50' : 'hover:bg-forest-900/[0.04]',
                      )}
                    >
                      <span className="min-w-0">
                        <span
                          lang={language.code}
                          className={cn(
                            'block text-[14px] font-semibold',
                            selected ? 'text-leaf-800' : 'text-forest-900',
                          )}
                        >
                          {language.native}
                        </span>
                        {language.english !== language.native && (
                          <span className="block text-[10.5px] text-forest-900/45">
                            {language.english}
                          </span>
                        )}
                      </span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-leaf-600" strokeWidth={2.6} />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

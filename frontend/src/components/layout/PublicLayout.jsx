import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Leaf, Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Logo from '../ui/Logo'
import Button from '../ui/Button'
import LanguageSelector from '../ui/LanguageSelector'
import InstallButton from '../ui/InstallButton'
import { cn } from '../../lib/cn'

const links = [
  { key: 'home', to: '/' },
  { key: 'howItWorks', to: '/#how-it-works' },
  { key: 'method', to: '/about' },
]

export default function PublicLayout() {
  const { t } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, location.hash])

  return (
    <div className="min-h-screen bg-ivory">
      <header
        className={cn(
          'sticky top-0 z-50 transition duration-300',
          scrolled
            ? 'border-b border-forest-900/10 bg-ivory/85 backdrop-blur-xl'
            : 'border-b border-transparent',
        )}
      >
        <div className="shell flex h-[72px] items-center justify-between gap-4 sm:gap-6">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) =>
              link.to.includes('#') ? (
                <Link
                  key={link.key}
                  to={link.to}
                  className="rounded-full px-4 py-2 text-[13.5px] font-medium text-forest-900/70 transition hover:bg-forest-900/[0.05] hover:text-forest-900"
                >
                  {t(`nav.${link.key}`)}
                </Link>
              ) : (
                <NavLink
                  key={link.key}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-4 py-2 text-[13.5px] font-medium transition hover:bg-forest-900/[0.05]',
                      isActive
                        ? 'text-forest-900'
                        : 'text-forest-900/70 hover:text-forest-900',
                    )
                  }
                >
                  {t(`nav.${link.key}`)}
                </NavLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            <InstallButton />
            <LanguageSelector />
            <div className="hidden items-center gap-2 md:flex">
              <Button to="/dashboard" variant="ghost" size="sm">
                {t('nav.dashboard')}
              </Button>
              <Button to="/dashboard" size="sm" iconRight={ArrowRight}>
                {t('actions.getStarted')}
              </Button>
            </div>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? t('actions.hideDetails') : t('actions.open')}
              aria-expanded={open}
              className="grid h-10 w-10 place-items-center rounded-full border border-forest-900/12 text-forest-900 md:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-forest-900/10 bg-ivory md:hidden"
            >
              <div className="shell flex flex-col gap-1 py-4">
                {[...links, { key: 'dashboard', to: '/dashboard' }].map((link) => (
                  <Link
                    key={link.key}
                    to={link.to}
                    className="rounded-xl px-3 py-3 text-sm font-medium text-forest-900/80 hover:bg-forest-900/[0.05]"
                  >
                    {t(`nav.${link.key}`)}
                  </Link>
                ))}
                <Button to="/dashboard" className="mt-2 w-full" iconRight={ArrowRight}>
                  {t('actions.startRecommendation')}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

function Footer() {
  const { t } = useTranslation(['common', 'landing'])

  return (
    <footer className="border-t border-forest-900/10 bg-cream/60">
      <div className="shell py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-forest-900/60">
              {t('common:footer.tagline')}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-[12px] font-medium text-forest-700/70">
              <Leaf className="h-3.5 w-3.5" strokeWidth={2.2} />
              {t('common:footer.decisionSupport')}
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest-900/45">
              {t('common:footer.explore')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-[13.5px] text-forest-900/70">
              <li><Link to="/dashboard" className="hover:text-forest-900">{t('common:nav.dashboard')}</Link></li>
              <li><Link to="/recommend" className="hover:text-forest-900">{t('common:nav.newRecommendation')}</Link></li>
              <li><Link to="/market" className="hover:text-forest-900">{t('common:nav.marketPrices')}</Link></li>
              <li><Link to="/history" className="hover:text-forest-900">{t('common:nav.history')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest-900/45">
              {t('common:footer.dataSources')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-[13.5px] text-forest-900/70">
              <li>
                <a
                  href="https://agmarknet.gov.in"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-forest-900"
                >
                  {t('common:footer.agmarknet')}
                </a>
              </li>
              <li>
                <a
                  href="https://soilhealth.dac.gov.in"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-forest-900"
                >
                  {t('common:footer.soilHealthCard')}
                </a>
              </li>
              <li>
                <Link to="/about" className="hover:text-forest-900">
                  {t('common:footer.methodology')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-forest-900/10 pt-6 text-[12px] text-forest-900/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('common:footer.copyright', { year: new Date().getFullYear() })}</p>
          <p>{t('common:footer.note')}</p>
        </div>
      </div>
    </footer>
  )
}

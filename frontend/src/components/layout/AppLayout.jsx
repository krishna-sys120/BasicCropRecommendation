import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard,
  Plus,
  History,
  TrendingUp,
  Info,
  Menu,
  X,
  CloudOff,
  ChevronRight,
  ScanLine,
  CloudSun,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Logo from '../ui/Logo'
import Button from '../ui/Button'
import LanguageSelector from '../ui/LanguageSelector'
import InstallButton from '../ui/InstallButton'
import { cn } from '../../lib/cn'

const sidebarLinks = [
  { key: 'dashboard', to: '/dashboard', icon: LayoutDashboard },
  { key: 'scanReport', to: '/scan', icon: ScanLine },
  { key: 'newRecommendation', to: '/recommend', icon: Plus },
  { key: 'history', to: '/history', icon: History },
  { key: 'marketPrices', to: '/market', icon: TrendingUp },
  { key: 'weather', to: '/weather', icon: CloudSun },
  { key: 'aboutMethod', to: '/about', icon: Info },
]

function SidebarLinks({ onNavigate }) {
  const { t } = useTranslation('common')

  return (
    <nav className="flex flex-col gap-1">
      {sidebarLinks.map(({ key, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition',
              isActive
                ? 'bg-forest-800 text-ivory shadow-soft'
                : 'text-forest-900/65 hover:bg-forest-900/[0.06] hover:text-forest-900',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn('h-[17px] w-[17px] shrink-0', isActive ? 'text-leaf-300' : '')}
                strokeWidth={2.1}
              />
              <span className="min-w-0 flex-1">{t(`nav.${key}`)}</span>
              <ChevronRight
                className={cn(
                  'h-3.5 w-3.5 shrink-0 opacity-0 transition group-hover:opacity-60',
                  isActive && 'opacity-0',
                )}
              />
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export default function AppLayout() {
  const { t } = useTranslation(['common', 'results'])
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const resultMatch = location.pathname.match(/^\/recommendations\/(\d+)/)
  const title = resultMatch
    ? t('results:recommendationNumber', { id: resultMatch[1] })
    : location.pathname === '/recommend'
      ? t('common:nav.newRecommendation')
      : location.pathname === '/scan'
        ? t('common:nav.scanReport')
        : location.pathname === '/history'
          ? t('common:nav.history')
          : location.pathname === '/market'
            ? t('common:nav.marketPrices')
            : location.pathname === '/weather'
              ? t('common:nav.weather')
              : location.pathname === '/about'
                ? t('common:nav.aboutMethod')
                : t('common:nav.dashboard')

  return (
    <div className="min-h-screen bg-cream/40">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col border-r border-forest-900/10 bg-ivory px-5 py-6 lg:flex">
        <Logo />
        <div className="mt-8">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-forest-900/40">
            {t('common:shell.workspace')}
          </p>
          <SidebarLinks />
        </div>

        <div className="mt-6 rounded-2xl bg-forest-900 p-4 text-ivory">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-leaf-300">
            <CloudOff className="h-3 w-3 shrink-0" /> {t('common:shell.scoringLive')}
          </span>
          <p className="mt-2.5 text-[13px] font-semibold leading-snug">
            {t('common:shell.engineConnected')}
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-ivory/55">
            {t('common:shell.engineBody')}
          </p>
        </div>

        <p className="mt-auto px-1 pt-4 text-[11px] leading-relaxed text-forest-900/40">
          {t('common:shell.sidebarNote')}
        </p>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-forest-950/40 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-forest-900/10 bg-ivory px-5 py-6 lg:hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <Logo />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t('common:shell.closeMenu')}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-forest-900/12"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-8 flex-1 overflow-y-auto">
                <SidebarLinks onNavigate={() => setOpen(false)} />
              </div>
              <Button to="/recommend" className="w-full" icon={Plus}>
                {t('common:nav.newRecommendation')}
              </Button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-30 border-b border-forest-900/10 bg-cream/40 backdrop-blur-xl">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={t('common:shell.openMenu')}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-forest-900/12 bg-white/60 lg:hidden"
              >
                <Menu className="h-[18px] w-[18px]" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-forest-950">
                  {title}
                </p>
                <p className="hidden truncate text-[11.5px] text-forest-900/50 sm:block">
                  {t('common:shell.subtitle')}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <span className="hidden items-center gap-1.5 rounded-full border border-forest-900/10 bg-white/60 px-3 py-1.5 text-[11px] font-medium text-forest-900/60 xl:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-leaf-500" />
                {t('common:shell.localWorkspace')}
              </span>
              <InstallButton />
              <LanguageSelector />
              <Button to="/recommend" size="sm" icon={Plus} className="hidden lg:inline-flex">
                {t('common:nav.newRecommendation')}
              </Button>
            </div>
          </div>
        </header>

        <main className="px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1180px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

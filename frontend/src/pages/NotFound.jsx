import { ArrowLeft, Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../components/ui/Button'

export default function NotFound() {
  const { t } = useTranslation(['notFound', 'common'])

  return (
    <div className="shell flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-forest-900 text-leaf-300">
        <Sprout className="h-6 w-6" strokeWidth={2} />
      </span>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-forest-900/40">
        {t('code')}
      </p>
      <h1 className="mt-3 max-w-md text-balance text-[26px] font-semibold text-forest-950 sm:text-[34px]">
        {t('title')}
      </h1>
      <p className="mt-3 max-w-md text-[14px] leading-relaxed text-forest-900/60">
        {t('body')}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        <Button to="/dashboard" icon={ArrowLeft}>
          {t('back')}
        </Button>
        <Button to="/" variant="outline">
          {t('home')}
        </Button>
      </div>
    </div>
  )
}

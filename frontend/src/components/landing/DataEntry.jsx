import {
  Check,
  ClipboardList,
  FileText,
  Camera,
  ScanLine,
  PencilLine,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../ui/Button'
import Reveal from '../ui/Reveal'
import SectionHeading from '../ui/SectionHeading'
import Badge from '../ui/Badge'

const manualFields = ['field1', 'field2', 'field3', 'field4', 'field5']

export default function DataEntry() {
  const { t } = useTranslation(['landing', 'common'])

  return (
    <section className="border-t border-forest-900/10 bg-ivory py-20 sm:py-28">
      <div className="shell">
        <SectionHeading
          eyebrow={t('landing:entry.eyebrow')}
          title={t('landing:entry.title')}
          body={t('landing:entry.body')}
        />

        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <div className="flex h-full flex-col rounded-3xl border border-forest-900/10 bg-white p-7 shadow-soft">
              <div className="flex items-center justify-between gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest-900 text-leaf-300">
                  <ClipboardList className="h-5 w-5" strokeWidth={2} />
                </span>
                <Badge tone="forest">{t('landing:entry.guidedForm')}</Badge>
              </div>
              <h3 className="mt-6 text-[21px] font-semibold text-forest-950">
                {t('landing:entry.manualTitle')}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-forest-900/60">
                {t('landing:entry.manualBody')}
              </p>
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {manualFields.map((field) => (
                  <li
                    key={field}
                    className="flex items-start gap-2 text-[13px] text-forest-900/70"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-600" strokeWidth={3} />
                    {t(`landing:entry.${field}`)}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-7">
                <Button to="/dashboard" variant="outline" size="sm" icon={PencilLine}>
                  {t('common:actions.openDashboard')}
                </Button>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-forest-900 p-7 text-ivory shadow-lift">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-leaf-400/10 blur-3xl" />
              <div className="flex items-center justify-between gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ivory/10 text-leaf-300">
                  <ScanLine className="h-5 w-5" strokeWidth={2} />
                </span>
                <Badge tone="light">{t('landing:entry.photoPdf')}</Badge>
              </div>
              <h3 className="mt-6 text-[21px] font-semibold">
                {t('landing:entry.uploadTitle')}
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ivory/60">
                {t('landing:entry.uploadBody')}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5">
                {[
                  { icon: Camera, key: 'camera' },
                  { icon: FileText, key: 'pdf' },
                ].map(({ icon: Icon, key }) => (
                  <div
                    key={key}
                    className="flex items-center gap-2 rounded-xl border border-ivory/15 bg-ivory/[0.04] px-3 py-2.5 text-[12px] font-medium text-ivory/75"
                  >
                    <Icon className="h-4 w-4 text-leaf-300/80" strokeWidth={2} />
                    {t(`landing:entry.${key}`)}
                  </div>
                ))}
              </div>

              <p className="mt-auto pt-6 text-[11.5px] leading-relaxed text-ivory/45">
                {t('landing:entry.verifyNote')}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

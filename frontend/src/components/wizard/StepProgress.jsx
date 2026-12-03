import { Check, CloudSun, ClipboardCheck, Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'

export const WIZARD_STEPS = [
  { id: 'soil', icon: Sprout },
  { id: 'climate', icon: CloudSun },
  { id: 'review', icon: ClipboardCheck },
]

export default function StepProgress({ current, onGoTo }) {
  const { t } = useTranslation('wizard')

  return (
    <ol className="grid grid-cols-3 gap-2 rounded-2xl border border-forest-900/10 bg-white p-2 shadow-soft sm:gap-3 sm:p-3">
      {WIZARD_STEPS.map((step, index) => {
        const state = index === current ? 'current' : index < current ? 'done' : 'todo'
        const Icon = step.icon
        const reachable = index <= current

        return (
          <li key={step.id} className="min-w-0">
            <button
              type="button"
              onClick={() => reachable && index !== current && onGoTo(index)}
              disabled={!reachable || index === current}
              className={cn(
                'flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left transition sm:gap-2.5 sm:px-3',
                state === 'current' && 'bg-forest-900 text-ivory',
                state === 'done' && 'hover:bg-forest-900/[0.05]',
                state === 'todo' && 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold',
                  state === 'current' && 'bg-leaf-400 text-forest-950',
                  state === 'done' && 'bg-leaf-100 text-leaf-800',
                  state === 'todo' && 'bg-forest-900/[0.05] text-forest-900/40',
                )}
              >
                {state === 'done' ? (
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                ) : (
                  <Icon className="h-4 w-4" strokeWidth={2.1} />
                )}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    'block truncate text-[12px] font-semibold sm:text-[12.5px]',
                    state === 'current' ? 'text-ivory' : 'text-forest-900',
                    state === 'todo' && 'text-forest-900/40',
                  )}
                >
                  {t(`steps.${step.id}`)}
                </span>
                <span
                  className={cn(
                    'hidden truncate text-[10.5px] sm:block',
                    state === 'current' ? 'text-ivory/55' : 'text-forest-900/40',
                  )}
                >
                  {t(`steps.${step.id}Desc`)}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

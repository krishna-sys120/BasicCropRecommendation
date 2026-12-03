import { cn } from '../../lib/cn'

const tones = {
  leaf: 'bg-leaf-100 text-leaf-800 ring-leaf-500/20',
  forest: 'bg-forest-900/[0.06] text-forest-700 ring-forest-900/10',
  sand: 'bg-cream text-bark/70 ring-bark/10',
  light: 'bg-ivory/10 text-ivory/80 ring-ivory/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-500/20',
}

export default function Badge({ children, tone = 'forest', className, icon: Icon }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />}
      {children}
    </span>
  )
}

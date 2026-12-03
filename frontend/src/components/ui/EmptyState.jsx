import { cn } from '../../lib/cn'

export default function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
  compact = false,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-forest-900/15 bg-cream/30 text-center',
        compact ? 'px-4 py-6' : 'px-6 py-10',
        className,
      )}
    >
      {Icon && (
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-forest-700/70 ring-1 ring-inset ring-forest-900/[0.06]">
          <Icon className="h-5 w-5" strokeWidth={1.9} />
        </span>
      )}
      <p className={cn('font-semibold text-forest-950', compact ? 'mt-3 text-[13px]' : 'mt-4 text-[14.5px]')}>
        {title}
      </p>
      {body && (
        <p className={cn('mt-1.5 max-w-sm text-forest-900/55', compact ? 'text-[11.5px] leading-relaxed' : 'text-[12.5px] leading-relaxed')}>
          {body}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

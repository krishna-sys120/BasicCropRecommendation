import { cn } from '../../lib/cn'
import Reveal from './Reveal'

export default function SectionHeading({
  eyebrow,
  title,
  body,
  align = 'left',
  tone = 'dark',
  className,
}) {
  const centered = align === 'center'
  return (
    <Reveal
      className={cn(
        'max-w-2xl',
        centered && 'mx-auto text-center',
        className,
      )}
    >
      {eyebrow && (
        <span
          className={cn(
            'eyebrow',
            tone === 'light' && 'border-ivory/15 bg-ivory/5 text-leaf-300',
          )}
        >
          {eyebrow}
        </span>
      )}
      <h2
        className={cn(
          'mt-4 text-balance text-[30px] font-semibold leading-[1.12] sm:text-[38px]',
          tone === 'light' ? 'text-ivory' : 'text-forest-950',
        )}
      >
        {title}
      </h2>
      {body && (
        <p
          className={cn(
            'mt-4 text-[15px] leading-relaxed sm:text-base',
            tone === 'light' ? 'text-ivory/60' : 'text-forest-900/60',
          )}
        >
          {body}
        </p>
      )}
    </Reveal>
  )
}

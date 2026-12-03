import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'

const variants = {
  primary:
    'bg-forest-800 text-ivory shadow-soft hover:bg-forest-700 active:bg-forest-900',
  leaf: 'bg-leaf-400 text-forest-950 shadow-soft hover:bg-leaf-300 active:bg-leaf-500',
  outline:
    'border border-forest-900/15 bg-white/70 text-forest-900 hover:border-forest-900/30 hover:bg-white',
  ghost: 'text-forest-800 hover:bg-forest-900/[0.06]',
  light: 'border border-ivory/25 bg-ivory/10 text-ivory hover:bg-ivory/20',
}

const sizes = {
  sm: 'h-9 px-4 text-[13px] gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2.5',
}

export default function Button({
  as = 'button',
  to,
  href,
  variant = 'primary',
  size = 'md',
  className,
  icon: Icon,
  iconRight: IconRight,
  children,
  ...rest
}) {
  const classes = cn(
    'inline-flex items-center justify-center rounded-full font-semibold tracking-[-0.01em] transition duration-200 disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  )

  const content = (
    <>
      {Icon && <Icon className="h-4 w-4" strokeWidth={2.1} />}
      <span>{children}</span>
      {IconRight && <IconRight className="h-4 w-4" strokeWidth={2.1} />}
    </>
  )

  if (as === 'link' || to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    )
  }

  if (as === 'a' || href) {
    return (
      <a href={href} className={classes} {...rest}>
        {content}
      </a>
    )
  }

  return (
    <button type="button" className={classes} {...rest}>
      {content}
    </button>
  )
}

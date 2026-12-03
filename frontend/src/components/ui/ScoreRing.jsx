import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { useTranslation } from 'react-i18next'

/**
 * Circular compatibility gauge. The arc fills from 0 to `value` when it enters
 * the viewport, so the number and the ring tell the same story.
 */
export default function ScoreRing({
  value = 0,
  size = 76,
  stroke = 6,
  tone = 'leaf',
  className = '',
  showValue = true,
}) {
  const { t } = useTranslation('common')
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (inView) setProgress(value)
  }, [inView, value])

  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (progress / 100) * circumference
  const color = tone === 'light' ? '#8FD183' : '#2C6146'
  const track = tone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(10,36,26,0.10)'

  return (
    <div
      ref={ref}
      className={`relative grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${value}% ${t('compatibility')}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      {showValue && (
        <span className="absolute inset-0 grid place-items-center">
          <span
            className={`font-display text-[15px] font-semibold ${
              tone === 'light' ? 'text-ivory' : 'text-forest-900'
            }`}
          >
            {value}%
          </span>
        </span>
      )}
    </div>
  )
}

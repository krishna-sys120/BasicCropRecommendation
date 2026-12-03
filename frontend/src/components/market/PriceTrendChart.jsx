import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, formatPrice } from '../../lib/format'

const WIDTH = 680
const HEIGHT = 230
const PADDING = { top: 16, right: 16, bottom: 30, left: 54 }

/**
 * A lightweight SVG trend chart: the min–max band with the modal price line.
 * No charting dependency, which keeps the bundle small on slow connections.
 */
export default function PriceTrendChart({ points }) {
  const { t } = useTranslation('market')

  const model = useMemo(() => {
    const usable = points.filter((point) => point.modal_price !== null && point.modal_price !== undefined)
    if (usable.length < 2) return null

    const values = []
    for (const point of usable) {
      for (const key of ['min_price', 'max_price', 'modal_price']) {
        if (typeof point[key] === 'number') values.push(point[key])
      }
    }
    if (!values.length) return null

    const low = Math.min(...values)
    const high = Math.max(...values)
    const span = high - low || 1
    const plotWidth = WIDTH - PADDING.left - PADDING.right
    const plotHeight = HEIGHT - PADDING.top - PADDING.bottom

    const x = (index) => PADDING.left + (index / (usable.length - 1)) * plotWidth
    const y = (value) => PADDING.top + plotHeight - ((value - low) / span) * plotHeight

    const line = usable
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(point.modal_price).toFixed(1)}`)
      .join(' ')

    const bandTop = usable
      .map((point, index) => ({ x: x(index), y: y(point.max_price ?? point.modal_price) }))
    const bandBottom = usable
      .map((point, index) => ({ x: x(index), y: y(point.min_price ?? point.modal_price) }))
      .reverse()

    const band = [...bandTop, ...bandBottom]
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
      .join(' ')

    const grid = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
      value: low + span * fraction,
      y: y(low + span * fraction),
    }))

    return { usable, x, y, line, band, grid, low, high }
  }, [points])

  if (!model) {
    return (
      <p className="rounded-xl border border-dashed border-forest-900/15 bg-cream/30 px-4 py-6 text-center text-[12px] text-forest-900/50">
        {t('trendEmpty')}
      </p>
    )
  }

  const { usable, x, line, band, grid } = model
  const first = usable[0]
  const last = usable[usable.length - 1]

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full"
        role="img"
        aria-label={t('trendTitle')}
      >
        {grid.map((row) => (
          <g key={row.y}>
            <line
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={row.y}
              y2={row.y}
              stroke="rgba(15,42,30,0.08)"
              strokeWidth="1"
            />
            <text
              x={PADDING.left - 8}
              y={row.y + 3}
              textAnchor="end"
              className="fill-forest-900/40"
              style={{ fontSize: 9 }}
            >
              {Math.round(row.value)}
            </text>
          </g>
        ))}

        <path d={band} fill="rgba(122,178,84,0.18)" stroke="none" />
        <path
          d={line}
          fill="none"
          stroke="#3f7d3a"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {usable.map((point, index) => (
          <circle
            key={point.date}
            cx={x(index)}
            cy={model.y(point.modal_price)}
            r={usable.length > 40 ? 1.4 : 2.6}
            fill="#2f6b2f"
          />
        ))}

        <text x={PADDING.left} y={HEIGHT - 8} className="fill-forest-900/45" style={{ fontSize: 9 }}>
          {formatDate(first.date, { withYear: false })}
        </text>
        <text
          x={WIDTH - PADDING.right}
          y={HEIGHT - 8}
          textAnchor="end"
          className="fill-forest-900/45"
          style={{ fontSize: 9 }}
        >
          {formatDate(last.date, { withYear: false })}
        </text>
      </svg>

      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-forest-900/50">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-leaf-700" />
          {t('chartLegend.modal')} · {formatPrice(last.modal_price)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-sm bg-leaf-500/25" />
          {t('chartLegend.min')} – {t('chartLegend.max')}
        </span>
      </div>
    </div>
  )
}

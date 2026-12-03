import i18n from './i18n'
import { localeFor } from './languages'

function locale() {
  return localeFor(i18n.resolvedLanguage)
}

export function formatDate(value, { withYear = true } = {}) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(locale(), {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  })
}

export function formatPrice(value, currency = 'INR') {
  if (value === null || value === undefined) return '—'
  try {
    return new Intl.NumberFormat(locale(), {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `₹${Math.round(value)}`
  }
}

export function formatNumber(value, options = {}) {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat(locale(), {
    maximumFractionDigits: 1,
    ...options,
  }).format(value)
}

export function formatScore(value) {
  return `${Math.round(value)}%`
}

/** "Jun – Jul" in the active language, for sowing and harvest windows. */
export function formatMonthList(months = []) {
  const formatter = new Intl.DateTimeFormat(locale(), { month: 'short' })
  return months
    .map((month) => formatter.format(new Date(2024, Number(month) - 1, 1)))
    .join(' – ')
}

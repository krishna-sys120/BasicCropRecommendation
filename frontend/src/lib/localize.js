import { formatNumber } from './format'

export const SOIL_KEYS = {
  'Red loam': 'redLoam',
  'Black cotton': 'blackCotton',
  Alluvial: 'alluvial',
  Sandy: 'sandy',
  Clay: 'clay',
  Laterite: 'laterite',
  'Silt loam': 'siltLoam',
}

export const CONDITION_KEYS = {
  'Well drained': 'wellDrained',
  'Moderately drained': 'moderatelyDrained',
  'Poorly drained': 'poorlyDrained',
  Waterlogged: 'waterlogged',
  Dry: 'dry',
}

export function cropName(name, t) {
  if (!name) return ''
  return t(`common:crops.${name}`, { defaultValue: name })
}

export function soilName(name, t) {
  if (!name) return ''
  const key = SOIL_KEYS[name]
  return key ? t(`common:soils.${key}`) : name
}

export function conditionName(name, t) {
  if (!name) return ''
  const key = CONDITION_KEYS[name]
  return key ? t(`wizard:conditions.${key}`) : name
}

export function factorLabel(factor, t) {
  const key = factor?.factor || factor
  return t(`common:factors.${key}`, {
    defaultValue: factor?.label || factor,
  })
}

export function unitSuffixFor(unit) {
  return unit === 'pH' ? '' : unit || ''
}

export function factorValueText(factor) {
  if (typeof factor.value === 'string') return soilName(factor.value, (key) => key)
  const unit = unitSuffixFor(factor.unit)
  return `${formatNumber(factor.value)}${unit ? ` ${unit}` : ''}`
}

/** Turns a structured backend explanation `{ code, params }` into local text. */
export function localizeExplanation(item, t) {
  if (!item) return ''
  if (typeof item === 'string') return item

  const params = item.params || {}
  const code = item.code

  if (code.startsWith('soil')) {
    const preferred = (params.preferred || []).map((name) => soilName(name, t)).join(', ')
    return t(`common:explanation.${code}`, {
      soil: soilName(params.soil, t),
      preferred,
    })
  }

  const unit = unitSuffixFor(params.unit)
  const suffix = unit ? ` ${unit}` : ''
  return t(`common:explanation.${code}`, {
    factor: t(`common:factors.${params.factor}`),
    value: `${formatNumber(params.value)}${suffix}`,
    range: `${formatNumber(params.low)}–${formatNumber(params.high)}${suffix}`,
  })
}

export function factorRangeText(factor, t) {
  if (factor.factor === 'soil_type') {
    return (factor.optimum || '')
      .split(',')
      .map((name) => soilName(name.trim(), t))
      .join(', ')
  }
  const unit = unitSuffixFor(factor.unit)
  return `${factor.optimum}${unit ? ` ${unit}` : ''}`
}

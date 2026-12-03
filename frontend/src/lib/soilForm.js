import { soilTypes } from './content'
import { CONDITION_KEYS } from './localize'

export const SOIL_CONDITIONS = Object.keys(CONDITION_KEYS)

export const emptySoilForm = {
  soil_type: '',
  soil_condition: '',
  nitrogen: '',
  phosphorus: '',
  potassium: '',
  ph: '',
  // Optional extras read from a scanned report; saved but not part of scoring.
  ec: '',
  organic_carbon: '',
  temperature: '',
  humidity: '',
  rainfall: '',
  district: '',
  state: '',
  source: 'manual',
}

/** Ranges are the same ones the API enforces; labels and hints come from i18n. */
export const NUMBER_FIELDS = {
  nitrogen: { unit: 'kg/ha', min: 0, max: 300, step: '0.01' },
  phosphorus: { unit: 'kg/ha', min: 0, max: 300, step: '0.01' },
  potassium: { unit: 'kg/ha', min: 0, max: 400, step: '0.01' },
  ph: { unit: 'pH', min: 3, max: 10, step: '0.1' },
  ec: { unit: 'dS/m', min: 0, max: 25, step: '0.01' },
  organic_carbon: { unit: '%', min: 0, max: 15, step: '0.01' },
  temperature: { unit: '°C', min: -10, max: 55, step: '0.1' },
  humidity: { unit: '%', min: 0, max: 100, step: '1' },
  rainfall: { unit: 'mm', min: 0, max: 5000, step: '1' },
}

export const SOIL_STEP_FIELDS = ['soil_type', 'nitrogen', 'phosphorus', 'potassium', 'ph']
export const CLIMATE_STEP_FIELDS = ['temperature', 'humidity', 'rainfall']

export function validateFields(form, keys, t) {
  const errors = {}

  for (const key of keys) {
    const raw = form[key]
    const value = typeof raw === 'string' ? raw.trim() : raw

    if (!value) {
      errors[key] =
        key === 'soil_type'
          ? t('wizard:validation.chooseSoil')
          : t('wizard:validation.required')
      continue
    }

    const spec = NUMBER_FIELDS[key]
    if (!spec) continue

    const number = Number(value)
    if (Number.isNaN(number)) {
      errors[key] = t('wizard:validation.number')
    } else if (number < spec.min || number > spec.max) {
      errors[key] = t('wizard:validation.range', { min: spec.min, max: spec.max })
    }
  }

  return errors
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}

export function buildPayload(form) {
  return {
    soil_type: form.soil_type,
    soil_condition: form.soil_condition || null,
    nitrogen: Number(form.nitrogen),
    phosphorus: Number(form.phosphorus),
    potassium: Number(form.potassium),
    ph: Number(form.ph),
    ec: form.ec === '' || form.ec == null ? null : Number(form.ec),
    organic_carbon:
      form.organic_carbon === '' || form.organic_carbon == null
        ? null
        : Number(form.organic_carbon),
    temperature: Number(form.temperature),
    humidity: Number(form.humidity),
    rainfall: Number(form.rainfall),
    district: form.district.trim() || null,
    state: form.state.trim() || null,
    source: form.source === 'ocr' ? 'ocr' : 'manual',
  }
}

export { soilTypes }

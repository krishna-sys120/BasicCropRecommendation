export const LANGUAGES = [
  { code: 'en', native: 'English', english: 'English', locale: 'en-IN' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', locale: 'kn-IN' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', locale: 'hi-IN' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', locale: 'ta-IN' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', locale: 'te-IN' },
]

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code)

export const STORAGE_KEY = 'cropsense.lang'

export function localeFor(code) {
  return LANGUAGES.find((language) => language.code === code)?.locale || 'en-IN'
}

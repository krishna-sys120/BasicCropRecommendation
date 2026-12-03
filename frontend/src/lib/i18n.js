import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en.json'
import kn from '../locales/kn.json'
import hi from '../locales/hi.json'
import ta from '../locales/ta.json'
import te from '../locales/te.json'
import { LANGUAGE_CODES, STORAGE_KEY, localeFor } from './languages'

export const NAMESPACES = [
  'common',
  'meta',
  'landing',
  'dashboard',
  'wizard',
  'results',
  'history',
  'about',
  'market',
  'scan',
  'weather',
  'guidance',
  'report',
  'notFound',
]

/** Each language file is split into namespaces so components load only what
 * they use, while the translations stay in one reviewable file per language. */
function resourcesFor(data) {
  return NAMESPACES.reduce((namespaces, namespace) => {
    namespaces[namespace] = data[namespace] || {}
    return namespaces
  }, {})
}

function initialLanguage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved && LANGUAGE_CODES.includes(saved)) return saved
  } catch {
    // Storage can be unavailable in private browsing; fall back to English.
  }
  return 'en'
}

i18n.use(initReactI18next).init({
  resources: {
    en: resourcesFor(en),
    kn: resourcesFor(kn),
    hi: resourcesFor(hi),
    ta: resourcesFor(ta),
    te: resourcesFor(te),
  },
  lng: initialLanguage(),
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: NAMESPACES,
  interpolation: { escapeValue: false },
  returnNull: false,
})

function applyDocumentLanguage(language) {
  document.documentElement.lang = language
  document.documentElement.dir = 'ltr'

  try {
    window.localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Persistence is best-effort; the session still switches instantly.
  }

  const manifest = document.querySelector('link[rel="manifest"]')
  if (manifest) manifest.setAttribute('href', `/manifest.${language}.webmanifest`)

  const meta = i18n.getFixedT(language, 'meta')
  document.title = meta('title')
  const description = document.querySelector('meta[name="description"]')
  if (description) description.setAttribute('content', meta('description'))
}

applyDocumentLanguage(i18n.language)

i18n.on('languageChanged', (language) => {
  applyDocumentLanguage(language)
  window.dispatchEvent(
    new CustomEvent('cropsense:language', { detail: { language, locale: localeFor(language) } }),
  )
})

export default i18n

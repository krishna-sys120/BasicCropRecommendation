const LOCATION_KEY = 'cropsense.location'

export function saveLocation({ district = '', state = '' } = {}) {
  try {
    if (!district && !state) {
      window.localStorage.removeItem(LOCATION_KEY)
      return
    }
    window.localStorage.setItem(LOCATION_KEY, JSON.stringify({ district, state }))
  } catch {
    // Private browsing can block storage; the app still works without it.
  }
}

export function loadLocation() {
  try {
    const raw = window.localStorage.getItem(LOCATION_KEY)
    if (!raw) return { district: '', state: '' }
    const parsed = JSON.parse(raw)
    return {
      district: typeof parsed?.district === 'string' ? parsed.district : '',
      state: typeof parsed?.state === 'string' ? parsed.state : '',
    }
  } catch {
    return { district: '', state: '' }
  }
}

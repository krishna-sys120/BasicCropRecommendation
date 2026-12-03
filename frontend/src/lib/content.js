import {
  Sprout,
  FlaskConical,
  ScanLine,
  LineChart,
  WifiOff,
  MapPinned,
  Calculator,
  ShieldCheck,
} from 'lucide-react'

export const navLinks = [
  { key: 'home', to: '/' },
  { key: 'dashboard', to: '/dashboard' },
  { key: 'newRecommendation', to: '/recommend' },
  { key: 'history', to: '/history' },
  { key: 'marketPrices', to: '/market' },
  { key: 'aboutMethod', to: '/about' },
]

export const stats = [
  { value: '15', key: 'crops' },
  { value: '7', key: 'factors' },
  { value: '5', key: 'bestFit' },
  { value: '100%', key: 'ruleBased' },
]

export const steps = [
  { id: 'step1', icon: FlaskConical },
  { id: 'step2', icon: MapPinned },
  { id: 'step3', icon: Sprout },
]

export const features = [
  { id: 'trace', icon: Calculator },
  { id: 'ocr', icon: ScanLine },
  { id: 'market', icon: LineChart },
  { id: 'entry', icon: FlaskConical },
  { id: 'guidance', icon: ShieldCheck },
  { id: 'field', icon: WifiOff },
]

export const faqs = ['1', '2', '3', '4', '5']

export const soilTypes = [
  'Red loam',
  'Black cotton',
  'Alluvial',
  'Sandy',
  'Clay',
  'Laterite',
  'Silt loam',
]

import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import PublicLayout from './components/layout/PublicLayout'
import AppLayout from './components/layout/AppLayout'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import About from './pages/About'
import Wizard from './pages/Wizard'
import RecommendationResult from './pages/RecommendationResult'
import History from './pages/History'
import ScanReport from './pages/ScanReport'
import MarketPrices from './pages/MarketPrices'
import Weather from './pages/Weather'
import ReportPrint from './pages/ReportPrint'
import NotFound from './pages/NotFound'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<About />} />
        </Route>

        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/scan" element={<ScanReport />} />
          <Route path="/recommend" element={<Wizard />} />
          <Route path="/recommendations/:id" element={<RecommendationResult />} />
          <Route path="/history" element={<History />} />
          <Route path="/market" element={<MarketPrices />} />
          <Route path="/weather" element={<Weather />} />
        </Route>

        <Route path="/recommendations/:id/report" element={<ReportPrint />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

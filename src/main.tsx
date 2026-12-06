import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom'
import '@fontsource/saira-condensed/latin-900.css'
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/latin-800.css'
import './index.css'
import { Layout } from '@/components/Layout'
import { Loading } from '@/components/ui'
import Home from '@/pages/Home'
import Squad from '@/pages/Squad'
import PlayerPage from '@/pages/PlayerPage'
import Matches from '@/pages/Matches'
import Stats from '@/pages/Stats'
import Gallery from '@/pages/Gallery'
import Sponsors from '@/pages/Sponsors'
import Join from '@/pages/Join'
import Compare from '@/pages/Compare'
import NotFound from '@/pages/NotFound'

const Admin = lazy(() => import('@/pages/admin/Admin'))

// The review preview runs inside a single page, so it uses #/routes; the live site uses normal URLs.
const Router = import.meta.env.VITE_HASH ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<Loading />}>
              <Admin />
            </Suspense>
          }
        />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="squad" element={<Squad />} />
          <Route path="squad/:slug" element={<PlayerPage />} />
          <Route path="matches" element={<Matches />} />
          <Route path="stats" element={<Stats />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="sponsors" element={<Sponsors />} />
          <Route path="join" element={<Join />} />
          <Route path="compare" element={<Compare />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  </StrictMode>
)

// Lets visitors add the site to their phone's home screen and still see the last results without signal.
if (import.meta.env.PROD && !import.meta.env.VITE_HASH && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => undefined) })
}

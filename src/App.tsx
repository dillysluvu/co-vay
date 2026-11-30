import { useEffect } from 'react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Home } from './pages/Home'
import { Learn } from './pages/Learn'
import { lazy, Suspense } from 'react'
const Online = lazy(() => import('./pages/Online').then((module) => ({ default: module.Online })))
import { Play } from './pages/Play'
import { useRoute } from './lib/router'
import { useTheme } from './lib/theme'

export default function App() {
  const route = useRoute()
  const [theme, toggleTheme] = useTheme()
  const lessonId = route.name === 'learn' ? route.lessonId : null

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [route.name, lessonId])

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Bỏ qua điều hướng
      </a>

      <Header route={route} theme={theme} onToggleTheme={toggleTheme} />

      <main id="main" tabIndex={-1}>
        {route.name === 'home' && <Home />}
        {route.name === 'learn' && <Learn lessonId={route.lessonId} />}
        {route.name === 'play' && <Play />}
        {route.name === 'online' && (
          <Suspense fallback={<div className="container">Đang tải phòng chơi...</div>}>
            <Online />
          </Suspense>
        )}
      </main>

      <Footer />
    </>
  )
}

import { useEffect, lazy, Suspense } from 'react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Home } from './pages/Home'
import { setLastGame } from './lib/catalog'
import { useRoute } from './lib/router'
import { useTheme } from './lib/theme'

const Play = lazy(() =>
  import('./pages/Play').then((module) => ({ default: module.Play })),
)
const Learn = lazy(() =>
  import('./pages/Learn').then((module) => ({ default: module.Learn })),
)

const LearnHub = lazy(() =>
  import('./pages/LearnHub').then((module) => ({ default: module.LearnHub })),
)
const Online = lazy(() =>
  import('./pages/Online').then((module) => ({ default: module.Online })),
)
const Games = lazy(() =>
  import('./pages/Games').then((module) => ({ default: module.Games })),
)
const Caro = lazy(() =>
  import('./pages/Caro').then((module) => ({ default: module.Caro })),
)
const ChessPage = lazy(() =>
  import('./pages/Chess').then((module) => ({ default: module.ChessPage })),
)
const Xiangqi = lazy(() =>
  import('./pages/Xiangqi').then((module) => ({ default: module.Xiangqi })),
)
const Shogi = lazy(() =>
  import('./pages/Shogi').then((module) => ({ default: module.Shogi })),
)

function LoadingPage({ label }: { label: string }) {
  return (
    <div className="play-page">
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Kỳ Đạo</span>
          <h1>Đang mở bàn cờ…</h1>
          <p>{label}</p>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const route = useRoute()
  const [theme, toggleTheme] = useTheme()
  const lessonId =
    route.name === 'learn' ||
    route.name === 'caro' ||
    route.name === 'chess' ||
    route.name === 'xiangqi' ||
    route.name === 'shogi'
      ? route.lessonId ?? null
      : null
  const tab =
    route.name === 'caro' ||
    route.name === 'chess' ||
    route.name === 'xiangqi' ||
    route.name === 'shogi'
      ? route.tab ?? null
      : null

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [route.name, lessonId, tab])

  useEffect(() => {
    if (route.name === 'play' || route.name === 'learn') setLastGame('go')
    else if (
      route.name === 'caro' ||
      route.name === 'chess' ||
      route.name === 'xiangqi' ||
      route.name === 'shogi'
    ) {
      setLastGame(route.name)
    }
  }, [route.name])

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
        {route.name === 'learn-hub' && (
          <Suspense fallback={<LoadingPage label="Đang mở học viện Kỳ Đạo…" />}>
            <LearnHub />
          </Suspense>
        )}
        {route.name === 'learn' && (
          <Suspense fallback={<LoadingPage label="Đang chuẩn bị bài học cờ vây…" />}>
            <Learn lessonId={route.lessonId} />
          </Suspense>
        )}
        {route.name === 'play' && (
          <Suspense fallback={<LoadingPage label="Đang chuẩn bị bàn cờ vây…" />}>
            <Play />
          </Suspense>
        )}
        {route.name === 'online' && (
          <Suspense fallback={<LoadingPage label="Đang kết nối phòng chơi…" />}>
            <Online />
          </Suspense>
        )}
        {route.name === 'games' && (
          <Suspense fallback={<LoadingPage label="Đang mở danh sách trò chơi…" />}>
            <Games />
          </Suspense>
        )}
        {route.name === 'caro' && (
          <Suspense fallback={<LoadingPage label="Đang chuẩn bị bàn caro…" />}>
            <Caro tab={route.tab} lessonId={route.lessonId} />
          </Suspense>
        )}
        {route.name === 'chess' && (
          <Suspense
            fallback={<LoadingPage label="Đang chuẩn bị bàn cờ vua…" />}
          >
            <ChessPage tab={route.tab} lessonId={route.lessonId} />
          </Suspense>
        )}
        {route.name === 'xiangqi' && (
          <Suspense
            fallback={<LoadingPage label="Đang chuẩn bị bàn cờ tướng…" />}
          >
            <Xiangqi tab={route.tab} lessonId={route.lessonId} />
          </Suspense>
        )}
        {route.name === 'shogi' && (
          <Suspense fallback={<LoadingPage label="Đang chuẩn bị bàn shogi…" />}>
            <Shogi tab={route.tab} lessonId={route.lessonId} />
          </Suspense>
        )}
      </main>

      <Footer />
    </>
  )
}

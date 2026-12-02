import { useEffect, useState } from 'react'
import { CaretDown, List, Moon, Sun, X } from '@phosphor-icons/react'
import { LogoMark } from './LogoMark'
import type { Route } from '../lib/router'
import type { Theme } from '../lib/theme'

interface HeaderProps {
  route: Route
  theme: Theme
  onToggleTheme: () => void
}

const GAMES = [
  { href: '#/choi', label: 'Cờ vây', note: '19×19 · đấu đất' },
  { href: '#/caro', label: 'Caro', note: '15×15 · năm quân' },
  { href: '#/chess', label: 'Cờ vua', note: '8×8 · chiếu hết' },
  { href: '#/xiangqi', label: 'Cờ tướng', note: '9×10 · cung tướng' },
  { href: '#/shogi', label: 'Shogi', note: '9×9 · thả quân' },
]

const GAME_ROUTES = new Set(['play', 'caro', 'chess', 'xiangqi', 'shogi', 'games'])

export function Header({ route, theme, onToggleTheme }: HeaderProps) {
  const [gamesOpen, setGamesOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setGamesOpen(false)
    setMobileOpen(false)
  }, [route.name])

  const gamesActive = GAME_ROUTES.has(route.name)

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#/" aria-label="Kỳ Đạo — về trang chủ">
          <LogoMark size={36} />
          <span className="brand-text">
            <span className="brand-name">Kỳ Đạo</span>
            <span className="brand-sub">Năm bàn cờ · một con đường</span>
          </span>
        </a>

        <nav className="main-nav" aria-label="Điều hướng chính">
          <a
            className="nav-link"
            href="#/"
            aria-current={route.name === 'home' ? 'page' : undefined}
          >
            Trang chủ
          </a>

          <div
            className="nav-dropdown"
            onMouseEnter={() => setGamesOpen(true)}
            onMouseLeave={() => setGamesOpen(false)}
          >
            <button
              type="button"
              className={`nav-link nav-dropdown-trigger ${
                gamesActive ? 'is-current' : ''
              }`}
              aria-expanded={gamesOpen}
              aria-haspopup="true"
              onClick={() => setGamesOpen((value) => !value)}
            >
              Trò chơi
              <CaretDown size={13} weight="bold" aria-hidden="true" />
            </button>
            {gamesOpen && (
              <div className="nav-menu" role="menu" aria-label="Các bàn cờ">
                {GAMES.map((game) => (
                  <a
                    key={game.href}
                    href={game.href}
                    role="menuitem"
                    className="nav-menu-link"
                    onClick={() => setGamesOpen(false)}
                  >
                    <span>{game.label}</span>
                    <small>{game.note}</small>
                  </a>
                ))}
                <a
                  href="#/tro-choi"
                  role="menuitem"
                  className="nav-menu-all"
                  onClick={() => setGamesOpen(false)}
                >
                  Xem tất cả trò chơi
                </a>
              </div>
            )}
          </div>

          <a
            className="nav-link"
            href="#/hoc"
            aria-current={route.name === 'learn' ? 'page' : undefined}
          >
            Học
          </a>
          <a
            className="nav-link"
            href="#/online"
            aria-current={route.name === 'online' ? 'page' : undefined}
          >
            Online
          </a>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn nav-toggle"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            title={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <List size={20} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="icon-btn theme-toggle"
            onClick={onToggleTheme}
            aria-pressed={theme === 'light'}
            aria-label={
              theme === 'light'
                ? 'Chuyển sang giao diện tối'
                : 'Chuyển sang giao diện sáng'
            }
            title={
              theme === 'light'
                ? 'Chuyển sang giao diện tối'
                : 'Chuyển sang giao diện sáng'
            }
          >
            {theme === 'light' ? (
              <Moon size={19} weight="regular" aria-hidden="true" />
            ) : (
              <Sun size={19} weight="regular" aria-hidden="true" />
            )}
          </button>
          <a className="btn btn-primary btn-sm header-cta" href="#/tro-choi">
            Chơi ngay
          </a>
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Menu di động">
          <a href="#/" onClick={() => setMobileOpen(false)}>
            Trang chủ
          </a>
          <span className="mobile-nav-label">Năm bàn cờ</span>
          {GAMES.map((game) => (
            <a
              key={game.href}
              href={game.href}
              onClick={() => setMobileOpen(false)}
            >
              <span>{game.label}</span>
              <small>{game.note}</small>
            </a>
          ))}
          <a
            href="#/tro-choi"
            className="mobile-nav-all"
            onClick={() => setMobileOpen(false)}
          >
            Xem tất cả trò chơi
          </a>
          <span className="mobile-nav-label">Khám phá</span>
          <a href="#/hoc" onClick={() => setMobileOpen(false)}>
            Học luật cờ vây
          </a>
          <a href="#/online" onClick={() => setMobileOpen(false)}>
            Chơi online · mã phòng
          </a>
        </nav>
      )}
    </header>
  )
}

import { Moon, Sun } from '@phosphor-icons/react'
import { LogoMark } from './LogoMark'
import type { Route } from '../lib/router'
import type { Theme } from '../lib/theme'

interface HeaderProps {
  route: Route
  theme: Theme
  onToggleTheme: () => void
}

export function Header({ route, theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#/" aria-label="Cờ Vây — về trang chủ">
          <LogoMark size={34} />
          <span className="brand-text">
            <span className="brand-name">Cờ Vây</span>
            <span className="brand-sub">Kỳ đạo</span>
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
          <a
            className="nav-link"
            href="#/hoc"
            aria-current={route.name === 'learn' ? 'page' : undefined}
          >
            Học
          </a>
          <a
            className="nav-link"
            href="#/choi"
            aria-current={route.name === 'play' ? 'page' : undefined}
          >
            Chơi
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
          <a className="btn btn-primary btn-sm header-cta" href="#/choi">
            Chơi ngay
          </a>
        </div>
      </div>
    </header>
  )
}

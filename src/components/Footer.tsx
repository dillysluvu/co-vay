import { LogoMark } from './LogoMark'
import { GAME_CATALOG } from '../lib/catalog'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a className="brand" href="#/" aria-label="Kỳ Đạo — về trang chủ">
            <LogoMark size={34} />
            <span className="brand-text">
              <span className="brand-name">Kỳ Đạo</span>
              <span className="brand-sub">Tĩnh tâm · Sáng nước</span>
            </span>
          </a>
          <p>
            Chín bộ môn cờ kinh điển &amp; dân gian — một không gian yên tĩnh
            để học luật, rèn tư duy và chơi cùng bạn bè.
          </p>
        </div>

        <div className="footer-col">
          <h2>Bàn cờ</h2>
          <ul>
            {GAME_CATALOG.map((game) => (
              <li key={game.id}>
                <a href={game.playHref}>{game.name}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h2>Khám phá</h2>
          <ul>
            <li>
              <a href="#/tro-choi">So sánh {GAME_CATALOG.length} bàn cờ</a>
            </li>
            <li>
              <a href="#/hoc">Học viện Kỳ Đạo</a>
            </li>
            <li>
              <a href="#/online">Chơi online</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© 2026 Kỳ Đạo. Một dự án học tập nhỏ, không quảng cáo.</p>
        <p className="footer-note">
          {GAME_CATALOG.length} bàn cờ · 4.000 năm · vô hạn cách nghĩ
        </p>
      </div>
    </footer>
  )
}

import { LogoMark } from './LogoMark'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a className="brand" href="#/" aria-label="Kỳ Đạo — về trang chủ">
            <LogoMark size={34} />
            <span className="brand-text">
              <span className="brand-name">Kỳ Đạo</span>
              <span className="brand-sub">Năm bàn cờ · một con đường</span>
            </span>
          </a>
          <p>
            Cờ vây, caro, cờ vua, cờ tướng và shogi — một không gian yên tĩnh
            để học luật, rèn tư duy và chơi cùng bạn bè.
          </p>
        </div>

        <div className="footer-col">
          <h2>Bàn cờ</h2>
          <ul>
            <li>
              <a href="#/choi">Cờ vây</a>
            </li>
            <li>
              <a href="#/caro">Caro</a>
            </li>
            <li>
              <a href="#/chess">Cờ vua</a>
            </li>
            <li>
              <a href="#/xiangqi">Cờ tướng</a>
            </li>
            <li>
              <a href="#/shogi">Shogi</a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2>Khám phá</h2>
          <ul>
            <li>
              <a href="#/tro-choi">Tất cả trò chơi</a>
            </li>
            <li>
              <a href="#/hoc/ban-co">Học cờ vây</a>
            </li>
            <li>
              <a href="#/online">Chơi online</a>
            </li>
            <li>
              <a href="#/online">Kết bạn &amp; mời phòng</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© 2026 Kỳ Đạo. Một dự án học tập nhỏ, không quảng cáo.</p>
        <p className="footer-note">
          5 bàn cờ · 4.000 năm · vô hạn cách nghĩ
        </p>
      </div>
    </footer>
  )
}

import { LogoMark } from './LogoMark'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a className="brand" href="#/" aria-label="Cờ Vây — về trang chủ">
            <LogoMark size={32} />
            <span className="brand-text">
              <span className="brand-name">Cờ Vây</span>
              <span className="brand-sub">Kỳ đạo</span>
            </span>
          </a>
          <p>
            Một bàn cờ, một không gian yên tĩnh để học cách quan sát, cân bằng
            và buông bỏ.
          </p>
        </div>

        <div className="footer-col">
          <h2>Khám phá</h2>
          <ul>
            <li>
              <a href="#/">Trang chủ</a>
            </li>
            <li>
              <a href="#/hoc/ban-co">Bài học đầu tiên</a>
            </li>
            <li>
              <a href="#/choi">Chơi với máy</a>
            </li>
            <li>
              <a href="#/online">Chơi online</a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2>Về bàn cờ</h2>
          <ul>
            <li>Luật cơ bản, không tính điểm hỗn hợp</li>
            <li>Đen đi trước · komi 6,5–7,5</li>
            <li>Bàn 9×9, 13×13, 19×19</li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© 2026 Cờ Vây. Một dự án học tập nhỏ, không quảng cáo.</p>
        <p className="footer-note">361 giao điểm · 4.000 năm · vô hạn cách nghĩ</p>
      </div>
    </footer>
  )
}

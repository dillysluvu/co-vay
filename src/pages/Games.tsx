import { useState } from 'react'
import {
  ArrowRight,
  Books,
  Compass,
  GameController,
  Robot,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react'
import { GameThumb } from '../components/GameThumb'
import {
  GAME_CATALOG,
  useAllProgress,
  type GameCategory,
} from '../lib/catalog'

type CategoryFilter = 'all' | GameCategory

const STARTER_PICKS = [
  {
    situation: 'Muốn một ván nhanh trong vài phút',
    pick: 'Caro',
    reason: 'Luật nối năm quân rõ ràng ngay từ nước đầu, rất hợp khởi động.',
    href: '#/caro',
    learnHref: '#/caro/hoc',
  },
  {
    situation: 'Thích dàn trận và chiếu hết kinh điển',
    pick: 'Cờ vua · Cờ tướng',
    reason:
      'Quân cờ phân vai rõ rệt: kiểm soát trung tâm hoặc phối hợp xe pháo mã.',
    href: '#/chess',
    learnHref: '#/xiangqi',
  },
  {
    situation: 'Muốn chiều sâu chiến lược dài hơi',
    pick: 'Cờ vây · Shogi',
    reason:
      'Cờ vây cân đo lãnh thổ toàn bàn; Shogi cho phép thả lại quân đã bắt.',
    href: '#/co-vay',
    learnHref: '#/shogi',
  },
]

export function Games() {
  const [filter, setFilter] = useState<CategoryFilter>('all')
  const all = useAllProgress()

  const visibleGames =
    filter === 'all'
      ? GAME_CATALOG
      : GAME_CATALOG.filter((game) => game.category === filter)

  return (
    <div className="games-page">
      <section className="games-hero">
        <div className="container games-hero-grid">
          <div>
            <span className="eyebrow">Thư viện Kỳ Đạo</span>
            <h1>
              Chọn bàn cờ hợp nhịp của bạn.
            </h1>
            <p className="hero-lead">
              So sánh kích thước, luật thắng và nét riêng của cả {GAME_CATALOG.length} bộ môn.
              Mỗi bàn cờ đều có sẵn chế độ đấu AI ba mức độ và lộ trình bài học
              tương tác riêng.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() =>
                  document
                    .getElementById('chon-ban-co')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <GameController size={19} aria-hidden="true" />
                Xem {GAME_CATALOG.length} bàn cờ
              </button>
              <a className="btn btn-secondary btn-lg" href="#/hoc">
                <Books size={19} aria-hidden="true" />
                Học viện Kỳ Đạo
              </a>
              <a className="btn btn-ghost btn-lg" href="#/online">
                <UsersThree size={19} aria-hidden="true" />
                Chơi online
              </a>
            </div>
            <ul className="hero-meta" aria-label="Điểm nổi bật">
              <li>
                <Robot size={16} weight="fill" aria-hidden="true" />
                AI 3 mức độ
              </li>
              <li>
                <Books size={16} weight="fill" aria-hidden="true" />
                {all.total} bài học tương tác
              </li>
              <li>
                <Sparkle size={16} weight="fill" aria-hidden="true" />
                Không cần tài khoản
              </li>
            </ul>
          </div>
          <div className="games-hero-art" aria-hidden="true">
            <div className="games-hero-orbit games-hero-orbit-1">
              <span>圍</span>
            </div>
            <div className="games-hero-orbit games-hero-orbit-2">
              <span>象</span>
            </div>
            <div className="games-hero-seal">
              <span className="games-hero-seal-top">KỲ</span>
              <span className="games-hero-seal-main">棋</span>
              <span className="games-hero-seal-bottom">ĐẠO</span>
            </div>
            <span className="games-hero-note">tĩnh tâm · sáng nước</span>
          </div>
        </div>
      </section>

      <section
        id="chon-ban-co"
        className="section games-collection"
        aria-labelledby="collection-title"
      >
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Chọn bàn cờ</span>
            <h2 id="collection-title">Mỗi ván cờ là một bài học.</h2>
            <p>
              Tất cả đều miễn phí, chơi được trên điện thoại và máy tính. Tiến
              độ học của từng bộ môn được lưu ngay trên trình duyệt của bạn.
            </p>
          </div>

          <div
            className="games-filter"
            role="tablist"
            aria-label="Lọc theo nhóm trò chơi"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`path-tab ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tất cả ({GAME_CATALOG.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'territory'}
              className={`path-tab ${filter === 'territory' ? 'is-active' : ''}`}
              onClick={() => setFilter('territory')}
            >
              Đặt quân &amp; Lãnh thổ (
              {GAME_CATALOG.filter((g) => g.category === 'territory').length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'checkmate'}
              className={`path-tab ${filter === 'checkmate' ? 'is-active' : ''}`}
              onClick={() => setFilter('checkmate')}
            >
              Chiếu hết &amp; Trận địa (
              {GAME_CATALOG.filter((g) => g.category === 'checkmate').length})
            </button>
          </div>

          <div
            className={`game-grid ${filter !== 'all' ? 'is-filtered' : ''}`}
          >
            {visibleGames.map((game) => {
              const Icon = game.icon
              const stat = all.byGame[game.id]
              return (
                <article
                  className={`game-card is-${game.accent}`}
                  key={game.id}
                >
                  <div className="game-card-visual">
                    <GameThumb kind={game.id} />
                    <span className="game-card-han">{game.hanTu}</span>
                  </div>
                  <div className="game-card-body">
                    <div className="game-card-title">
                      <span className="game-card-icon">
                        <Icon size={20} weight="duotone" aria-hidden="true" />
                      </span>
                      <div>
                        <h3>{game.name}</h3>
                        <p>{game.tagline}</p>
                      </div>
                    </div>
                    <p className="game-card-desc">{game.description}</p>
                    <dl className="game-card-meta">
                      <div>
                        <dt>Bàn cờ</dt>
                        <dd>{game.board}</dd>
                      </div>
                      <div>
                        <dt>Mục tiêu</dt>
                        <dd>{game.goal}</dd>
                      </div>
                      <div>
                        <dt>Bài học</dt>
                        <dd>
                          {stat.completed}/{stat.total} bài
                        </dd>
                      </div>
                    </dl>
                    <div className="game-card-actions">
                      <a
                        className="btn btn-primary btn-sm"
                        href={game.playHref}
                      >
                        Chơi ngay
                        <ArrowRight
                          size={15}
                          weight="bold"
                          aria-hidden="true"
                        />
                      </a>
                      <a
                        className="btn btn-secondary btn-sm"
                        href={game.learnHref}
                      >
                        <Books size={16} aria-hidden="true" />
                        Học luật
                      </a>
                      {game.onlineHref && (
                        <a
                          className="btn btn-ghost btn-sm"
                          href={game.onlineHref}
                        >
                          Online
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section games-compare" aria-labelledby="compare-title">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">So sánh nhanh</span>
            <h2 id="compare-title">
              {GAME_CATALOG.length} luật chơi, {GAME_CATALOG.length} nhịp suy nghĩ.
            </h2>
          </div>
          <div className="compare-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Bàn cờ</th>
                  <th scope="col">Kích thước</th>
                  <th scope="col">Bắt đầu</th>
                  <th scope="col">Đi trước</th>
                  <th scope="col">Mục tiêu</th>
                  <th scope="col">Nét riêng</th>
                </tr>
              </thead>
              <tbody>
                {GAME_CATALOG.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">
                      <a className="compare-game-link" href={row.playHref}>
                        {row.name}
                      </a>
                    </th>
                    <td>{row.board}</td>
                    <td>{row.start}</td>
                    <td>{row.first}</td>
                    <td>{row.goal}</td>
                    <td>{row.special}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section games-guide" aria-labelledby="guide-title">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Gợi ý bắt đầu</span>
            <h2 id="guide-title">Chưa biết chọn bàn nào?</h2>
          </div>
          <div className="games-guide-grid">
            {STARTER_PICKS.map((item) => (
              <article className="games-guide-card" key={item.pick}>
                <span className="games-guide-badge">
                  <Compass size={15} aria-hidden="true" />
                  {item.situation}
                </span>
                <h3>{item.pick}</h3>
                <p>{item.reason}</p>
                <div className="games-guide-links">
                  <a className="text-link" href={item.href}>
                    Mở bàn cờ
                    <ArrowRight size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section games-cta">
        <div className="container">
          <div className="cta-band">
            <div className="cta-copy">
              <span className="eyebrow">Sẵn sàng?</span>
              <h2>Chọn một bàn cờ. Rồi để nước đầu tiên dẫn đường.</h2>
              <p>
                Bạn có thể chơi ngay với máy, vào học viện để nắm luật từng
                bước, hoặc mở phòng online và gửi mã cho bạn bè.
              </p>
            </div>
            <div className="cta-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() =>
                  document
                    .getElementById('chon-ban-co')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <GameController size={19} aria-hidden="true" />
                Chọn bàn cờ
              </button>
              <a className="btn btn-ghost" href="#/hoc">
                <Books size={17} aria-hidden="true" />
                Học viện Kỳ Đạo
              </a>
              <a className="btn btn-ghost" href="#/online">
                <UsersThree size={18} aria-hidden="true" />
                Mở phòng online
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

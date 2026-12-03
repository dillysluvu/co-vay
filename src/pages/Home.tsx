import { useState } from 'react'
import {
  ArrowRight,
  Books,
  Brain,
  CheckCircle,
  DeviceMobile,
  GameController,
  HandPointing,
  Robot,
  UsersThree,
} from '@phosphor-icons/react'
import { GameThumb } from '../components/GameThumb'
import {
  GAME_BY_ID,
  GAME_CATALOG,
  getLastGame,
  useAllProgress,
  type GameId,
} from '../lib/catalog'

const features = [
  {
    icon: GameController,
    title: 'Chín bộ môn, một nơi',
    text: 'Cờ vây, caro, cờ vua, cờ tướng, shogi, cờ úp, othello, cờ đam và janggi. Mỗi môn có bàn riêng, AI ba mức độ và lộ trình học tương tác.',
  },
  {
    icon: Robot,
    title: 'AI vừa sức, không áp lực',
    text: 'Từ AI biết chặn bốn ở caro đến minimax ở cờ vua, cờ tướng và shogi. Ba mức độ để bạn chọn nhịp học thoải mái.',
  },
  {
    icon: HandPointing,
    title: 'Học bằng thế cờ thật',
    text: 'Mỗi bài học là một thế cờ nhỏ để bạn tự tay đi. Không chỉ đọc lý thuyết — bạn thấy luật chuyển động ngay trên bàn.',
  },
  {
    icon: UsersThree,
    title: 'Chơi cùng nhau',
    text: 'Hai người trên cùng một thiết bị, hoặc online qua mã phòng. Lưu bạn bè bằng mã kết bạn để mời lại nhanh hơn.',
  },
]

const benefits = [
  'Quan sát toàn bộ bàn cờ trước khi đi một nước.',
  'Cân bằng giữa tấn công, phòng thủ và thời gian.',
  'Kiên nhẫn với những nước nhỏ nhưng có ý nghĩa.',
]

type PathTab = 'all' | GameId

export function Home() {
  const [pathTab, setPathTab] = useState<PathTab>('all')
  const all = useAllProgress()
  const lastGameId = getLastGame()
  const lastGame = lastGameId ? GAME_BY_ID[lastGameId] : null
  const activeCourse =
    pathTab === 'all'
      ? null
      : GAME_CATALOG.find((game) => game.id === pathTab) ?? GAME_CATALOG[0]

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Kỳ Đạo</span>
            <h1>
              Tĩnh một nước cờ.
              <br />
              <em>Sáng cả thế cục.</em>
            </h1>
            <p className="hero-lead">
              Cờ vây, caro, cờ vua, cờ tướng, shogi, cờ úp, othello, cờ đam và
              janggi — tất cả trong một không gian tĩnh tại. Học luật bằng thế
              cờ tương tác, đấu AI Rust WASM mượt mà, không cần tài khoản.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() =>
                  document
                    .getElementById('nam-ban-co')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                Chọn bàn cờ
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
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
                <CheckCircle size={16} weight="fill" aria-hidden="true" />
                {GAME_CATALOG.length} bộ môn · {all.total} bài học
              </li>
              <li>
                <Robot size={16} weight="fill" aria-hidden="true" />
                AI 3 mức độ
              </li>
              <li>
                <DeviceMobile size={16} weight="fill" aria-hidden="true" />
                Không cần tài khoản
              </li>
            </ul>

            <div className="hero-progress">
              <div className="hero-progress-label">
                <span>
                  {all.completed > 0
                    ? `Tiến độ Kỳ Đạo · ${all.completed}/${all.total} bài học`
                    : `${all.total} bài học tương tác trên cả ${GAME_CATALOG.length} bàn cờ`}
                </span>
                <span>{all.percent}%</span>
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={all.percent}
                aria-label={`Tiến độ học trên cả ${GAME_CATALOG.length} bàn cờ`}
              >
                <span style={{ width: `${all.percent}%` }} />
              </div>
            </div>

            {lastGame && (
              <div className="kd-resume-bar" aria-label="Tiếp tục gần đây">
                <span className="kd-resume-label">
                  Gần đây: <strong>{lastGame.name}</strong>
                </span>
                <div className="kd-resume-links">
                  <a href={lastGame.playHref}>Chơi tiếp</a>
                  <a href={all.byGame[lastGame.id].nextHref}>Học tiếp</a>
                  {lastGame.onlineHref && (
                    <a href={lastGame.onlineHref}>Online</a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="hero-visual">
            <div className="kd-showcase" aria-label={`${GAME_CATALOG.length} bàn cờ của Kỳ Đạo`}>
              <div className="kd-showcase-head">
                <span className="kd-showcase-seal">棋 · Cửu Kỳ</span>
                <span className="kd-showcase-note">{GAME_CATALOG.length} bàn cờ · chọn nhanh</span>
              </div>

              <div className="kd-cabinet-list">
                {GAME_CATALOG.map((game) => (
                  <div
                    key={game.id}
                    className={`kd-cabinet-item is-${game.accent}`}
                  >
                    <GameThumb kind={game.id} className="kd-cabinet-thumb" />
                    <div className="kd-cabinet-info">
                      <div className="kd-cabinet-name">
                        <strong>{game.name}</strong>
                        <span aria-hidden="true">{game.hanTu}</span>
                      </div>
                      <p>
                        {game.board} · {game.tagline}
                      </p>
                    </div>
                    <div className="kd-cabinet-actions">
                      <a className="btn btn-primary btn-sm" href={game.playHref}>
                        Chơi
                      </a>
                      <a className="btn btn-ghost btn-sm" href={game.learnHref}>
                        Học
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="nam-ban-co"
        className="section home-boards"
        aria-labelledby="boards-title"
      >
        <div className="container">
          <div className="home-section-head">
            <div className="section-heading">
              <span className="eyebrow">{GAME_CATALOG.length} bộ môn</span>
              <h2 id="boards-title">Mỗi bàn cờ, một nhịp tư duy.</h2>
              <p>
                Từ vây đất, lật quân và nối năm cho đến thế trận chiếu hết kinh
                điển Đông – Tây và biến thể Cờ Úp Việt Nam — chọn bàn cờ hợp với
                nhịp nghĩ hôm nay.
              </p>
            </div>
            <a className="text-link" href="#/tro-choi">
              So sánh chi tiết {GAME_CATALOG.length} bàn cờ
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>

          <div className="game-grid">
            {GAME_CATALOG.map((game) => {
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
                        <dt>Tiến độ</dt>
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

      <section className="section home-path" aria-labelledby="path-title">
        <div className="container">
          <div className="path-header">
            <div className="section-heading">
              <span className="eyebrow">Học viện Kỳ Đạo</span>
              <h2 id="path-title">Học luật bằng cách tự tay đặt quân.</h2>
              <p>
                {all.total} bài học tương tác cho cả {GAME_CATALOG.length} bộ môn. Mỗi bài gồm
                phần giải thích ngắn và một thế cờ để bạn thử ngay trên bàn.
              </p>
            </div>
            <div className="path-progress" aria-label="Tiến độ học viện">
              <span className="path-progress-count">
                {all.completed}/{all.total}
              </span>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={all.percent}
              >
                <span style={{ width: `${all.percent}%` }} />
              </div>
              <a className="text-link" href="#/hoc">
                Mở Học viện Kỳ Đạo
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div
            className="path-tabs"
            role="tablist"
            aria-label="Chọn lộ trình học theo bộ môn"
          >
            <button
              type="button"
              role="tab"
              aria-selected={pathTab === 'all'}
              className={`path-tab ${pathTab === 'all' ? 'is-active' : ''}`}
              onClick={() => setPathTab('all')}
            >
              Tất cả · 5 lộ trình
            </button>
            {GAME_CATALOG.map((game) => {
              const stat = all.byGame[game.id]
              return (
                <button
                  key={game.id}
                  type="button"
                  role="tab"
                  aria-selected={pathTab === game.id}
                  className={`path-tab ${pathTab === game.id ? 'is-active' : ''}`}
                  onClick={() => setPathTab(game.id)}
                >
                  <span>{game.name}</span>
                  <small>
                    {stat.completed}/{stat.total}
                  </small>
                </button>
              )
            })}
          </div>

          {activeCourse === null ? (
            <div className="course-summary-grid">
              {GAME_CATALOG.map((game) => {
                const stat = all.byGame[game.id]
                const doneSet = new Set(stat.completedIds)
                return (
                  <article
                    key={game.id}
                    className={`course-summary-card is-${game.accent}`}
                  >
                    <div className="course-summary-top">
                      <GameThumb
                        kind={game.id}
                        className="course-summary-thumb"
                      />
                      <div>
                        <h3>
                          {game.name} <span>{game.hanTu}</span>
                        </h3>
                        <p>{game.tagline}</p>
                      </div>
                    </div>

                    <div className="course-summary-progress">
                      <div>
                        <span>Tiến độ</span>
                        <strong>
                          {stat.completed}/{stat.total} bài
                        </strong>
                      </div>
                      <div
                        className="progress"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={stat.percent}
                      >
                        <span style={{ width: `${stat.percent}%` }} />
                      </div>
                    </div>

                    <ul className="course-summary-list">
                      {game.lessons.slice(0, 3).map((lesson) => {
                        const done = doneSet.has(lesson.id)
                        return (
                          <li key={lesson.id}>
                            <a href={lesson.href}>
                              <span>
                                {String(lesson.number).padStart(2, '0')}.{' '}
                                {lesson.title}
                              </span>
                              {done ? (
                                <CheckCircle
                                  size={15}
                                  weight="fill"
                                  className="lesson-check"
                                  aria-label="Đã hoàn thành"
                                />
                              ) : (
                                <small>{lesson.duration}</small>
                              )}
                            </a>
                          </li>
                        )
                      })}
                    </ul>

                    <div className="course-summary-actions">
                      <a
                        className="btn btn-primary btn-sm"
                        href={stat.nextHref}
                      >
                        {stat.allDone
                          ? 'Ôn lại'
                          : stat.completed > 0
                            ? 'Học tiếp'
                            : 'Vào bài 1'}
                        <ArrowRight size={14} aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPathTab(game.id)}
                      >
                        Xem {game.lessons.length} bài
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="lesson-grid">
              {activeCourse.lessons.map((lesson) => {
                const complete =
                  all.byGame[activeCourse.id].completedIds.includes(lesson.id)
                return (
                  <a
                    className={`lesson-card ${complete ? 'is-complete' : ''}`}
                    href={lesson.href}
                    key={lesson.id}
                  >
                    <div className="lesson-card-top">
                      <span className="lesson-number">
                        {String(lesson.number).padStart(2, '0')}
                      </span>
                      {complete ? (
                        <span className="lesson-check" aria-label="Đã hoàn thành">
                          <CheckCircle
                            size={20}
                            weight="fill"
                            aria-hidden="true"
                          />
                        </span>
                      ) : (
                        <span className="lesson-duration">
                          {lesson.duration}
                        </span>
                      )}
                    </div>
                    <h3>{lesson.title}</h3>
                    <p>{lesson.summary}</p>
                    <span className="lesson-card-cta">
                      {complete ? 'Học lại' : 'Vào bài'}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </a>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section
        className="section home-features"
        aria-labelledby="features-title"
      >
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Vì sao là Kỳ Đạo?</span>
            <h2 id="features-title">Mỗi thế cờ, một cách rèn tâm.</h2>
            <p>
              Cờ vây dạy cách chia lãnh thổ. Caro dạy nhìn đường dài. Cờ vua,
              cờ tướng và shogi dạy cách phối hợp quân. Cùng một tinh thần: đi
              chậm, nhìn xa, chịu trách nhiệm với từng nước.
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <article className="feature-card" key={feature.title}>
                  <div className="feature-top">
                    <span className="feature-icon">
                      <Icon size={22} weight="duotone" aria-hidden="true" />
                    </span>
                    <span className="feature-number">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section home-quote" aria-labelledby="quote-title">
        <div className="container quote-grid">
          <div className="quote-card">
            <span className="eyebrow">Một cách nghĩ</span>
            <blockquote id="quote-title">
              “Cờ không dạy bạn chiếm lấy mọi thứ. Nó dạy bạn biết chỗ nào nên
              buông.”
            </blockquote>
            <p className="quote-note">Kỳ đạo — con đường của bàn cờ</p>
            <div className="quote-enso" aria-hidden="true">
              <svg viewBox="0 0 200 200">
                <path
                  d="M100 22a78 78 0 1 1-55 22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="benefits">
            <div className="section-heading">
              <span className="eyebrow">Điều bạn mang về</span>
              <h2>Không chỉ là một trò chơi.</h2>
            </div>
            <ul className="benefit-list">
              {benefits.map((benefit, index) => (
                <li key={benefit}>
                  <span className="benefit-index">0{index + 1}</span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
            <a className="btn btn-secondary" href="#/hoc">
              <Brain size={18} aria-hidden="true" />
              Vào Học viện Kỳ Đạo
            </a>
          </div>
        </div>
      </section>

      <section className="section home-cta">
        <div className="container">
          <div className="cta-band">
            <div className="cta-copy">
              <span className="eyebrow">Sẵn sàng?</span>
              <h2>Chọn một bàn cờ. Rồi để nước đầu tiên dẫn đường.</h2>
              <p>
                {GAME_CATALOG.length} bàn cờ, tất cả đều miễn phí. Bạn có thể học luật trước,
                hoặc vào chơi ngay và để AI nhắc bạn khi cần.
              </p>
            </div>
            <div className="cta-actions">
              <a className="btn btn-primary btn-lg" href="#/tro-choi">
                <GameController size={19} aria-hidden="true" />
                Chọn bàn cờ
              </a>
              <a className="btn btn-ghost" href="#/hoc">
                <Books size={17} aria-hidden="true" />
                Học viện Kỳ Đạo
              </a>
              <a className="btn btn-ghost" href="#/online">
                <UsersThree size={18} aria-hidden="true" />
                Chơi online
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

import {
  ArrowRight,
  Brain,
  CheckCircle,
  DeviceMobile,
  GameController,
  HandPointing,
  Robot,
  UsersThree,
} from '@phosphor-icons/react'
import { Board } from '../components/Board'
import { lessons } from '../lib/lessons'
import { useProgress } from '../lib/progress'
import {
  BLACK,
  WHITE,
  createGame,
  indexOf,
  type SetupStone,
} from '../lib/go'

const heroSetup: SetupStone[] = [
  { index: indexOf(9, 2, 2), color: BLACK },
  { index: indexOf(9, 6, 6), color: WHITE },
  { index: indexOf(9, 6, 2), color: BLACK },
  { index: indexOf(9, 2, 6), color: WHITE },
  { index: indexOf(9, 3, 3), color: BLACK },
  { index: indexOf(9, 5, 5), color: WHITE },
  { index: indexOf(9, 4, 4), color: BLACK },
]
const heroGame = createGame(9, { setup: heroSetup, toPlay: WHITE })

const features = [
  {
    icon: GameController,
    title: 'Năm bộ môn, một nơi',
    text: 'Cờ vây, caro, cờ vua, cờ tướng và shogi. Mỗi game có bàn cờ riêng, luật đầy đủ, AI ba mức độ và lộ trình học tương tác.',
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

export function Home() {
  const { firstIncomplete, count, total, isComplete } = useProgress()
  const progressPercent = Math.round((count / total) * 100)
  const allComplete = count >= total

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Kỳ Đạo · Năm bàn cờ</span>
            <h1>
              Năm bàn cờ.
              <br />
              <em>Một con đường.</em>
            </h1>
            <p className="hero-lead">
              Cờ vây, caro, cờ vua, cờ tướng và shogi — tất cả trong một nơi.
              Học luật bằng thế cờ tương tác, chơi với AI vừa sức, hoặc rủ bạn
              qua phòng online bằng mã phòng. Không cần tài khoản, không quảng cáo.
            </p>

            <div className="hero-actions">
              <a className="btn btn-primary btn-lg" href="#/tro-choi">
                Khám phá năm bàn cờ
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </a>
              <a className="btn btn-secondary btn-lg" href="#/choi">
                <GameController size={19} aria-hidden="true" />
                Chơi cờ vây
              </a>
            </div>

            <ul className="hero-meta" aria-label="Điểm nổi bật">
              <li>
                <CheckCircle size={16} weight="fill" aria-hidden="true" />
                5 bộ môn · 28 bài học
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
                  {count > 0
                    ? `Bạn đã hoàn thành ${count}/${total} bài cờ vây`
                    : 'Lộ trình cờ vây 8 bài, bắt đầu từ con số 0'}
                </span>
                <span>{progressPercent}%</span>
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
                aria-label="Tiến độ học cờ vây"
              >
                <span style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-board">
              <Board
                size={9}
                board={heroGame.board}
                toPlay={WHITE}
                lastMove={indexOf(9, 4, 4)}
                readOnly
                ariaLabel="Sơ đồ khai cuộc cờ vây 9 nhân 9"
              />
              <span className="hero-chip hero-chip-top">9×9 · khai cuộc</span>
              <span className="hero-chip hero-chip-bottom">
                Góc trước, cạnh sau
              </span>
            </div>
            <div className="hero-enso" aria-hidden="true">
              <svg viewBox="0 0 200 200">
                <path
                  d="M100 20a80 80 0 1 1-57 23"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className="section home-features" aria-labelledby="features-title">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Vì sao là Kỳ Đạo?</span>
            <h2 id="features-title">
              Năm bàn cờ, năm cách rèn luyện.
            </h2>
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

      <section className="section home-path" aria-labelledby="path-title">
        <div className="container">
          <div className="path-header">
            <div className="section-heading">
              <span className="eyebrow">Lộ trình cờ vây</span>
              <h2 id="path-title">Từ nước đầu tiên đến ván đấu đầu tiên.</h2>
              <p>
                Tám bài cờ vây, mỗi bài có một thế cờ để bạn thử ngay. Hoàn
                thành bài nào, tiến độ được lưu trên trình duyệt của bạn.
              </p>
              <p className="path-crosslinks">
                Muốn đổi bàn? Học luật{' '}
                <a href="#/caro/hoc">caro</a>, <a href="#/chess/hoc">cờ vua</a>
                , <a href="#/xiangqi/hoc">cờ tướng</a> hoặc{' '}
                <a href="#/shogi/hoc">shogi</a>.
              </p>
            </div>
            <div className="path-progress" aria-label="Tiến độ lộ trình">
              <span className="path-progress-count">
                {count}/{total}
              </span>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <span style={{ width: `${progressPercent}%` }} />
              </div>
              <a className="text-link" href={`#/hoc/${firstIncomplete}`}>
                {allComplete
                  ? 'Xem lại từ bài 1'
                  : count > 0
                    ? 'Tiếp tục bài tiếp theo'
                    : 'Bắt đầu bài 1'}
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lesson-grid">
            {lessons.map((lesson) => {
              const complete = isComplete(lesson.id)
              return (
                <a
                  className={`lesson-card ${complete ? 'is-complete' : ''}`}
                  href={`#/hoc/${lesson.id}`}
                  key={lesson.id}
                >
                  <div className="lesson-card-top">
                    <span className="lesson-number">
                      {String(lesson.number).padStart(2, '0')}
                    </span>
                    {complete ? (
                      <span className="lesson-check" aria-label="Đã hoàn thành">
                        <CheckCircle size={20} weight="fill" aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="lesson-duration">{lesson.duration}</span>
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
            <a className="btn btn-secondary" href={`#/hoc/${firstIncomplete}`}>
              <Brain size={18} aria-hidden="true" />
              Bắt đầu rèn luyện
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
                Năm bàn cờ, tất cả đều miễn phí. Bạn có thể học luật trước,
                hoặc vào chơi ngay và để AI nhắc bạn khi cần.
              </p>
            </div>
            <div className="cta-actions">
              <a className="btn btn-primary btn-lg" href="#/tro-choi">
                <GameController size={19} aria-hidden="true" />
                Chọn bàn cờ
              </a>
              <a className="btn btn-ghost" href="#/hoc/ban-co">
                Học cờ vây
                <ArrowRight size={16} aria-hidden="true" />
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

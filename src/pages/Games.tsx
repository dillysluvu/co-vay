import {
  ArrowRight,
  Books,
  Circle,
  Crown,
  Flag,
  GameController,
  GridFour,
  Horse,
  Robot,
  Sparkle,
  UsersThree,
} from '@phosphor-icons/react'

interface GameCard {
  id: string
  name: string
  hanTu: string
  tagline: string
  description: string
  playHref: string
  learnHref: string
  board: string
  pieces: string
  goal: string
  lessons: string
  accent: string
  icon: typeof Circle
  thumb: 'go' | 'caro' | 'chess' | 'xiangqi' | 'shogi'
}

const GAMES: GameCard[] = [
  {
    id: 'go',
    name: 'Cờ vây',
    hanTu: '圍棋',
    tagline: 'Đấu đất, không chỉ ăn quân',
    description:
      'Bàn 9×9, 13×13 hoặc 19×19. Đặt quân để giành lãnh thổ, bắt nhóm quân hết khí và học cách cân bằng giữa tấn công với buông bỏ.',
    playHref: '#/choi',
    learnHref: '#/hoc/ban-co',
    board: '9×9 · 13×13 · 19×19',
    pieces: 'Quân đen & trắng',
    goal: 'Nhiều lãnh thổ hơn sau khi đếm điểm',
    lessons: '8 bài tương tác',
    accent: 'jade',
    icon: Circle,
    thumb: 'go',
  },
  {
    id: 'caro',
    name: 'Caro',
    hanTu: '五子棋',
    tagline: 'Năm quân trên một đường',
    description:
      'Bàn 15×15. Ai nối được năm quân liên tiếp trước sẽ thắng. AI biết chặn bốn, mở ba và nhìn trước hai nước.',
    playHref: '#/caro',
    learnHref: '#/caro/hoc',
    board: '15×15',
    pieces: 'Quân đen & trắng',
    goal: 'Nối đủ 5 quân theo hàng, cột hoặc chéo',
    lessons: '5 bài tương tác',
    accent: 'amber',
    icon: GridFour,
    thumb: 'caro',
  },
  {
    id: 'chess',
    name: 'Cờ vua',
    hanTu: '國際象棋',
    tagline: 'Chiếu hết trong im lặng',
    description:
      'Luật FIDE đầy đủ: nhập thành, phong cấp, bắt tốt qua đường, chiếu hết và hòa. AI minimax ba mức độ, có gợi ý nước đi hợp lệ.',
    playHref: '#/chess',
    learnHref: '#/chess/hoc',
    board: '8×8',
    pieces: '16 quân mỗi bên',
    goal: 'Chiếu hết vua đối phương',
    lessons: '5 bài tương tác',
    accent: 'slate',
    icon: Horse,
    thumb: 'chess',
  },
  {
    id: 'xiangqi',
    name: 'Cờ tướng',
    hanTu: '象棋',
    tagline: 'Cung tướng và sông giới',
    description:
      'Bàn 9×10 với cung tướng, sông và pháo. Luật đầy đủ: mã cản chân, tượng không qua sông, pháo cần ngòi, tướng không đối mặt.',
    playHref: '#/xiangqi',
    learnHref: '#/xiangqi/hoc',
    board: '9×10',
    pieces: '16 quân mỗi bên',
    goal: 'Chiếu hết hoặc bắt tướng đối phương',
    lessons: '5 bài tương tác',
    accent: 'red',
    icon: Flag,
    thumb: 'xiangqi',
  },
  {
    id: 'shogi',
    name: 'Shogi',
    hanTu: '将棋',
    tagline: 'Quân bị bắt đổi phe',
    description:
      'Cờ Nhật 9×9 với phong cấp và thả quân. Quân bị bắt trở thành quân trong tay bạn — ván cờ có thể đổi chiều bất cứ lúc nào.',
    playHref: '#/shogi',
    learnHref: '#/shogi/hoc',
    board: '9×9',
    pieces: '20 quân mỗi bên + quân trong tay',
    goal: 'Chiếu hết vua đối phương',
    lessons: '5 bài tương tác',
    accent: 'indigo',
    icon: Crown,
    thumb: 'shogi',
  },
]

function Thumb({ kind }: { kind: GameCard['thumb'] }) {
  if (kind === 'go') {
    return (
      <svg viewBox="0 0 120 120" className="game-thumb-svg" aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#d9a868" />
        <g stroke="#5a4128" strokeOpacity=".45" strokeWidth="1.2">
          {[20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <path d={`M${v} 12V108`} />
              <path d={`M12 ${v}H108`} />
            </g>
          ))}
        </g>
        <circle cx="51" cy="49" r="14" fill="#080808" />
        <circle cx="46" cy="44" r="4" fill="#fff" fillOpacity=".18" />
        <circle cx="71" cy="71" r="13" fill="#faf5e9" stroke="#b7a98f" />
      </svg>
    )
  }
  if (kind === 'caro') {
    return (
      <svg viewBox="0 0 120 120" className="game-thumb-svg" aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#f0e4cd" />
        <g stroke="#c9b18d" strokeWidth="1">
          {[15, 30, 45, 60, 75, 90, 105].map((v) => (
            <g key={v}>
              <path d={`M${v} 8V112`} />
              <path d={`M8 ${v}H112`} />
            </g>
          ))}
        </g>
        {[
          [30, 45],
          [45, 45],
          [60, 45],
          [75, 45],
        ].map(([x, y]) => (
          <circle key={`b${x}`} cx={x} cy={y} r="7" fill="#111" />
        ))}
        {[
          [45, 60],
          [60, 60],
          [75, 60],
        ].map(([x, y]) => (
          <circle
            key={`w${x}`}
            cx={x}
            cy={y}
            r="7"
            fill="#fffdf8"
            stroke="#a9977c"
          />
        ))}
        <circle cx="90" cy="60" r="7" fill="#111" />
        <rect
          x="72"
          y="42"
          width="6"
          height="6"
          rx="1"
          fill="none"
          stroke="#c2410c"
          strokeWidth="2"
        />
      </svg>
    )
  }
  if (kind === 'chess') {
    return (
      <svg viewBox="0 0 120 120" className="game-thumb-svg" aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#f0d9b5" />
        {Array.from({ length: 16 }, (_, i) => {
          const x = (i % 4) * 30
          const y = Math.floor(i / 4) * 30
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="30"
              height="30"
              fill={(i + Math.floor(i / 4)) % 2 === 0 ? '#f0d9b5' : '#b58863'}
            />
          )
        })}
        <text
          x="60"
          y="86"
          textAnchor="middle"
          fontSize="62"
          fill="#141414"
          fontFamily="serif"
        >
          ♞
        </text>
        <text
          x="88"
          y="112"
          textAnchor="middle"
          fontSize="30"
          fill="#faf6ec"
          stroke="#7a6852"
          strokeWidth=".6"
          fontFamily="serif"
        >
          ♔
        </text>
      </svg>
    )
  }
  if (kind === 'xiangqi') {
    return (
      <svg viewBox="0 0 120 120" className="game-thumb-svg" aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#e8c48f" />
        <g stroke="#6b4a2a" strokeOpacity=".55" strokeWidth="1.2">
          {[20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <path d={`M${v} 14V106`} />
              <path d={`M14 ${v}H106`} />
            </g>
          ))}
          <path d="M40 20l40 40M80 20L40 60M40 60l40 40M80 60L40 100" />
        </g>
        <circle cx="40" cy="40" r="15" fill="#f7e7c8" stroke="#9c2b1b" strokeWidth="2" />
        <text
          x="40"
          y="47"
          textAnchor="middle"
          fontSize="18"
          fill="#9c2b1b"
          fontFamily="serif"
          fontWeight="700"
        >
          帥
        </text>
        <circle cx="80" cy="80" r="15" fill="#f7e7c8" stroke="#1f2937" strokeWidth="2" />
        <text
          x="80"
          y="87"
          textAnchor="middle"
          fontSize="18"
          fill="#1f2937"
          fontFamily="serif"
          fontWeight="700"
        >
          將
        </text>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 120 120" className="game-thumb-svg" aria-hidden="true">
      <rect width="120" height="120" rx="18" fill="#e9d3a8" />
      <g stroke="#b08a53" strokeWidth="1">
        {[15, 30, 45, 60, 75, 90, 105].map((v) => (
          <g key={v}>
            <path d={`M${v} 8V112`} />
            <path d={`M8 ${v}H112`} />
          </g>
        ))}
      </g>
      <path d="M28 24h34l6 8-6 24H28l-6-24z" fill="#c99551" stroke="#7a5426" />
      <text
        x="45"
        y="43"
        textAnchor="middle"
        fontSize="20"
        fill="#2b1c0c"
        fontFamily="serif"
        fontWeight="700"
      >
        王
      </text>
      <path d="M62 64h34l6 8-6 24H62l-6-24z" fill="#b47a35" stroke="#6b4720" transform="rotate(180 79 80)" />
      <text
        x="79"
        y="83"
        textAnchor="middle"
        fontSize="20"
        fill="#fdf4e3"
        fontFamily="serif"
        fontWeight="700"
      >
        玉
      </text>
    </svg>
  )
}

const COMPARISON = [
  {
    name: 'Cờ vây',
    board: '9×9 / 13×13 / 19×19',
    start: 'Bàn trống',
    first: 'Đen',
    goal: 'Nhiều lãnh thổ hơn',
    special: 'Khí, ko, đếm điểm',
  },
  {
    name: 'Caro',
    board: '15×15',
    start: 'Bàn trống',
    first: 'Đen',
    goal: 'Nối 5 quân',
    special: 'Chặn 3, chặn 4, đòn đôi',
  },
  {
    name: 'Cờ vua',
    board: '8×8',
    start: 'Thế cờ chuẩn',
    first: 'Trắng',
    goal: 'Chiếu hết',
    special: 'Nhập thành, phong cấp, en passant',
  },
  {
    name: 'Cờ tướng',
    board: '9×10',
    start: 'Thế cờ chuẩn',
    first: 'Đỏ',
    goal: 'Chiếu hết tướng',
    special: 'Cung tướng, sông, pháo cần ngòi',
  },
  {
    name: 'Shogi',
    board: '9×9',
    start: 'Thế cờ chuẩn',
    first: 'Sente (dưới)',
    goal: 'Chiếu hết vua',
    special: 'Phong cấp, thả quân, quân đổi phe',
  },
]

export function Games() {
  return (
    <div className="games-page">
      <section className="games-hero">
        <div className="container games-hero-grid">
          <div>
            <span className="eyebrow">Kỳ Đạo · Bộ sưu tập</span>
            <h1>
              Năm bàn cờ.
              <br />
              <em>Một con đường.</em>
            </h1>
            <p className="hero-lead">
              Mỗi bàn cờ dạy một cách nghĩ khác nhau. Chọn một bàn để chơi với
              máy, học luật bằng thế cờ tương tác, hoặc rủ bạn qua phòng online
              bằng mã phòng.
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
                Chọn bàn cờ
              </button>
              <a className="btn btn-secondary btn-lg" href="#/online">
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
                28 bài học tương tác
              </li>
              <li>
                <Sparkle size={16} weight="fill" aria-hidden="true" />
                Không cần tài khoản
              </li>
            </ul>
          </div>
          <div className="games-hero-art" aria-hidden="true">
            <div className="games-hero-orbit games-hero-orbit-1">
              <span>五</span>
            </div>
            <div className="games-hero-orbit games-hero-orbit-2">
              <span>棋</span>
            </div>
            <div className="games-hero-seal">
              <span className="games-hero-seal-top">KỲ</span>
              <span className="games-hero-seal-main">棋</span>
              <span className="games-hero-seal-bottom">ĐẠO</span>
            </div>
            <span className="games-hero-note">năm bàn cờ · một con đường</span>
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
              độ học được lưu ngay trên trình duyệt của bạn.
            </p>
          </div>

          <div className="game-grid">
            {GAMES.map((game) => {
              const Icon = game.icon
              return (
                <article className={`game-card is-${game.accent}`} key={game.id}>
                  <div className="game-card-visual">
                    <Thumb kind={game.thumb} />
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
                        <dd>{game.lessons}</dd>
                      </div>
                    </dl>
                    <div className="game-card-actions">
                      <a className="btn btn-primary btn-sm" href={game.playHref}>
                        Chơi ngay
                        <ArrowRight size={15} weight="bold" aria-hidden="true" />
                      </a>
                      <a className="btn btn-ghost btn-sm" href={game.learnHref}>
                        <Books size={16} aria-hidden="true" />
                        Học luật
                      </a>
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
            <h2 id="compare-title">Năm luật chơi, năm nhịp suy nghĩ.</h2>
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
                {COMPARISON.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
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

      <section className="section games-cta">
        <div className="container">
          <div className="cta-band">
            <div className="cta-copy">
              <span className="eyebrow">Sẵn sàng?</span>
              <h2>Chọn một bàn cờ. Rồi để nước đầu tiên dẫn đường.</h2>
              <p>
                Bạn có thể chơi ngay với máy, hoặc mở phòng online và gửi mã cho
                bạn bè. Không cần tài khoản, không quảng cáo.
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
              <a className="btn btn-ghost" href="#/hoc/ban-co">
                Học cờ vây
                <ArrowRight size={16} aria-hidden="true" />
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

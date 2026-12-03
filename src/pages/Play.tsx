import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  Books,
  CheckCircle,
  Flag,
  GameController,
  HandPointing,
  Info,
  Lightbulb,
  Robot,
  SpeakerHigh,
  SpeakerSlash,
  Trophy,
  UsersThree,
  WarningCircle,
  X,
} from '@phosphor-icons/react'
import { Board } from '../components/Board'
import { GameTabs } from '../components/GameTabs'
import { PlayBoardNav } from '../components/PlayBoardNav'
import {
  AI_LEVELS,
  aiLevelDescription,
  aiLevelLabel,
  type AILevel,
} from '../lib/ai'
import { computeGoMoveAsync } from '../lib/aiClient'
import {
  BLACK,
  WHITE,
  computeScore,
  createGame,
  finishScoring,
  passTurn,
  playMove,
  pointLabel,
  resign,
  resumeGame,
  scoreText,
  simulateMove,
  toggleDeadGroup,
  undo,
  type GameState,
  type Player,
} from '../lib/go'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'

type Opponent = 'ai' | 'human'

interface PlaySettings {
  size: 9 | 13 | 19
  opponent: Opponent
  level: AILevel
  playerColor: Player
}

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

const SETTINGS_KEY = 'covy.play.settings.v1'
const DEFAULT_SETTINGS: PlaySettings = {
  size: 9,
  opponent: 'ai',
  level: 'casual',
  playerColor: BLACK,
}

const TIPS = [
  'Trước khi đi, hãy đếm khí của nhóm quân gần nhất — của bạn và của đối phương.',
  'Góc là nơi dễ tạo lãnh thổ nhất. Đừng vội kéo quân ra giữa bàn.',
  'Một nước đi tốt vừa cứu quân mình, vừa đe dọa quân đối phương.',
  'Đừng chỉ nhìn nước đi cuối. Hãy nhìn những nhóm quân đang thiếu khí.',
  'Hai mắt riêng biệt giúp nhóm quân sống. Đừng để đối phương lấp mắt.',
  'Bỏ lượt là một nước hợp lệ — nhưng chỉ khi bạn tin thế cờ đã ổn.',
]

function normalizeSettings(value: unknown): PlaySettings {
  if (!value || typeof value !== 'object') return DEFAULT_SETTINGS
  const candidate = value as Partial<PlaySettings>
  return {
    size:
      candidate.size === 9 || candidate.size === 13 || candidate.size === 19
        ? candidate.size
        : DEFAULT_SETTINGS.size,
    opponent: candidate.opponent === 'human' ? 'human' : 'ai',
    level:
      candidate.level === 'beginner' ||
      candidate.level === 'casual' ||
      candidate.level === 'intermediate'
        ? candidate.level
        : DEFAULT_SETTINGS.level,
    playerColor:
      candidate.playerColor === WHITE ? WHITE : BLACK,
  }
}

function komiFor(size: number): number {
  return size === 19 ? 7.5 : 6.5
}

function playerName(player: Player): string {
  return player === BLACK ? 'Đen' : 'Trắng'
}

function capturedName(player: Player): string {
  return player === BLACK ? 'trắng' : 'đen'
}

function resultLabel(winner: Player | 'draw'): string {
  if (winner === 'draw') return 'Hòa'
  return winner === BLACK ? 'Đen thắng' : 'Trắng thắng'
}

export function Play() {
  const [storedSettings, setSettings] = usePersistedState<PlaySettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
  )
  const settings = normalizeSettings(storedSettings)
  const [game, setGame] = useState<GameState>(() =>
    createGame(settings.size, { komi: komiFor(settings.size) }),
  )
  const [draft, setDraft] = useState<PlaySettings>(settings)
  const [deadStones, setDeadStones] = useState<Set<number>>(new Set())
  const [aiThinking, setAiThinking] = useState(false)
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [newGameOpen, setNewGameOpen] = useState(false)
  const newGameDialogRef = useRef<HTMLDialogElement>(null)
  const resultDialogRef = useRef<HTMLDialogElement>(null)

  const isPlayerTurn =
    settings.opponent === 'human' || game.toPlay === settings.playerColor
  const showScore =
    game.phase === 'scoring' ||
    (game.phase === 'finished' && game.result?.reason === 'score')
  const score = useMemo(
    () =>
      showScore
        ? computeScore(game.board, game.size, deadStones, game.komi)
        : null,
    [showScore, game.board, game.size, deadStones, game.komi],
  )
  const tip = TIPS[Math.floor(game.moveNumber / 8) % TIPS.length]

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (
      settings.opponent !== 'ai' ||
      game.phase !== 'playing' ||
      game.toPlay === settings.playerColor ||
      newGameOpen
    ) {
      return
    }

    let cancelled = false
    setAiThinking(true)
    const current = game
    computeGoMoveAsync(current, settings.level)
      .then((move) => {
        if (cancelled || current.phase !== 'playing') return
        if (move.index === null) {
          const result = passTurn(current)
          if (result.ok) {
            setGame(result.state)
            setToast({ message: 'Máy bỏ lượt.', type: 'info' })
          }
        } else {
          const result = playMove(current, move.index)
          if (result.ok) {
            setGame(result.state)
            const captured = result.captured?.length ?? 0
            if (captured > 0) {
              playCaptureSound()
              setToast({
                message: `Máy bắt ${captured} quân ${capturedName(current.toPlay)}.`,
                type: 'info',
              })
            } else {
              playStoneSound()
            }
          } else {
            const fallback = passTurn(current)
            if (fallback.ok) setGame(fallback.state)
          }
        }
      })
      .finally(() => {
        if (!cancelled) setAiThinking(false)
      })

    return () => {
      cancelled = true
      setAiThinking(false)
    }
  }, [
    game,
    settings.opponent,
    settings.playerColor,
    settings.level,
    newGameOpen,
  ])

  useEffect(() => {
    if (
      game.phase === 'finished' &&
      resultDialogRef.current &&
      !resultDialogRef.current.open
    ) {
      resultDialogRef.current.showModal()
    }
  }, [game.phase])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (document.querySelector('dialog[open]')) return

      const key = event.key.toLowerCase()
      if (key === 'p') {
        event.preventDefault()
        handlePass()
      }
      if (key === 'u') {
        event.preventDefault()
        handleUndo()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
  }

  function handlePlay(index: number) {
    if (game.phase !== 'playing' || aiThinking || !isPlayerTurn) return
    const result = playMove(game, index)
    if (!result.ok) {
      showToast(result.error ?? 'Nước đi không hợp lệ.', 'error')
      playInvalidSound()
      return
    }

    setGame(result.state)
    const captured = result.captured?.length ?? 0
    if (captured > 0) {
      playCaptureSound()
      showToast(
        `Bắt ${captured} quân ${capturedName(game.toPlay)}.`,
        'success',
      )
    } else {
      playStoneSound()
    }
  }

  function handlePass() {
    if (game.phase !== 'playing' || aiThinking || !isPlayerTurn) return
    const result = passTurn(game)
    if (!result.ok) {
      showToast(result.error ?? 'Không thể bỏ lượt lúc này.', 'error')
      return
    }
    setGame(result.state)
    if (result.state.phase === 'scoring') {
      showToast('Hai bên đã bỏ lượt. Cùng đếm điểm.', 'info')
    } else {
      showToast(
        settings.opponent === 'ai'
          ? 'Bạn bỏ lượt.'
          : `${playerName(game.toPlay)} bỏ lượt.`,
        'info',
      )
    }
  }

  function handleUndo() {
    if (aiThinking) return
    if (game.snapshots.length === 0) {
      showToast('Không còn nước để hoàn tác.', 'info')
      return
    }
    if (
      settings.opponent === 'ai' &&
      game.phase === 'playing' &&
      game.toPlay !== settings.playerColor
    ) {
      return
    }

    resultDialogRef.current?.close()
    let next = undo(game)
    let guard = 0
    while (
      next &&
      settings.opponent === 'ai' &&
      next.toPlay !== settings.playerColor &&
      next.snapshots.length > 0 &&
      guard < 2
    ) {
      next = undo(next)
      guard += 1
    }

    if (!next) {
      showToast('Không còn nước để hoàn tác.', 'info')
      return
    }

    setGame(next)
    setDeadStones(new Set())
    setConfirmResign(false)
    playStoneSound()
    showToast('Đã hoàn tác nước đi.', 'info')
  }

  function handleResign() {
    if (game.phase !== 'playing' || aiThinking) return
    const color =
      settings.opponent === 'ai' ? settings.playerColor : game.toPlay
    setGame(resign(game, color))
    setConfirmResign(false)
    showToast('Ván đấu kết thúc bằng đầu hàng.', 'info')
  }

  function handleToggleDead(index: number) {
    setDeadStones((previous) =>
      toggleDeadGroup(game.board, game.size, index, previous),
    )
    playStoneSound()
  }

  function handleFinishScoring() {
    setGame(finishScoring(game, deadStones))
    playSuccessSound()
    showToast('Đã chốt kết quả.', 'success')
  }

  function handleResume() {
    setGame(resumeGame(game))
    setDeadStones(new Set())
    showToast('Tiếp tục chơi.', 'info')
  }

  function openNewGame() {
    setDraft(settings)
    setNewGameOpen(true)
    newGameDialogRef.current?.showModal()
  }

  function closeNewGame() {
    newGameDialogRef.current?.close()
    setNewGameOpen(false)
  }

  function startNewGame() {
    const next = normalizeSettings(draft)
    resultDialogRef.current?.close()
    setSettings(next)
    setGame(createGame(next.size, { komi: komiFor(next.size) }))
    setDeadStones(new Set())
    setAiThinking(false)
    setConfirmResign(false)
    setToast(null)
    closeNewGame()
  }

  function updateDraft(patch: Partial<PlaySettings>) {
    setDraft((previous) => ({ ...previous, ...patch }))
  }

  const blackActive = game.phase === 'playing' && game.toPlay === BLACK
  const whiteActive = game.phase === 'playing' && game.toPlay === WHITE
  const winner = game.result?.winner

  const playerLabel = (color: Player) => {
    if (settings.opponent === 'human') {
      return color === BLACK ? 'Người chơi 1' : 'Người chơi 2'
    }
    return color === settings.playerColor ? 'Bạn' : 'Máy'
  }

  const statusText = () => {
    if (game.phase === 'scoring') {
      return 'Hai bên đã bỏ lượt — đang đếm điểm.'
    }
    if (game.phase === 'finished') {
      return 'Ván đấu đã kết thúc.'
    }
    if (aiThinking) {
      return 'Máy đang suy nghĩ...'
    }
    if (settings.opponent === 'ai') {
      return game.toPlay === settings.playerColor
        ? 'Lượt của bạn.'
        : 'Lượt của máy.'
    }
    return `Lượt ${playerName(game.toPlay)}.`
  }

  const resultSubtitle = () => {
    if (!game.result) return ''
    if (game.result.reason === 'resign') {
      const loser =
        game.result.winner === BLACK ? 'Trắng' : 'Đen'
      return `${loser} đã đầu hàng.`
    }
    return `Kết quả sau khi đếm điểm · komi ${scoreText(game.komi)}.`
  }

  return (
    <div className="play-page">
      <PlayBoardNav active="go" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Cờ vây · 9×9 · 13×13 · 19×19</span>
          <h1>Chơi cờ vây.</h1>
          <p>
            Một ván 9×9 chỉ mất vài phút. Chọn độ khó, đặt quân, và để bàn cờ
            dạy bạn những điều luật không thể nói hết.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/co-vay/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <a className="btn btn-ghost" href="#/online?game=go">
            <UsersThree size={18} aria-hidden="true" />
            Chơi online
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/co-vay" learnHref="#/co-vay/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ ván đấu">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">
                Bàn {game.size}×{game.size}
              </span>
              <span className="pill">
                <span
                  className={`turn-dot ${game.toPlay === BLACK ? 'is-black' : 'is-white'}`}
                  aria-hidden="true"
                />
                Lượt {playerName(game.toPlay)}
              </span>
              {aiThinking && (
                <span className="pill pill-accent">
                  <span className="thinking-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  Máy đang nghĩ
                </span>
              )}
              {game.phase === 'scoring' && (
                <span className="pill pill-accent">Đang đếm điểm</span>
              )}
              {game.phase === 'finished' && (
                <span className="pill pill-jade">Đã kết thúc</span>
              )}
            </div>
            <div className="play-board-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSound(!sound)}
                aria-pressed={sound}
                aria-label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
                title={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
              >
                {sound ? (
                  <SpeakerHigh size={18} aria-hidden="true" />
                ) : (
                  <SpeakerSlash size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {game.phase === 'scoring' && (
            <div className="scoring-banner" role="status">
              <div className="scoring-copy">
                <span className="scoring-label">Đếm điểm</span>
                <p>
                  Nhấn vào một quân để đánh dấu cả nhóm là quân chết. Khi đã
                  đồng ý, chốt kết quả.
                </p>
                {deadStones.size > 0 && (
                  <span className="scoring-dead-count">
                    Đã đánh dấu {deadStones.size} quân chết
                  </span>
                )}
              </div>
              <div className="scoring-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResume}
                >
                  Tiếp tục chơi
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleFinishScoring}
                >
                  Chốt kết quả
                </button>
              </div>
            </div>
          )}

          <Board
            size={game.size}
            board={game.board}
            toPlay={game.toPlay}
            lastMove={game.lastMove}
            ko={game.ko}
            deadStones={deadStones}
            scoring={showScore}
            disabled={
              game.phase !== 'playing' ||
              aiThinking ||
              (settings.opponent === 'ai' &&
                game.toPlay !== settings.playerColor)
            }
            isLegal={(index) =>
              simulateMove(game.board, game.size, game.toPlay, index, game.ko)
                .legal
            }
            onPlay={handlePlay}
            onToggleDead={
              game.phase === 'scoring' ? handleToggleDead : undefined
            }
          />

          <div className="play-board-foot">
            <span>Tọa độ A–T, bỏ chữ I</span>
            <span className="board-shortcuts">
              <kbd>←↑→↓</kbd> di chuyển · <kbd>Enter</kbd> đặt quân ·{' '}
              <kbd>P</kbd> bỏ lượt · <kbd>U</kbd> hoàn tác
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label="Thông tin ván đấu">
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${blackActive ? 'is-active' : ''} ${
                winner === BLACK ? 'is-winner' : ''
              }`}
            >
              <span className="stone stone-black" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  Đen
                  <span>{playerLabel(BLACK)}</span>
                </div>
                <div className="player-meta">
                  Bắt được {game.captures[BLACK]} quân
                </div>
              </div>
              {blackActive && <span className="turn-badge">Lượt</span>}
              {winner === BLACK && <Trophy size={18} weight="fill" aria-label="Thắng" />}
            </div>
            <div
              className={`player-row ${whiteActive ? 'is-active' : ''} ${
                winner === WHITE ? 'is-winner' : ''
              }`}
            >
              <span className="stone stone-white" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  Trắng
                  <span>{playerLabel(WHITE)}</span>
                </div>
                <div className="player-meta">
                  Bắt được {game.captures[WHITE]} quân · komi{' '}
                  {scoreText(game.komi)}
                </div>
              </div>
              {whiteActive && <span className="turn-badge">Lượt</span>}
              {winner === WHITE && <Trophy size={18} weight="fill" aria-label="Thắng" />}
            </div>
          </section>

          <section className="play-status card" aria-label="Điều khiển ván đấu">
            <div className="status-line">
              <span
                className={`status-dot ${
                  game.phase === 'playing' ? 'is-live' : 'is-idle'
                }`}
                aria-hidden="true"
              />
              <p>{statusText()}</p>
            </div>

            <div className="control-grid">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePass}
                disabled={
                  game.phase !== 'playing' || aiThinking || !isPlayerTurn
                }
              >
                <HandPointing size={17} aria-hidden="true" />
                Bỏ lượt
                <kbd>P</kbd>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleUndo}
                disabled={
                  aiThinking ||
                  game.snapshots.length === 0 ||
                  (settings.opponent === 'ai' &&
                    game.phase === 'playing' &&
                    game.toPlay !== settings.playerColor)
                }
              >
                <ArrowCounterClockwise size={17} aria-hidden="true" />
                Hoàn tác
                <kbd>U</kbd>
              </button>
              <button
                type="button"
                className="btn btn-ghost danger-text"
                onClick={() => setConfirmResign(true)}
                disabled={
                  game.phase !== 'playing' || aiThinking || !isPlayerTurn
                }
              >
                <Flag size={16} aria-hidden="true" />
                Đầu hàng
              </button>
            </div>

            {confirmResign && (
              <div className="resign-confirm" role="alert">
                <p>Đầu hàng sẽ kết thúc ván ngay. Chắc chắn chứ?</p>
                <div className="resign-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmResign(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleResign}
                  >
                    Đầu hàng
                  </button>
                </div>
              </div>
            )}
          </section>

          {showScore && score && (
            <section className="score-panel card" aria-labelledby="score-title">
              <div className="panel-heading">
                <span id="score-title">
                  {game.phase === 'finished' ? 'Kết quả' : 'Điểm tạm tính'}
                </span>
                <span className="pill pill-accent">
                  {game.phase === 'finished' ? 'Chung cuộc' : 'Đang đếm'}
                </span>
              </div>
              <table className="score-table">
                <caption className="sr-only">Bảng điểm của Đen và Trắng</caption>
                <thead>
                  <tr>
                    <th scope="col">Hạng mục</th>
                    <th scope="col" className={score.winner === BLACK ? 'is-winner' : ''}>
                      Đen
                    </th>
                    <th scope="col" className={score.winner === WHITE ? 'is-winner' : ''}>
                      Trắng
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Quân trên bàn</th>
                    <td>{score.blackStones}</td>
                    <td>{score.whiteStones}</td>
                  </tr>
                  <tr>
                    <th scope="row">Lãnh thổ</th>
                    <td>{score.blackTerritory}</td>
                    <td>{score.whiteTerritory}</td>
                  </tr>
                  <tr>
                    <th scope="row">Komi</th>
                    <td>—</td>
                    <td>{scoreText(score.komi)}</td>
                  </tr>
                  <tr className="score-total">
                    <th scope="row">Tổng</th>
                    <td>{scoreText(score.blackScore)}</td>
                    <td>{scoreText(score.whiteScore)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="score-note">
                {game.phase === 'scoring'
                  ? 'Điểm sẽ thay đổi khi bạn đánh dấu thêm quân chết.'
                  : score.winner === 'draw'
                    ? 'Hòa sau khi đếm điểm.'
                    : `${resultLabel(score.winner)} với cách biệt ${scoreText(score.margin)} điểm.`}
              </p>
            </section>
          )}

          {game.phase === 'finished' && game.result && (
            <section className="result-summary card" aria-label="Kết quả ván đấu">
              <div className="result-summary-icon">
                <Trophy size={22} weight="duotone" aria-hidden="true" />
              </div>
              <div className="result-summary-text">
                <h2>{resultLabel(game.result.winner)}</h2>
                <p>{resultSubtitle()}</p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openNewGame}
              >
                Ván mới
              </button>
            </section>
          )}

          <section className="history-panel card" aria-labelledby="history-title">
            <div className="panel-heading">
              <span id="history-title">Diễn biến</span>
              <span>{game.moveNumber} nước</span>
            </div>
            {game.history.length === 0 ? (
              <p className="history-empty">Đen đi trước. Hãy đặt quân đầu tiên.</p>
            ) : (
              <ol className="history-list">
                {[...game.history]
                  .reverse()
                  .slice(0, 24)
                  .map((move) => (
                    <li key={move.moveNumber}>
                      <span className="history-number">{move.moveNumber}</span>
                      <span
                        className={`history-stone ${
                          move.color === BLACK ? 'is-black' : 'is-white'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="history-move">
                        {move.pass
                          ? 'Bỏ lượt'
                          : pointLabel(game.size, move.index ?? -1)}
                      </span>
                      {move.captured.length > 0 && (
                        <span className="history-capture">
                          +{move.captured.length}
                        </span>
                      )}
                    </li>
                  ))}
              </ol>
            )}
          </section>

          <section className="settings-summary card" aria-label="Cài đặt ván đấu">
            <div>
              <span className="settings-label">Ván hiện tại</span>
              <p>
                Bàn {settings.size}×{settings.size} ·{' '}
                {settings.opponent === 'ai'
                  ? `AI ${aiLevelLabel(settings.level)}`
                  : 'Hai người chơi'}{' '}
                ·{' '}
                {settings.opponent === 'ai'
                  ? `bạn cầm ${playerName(settings.playerColor)}`
                  : 'luân phiên'}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={openNewGame}
            >
              Đổi cài đặt
            </button>
          </section>

          <div className="play-tip">
            <Lightbulb size={19} weight="duotone" aria-hidden="true" />
            <p>
              <strong>Mẹo:</strong> {tip}{' '}
              <a href="#/co-vay/hoc/khi">Ôn về khí</a>
            </p>
          </div>
        </aside>
      </div>

      <dialog
        ref={newGameDialogRef}
        className="modal new-game-modal"
        aria-labelledby="new-game-title"
        onClose={() => setNewGameOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeNewGame()
        }}
      >
        <form
          className="modal-inner"
          onSubmit={(event) => {
            event.preventDefault()
            startNewGame()
          }}
        >
          <div className="modal-head">
            <div>
              <span className="eyebrow">Thiết lập</span>
              <h2 id="new-game-title">Ván mới</h2>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={closeNewGame}
              aria-label="Đóng hộp thoại"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>

          <div className="modal-body">
            <fieldset className="field">
              <legend className="field-label">Kích thước bàn cờ</legend>
              <div className="segmented">
                {[
                  { value: 9, label: '9×9', hint: 'Nhập môn' },
                  { value: 13, label: '13×13', hint: 'Cân bằng' },
                  { value: 19, label: '19×19', hint: 'Cổ điển' },
                ].map((option) => (
                  <label key={option.value} className="size-option">
                    <input
                      type="radio"
                      name="size"
                      value={option.value}
                      checked={draft.size === option.value}
                      onChange={() =>
                        updateDraft({ size: option.value as 9 | 13 | 19 })
                      }
                    />
                    <span>{option.label}</span>
                    <small>{option.hint}</small>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend className="field-label">Đối thủ</legend>
              <div className="choice-grid">
                <label className={`choice-card ${draft.opponent === 'ai' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="opponent"
                    value="ai"
                    checked={draft.opponent === 'ai'}
                    onChange={() => updateDraft({ opponent: 'ai' })}
                  />
                  <Robot size={21} weight="duotone" aria-hidden="true" />
                  <span>
                    <strong>Chơi với máy</strong>
                    <small>AI vừa sức, phản hồi ngay.</small>
                  </span>
                </label>
                <label className={`choice-card ${draft.opponent === 'human' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="opponent"
                    value="human"
                    checked={draft.opponent === 'human'}
                    onChange={() => updateDraft({ opponent: 'human' })}
                  />
                  <UsersThree size={21} weight="duotone" aria-hidden="true" />
                  <span>
                    <strong>Hai người chơi</strong>
                    <small>Cùng một thiết bị, luân phiên.</small>
                  </span>
                </label>
              </div>
            </fieldset>

            <fieldset
              className={`field ${draft.opponent === 'human' ? 'is-disabled' : ''}`}
              disabled={draft.opponent === 'human'}
            >
              <legend className="field-label">Độ khó của máy</legend>
              <div className="level-grid">
                {AI_LEVELS.map((level) => (
                  <label
                    key={level.id}
                    className={`level-option ${draft.level === level.id ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="level"
                      value={level.id}
                      checked={draft.level === level.id}
                      onChange={() => updateDraft({ level: level.id })}
                    />
                    <span>{level.label}</span>
                    <small>{level.description}</small>
                  </label>
                ))}
              </div>
              <p className="field-hint">
                {aiLevelDescription(draft.level)}
              </p>
            </fieldset>

            <fieldset
              className={`field ${draft.opponent === 'human' ? 'is-disabled' : ''}`}
              disabled={draft.opponent === 'human'}
            >
              <legend className="field-label">Bạn cầm quân màu nào?</legend>
              <div className="segmented">
                <label>
                  <input
                    type="radio"
                    name="color"
                    value={BLACK}
                    checked={draft.playerColor === BLACK}
                    onChange={() => updateDraft({ playerColor: BLACK })}
                  />
                  <span className="color-option">
                    <span className="stone stone-black" aria-hidden="true" />
                    Đen
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="color"
                    value={WHITE}
                    checked={draft.playerColor === WHITE}
                    onChange={() => updateDraft({ playerColor: WHITE })}
                  />
                  <span className="color-option">
                    <span className="stone stone-white" aria-hidden="true" />
                    Trắng
                  </span>
                </label>
              </div>
              <p className="field-hint">
                {draft.opponent === 'human'
                  ? 'Đen luôn đi trước trong ván hai người.'
                  : draft.playerColor === BLACK
                    ? 'Bạn đi trước. Komi dành cho trắng.'
                    : 'Máy đi trước. Bạn được cộng komi.'}
              </p>
            </fieldset>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={closeNewGame}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Bắt đầu ván mới
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={resultDialogRef}
        className="modal result-modal"
        aria-labelledby="result-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            resultDialogRef.current?.close()
          }
        }}
      >
        {game.result && (
          <div className="modal-inner">
            <div className="result-hero">
              <span className="result-icon">
                <Trophy size={30} weight="duotone" aria-hidden="true" />
              </span>
              <span className="eyebrow">Kết thúc ván</span>
              <h2 id="result-title">{resultLabel(game.result.winner)}</h2>
              <p>{resultSubtitle()}</p>
            </div>

            {game.result.reason === 'score' &&
              game.result.blackScore !== null &&
              game.result.whiteScore !== null && (
                <div className="result-scores">
                  <div>
                    <span>Đen</span>
                    <strong>{scoreText(game.result.blackScore)}</strong>
                  </div>
                  <div>
                    <span>Trắng</span>
                    <strong>{scoreText(game.result.whiteScore)}</strong>
                  </div>
                </div>
              )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => resultDialogRef.current?.close()}
              >
                Xem bàn cờ
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  resultDialogRef.current?.close()
                  openNewGame()
                }}
              >
                Ván mới
              </button>
            </div>
          </div>
        )}
      </dialog>

      {toast && (
        <div
          className={`toast is-${toast.type}`}
          role="status"
          aria-live="polite"
        >
          {toast.type === 'success' ? (
            <CheckCircle size={19} weight="fill" aria-hidden="true" />
          ) : toast.type === 'error' ? (
            <WarningCircle size={19} weight="fill" aria-hidden="true" />
          ) : (
            <Info size={19} weight="fill" aria-hidden="true" />
          )}
          <p>{toast.message}</p>
        </div>
      )}
    </div>
  )
}

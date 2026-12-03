import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowsDownUp,
  Books,
  CheckCircle,
  Flag,
  GameController,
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
import { GameTabs } from '../components/GameTabs'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { XiangqiBoard } from '../components/XiangqiBoard'
import { XiangqiLessons } from '../components/XiangqiLessons'
import { useUndoShortcut } from '../lib/useUndoShortcut'
import type { GameTab } from '../lib/router'
import {
  applyMove,
  createXiangqiBoard,
  describeMove,
  gameResult,
  isInCheck,
  levelLabel,
  materialBalance,
  otherColor,
  type XqBoard,
  type XqColor,
  type XqLevel,
} from '../lib/xiangqi'
import { computeXiangqiMoveAsync } from '../lib/aiClient'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'

type Opponent = 'ai' | 'human'

interface XiangqiSettings {
  opponent: Opponent
  level: XqLevel
  playerColor: XqColor
}

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

interface LoggedMove {
  from: number
  to: number
  label: string
  captured: boolean
}

const SETTINGS_KEY = 'covy.xiangqi.settings.v1'
const DEFAULT_SETTINGS: XiangqiSettings = {
  opponent: 'ai',
  level: 'casual',
  playerColor: 'r',
}

const TIPS = [
  'Xe thích hàng và cột trống. Hãy mở đường cho xe càng sớm càng tốt.',
  'Pháo cần ngòi để ăn quân. Đừng đặt pháo ở nơi không có quân chắn.',
  'Mã bị khóa nếu có quân ở chân mã. Hãy giữ chân mã của bạn thông thoáng.',
  'Tượng không qua sông, nhưng một tượng tốt có thể bảo vệ cả cung tướng.',
  'Đừng để hai tướng đối mặt. Một nước đi vô tình có thể biến thành thế thua.',
  'Sĩ và tượng là lá chắn của tướng — đổi chúng quá sớm thường không có lợi.',
]

function normalizeSettings(value: unknown): XiangqiSettings {
  if (!value || typeof value !== 'object') return DEFAULT_SETTINGS
  const candidate = value as Partial<XiangqiSettings>
  return {
    opponent: candidate.opponent === 'human' ? 'human' : 'ai',
    level:
      candidate.level === 'beginner' ||
      candidate.level === 'casual' ||
      candidate.level === 'intermediate'
        ? candidate.level
        : DEFAULT_SETTINGS.level,
    playerColor: candidate.playerColor === 'b' ? 'b' : 'r',
  }
}

function rebuildBoard(history: LoggedMove[]): XqBoard {
  let board = createXiangqiBoard()
  for (const move of history) {
    board = applyMove(board, move.from, move.to).board
  }
  return board
}

function colorName(color: XqColor): string {
  return color === 'r' ? 'Đỏ' : 'Đen'
}

export function Xiangqi({
  tab = 'choi',
  lessonId,
}: {
  tab?: GameTab
  lessonId?: string
}) {
  if (tab === 'hoc') {
    return (
      <div className="game-page">
        <GameTabs
          active="hoc"
          playHref="#/xiangqi"
          learnHref="#/xiangqi/hoc"
          learnLabel="Học luật cờ tướng"
        />
        <XiangqiLessons lessonId={lessonId} />
      </div>
    )
  }
  return <XiangqiPlay />
}

function XiangqiPlay() {
  const [settings, setSettings] = usePersistedState<XiangqiSettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
  )
  const [draft, setDraft] = useState<XiangqiSettings>(settings)
  const [board, setBoard] = useState<XqBoard>(createXiangqiBoard)
  const [history, setHistory] = useState<LoggedMove[]>([])
  const [resignedBy, setResignedBy] = useState<XqColor | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [manualFlip, setManualFlip] = useState(false)
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const newGameDialogRef = useRef<HTMLDialogElement | null>(null)

  const turn: XqColor = history.length % 2 === 0 ? 'r' : 'b'
  const aiColor = otherColor(settings.playerColor)
  const result = useMemo(() => gameResult(board, turn), [board, turn])
  const inCheck = useMemo(() => isInCheck(board, turn), [board, turn])
  const finished = result.over || resignedBy !== null
  const resultWinner = resignedBy
    ? otherColor(resignedBy)
    : result.over
      ? result.winner
      : null
  const lastMove = history[history.length - 1] ?? null
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor
  const balance = useMemo(() => materialBalance(board), [board])

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (
      settings.opponent !== 'ai' ||
      finished ||
      aiThinking ||
      turn !== aiColor
    ) {
      return
    }
    let cancelled = false
    setAiThinking(true)
    computeXiangqiMoveAsync(board, aiColor, settings.level)
      .then((move) => {
        if (cancelled) return
        if (move) {
          const label = describeMove(board, move.from, move.to)
          const next = applyMove(board, move.from, move.to)
          setBoard(next.board)
          setHistory((previous) => [
            ...previous,
            {
              from: move.from,
              to: move.to,
              label,
              captured: Boolean(next.captured),
            },
          ])
          if (next.captured) playCaptureSound()
          else playStoneSound()
          const nextResult = gameResult(next.board, otherColor(aiColor))
          if (nextResult.over) {
            playSuccessSound()
            setToast({ message: 'Máy đã chiếu hết. Ván đấu kết thúc.', type: 'error' })
          } else if (isInCheck(next.board, otherColor(aiColor))) {
            setToast({ message: 'Bạn đang bị chiếu tướng!', type: 'error' })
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
  }, [board, turn, aiColor, settings, finished])

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
  }

  function handleMove(from: number, to: number) {
    if (finished || aiThinking || !isPlayerTurn) return
    const move = board[from]
    if (!move || move.color !== turn) {
      playInvalidSound()
      return
    }
    const label = describeMove(board, from, to)
    const next = applyMove(board, from, to)
    setBoard(next.board)
    setHistory((previous) => [
      ...previous,
      { from, to, label, captured: Boolean(next.captured) },
    ])
    if (next.captured) playCaptureSound()
    else playStoneSound()

    const nextResult = gameResult(next.board, otherColor(turn))
    if (nextResult.over) {
      playSuccessSound()
      showToast(
        nextResult.reason === 'checkmate'
          ? 'Chiếu hết! Ván đấu kết thúc.'
          : 'Đối phương không còn nước đi — bạn thắng.',
        'success',
      )
    } else if (isInCheck(next.board, otherColor(turn))) {
      showToast(`${colorName(otherColor(turn))} đang bị chiếu tướng!`, 'error')
    }
  }

  function handleUndo() {
    if (aiThinking || history.length === 0) return
    const cut = settings.opponent === 'ai' ? Math.min(2, history.length) : 1
    const nextHistory = history.slice(0, history.length - cut)
    setBoard(rebuildBoard(nextHistory))
    setHistory(nextHistory)
    setResignedBy(null)
    setConfirmResign(false)
    showToast('Đã hoàn tác nước đi.', 'info')
  }

  useUndoShortcut(handleUndo)

  function handleResign() {
    if (finished) return
    setResignedBy(settings.opponent === 'ai' ? settings.playerColor : turn)
    setConfirmResign(false)
    playCaptureSound()
  }

  function openNewGame() {
    setDraft(settings)
    newGameDialogRef.current?.showModal()
  }

  function closeNewGame() {
    newGameDialogRef.current?.close()
  }

  function startNewGame() {
    const next = normalizeSettings(draft)
    setSettings(next)
    setBoard(createXiangqiBoard())
    setHistory([])
    setResignedBy(null)
    setAiThinking(false)
    setConfirmResign(false)
    setManualFlip(false)
    setToast(null)
    closeNewGame()
  }

  function playerLabel(color: XqColor): string {
    if (settings.opponent === 'human') {
      return color === 'r' ? 'Người chơi 1' : 'Người chơi 2'
    }
    return color === settings.playerColor ? 'Bạn' : 'Máy'
  }

  function statusText(): string {
    if (resignedBy) {
      return `${colorName(resignedBy)} đã đầu hàng — ${colorName(
        otherColor(resignedBy),
      )} thắng.`
    }
    if (result.over) {
      return result.reason === 'checkmate'
        ? `Chiếu hết — ${colorName(result.winner === 'draw' ? turn : (result.winner as XqColor))} thắng.`
        : `Hết nước đi — ${colorName(result.winner === 'draw' ? turn : (result.winner as XqColor))} thắng.`
    }
    if (aiThinking) return 'Máy đang suy nghĩ…'
    if (inCheck) return `Chiếu tướng! Lượt ${colorName(turn)}.`
    if (settings.opponent === 'ai') {
      return turn === settings.playerColor ? 'Lượt của bạn.' : 'Lượt của máy.'
    }
    return `Lượt ${colorName(turn)}.`
  }

  const resultText =
    resultWinner === 'draw'
      ? 'Hòa'
      : resultWinner === 'r'
        ? 'Đỏ thắng'
        : resultWinner === 'b'
          ? 'Đen thắng'
          : null
  const resultSubtitle = resignedBy
    ? 'Ván đấu kết thúc do một bên đầu hàng.'
    : result.over
      ? result.reason === 'checkmate'
        ? 'Tướng đối phương bị chiếu hết.'
        : 'Đối phương không còn nước đi hợp lệ.'
      : ''

  const tip = TIPS[history.length % TIPS.length]

  const baseFlipped =
    settings.opponent === 'ai' && settings.playerColor === 'b'
  const flipped = baseFlipped !== manualFlip

  return (
    <div className="play-page">
      <PlayBoardNav active="xiangqi" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Cờ tướng · 9×10</span>
          <h1>Chơi cờ tướng.</h1>
          <p>
            Cung tướng, sông giới, mã cản chân, tượng cản mắt và pháo cần ngòi.
            AI ba mức độ, luật đầy đủ, đỏ đi trước.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/xiangqi/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <a className="btn btn-ghost" href="#/online?game=xiangqi">
            <UsersThree size={18} aria-hidden="true" />
            Chơi online
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/xiangqi" learnHref="#/xiangqi/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ tướng">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 9×10</span>
              {!finished && (
                <span className="pill">
                  <span
                    className={`xq-turn-dot is-${turn}`}
                    aria-hidden="true"
                  />
                  Lượt {colorName(turn)}
                </span>
              )}
              {inCheck && !finished && (
                <span className="pill pill-accent">Chiếu tướng</span>
              )}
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
              {finished && <span className="pill pill-jade">Đã kết thúc</span>}
            </div>
            <div className="play-board-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setManualFlip((value) => !value)}
                aria-pressed={manualFlip}
                aria-label="Xoay bàn cờ"
                title="Xoay bàn cờ"
              >
                <ArrowsDownUp size={18} aria-hidden="true" />
              </button>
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

          <XiangqiBoard
            board={board}
            sideToMove={turn}
            onMove={handleMove}
            disabled={finished || aiThinking || !isPlayerTurn}
            flipped={flipped}
            lastMove={lastMove}
          />

          <div className="play-board-foot">
            <span>Cột a–i · hàng 1–10</span>
            <span className="board-shortcuts">
              <kbd>←↑→↓</kbd> di chuyển · <kbd>Enter</kbd> chọn / đi ·{' '}
              <kbd>U</kbd> hoàn tác
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label="Thông tin ván cờ tướng">
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${
                !finished && turn === 'r' ? 'is-active' : ''
              } ${resultWinner === 'r' ? 'is-winner' : ''}`}
            >
              <span className="xq-player-swatch is-r" aria-hidden="true">
                帥
              </span>
              <div className="player-info">
                <div className="player-name">
                  Đỏ
                  <span>{playerLabel('r')}</span>
                </div>
                <div className="player-meta">
                  {balance > 0
                    ? `Ưu thế ${Math.round(balance / 100)} quân tốt`
                    : 'Đi trước'}
                </div>
              </div>
              {!finished && turn === 'r' && <span className="turn-badge">Lượt</span>}
              {resultWinner === 'r' && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
            </div>
            <div
              className={`player-row ${
                !finished && turn === 'b' ? 'is-active' : ''
              } ${resultWinner === 'b' ? 'is-winner' : ''}`}
            >
              <span className="xq-player-swatch is-b" aria-hidden="true">
                將
              </span>
              <div className="player-info">
                <div className="player-name">
                  Đen
                  <span>{playerLabel('b')}</span>
                </div>
                <div className="player-meta">
                  {balance < 0
                    ? `Ưu thế ${Math.round(-balance / 100)} quân tốt`
                    : 'Đi sau'}
                </div>
              </div>
              {!finished && turn === 'b' && <span className="turn-badge">Lượt</span>}
              {resultWinner === 'b' && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
            </div>
          </section>

          <section className="play-status card" aria-label="Điều khiển ván đấu">
            <div className="status-line">
              <span
                className={`status-dot ${!finished ? 'is-live' : 'is-idle'}`}
                aria-hidden="true"
              />
              <p>{statusText()}</p>
            </div>
            <div className="control-grid">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleUndo}
                disabled={history.length === 0 || aiThinking}
              >
                <ArrowCounterClockwise size={17} aria-hidden="true" />
                Hoàn tác
                <kbd>U</kbd>
              </button>
              <button type="button" className="btn btn-secondary" onClick={openNewGame}>
                <GameController size={17} aria-hidden="true" />
                Ván mới
              </button>
              <button
                type="button"
                className="btn btn-ghost danger-text"
                onClick={() => setConfirmResign(true)}
                disabled={finished}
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

          {finished && resultText && (
            <section className="result-summary card" aria-label="Kết quả ván đấu">
              <div className="result-summary-icon">
                <Trophy size={22} weight="duotone" aria-hidden="true" />
              </div>
              <div className="result-summary-text">
                <h2>{resultText}</h2>
                <p>{resultSubtitle}</p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewGame}>
                Ván mới
              </button>
            </section>
          )}

          <section className="history-panel card" aria-labelledby="xq-history-title">
            <div className="panel-heading">
              <span id="xq-history-title">Diễn biến</span>
              <span>{history.length} nước</span>
            </div>
            {history.length === 0 ? (
              <p className="history-empty">Đỏ đi trước. Hãy mở ván bằng một nước tốt hoặc pháo.</p>
            ) : (
              <ol className="xq-history">
                {[...history]
                  .reverse()
                  .slice(0, 20)
                  .map((move, index) => (
                    <li key={`${move.from}-${move.to}-${history.length - index}`}>
                      <span className="xq-history-number">
                        {history.length - index}.
                      </span>
                      <span>{move.label}</span>
                      {move.captured && (
                        <span className="xq-history-capture">ăn quân</span>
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
                Cờ tướng ·{' '}
                {settings.opponent === 'ai'
                  ? `AI ${levelLabel(settings.level)}`
                  : 'Hai người chơi'}{' '}
                ·{' '}
                {settings.opponent === 'ai'
                  ? `bạn cầm ${colorName(settings.playerColor).toLowerCase()}`
                  : 'luân phiên'}
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={openNewGame}>
              Đổi cài đặt
            </button>
          </section>

          <div className="play-tip">
            <Lightbulb size={19} weight="duotone" aria-hidden="true" />
            <p>
              <strong>Mẹo:</strong> {tip}{' '}
              <a href="#/xiangqi/hoc">Học thêm chiến thuật</a>
            </p>
          </div>
        </aside>
      </div>

      <dialog
        ref={newGameDialogRef}
        className="modal new-game-modal"
        aria-labelledby="xq-new-title"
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
              <h2 id="xq-new-title">Ván cờ tướng mới</h2>
            </div>
            <button type="button" className="icon-btn" onClick={closeNewGame} aria-label="Đóng hộp thoại">
              <X size={19} aria-hidden="true" />
            </button>
          </div>

          <div className="modal-body">
            <fieldset className="field">
              <legend className="field-label">Đối thủ</legend>
              <div className="choice-grid">
                <label className={`choice-card ${draft.opponent === 'ai' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="xq-opponent"
                    checked={draft.opponent === 'ai'}
                    onChange={() => setDraft({ ...draft, opponent: 'ai' })}
                  />
                  <Robot size={21} weight="duotone" aria-hidden="true" />
                  <span>
                    <strong>Chơi với máy</strong>
                    <small>AI ba mức độ.</small>
                  </span>
                </label>
                <label className={`choice-card ${draft.opponent === 'human' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="xq-opponent"
                    checked={draft.opponent === 'human'}
                    onChange={() => setDraft({ ...draft, opponent: 'human' })}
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
              <div className="segmented">
                {(['beginner', 'casual', 'intermediate'] as XqLevel[]).map((level) => (
                  <label key={level}>
                    <input
                      type="radio"
                      name="xq-level"
                      checked={draft.level === level}
                      onChange={() => setDraft({ ...draft, level })}
                    />
                    <span>{levelLabel(level)}</span>
                  </label>
                ))}
              </div>
              <p className="field-hint">
                {draft.level === 'beginner'
                  ? 'Máy đi khá ngẫu nhiên, đôi khi bỏ qua quân bị treo.'
                  : draft.level === 'casual'
                    ? 'Máy nhìn một nước đối thủ và biết ăn quân có lợi.'
                    : 'Máy nhìn hai nước, có tìm kiếm nước ăn quân và ưu tiên chiếu tướng.'}
              </p>
            </fieldset>

            <fieldset
              className={`field ${draft.opponent === 'human' ? 'is-disabled' : ''}`}
              disabled={draft.opponent === 'human'}
            >
              <legend className="field-label">Bạn cầm quân nào?</legend>
              <div className="segmented">
                <label>
                  <input
                    type="radio"
                    name="xq-color"
                    checked={draft.playerColor === 'r'}
                    onChange={() => setDraft({ ...draft, playerColor: 'r' })}
                  />
                  <span className="color-option">
                    <span className="xq-player-swatch is-r" aria-hidden="true">帥</span>
                    Đỏ · đi trước
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="xq-color"
                    checked={draft.playerColor === 'b'}
                    onChange={() => setDraft({ ...draft, playerColor: 'b' })}
                  />
                  <span className="color-option">
                    <span className="xq-player-swatch is-b" aria-hidden="true">將</span>
                    Đen · đi sau
                  </span>
                </label>
              </div>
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

      {toast && (
        <div className={`toast is-${toast.type}`} role="status" aria-live="polite">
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

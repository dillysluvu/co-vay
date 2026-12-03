import { useEffect, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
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
import { CaroBoard } from '../components/CaroBoard'
import { CaroLessons } from '../components/CaroLessons'
import { GameTabs } from '../components/GameTabs'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { useUndoShortcut } from '../lib/useUndoShortcut'
import {
  BLACK,
  WHITE,
  applyMove,
  checkWinner,
  countStones,
  createCaroBoard,
  isFull,
  levelLabel,
  otherPlayer,
  pointName,
  type Board,
  type CaroLevel,
  type CaroMove,
  type Player,
  type WinInfo,
} from '../lib/caro'
import { computeCaroMoveAsync } from '../lib/aiClient'
import type { GameTab } from '../lib/router'
import {
  playCaptureSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'

type Opponent = 'ai' | 'human'

interface CaroSettings {
  opponent: Opponent
  level: CaroLevel
  playerColor: Player
}

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

const SETTINGS_KEY = 'covy.caro.settings.v1'
const DEFAULT_SETTINGS: CaroSettings = {
  opponent: 'ai',
  level: 'casual',
  playerColor: BLACK,
}

const TIPS = [
  'Sau mỗi nước của đối thủ, hãy quét bốn hướng quanh quân vừa đặt: ngang, dọc và hai đường chéo.',
  'Hàng ba mở hai đầu mạnh hơn hàng bốn bị chặn một đầu: nó tạo ra hai mối đe dọa.',
  'Đừng chỉ chặn. Nếu bạn có thể tạo hàng bốn mở hai đầu, hãy tấn công trước.',
  'Trung tâm có nhiều đường hơn góc. Khai cuộc gần giữa bàn thường linh hoạt hơn.',
  'Một nước đi vừa chặn đối thủ vừa mở đường cho bạn là nước đi tốt nhất.',
]

function normalizeSettings(value: unknown): CaroSettings {
  if (!value || typeof value !== 'object') return DEFAULT_SETTINGS
  const candidate = value as Partial<CaroSettings>
  return {
    opponent: candidate.opponent === 'human' ? 'human' : 'ai',
    level:
      candidate.level === 'beginner' ||
      candidate.level === 'casual' ||
      candidate.level === 'intermediate'
        ? candidate.level
        : DEFAULT_SETTINGS.level,
    playerColor: candidate.playerColor === WHITE ? WHITE : BLACK,
  }
}

function rebuildBoard(history: CaroMove[]): Board {
  const board = createCaroBoard()
  for (const move of history) {
    board[move.index] = move.player
  }
  return board
}

export function Caro({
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
          playHref="#/caro"
          learnHref="#/caro/hoc"
          learnLabel="Học luật caro"
        />
        <CaroLessons lessonId={lessonId} />
      </div>
    )
  }
  return <CaroPlay />
}

function CaroPlay() {
  const [settings, setSettings] = usePersistedState<CaroSettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
  )
  const [draft, setDraft] = useState<CaroSettings>(settings)
  const [board, setBoard] = useState<Board>(createCaroBoard)
  const [history, setHistory] = useState<CaroMove[]>([])
  const [winInfo, setWinInfo] = useState<WinInfo | null>(null)
  const [draw, setDraw] = useState(false)
  const [resignedBy, setResignedBy] = useState<Player | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const newGameDialogRef = useRef<HTMLDialogElement | null>(null)

  const toPlay: Player = history.length % 2 === 0 ? BLACK : WHITE
  const lastMove = history[history.length - 1]?.index ?? null
  const aiColor = otherPlayer(settings.playerColor)
  const finished = winInfo !== null || draw || resignedBy !== null
  const resultWinner = resignedBy
    ? otherPlayer(resignedBy)
    : winInfo?.winner ?? null
  const isPlayerTurn =
    settings.opponent === 'human' || toPlay === settings.playerColor
  const canPlay = !finished && !aiThinking && isPlayerTurn
  const blackStones = countStones(board) - board.reduce(
    (sum, value) => sum + (value === WHITE ? 1 : 0),
    0,
  )
  const whiteStones = countStones(board) - blackStones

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
      finished ||
      aiThinking ||
      toPlay !== aiColor
    ) {
      return
    }
    let cancelled = false
    setAiThinking(true)
    computeCaroMoveAsync(board, aiColor, settings.level)
      .then((move) => {
        if (cancelled) return
        if (move !== null) {
          const nextBoard = applyMove(board, move, aiColor)
          const nextHistory = [
            ...history,
            { index: move, player: aiColor, moveNumber: history.length + 1 },
          ]
          setBoard(nextBoard)
          setHistory(nextHistory)
          const win = checkWinner(nextBoard, move)
          if (win) {
            setWinInfo(win)
            playSuccessSound()
          } else if (isFull(nextBoard)) {
            setDraw(true)
            playSuccessSound()
          } else {
            playStoneSound()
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
  }, [board, history, toPlay, settings, aiColor, finished])

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
  }

  function handlePlay(index: number) {
    if (finished || board[index] !== 0) return
    if (settings.opponent === 'ai' && toPlay !== settings.playerColor) return
    if (aiThinking) return

    const nextBoard = applyMove(board, index, toPlay)
    const nextHistory = [
      ...history,
      { index, player: toPlay, moveNumber: history.length + 1 },
    ]
    setBoard(nextBoard)
    setHistory(nextHistory)

    const win = checkWinner(nextBoard, index)
    if (win) {
      setWinInfo(win)
      playSuccessSound()
      return
    }
    if (isFull(nextBoard)) {
      setDraw(true)
      playSuccessSound()
      return
    }
    playStoneSound()
  }

  function handleUndo() {
    if (history.length === 0 || aiThinking) return
    let cut = 1
    if (settings.opponent === 'ai') {
      const last = history[history.length - 1]
      if (last.player === settings.playerColor && history.length >= 2) cut = 2
      else if (last.player === aiColor) cut = 1
      else if (history.length >= 2) cut = 2
    }
    const nextHistory = history.slice(0, Math.max(0, history.length - cut))
    setBoard(rebuildBoard(nextHistory))
    setHistory(nextHistory)
    setWinInfo(null)
    setDraw(false)
    setResignedBy(null)
    setConfirmResign(false)
    showToast('Đã hoàn tác nước đi.', 'info')
  }

  useUndoShortcut(handleUndo)

  function handleResign() {
    if (finished) return
    if (settings.opponent === 'ai') {
      setResignedBy(settings.playerColor)
    } else {
      setResignedBy(toPlay)
    }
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
    setBoard(createCaroBoard())
    setHistory([])
    setWinInfo(null)
    setDraw(false)
    setResignedBy(null)
    setAiThinking(false)
    setConfirmResign(false)
    setToast(null)
    closeNewGame()
  }

  function playerLabel(color: Player): string {
    if (settings.opponent === 'human') {
      return color === BLACK ? 'Người chơi 1' : 'Người chơi 2'
    }
    return color === settings.playerColor ? 'Bạn' : 'Máy'
  }

  function statusText(): string {
    if (resignedBy) {
      return `${
        resignedBy === settings.playerColor && settings.opponent === 'ai'
          ? 'Bạn'
          : resignedBy === BLACK
            ? 'Đen'
            : 'Trắng'
      } đã đầu hàng.`
    }
    if (winInfo) return `${winInfo.winner === BLACK ? 'Đen' : 'Trắng'} thắng.`
    if (draw) return 'Hòa — bàn cờ đã đầy.'
    if (aiThinking) return 'Máy đang suy nghĩ…'
    if (settings.opponent === 'ai') {
      return toPlay === settings.playerColor ? 'Lượt của bạn.' : 'Lượt của máy.'
    }
    return `Lượt ${toPlay === BLACK ? 'Đen' : 'Trắng'}.`
  }

  const tip = TIPS[history.length % TIPS.length]
  const resultText = draw
    ? 'Hòa'
    : resultWinner === null
      ? null
      : resultWinner === BLACK
        ? 'Đen thắng'
        : 'Trắng thắng'
  const resultSubtitle = resignedBy
    ? 'Ván đấu kết thúc do một bên đầu hàng.'
    : winInfo
      ? 'Năm quân liên tiếp trên một đường.'
      : draw
        ? 'Không còn ô trống để đặt quân.'
        : ''

  return (
    <div className="play-page">
      <PlayBoardNav active="caro" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Caro · 15×15</span>
          <h1>Chơi caro.</h1>
          <p>
            Nối năm quân liên tiếp trước đối thủ. AI biết chặn bốn, mở ba và
            nhìn trước hai nước — ba mức độ từ nhập môn đến khó.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/caro/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <a className="btn btn-ghost" href="#/online?game=caro">
            <UsersThree size={18} aria-hidden="true" />
            Chơi online
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/caro" learnHref="#/caro/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ caro">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 15×15</span>
              {!finished && (
                <span className="pill">
                  <span
                    className={`turn-dot ${
                      toPlay === BLACK ? 'is-black' : 'is-white'
                    }`}
                    aria-hidden="true"
                  />
                  Lượt {toPlay === BLACK ? 'Đen' : 'Trắng'}
                </span>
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

          <CaroBoard
            board={board}
            onPlay={handlePlay}
            disabled={!canPlay}
            lastMove={lastMove}
            winLine={winInfo?.line ?? null}
          />

          <div className="play-board-foot">
            <span>Cột A–P (bỏ I) · hàng 1–15</span>
            <span className="board-shortcuts">
              <kbd>←↑→↓</kbd> di chuyển · <kbd>Enter</kbd> đặt quân ·{' '}
              <kbd>U</kbd> hoàn tác
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label="Thông tin ván caro">
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${
                !finished && toPlay === BLACK ? 'is-active' : ''
              } ${resultWinner === BLACK ? 'is-winner' : ''}`}
            >
              <span className="stone stone-black" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  Đen
                  <span>{playerLabel(BLACK)}</span>
                </div>
                <div className="player-meta">{blackStones} quân trên bàn</div>
              </div>
              {!finished && toPlay === BLACK && (
                <span className="turn-badge">Lượt</span>
              )}
              {resultWinner === BLACK && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
            </div>
            <div
              className={`player-row ${
                !finished && toPlay === WHITE ? 'is-active' : ''
              } ${resultWinner === WHITE ? 'is-winner' : ''}`}
            >
              <span className="stone stone-white" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  Trắng
                  <span>{playerLabel(WHITE)}</span>
                </div>
                <div className="player-meta">{whiteStones} quân trên bàn</div>
              </div>
              {!finished && toPlay === WHITE && (
                <span className="turn-badge">Lượt</span>
              )}
              {resultWinner === WHITE && (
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
              <button
                type="button"
                className="btn btn-secondary"
                onClick={openNewGame}
              >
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
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openNewGame}
              >
                Ván mới
              </button>
            </section>
          )}

          <section className="history-panel card" aria-labelledby="caro-history-title">
            <div className="panel-heading">
              <span id="caro-history-title">Diễn biến</span>
              <span>{history.length} nước</span>
            </div>
            {history.length === 0 ? (
              <p className="history-empty">Đen đi trước. Hãy đặt quân đầu tiên.</p>
            ) : (
              <ol className="history-list">
                {[...history]
                  .reverse()
                  .slice(0, 24)
                  .map((move) => (
                    <li key={move.moveNumber}>
                      <span className="history-number">{move.moveNumber}</span>
                      <span
                        className={`history-stone ${
                          move.player === BLACK ? 'is-black' : 'is-white'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="history-move">
                        {pointName(move.index)}
                      </span>
                    </li>
                  ))}
              </ol>
            )}
          </section>

          <section className="settings-summary card" aria-label="Cài đặt ván đấu">
            <div>
              <span className="settings-label">Ván hiện tại</span>
              <p>
                Caro 15×15 ·{' '}
                {settings.opponent === 'ai'
                  ? `AI ${levelLabel(settings.level)}`
                  : 'Hai người chơi'}{' '}
                ·{' '}
                {settings.opponent === 'ai'
                  ? `bạn cầm ${settings.playerColor === BLACK ? 'đen' : 'trắng'}`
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
              <a href="#/caro/hoc">Học thêm chiến thuật</a>
            </p>
          </div>
        </aside>
      </div>

      <dialog
        ref={newGameDialogRef}
        className="modal new-game-modal"
        aria-labelledby="caro-new-title"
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
              <h2 id="caro-new-title">Ván caro mới</h2>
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
              <legend className="field-label">Đối thủ</legend>
              <div className="choice-grid">
                <label
                  className={`choice-card ${
                    draft.opponent === 'ai' ? 'is-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="caro-opponent"
                    checked={draft.opponent === 'ai'}
                    onChange={() => setDraft({ ...draft, opponent: 'ai' })}
                  />
                  <Robot size={21} weight="duotone" aria-hidden="true" />
                  <span>
                    <strong>Chơi với máy</strong>
                    <small>AI nhìn trước hai nước.</small>
                  </span>
                </label>
                <label
                  className={`choice-card ${
                    draft.opponent === 'human' ? 'is-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="caro-opponent"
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
                {(['beginner', 'casual', 'intermediate'] as CaroLevel[]).map(
                  (level) => (
                    <label key={level}>
                      <input
                        type="radio"
                        name="caro-level"
                        checked={draft.level === level}
                        onChange={() => setDraft({ ...draft, level })}
                      />
                      <span>{levelLabel(level)}</span>
                    </label>
                  ),
                )}
              </div>
              <p className="field-hint">
                {draft.level === 'beginner'
                  ? 'Máy đi khá ngẫu nhiên, thỉnh thoảng bỏ sót nước chặn.'
                  : draft.level === 'casual'
                    ? 'Máy chặn bốn, mở ba và đôi khi mắc sai lầm nhỏ.'
                    : 'Máy chặn chặt, nhìn trước hai nước và tận dụng đòn đôi.'}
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
                    name="caro-color"
                    checked={draft.playerColor === BLACK}
                    onChange={() =>
                      setDraft({ ...draft, playerColor: BLACK })
                    }
                  />
                  <span className="color-option">
                    <span className="stone stone-black" aria-hidden="true" />
                    Đen · đi trước
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="caro-color"
                    checked={draft.playerColor === WHITE}
                    onChange={() =>
                      setDraft({ ...draft, playerColor: WHITE })
                    }
                  />
                  <span className="color-option">
                    <span className="stone stone-white" aria-hidden="true" />
                    Trắng · đi sau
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

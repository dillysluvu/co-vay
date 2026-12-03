import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowDown,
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
import { ShogiBoard } from '../components/ShogiBoard'
import { ShogiPiece } from '../components/ShogiPiece'
import { ShogiLessons } from '../components/ShogiLessons'
import { useUndoShortcut } from '../lib/useUndoShortcut'
import type { GameTab } from '../lib/router'
import {
  SHOGI_BASE_NAMES,
  SHOGI_HAND_TYPES,
  applyShogiMove,
  createShogiPosition,
  describeMove,
  gameResult,
  handCount,
  isInCheck,
  levelLabel,
  movesFrom,
  otherColor,
  positionKey,
  type ShogiColor,
  type ShogiHandType,
  type ShogiLevel,
  type ShogiMove,
  type ShogiPosition,
} from '../lib/shogi'
import { computeShogiMoveAsync } from '../lib/aiClient'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'

type Opponent = 'ai' | 'human'

interface ShogiSettings {
  opponent: Opponent
  level: ShogiLevel
  playerColor: ShogiColor
}

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

interface LoggedMove {
  move: ShogiMove
  label: string
  key: string
  captured: boolean
}

interface PromotionChoice {
  from: number
  to: number
  options: ShogiMove[]
}

const SETTINGS_KEY = 'covy.shogi.settings.v1'
const DEFAULT_SETTINGS: ShogiSettings = {
  opponent: 'ai',
  level: 'casual',
  playerColor: 'b',
}

const TIPS = [
  'Đừng để quân bị bắt mà không có lý do — quân bị bắt sẽ đổi phe và quay lại tấn công bạn.',
  'Kim và bạc là hai quân bảo vệ vua tốt nhất. Hãy giữ chúng gần cung vua.',
  'Thả quân có thể tạo ra mối đe dọa từ hư không. Một quân trong tay mạnh hơn một quân trên bàn.',
  'Trước khi thả tốt, hãy kiểm tra cột đó đã có tốt chưa — luật nifu cấm hai tốt cùng cột.',
  'Xe và tượng phong cấp rất mạnh, nhưng đừng vội phong cấp nếu quân thường còn hữu ích hơn.',
  'Khi vua bị chiếu, chỉ có ba cách thoát: chạy vua, chặn đường chiếu hoặc bắt quân chiếu.',
]

function normalizeSettings(value: unknown): ShogiSettings {
  if (!value || typeof value !== 'object') return DEFAULT_SETTINGS
  const candidate = value as Partial<ShogiSettings>
  return {
    opponent: candidate.opponent === 'human' ? 'human' : 'ai',
    level:
      candidate.level === 'beginner' ||
      candidate.level === 'casual' ||
      candidate.level === 'intermediate'
        ? candidate.level
        : DEFAULT_SETTINGS.level,
    playerColor: candidate.playerColor === 'w' ? 'w' : 'b',
  }
}

function colorName(color: ShogiColor): string {
  return color === 'b' ? 'Đen' : 'Trắng'
}

function initialKey(): string {
  return positionKey(createShogiPosition())
}

export function Shogi({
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
          playHref="#/shogi"
          learnHref="#/shogi/hoc"
          learnLabel="Học luật shogi"
        />
        <ShogiLessons lessonId={lessonId} />
      </div>
    )
  }
  return <ShogiPlay />
}

function ShogiPlay() {
  const [settings, setSettings] = usePersistedState<ShogiSettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
  )
  const [draft, setDraft] = useState<ShogiSettings>(settings)
  const [position, setPosition] = useState<ShogiPosition>(createShogiPosition)
  const [history, setHistory] = useState<LoggedMove[]>([])
  const [resignedBy, setResignedBy] = useState<ShogiColor | null>(null)
  const [draw, setDraw] = useState(false)
  const [dropType, setDropType] = useState<ShogiHandType | null>(null)
  const [promotion, setPromotion] = useState<PromotionChoice | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [manualFlip, setManualFlip] = useState(false)
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const newGameDialogRef = useRef<HTMLDialogElement | null>(null)

  const turn = position.turn
  const aiColor = otherColor(settings.playerColor)
  const result = useMemo(() => gameResult(position), [position])
  const inCheck = useMemo(() => isInCheck(position, turn), [position, turn])
  const finished = result.over || resignedBy !== null || draw
  const resultWinner: ShogiColor | null = resignedBy
    ? otherColor(resignedBy)
    : result.over
      ? result.winner
      : null
  const lastMove = history[history.length - 1]?.move ?? null
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor
  const canAct = !finished && !aiThinking && isPlayerTurn
  const startKey = useMemo(initialKey, [])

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
    computeShogiMoveAsync(position, settings.level)
      .then((move) => {
        if (cancelled) return
        if (move) {
          applyAndRecord(move, position, history)
        }
      })
      .finally(() => {
        if (!cancelled) setAiThinking(false)
      })
    return () => {
      cancelled = true
      setAiThinking(false)
    }
    // applyAndRecord is intentionally omitted: it is recreated every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, turn, aiColor, settings, finished])

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
  }

  function applyAndRecord(
    move: ShogiMove,
    fromPosition: ShogiPosition = position,
    fromHistory: LoggedMove[] = history,
  ) {
    const label = describeMove(fromPosition, move)
    const captured =
      move.from !== null && Boolean(fromPosition.board[move.to])
    const next = applyShogiMove(fromPosition, move)
    const key = positionKey(next)
    const nextHistory: LoggedMove[] = [
      ...fromHistory,
      { move, label, key, captured },
    ]
    setPosition(next)
    setHistory(nextHistory)
    setPromotion(null)
    setDropType(null)

    if (captured) playCaptureSound()
    else playStoneSound()

    const occurrences =
      (key === startKey ? 1 : 0) +
      nextHistory.filter((item) => item.key === key).length
    if (occurrences >= 4) {
      setDraw(true)
      playSuccessSound()
      showToast('Hòa — thế cờ lặp lại bốn lần (sennichite).', 'info')
      return
    }

    const nextResult = gameResult(next)
    if (nextResult.over) {
      playSuccessSound()
      showToast(
        nextResult.reason === 'checkmate'
          ? 'Chiếu hết! Ván đấu kết thúc.'
          : 'Đối phương hết nước đi — ván đấu kết thúc.',
        'success',
      )
    } else if (isInCheck(next)) {
      showToast(`${colorName(next.turn)} đang bị chiếu tướng!`, 'error')
    }
  }

  function handleMove(from: number, to: number) {
    if (!canAct) return
    const options = movesFromLegal(from, to)
    if (options.length === 0) {
      playInvalidSound()
      return
    }
    if (options.length > 1) {
      setPromotion({ from, to, options })
      return
    }
    applyAndRecord(options[0])
  }

  function movesFromLegal(from: number, to: number): ShogiMove[] {
    const piece = position.board[from]
    if (!piece || piece.color !== turn) return []
    return allMovesFrom(from).filter(
      (move) => move.drop === null && move.to === to,
    )
  }

  function allMovesFrom(from: number): ShogiMove[] {
    // Dùng hàm dựng nước đi của engine qua movesFrom để áp dụng luật chiếu.
    return movesFrom(position, from)
  }

  function handleDrop(type: ShogiHandType, to: number) {
    if (!canAct) return
    applyAndRecord({ from: null, to, drop: type, promote: false })
  }

  function choosePromotion(promote: boolean) {
    if (!promotion) return
    const move =
      promotion.options.find((option) => option.promote === promote) ??
      promotion.options[0]
    applyAndRecord(move)
  }

  function handleUndo() {
    if (aiThinking || history.length === 0) return
    const cut = settings.opponent === 'ai' ? Math.min(2, history.length) : 1
    const nextHistory = history.slice(0, history.length - cut)
    let nextPosition = createShogiPosition()
    for (const item of nextHistory) {
      nextPosition = applyShogiMove(nextPosition, item.move)
    }
    setPosition(nextPosition)
    setHistory(nextHistory)
    setResignedBy(null)
    setDraw(false)
    setPromotion(null)
    setDropType(null)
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
    const start = createShogiPosition()
    setSettings(next)
    setPosition(start)
    setHistory([])
    setResignedBy(null)
    setDraw(false)
    setDropType(null)
    setPromotion(null)
    setAiThinking(false)
    setConfirmResign(false)
    setManualFlip(false)
    setToast(null)
    closeNewGame()
  }

  function playerLabel(color: ShogiColor): string {
    if (settings.opponent === 'human') {
      return color === 'b' ? 'Người chơi 1' : 'Người chơi 2'
    }
    return color === settings.playerColor ? 'Bạn' : 'Máy'
  }

  function statusText(): string {
    if (resignedBy) {
      return `${colorName(resignedBy)} đã đầu hàng — ${colorName(
        otherColor(resignedBy),
      )} thắng.`
    }
    if (draw) return 'Hòa — thế cờ lặp lại bốn lần.'
    if (result.over) {
      return result.reason === 'checkmate'
        ? `Chiếu hết — ${colorName(result.winner as ShogiColor)} thắng.`
        : `Hết nước đi — ${colorName(result.winner as ShogiColor)} thắng.`
    }
    if (aiThinking) return 'Máy đang suy nghĩ…'
    if (inCheck) {
      return `Chiếu tướng! Lượt ${colorName(turn)}.`
    }
    if (settings.opponent === 'ai') {
      return turn === settings.playerColor ? 'Lượt của bạn.' : 'Lượt của máy.'
    }
    return `Lượt ${colorName(turn)}.`
  }

  const resultText = draw
    ? 'Hòa'
    : resultWinner
      ? `${colorName(resultWinner)} thắng`
      : null
  const resultSubtitle = resignedBy
    ? 'Ván đấu kết thúc do một bên đầu hàng.'
    : draw
      ? 'Cùng một thế cờ lặp lại bốn lần.'
      : result.over
        ? result.reason === 'checkmate'
          ? 'Vua đối phương bị chiếu hết.'
          : 'Đối phương không còn nước đi hợp lệ.'
        : ''

  const tip = TIPS[history.length % TIPS.length]
  const promotionPiece =
    promotion !== null ? position.board[promotion.from] : null

  function handRow(color: ShogiColor) {
    const isOwnHand =
      settings.opponent === 'human' || color === settings.playerColor
    const canDropFromHere = canAct && color === turn && isOwnHand
    const pieces = SHOGI_HAND_TYPES.filter(
      (type) => handCount(position, color, type) > 0,
    )

    return (
      <div className={`shogi-hand-row is-${color}`} key={color}>
        <span className="shogi-hand-side">
          {color === 'b' ? 'Đen' : 'Trắng'}
          <small>{playerLabel(color)}</small>
        </span>
        <div className="shogi-hand-pieces">
          {pieces.length === 0 ? (
            <span className="shogi-hand-empty">—</span>
          ) : (
            pieces.map((type) => (
              <button
                key={type}
                type="button"
                className={`shogi-hand-button ${
                  dropType === type && color === turn ? 'is-active' : ''
                }`}
                disabled={!canDropFromHere}
                aria-pressed={dropType === type && color === turn}
                title={`${SHOGI_BASE_NAMES[type]} ×${handCount(position, color, type)}`}
                onClick={() => {
                  if (!canDropFromHere) return
                  if (dropType === type) {
                    setDropType(null)
                  } else {
                    setDropType(type)
                    setPromotion(null)
                  }
                }}
              >
                <span className="shogi-hand-symbol" aria-hidden="true">
                  <ShogiPiece piece={{ color, type }} compact />
                </span>
                <span className="shogi-hand-count">
                  {handCount(position, color, type)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    )
  }

  const baseFlipped =
    settings.opponent === 'ai' && settings.playerColor === 'w'
  const flipped = baseFlipped !== manualFlip

  return (
    <div className="play-page">
      <PlayBoardNav active="shogi" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Shogi · 9×9</span>
          <h1>Chơi shogi.</h1>
          <p>
            Cờ Nhật với phong cấp và thả quân. Quân bị bắt đổi phe, vào tay bạn
            và có thể quay lại bàn cờ bất cứ lúc nào. AI ba mức độ, luật đầy đủ.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/shogi/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <a className="btn btn-ghost" href="#/online?game=shogi">
            <UsersThree size={18} aria-hidden="true" />
            Chơi online
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/shogi" learnHref="#/shogi/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn shogi">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 9×9</span>
              {!finished && (
                <span className="pill">
                  <span
                    className={`shogi-turn-dot is-${turn}`}
                    aria-hidden="true"
                  />
                  Lượt {colorName(turn)}
                </span>
              )}
              {inCheck && !finished && (
                <span className="pill pill-accent">Chiếu tướng</span>
              )}
              {dropType && (
                <span className="pill pill-accent">
                  <ArrowDown size={13} weight="bold" aria-hidden="true" />
                  Đang thả {SHOGI_BASE_NAMES[dropType].toLowerCase()}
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

          <ShogiBoard
            position={position}
            onMove={handleMove}
            onDrop={handleDrop}
            dropType={dropType}
            disabled={!canAct}
            flipped={flipped}
            lastMove={lastMove}
          />

          <div className="shogi-hand-strip" aria-label="Quân trong tay">
            {handRow('w')}
            {handRow('b')}
            {dropType && (
              <button
                type="button"
                className="shogi-cancel-drop"
                onClick={() => setDropType(null)}
              >
                Hủy thả
              </button>
            )}
          </div>

          <div className="play-board-foot">
            <span>Cột 9–1 · hàng a–i</span>
            <span className="board-shortcuts">
              <kbd>←↑→↓</kbd> di chuyển · <kbd>Enter</kbd> chọn / đi ·{' '}
              <kbd>U</kbd> hoàn tác
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label="Thông tin ván shogi">
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${
                !finished && turn === 'b' ? 'is-active' : ''
              } ${resultWinner === 'b' ? 'is-winner' : ''}`}
            >
              <span className="shogi-player-swatch is-b" aria-hidden="true">
                玉
              </span>
              <div className="player-info">
                <div className="player-name">
                  Đen
                  <span>{playerLabel('b')}</span>
                </div>
                <div className="player-meta">Tiên thủ · đi trước</div>
              </div>
              {!finished && turn === 'b' && <span className="turn-badge">Lượt</span>}
              {resultWinner === 'b' && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
            </div>
            <div
              className={`player-row ${
                !finished && turn === 'w' ? 'is-active' : ''
              } ${resultWinner === 'w' ? 'is-winner' : ''}`}
            >
              <span className="shogi-player-swatch is-w" aria-hidden="true">
                王
              </span>
              <div className="player-info">
                <div className="player-name">
                  Trắng
                  <span>{playerLabel('w')}</span>
                </div>
                <div className="player-meta">Hậu thủ · đi sau</div>
              </div>
              {!finished && turn === 'w' && <span className="turn-badge">Lượt</span>}
              {resultWinner === 'w' && (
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
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openNewGame}
              >
                Ván mới
              </button>
            </section>
          )}

          <section className="history-panel card" aria-labelledby="shogi-history-title">
            <div className="panel-heading">
              <span id="shogi-history-title">Diễn biến</span>
              <span>{history.length} nước</span>
            </div>
            {history.length === 0 ? (
              <p className="history-empty">
                Đen đi trước. Hãy mở ván bằng một nước tốt hoặc phát triển quân.
              </p>
            ) : (
              <ol className="shogi-history">
                {[...history]
                  .reverse()
                  .slice(0, 18)
                  .map((item, index) => (
                    <li key={`${item.key}-${history.length - index}`}>
                      <span className="shogi-history-number">
                        {history.length - index}.
                      </span>
                      <span>{item.label}</span>
                      {item.captured && (
                        <span className="shogi-history-capture">ăn quân</span>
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
                Shogi ·{' '}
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
              <a href="#/shogi/hoc">Học thêm chiến thuật</a>
            </p>
          </div>
        </aside>
      </div>

      <dialog
        ref={newGameDialogRef}
        className="modal new-game-modal"
        aria-labelledby="shogi-new-title"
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
              <h2 id="shogi-new-title">Ván shogi mới</h2>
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
                    name="shogi-opponent"
                    checked={draft.opponent === 'ai'}
                    onChange={() => setDraft({ ...draft, opponent: 'ai' })}
                  />
                  <Robot size={21} weight="duotone" aria-hidden="true" />
                  <span>
                    <strong>Chơi với máy</strong>
                    <small>AI ba mức độ, biết thả quân.</small>
                  </span>
                </label>
                <label className={`choice-card ${draft.opponent === 'human' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="shogi-opponent"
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
                {(['beginner', 'casual', 'intermediate'] as ShogiLevel[]).map((level) => (
                  <label key={level}>
                    <input
                      type="radio"
                      name="shogi-level"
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
                    ? 'Máy nhìn một nước, biết ăn quân và thả quân cơ bản.'
                    : 'Máy nhìn hai nước, ưu tiên chiếu tướng và giữ quân trong tay.'}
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
                    name="shogi-color"
                    checked={draft.playerColor === 'b'}
                    onChange={() => setDraft({ ...draft, playerColor: 'b' })}
                  />
                  <span className="color-option">
                    <span className="shogi-player-swatch is-b" aria-hidden="true">玉</span>
                    Đen · đi trước
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="shogi-color"
                    checked={draft.playerColor === 'w'}
                    onChange={() => setDraft({ ...draft, playerColor: 'w' })}
                  />
                  <span className="color-option">
                    <span className="shogi-player-swatch is-w" aria-hidden="true">王</span>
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

      {promotion && (
        <div className="modal shogi-promotion" role="dialog" aria-modal="true" aria-labelledby="shogi-promotion-title">
          <div className="modal-inner">
            <div className="modal-head">
              <div>
                <span className="eyebrow">Phong cấp</span>
                <h2 id="shogi-promotion-title">Lật quân?</h2>
              </div>
            </div>
            <div className="modal-body">
              <p className="promotion-note">
                {promotionPiece
                  ? `${SHOGI_BASE_NAMES[promotionPiece.type]} có thể phong cấp khi vào vùng đối phương.`
                  : 'Quân này có thể phong cấp.'}{' '}
                Phong cấp sẽ tăng sức mạnh, nhưng quân mất khả năng phong cấp
                lần nữa nếu bị bắt.
              </p>
              <div className="promotion-grid">
                <button
                  type="button"
                  className="promotion-option"
                  onClick={() => choosePromotion(true)}
                >
                  <span className="promotion-symbol is-shogi" aria-hidden="true">
                    {promotionPiece ? (
                      <ShogiPiece
                        piece={{ ...promotionPiece, promoted: true }}
                        compact
                      />
                    ) : (
                      '?'
                    )}
                  </span>
                  <span>Phong cấp</span>
                </button>
                <button
                  type="button"
                  className="promotion-option"
                  onClick={() => choosePromotion(false)}
                >
                  <span className="promotion-symbol is-shogi" aria-hidden="true">
                    {promotionPiece ? (
                      <ShogiPiece
                        piece={{ ...promotionPiece, promoted: false }}
                        compact
                      />
                    ) : (
                      '?'
                    )}
                  </span>
                  <span>Giữ nguyên</span>
                </button>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPromotion(null)}
              >
                Hủy nước đi
              </button>
            </div>
          </div>
        </div>
      )}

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

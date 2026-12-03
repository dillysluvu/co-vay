import { useEffect, useRef, useState } from 'react'
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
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
import { ChessBoard, type ChessPremove } from '../components/ChessBoard'
import { ChessPiece } from '../components/ChessPiece'
import { ChessLessons } from '../components/ChessLessons'
import { GameTabs } from '../components/GameTabs'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { useUndoShortcut } from '../lib/useUndoShortcut'
import {
  capturedPieces,
  levelLabel,
  type ChessLevel,
} from '../lib/chessAI'
import { computeChessMoveAsync } from '../lib/aiClient'
import type { GameTab } from '../lib/router'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'

type Opponent = 'ai' | 'human'

interface ChessSettings {
  opponent: Opponent
  level: ChessLevel
  playerColor: Color
}

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

const SETTINGS_KEY = 'covy.chess.settings.v1'
const DEFAULT_SETTINGS: ChessSettings = {
  opponent: 'ai',
  level: 'casual',
  playerColor: 'w',
}

const TIPS = [
  'Phát triển mã và tượng trước khi đưa hậu ra trận.',
  'Kiểm soát trung tâm: e4, d4, e5, d5 là những ô quan trọng nhất.',
  'Nhập thành sớm để đưa vua vào góc an toàn và kết nối hai xe.',
  'Trước khi ăn quân, hãy kiểm tra xem quân đó có được bảo vệ không.',
  'Mỗi nước đi nên có mục đích: tấn công, phòng thủ hoặc cải thiện vị trí.',
  'Khi bị chiếu, chỉ có ba cách thoát: chạy vua, chặn đường chiếu hoặc bắt quân chiếu.',
]

function normalizeSettings(value: unknown): ChessSettings {
  if (!value || typeof value !== 'object') return DEFAULT_SETTINGS
  const candidate = value as Partial<ChessSettings>
  return {
    opponent: candidate.opponent === 'human' ? 'human' : 'ai',
    level:
      candidate.level === 'beginner' ||
      candidate.level === 'casual' ||
      candidate.level === 'intermediate'
        ? candidate.level
        : DEFAULT_SETTINGS.level,
    playerColor: candidate.playerColor === 'b' ? 'b' : 'w',
  }
}

function colorName(color: Color): string {
  return color === 'w' ? 'Trắng' : 'Đen'
}

function drawReason(game: Chess): string {
  if (game.isStalemate()) return 'Hòa — đối phương không còn nước đi hợp lệ.'
  if (game.isInsufficientMaterial()) return 'Hòa — không đủ quân để chiếu hết.'
  if (game.isThreefoldRepetition()) return 'Hòa — thế cờ lặp lại ba lần.'
  if (game.isDrawByFiftyMoves()) return 'Hòa — luật 50 nước không ăn quân.'
  return 'Hòa.'
}

export function ChessPage({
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
          playHref="#/chess"
          learnHref="#/chess/hoc"
          learnLabel="Học luật cờ vua"
        />
        <ChessLessons lessonId={lessonId} />
      </div>
    )
  }
  return <ChessPlay />
}

function ChessPlay() {
  const [settings, setSettings] = usePersistedState<ChessSettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
  )
  const [draft, setDraft] = useState<ChessSettings>(settings)
  const [game, setGame] = useState(() => new Chess())
  const [lastMove, setLastMove] = useState<{
    from: Square
    to: Square
  } | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [resignedBy, setResignedBy] = useState<Color | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square
    to: Square
  } | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [manualFlip, setManualFlip] = useState(false)
  const [premove, setPremove] = useState<ChessPremove | null>(null)
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const newGameDialogRef = useRef<HTMLDialogElement | null>(null)

  const aiColor: Color = settings.playerColor === 'w' ? 'b' : 'w'
  const turn = game.turn()
  const finished = game.isGameOver() || resignedBy !== null
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor
  const captured = capturedPieces(game)
  const moveHistory = game.history()
  const historyRows: { number: number; white?: string; black?: string }[] = []
  for (let index = 0; index < moveHistory.length; index += 2) {
    historyRows.push({
      number: index / 2 + 1,
      white: moveHistory[index],
      black: moveHistory[index + 1],
    })
  }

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
    const fen = game.fen()
    computeChessMoveAsync(fen, settings.level)
      .then((san) => {
        if (cancelled) return
        if (san) {
          const next = new Chess(fen)
          const move = next.move(san)
          setGame(next)
          setLastMove({ from: move.from as Square, to: move.to as Square })
          if (move.captured) playCaptureSound()
          else playStoneSound()
          if (next.isCheckmate()) {
            playSuccessSound()
            setToast({ message: 'Chiếu hết! Ván đấu kết thúc.', type: 'success' })
          } else if (next.isDraw()) {
            playSuccessSound()
            setToast({ message: drawReason(next), type: 'info' })
          } else if (next.isCheck()) {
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
  }, [game, turn, aiColor, settings, finished])


  useEffect(() => {
    if (finished && premove) {
      setPremove(null)
    }
  }, [finished, premove])

  useEffect(() => {
    if (
      !premove ||
      finished ||
      aiThinking ||
      settings.opponent !== 'ai' ||
      turn !== settings.playerColor
    ) {
      return
    }
    const queued = premove
    setPremove(null)

    const probe = new Chess(game.fen())
    const piece = probe.get(queued.from)
    const isPromo =
      piece?.type === 'p' && (queued.to[1] === '8' || queued.to[1] === '1')
    try {
      const move = probe.move(
        isPromo
          ? { from: queued.from, to: queued.to, promotion: 'q' }
          : { from: queued.from, to: queued.to },
      )
      setGame(probe)
      setLastMove({ from: move.from as Square, to: move.to as Square })
      if (move.captured) playCaptureSound()
      else playStoneSound()
      if (probe.isCheckmate()) {
        playSuccessSound()
        setToast({
          message: `${colorName(probe.turn() === 'w' ? 'b' : 'w')} thắng bằng chiếu hết!`,
          type: 'success',
        })
      } else if (probe.isDraw()) {
        playSuccessSound()
        setToast({ message: drawReason(probe), type: 'info' })
      } else if (probe.isCheck()) {
        setToast({
          message: `${colorName(probe.turn())} đang bị chiếu tướng!`,
          type: 'error',
        })
      }
    } catch {
      // Premove không còn hợp lệ sau nước của đối thủ -> tự hủy êm ái
    }
  }, [premove, finished, aiThinking, settings.opponent, settings.playerColor, turn, game])

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
  }

  function makeMove(from: Square, to: Square, promotion: PieceSymbol = 'q') {
    if (finished || aiThinking) return
    const next = new Chess(game.fen())
    let move
    try {
      move = next.move({ from, to, promotion })
    } catch {
      showToast('Nước đi không hợp lệ.', 'error')
      playInvalidSound()
      return
    }
    setGame(next)
    setLastMove({ from: move.from as Square, to: move.to as Square })
    if (move.captured) playCaptureSound()
    else playStoneSound()

    if (next.isCheckmate()) {
      playSuccessSound()
      showToast(
        `${colorName(next.turn() === 'w' ? 'b' : 'w')} thắng bằng chiếu hết!`,
        'success',
      )
    } else if (next.isDraw()) {
      playSuccessSound()
      showToast(drawReason(next), 'info')
    } else if (next.isCheck()) {
      showToast(`${colorName(next.turn())} đang bị chiếu tướng!`, 'error')
    }
  }

  function handleMove(from: Square, to: Square) {
    if (finished || aiThinking || !isPlayerTurn) return
    const piece = game.get(from)
    const isPromotion =
      piece?.type === 'p' && (to[1] === '8' || to[1] === '1')
    if (isPromotion) {
      setPendingPromotion({ from, to })
      return
    }
    makeMove(from, to)
  }

  function choosePromotion(piece: PieceSymbol) {
    if (!pendingPromotion) return
    makeMove(pendingPromotion.from, pendingPromotion.to, piece)
    setPendingPromotion(null)
  }

  function handleUndo() {
    if (aiThinking) return
    const next = new Chess(game.fen())
    let undone = 0
    const limit = settings.opponent === 'ai' ? 2 : 1
    while (undone < limit) {
      if (!next.undo()) break
      undone += 1
    }
    if (undone === 0) return
    setGame(next)
    setResignedBy(null)
    setConfirmResign(false)
    setPendingPromotion(null)
    setPremove(null)
    const history = next.history({ verbose: true })
    const last = history[history.length - 1]
    setLastMove(
      last
        ? { from: last.from as Square, to: last.to as Square }
        : null,
    )
    showToast('Đã hoàn tác nước đi.', 'info')
  }

  useUndoShortcut(handleUndo)

  function handleResign() {
    if (finished) return
    setResignedBy(settings.opponent === 'ai' ? settings.playerColor : turn)
    setConfirmResign(false)
    setPremove(null)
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
    setGame(new Chess())
    setLastMove(null)
    setAiThinking(false)
    setResignedBy(null)
    setPendingPromotion(null)
    setConfirmResign(false)
    setManualFlip(false)
    setPremove(null)
    setToast(null)
    closeNewGame()
  }

  function statusText(): string {
    if (resignedBy) {
      return `${colorName(resignedBy)} đã đầu hàng — ${colorName(
        resignedBy === 'w' ? 'b' : 'w',
      )} thắng.`
    }
    if (game.isCheckmate()) {
      return `Chiếu hết — ${colorName(turn === 'w' ? 'b' : 'w')} thắng.`
    }
    if (game.isDraw()) return drawReason(game)
    if (aiThinking) return 'Máy đang suy nghĩ…'
    if (game.isCheck()) return `Chiếu tướng! Lượt ${colorName(turn)}.`
    if (settings.opponent === 'ai') {
      return turn === settings.playerColor ? 'Lượt của bạn.' : 'Lượt của máy.'
    }
    return `Lượt ${colorName(turn)}.`
  }

  const resultWinner: Color | null = resignedBy
    ? resignedBy === 'w'
      ? 'b'
      : 'w'
    : game.isCheckmate()
      ? turn === 'w'
        ? 'b'
        : 'w'
      : null
  const resultText = resultWinner
    ? `${colorName(resultWinner)} thắng`
    : game.isDraw()
      ? 'Hòa'
      : null
  const resultSubtitle = resignedBy
    ? 'Ván đấu kết thúc do một bên đầu hàng.'
    : game.isCheckmate()
      ? 'Vua đối phương bị chiếu hết.'
      : game.isDraw()
        ? drawReason(game)
        : ''

  const playerLabel = (color: Color): string => {
    if (settings.opponent === 'human') {
      return color === 'w' ? 'Người chơi 1' : 'Người chơi 2'
    }
    return color === settings.playerColor ? 'Bạn' : 'Máy'
  }

  const tip = TIPS[moveHistory.length % TIPS.length]

  const baseFlipped =
    settings.opponent === 'ai' && settings.playerColor === 'b'
  const orientation: Color = baseFlipped !== manualFlip ? 'b' : 'w'

  return (
    <div className="play-page">
      <PlayBoardNav active="chess" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Cờ vua · 8×8</span>
          <h1>Chơi cờ vua.</h1>
          <p>
            Luật đầy đủ: nhập thành, phong cấp, bắt tốt qua đường, chiếu hết
            và hòa. AI minimax ba mức độ, gợi ý mọi nước hợp lệ.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/chess/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <a className="btn btn-ghost" href="#/online?game=chess">
            <UsersThree size={18} aria-hidden="true" />
            Chơi online
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/chess" learnHref="#/chess/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ vua">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 8×8</span>
              {!finished && (
                <span className="pill">
                  <span
                    className={`turn-dot ${
                      turn === 'w' ? 'is-white' : 'is-black'
                    }`}
                    aria-hidden="true"
                  />
                  Lượt {colorName(turn)}
                </span>
              )}
              {game.isCheck() && !finished && (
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
              {premove && !finished && (
                <button
                  type="button"
                  className="pill pill-premove"
                  onClick={() => setPremove(null)}
                  title="Bấm hoặc chuột phải để hủy premove"
                >
                  Premove {premove.from}→{premove.to}
                  <X size={12} weight="bold" aria-hidden="true" />
                </button>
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

          <div className="chess-board-wrap">
            <ChessBoard
              game={game}
              onMove={handleMove}
              disabled={finished || aiThinking || !isPlayerTurn}
              orientation={orientation}
              lastMove={lastMove}
              playerColor={
                settings.opponent === 'ai' && !finished
                  ? settings.playerColor
                  : null
              }
              premove={premove}
              onPremove={setPremove}
            />
            <div className="chess-captured">
              <span className="chess-captured-side">
                <span className="chess-captured-label">Trắng bắt</span>
                <span className="chess-captured-pieces">
                  {captured.white.map((piece, index) => (
                    <span key={`${piece}${index}`} className="is-black">
                      <ChessPiece type={piece} color="b" />
                    </span>
                  ))}
                  {captured.white.length === 0 && '—'}
                </span>
                {captured.advantage > 0 && (
                  <span className="chess-material">+{captured.advantage / 100}</span>
                )}
              </span>
              <span className="chess-captured-side">
                <span className="chess-captured-label">Đen bắt</span>
                <span className="chess-captured-pieces">
                  {captured.black.map((piece, index) => (
                    <span key={`${piece}${index}`} className="is-white">
                      <ChessPiece type={piece} color="w" />
                    </span>
                  ))}
                  {captured.black.length === 0 && '—'}
                </span>
                {captured.advantage < 0 && (
                  <span className="chess-material">+{-captured.advantage / 100}</span>
                )}
              </span>
            </div>
          </div>

          <div className="play-board-foot">
            <span>
              {settings.opponent === 'ai'
                ? `Bạn cầm ${colorName(settings.playerColor)}`
                : 'Trắng đi trước'}
            </span>
            <span className="board-shortcuts">
              Kéo thả hoặc bấm · Chuột phải hủy premove · <kbd>U</kbd> hoàn tác
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label="Thông tin ván cờ vua">
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${
                !finished && turn === 'w' ? 'is-active' : ''
              } ${resultWinner === 'w' ? 'is-winner' : ''}`}
            >
              <span className="chess-player-swatch is-white" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  Trắng
                  <span>{playerLabel('w')}</span>
                </div>
                <div className="player-meta">
                  {settings.playerColor === 'w' && settings.opponent === 'ai'
                    ? 'Đi trước · bạn'
                    : 'Đi trước'}
                </div>
              </div>
              {!finished && turn === 'w' && <span className="turn-badge">Lượt</span>}
              {resultWinner === 'w' && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
            </div>
            <div
              className={`player-row ${
                !finished && turn === 'b' ? 'is-active' : ''
              } ${resultWinner === 'b' ? 'is-winner' : ''}`}
            >
              <span className="chess-player-swatch is-black" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  Đen
                  <span>{playerLabel('b')}</span>
                </div>
                <div className="player-meta">
                  {captured.advantage !== 0
                    ? `Ưu thế quân: ${captured.advantage > 0 ? 'Trắng' : 'Đen'} +${Math.abs(captured.advantage) / 100}`
                    : 'Cân bằng quân'}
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
                disabled={moveHistory.length === 0 || aiThinking}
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

          <section className="history-panel card" aria-labelledby="chess-history-title">
            <div className="panel-heading">
              <span id="chess-history-title">Biên bản</span>
              <span>{moveHistory.length} nước</span>
            </div>
            {historyRows.length === 0 ? (
              <p className="history-empty">Trắng đi trước. Hãy mở ván bằng e4 hoặc d4.</p>
            ) : (
              <ol className="chess-history">
                {[...historyRows]
                  .reverse()
                  .slice(0, 14)
                  .map((row) => (
                    <li key={row.number}>
                      <span className="chess-history-number">{row.number}.</span>
                      <span>{row.white ?? ''}</span>
                      <span>{row.black ?? ''}</span>
                    </li>
                  ))}
              </ol>
            )}
          </section>

          <section className="settings-summary card" aria-label="Cài đặt ván đấu">
            <div>
              <span className="settings-label">Ván hiện tại</span>
              <p>
                Cờ vua ·{' '}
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
              <a href="#/chess/hoc">Học thêm chiến thuật</a>
            </p>
          </div>
        </aside>
      </div>

      <dialog
        ref={newGameDialogRef}
        className="modal new-game-modal"
        aria-labelledby="chess-new-title"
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
              <h2 id="chess-new-title">Ván cờ vua mới</h2>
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
                    name="chess-opponent"
                    checked={draft.opponent === 'ai'}
                    onChange={() => setDraft({ ...draft, opponent: 'ai' })}
                  />
                  <Robot size={21} weight="duotone" aria-hidden="true" />
                  <span>
                    <strong>Chơi với máy</strong>
                    <small>AI minimax, ba mức độ.</small>
                  </span>
                </label>
                <label className={`choice-card ${draft.opponent === 'human' ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="chess-opponent"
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
                {(['beginner', 'casual', 'intermediate'] as ChessLevel[]).map((level) => (
                  <label key={level}>
                    <input
                      type="radio"
                      name="chess-level"
                      checked={draft.level === level}
                      onChange={() => setDraft({ ...draft, level })}
                    />
                    <span>{levelLabel(level)}</span>
                  </label>
                ))}
              </div>
              <p className="field-hint">
                {draft.level === 'beginner'
                  ? 'Máy chọn nước khá ngẫu nhiên, đôi khi bỏ qua quân bị treo.'
                  : draft.level === 'casual'
                    ? 'Máy nhìn trước hai nước, biết ăn quân và bảo vệ vua.'
                    : 'Máy nhìn trước ba nước, có tìm kiếm quiescence cho các nước ăn quân.'}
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
                    name="chess-color"
                    checked={draft.playerColor === 'w'}
                    onChange={() => setDraft({ ...draft, playerColor: 'w' })}
                  />
                  <span className="color-option">
                    <span className="chess-player-swatch is-white" aria-hidden="true" />
                    Trắng · đi trước
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="chess-color"
                    checked={draft.playerColor === 'b'}
                    onChange={() => setDraft({ ...draft, playerColor: 'b' })}
                  />
                  <span className="color-option">
                    <span className="chess-player-swatch is-black" aria-hidden="true" />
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

      {pendingPromotion && (
        <div className="modal chess-promotion" role="dialog" aria-modal="true" aria-labelledby="promotion-title">
          <div className="modal-inner">
            <div className="modal-head">
              <div>
                <span className="eyebrow">Phong cấp</span>
                <h2 id="promotion-title">Chọn quân mới</h2>
              </div>
            </div>
            <div className="modal-body">
              <p className="promotion-note">
                Tốt đã đến hàng cuối. Hãy chọn quân để phong cấp — hậu thường
                là lựa chọn mạnh nhất.
              </p>
              <div className="promotion-grid">
                {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((piece) => (
                  <button
                    key={piece}
                    type="button"
                    className="promotion-option"
                    onClick={() => choosePromotion(piece)}
                  >
                    <span className="promotion-symbol">
                      <ChessPiece type={piece} color={turn} />
                    </span>
                    <span>
                      {piece === 'q' ? 'Hậu' : piece === 'r' ? 'Xe' : piece === 'b' ? 'Tượng' : 'Mã'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPendingPromotion(null)}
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

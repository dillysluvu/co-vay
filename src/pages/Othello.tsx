import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  Books,
  Eye,
  EyeSlash,
  Flag,
  GameController,
  Info,
  Lightbulb,
  SpeakerHigh,
  SpeakerSlash,
  Trophy,
  X,
} from '@phosphor-icons/react'
import { GameLessonLayout, type LessonFeedback } from '../components/GameLessonLayout'
import { GameTabs } from '../components/GameTabs'
import { OthelloBoard } from '../components/OthelloBoard'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { computeOthelloMoveAsync } from '../lib/aiClient'
import { useGameProgress } from '../lib/gameProgress'
import {
  OTHELLO_BLACK,
  OTHELLO_WHITE,
  applyOthelloMove,
  countDiscs,
  createOthelloBoard,
  indexOf,
  isOthelloOver,
  legalMoves,
  otherPlayer,
  othelloWinner,
  pointLabel,
  type OthelloBoard as OthelloBoardModel,
  type OthelloLevel,
  type OthelloPlayer,
} from '../lib/othello'
import { OTHELLO_LESSONS, type OthelloLesson } from '../lib/othelloLessons'
import { navigate, type GameTab } from '../lib/router'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'
import { useUndoShortcut } from '../lib/useUndoShortcut'

interface OthelloProps {
  tab?: GameTab
  lessonId?: string
}

interface OthelloSettings {
  opponent: 'ai' | 'human'
  level: OthelloLevel
  playerColor: OthelloPlayer
}

interface HistoryEntry {
  board: OthelloBoardModel
  turn: OthelloPlayer
  lastMove: number | null
  lastFlipped: number[]
  label: string
}

const DEFAULT_SETTINGS: OthelloSettings = {
  opponent: 'ai',
  level: 'medium',
  playerColor: OTHELLO_BLACK,
}

const TIPS = [
  'Bốn ô góc (A1, H1, A8, H8) không bao giờ bị lật — hãy giữ chặt khi có cơ hội.',
  'Tránh đặt quân vào ô X (B2, G2, B7, G7) khi góc liền kề còn trống.',
  'Đầu ván ít quân hơn đôi khi lại có lợi vì giúp bạn có nhiều lựa chọn hơn đối thủ.',
  'Nếu một bên không còn nước hợp lệ, lượt sẽ tự động chuyển về cho đối thủ.',
]

function levelLabel(level: OthelloLevel): string {
  if (level === 'easy') return 'Dễ'
  if (level === 'hard') return 'Khó'
  return 'Trung bình'
}

function colorName(player: OthelloPlayer): string {
  return player === OTHELLO_BLACK ? 'Đen' : 'Trắng'
}

function buildLessonBoard(lesson: OthelloLesson): OthelloBoardModel {
  const b = new Int8Array(64)
  for (const item of lesson.setup) {
    b[indexOf(item.x, item.y)] = item.player
  }
  return b
}

function OthelloLearn({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('othello')
  const activeLesson =
    OTHELLO_LESSONS.find((l) => l.id === lessonId) ?? OTHELLO_LESSONS[0]

  const [board, setBoard] = useState<OthelloBoardModel>(() =>
    buildLessonBoard(activeLesson),
  )
  const [lastMove, setLastMove] = useState<number | null>(null)
  const [lastFlipped, setLastFlipped] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)

  useEffect(() => {
    setBoard(buildLessonBoard(activeLesson))
    setLastMove(null)
    setLastFlipped([])
    setSolved(false)
    setFeedback(null)
  }, [activeLesson])

  function handleReset() {
    setBoard(buildLessonBoard(activeLesson))
    setLastMove(null)
    setLastFlipped([])
    setSolved(false)
    setFeedback(null)
  }

  function handlePlay(index: number) {
    if (solved) return
    const obj = activeLesson.objective
    if (obj.kind === 'place' && obj.warnPoints?.points.includes(index)) {
      playInvalidSound()
      setFeedback({ type: 'error', message: obj.warnPoints.message })
      return
    }
    const applied = applyOthelloMove(board, index, activeLesson.toPlay)
    if (!applied) {
      playInvalidSound()
      return
    }

    const ok =
      obj.kind === 'anyFlip'
        ? applied.flipped.length > 0
        : obj.kind === 'place'
          ? obj.points.includes(index)
          : applied.flipped.length >= obj.min

    if (ok) {
      setBoard(applied.board)
      setLastMove(index)
      setLastFlipped(applied.flipped)
      setSolved(true)
      setFeedback({ type: 'success', message: obj.success })
      complete(activeLesson.id)
      playSuccessSound()
    } else {
      playInvalidSound()
      setFeedback({
        type: 'info',
        message: 'Nước này hợp lệ nhưng chưa đúng điểm tối ưu của bài tập. Thử chọn ô khác nhé.',
      })
    }
  }

  return (
    <GameLessonLayout
      gameName="Othello"
      gameHanTu="オセロ"
      lessons={OTHELLO_LESSONS}
      activeId={activeLesson.id}
      completed={completed}
      onSelect={(id) => navigate(`#/othello/hoc/${id}`)}
      onReset={handleReset}
      onQuizCorrect={complete}
      success={solved}
      successText={activeLesson.objective.success}
      prompt={activeLesson.objective.prompt}
      feedback={feedback}
      playHref="#/othello"
    >
      <OthelloBoard
        board={board}
        turn={activeLesson.toPlay}
        onPlay={handlePlay}
        disabled={solved}
        lastMove={lastMove}
        lastFlipped={lastFlipped}
        showHints
      />
    </GameLessonLayout>
  )
}

function OthelloPlay() {
  const [settings, setSettings] = usePersistedState<OthelloSettings>(
    'covy.othello.settings.v1',
    DEFAULT_SETTINGS,
  )
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const [showHints, setShowHints] = usePersistedState('covy.othello.hints.v1', true)

  const [board, setBoard] = useState<OthelloBoardModel>(createOthelloBoard)
  const [turn, setTurn] = useState<OthelloPlayer>(OTHELLO_BLACK)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [lastMove, setLastMove] = useState<number | null>(null)
  const [lastFlipped, setLastFlipped] = useState<number[]>([])
  const [aiThinking, setAiThinking] = useState(false)
  const [resignedBy, setResignedBy] = useState<OthelloPlayer | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'success' } | null>(null)
  const [draft, setDraft] = useState<OthelloSettings>(settings)
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const counts = useMemo(() => countDiscs(board), [board])
  const winner = useMemo(
    () => (resignedBy ? otherPlayer(resignedBy) : othelloWinner(board)),
    [board, resignedBy],
  )
  const finished = winner !== null || isOthelloOver(board)
  const aiColor = otherPlayer(settings.playerColor)
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor

  function applyTurnMove(
    currentBoard: OthelloBoardModel,
    currentTurn: OthelloPlayer,
    index: number,
  ) {
    const applied = applyOthelloMove(currentBoard, index, currentTurn)
    if (!applied) return
    const nextTurnCandidate = otherPlayer(currentTurn)
    const oppMoves = legalMoves(applied.board, nextTurnCandidate)
    const myMoves = legalMoves(applied.board, currentTurn)

    let nextTurn = nextTurnCandidate
    let passNote = ''
    if (oppMoves.length === 0 && myMoves.length > 0) {
      nextTurn = currentTurn
      passNote = ` · ${colorName(nextTurnCandidate)} hết nước (Pass)`
      setToast({
        message: `${colorName(nextTurnCandidate)} không còn nước đi — ${colorName(currentTurn)} đi tiếp!`,
        type: 'info',
      })
    }

    setHistory((prev) => [
      ...prev,
      {
        board: currentBoard,
        turn: currentTurn,
        lastMove,
        lastFlipped,
        label: `${colorName(currentTurn)} ${pointLabel(index)} (+${applied.flipped.length})${passNote}`,
      },
    ])
    setBoard(applied.board)
    setTurn(nextTurn)
    setLastMove(index)
    setLastFlipped(applied.flipped)
    setConfirmResign(false)

    if (isOthelloOver(applied.board)) {
      playSuccessSound()
    } else if (applied.flipped.length >= 3) {
      playCaptureSound()
    } else {
      playStoneSound()
    }
  }

  useEffect(() => {
    if (finished || settings.opponent !== 'ai' || turn !== aiColor) {
      setAiThinking(false)
      return
    }
    let cancelled = false
    setAiThinking(true)
    computeOthelloMoveAsync(board, aiColor, settings.level).then((move) => {
      if (cancelled) return
      setAiThinking(false)
      if (move !== null) {
        applyTurnMove(board, aiColor, move)
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, turn, finished, settings.opponent, settings.level, aiColor])

  function handlePlay(index: number) {
    if (finished || aiThinking || !isPlayerTurn) return
    applyTurnMove(board, turn, index)
  }

  function handleUndo() {
    if (aiThinking || history.length === 0) return
    let targetIdx = history.length - 1
    if (settings.opponent === 'ai') {
      while (targetIdx > 0 && history[targetIdx].turn !== settings.playerColor) {
        targetIdx -= 1
      }
    }
    const snap = history[targetIdx]
    setBoard(snap.board)
    setTurn(snap.turn)
    setLastMove(snap.lastMove)
    setLastFlipped(snap.lastFlipped)
    setHistory(history.slice(0, targetIdx))
    setResignedBy(null)
    setConfirmResign(false)
    setToast({ message: 'Đã hoàn tác nước đi.', type: 'info' })
  }

  useUndoShortcut(handleUndo)

  function openNewGame() {
    setDraft(settings)
    dialogRef.current?.showModal()
  }

  function startNewGame() {
    setSettings(draft)
    setBoard(createOthelloBoard())
    setTurn(OTHELLO_BLACK)
    setHistory([])
    setLastMove(null)
    setLastFlipped([])
    setAiThinking(false)
    setResignedBy(null)
    setConfirmResign(false)
    dialogRef.current?.close()
  }

  const tip = TIPS[history.length % TIPS.length]
  const resultTitle =
    winner === 'draw'
      ? `Hòa ${counts.black}–${counts.white}`
      : winner === OTHELLO_BLACK
        ? 'Đen thắng'
        : winner === OTHELLO_WHITE
          ? 'Trắng thắng'
          : null

  return (
    <div className="play-page">
      <PlayBoardNav active="othello" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Othello · Cờ Lật 8×8</span>
          <h1>Chơi Othello.</h1>
          <p>
            Kẹp và lật quân đối phương theo tám hướng. Engine Rust WASM bitboard
            ba mức độ, tự động xử lý Pass và giải tàn cuộc chính xác.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/othello/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/othello" learnHref="#/othello/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ Othello">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 8×8</span>
              {!finished && (
                <span className="pill">
                  <span
                    className={`turn-dot ${turn === OTHELLO_BLACK ? 'is-black' : 'is-white'}`}
                    aria-hidden="true"
                  />
                  Lượt {colorName(turn)}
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
                onClick={() => setShowHints(!showHints)}
                aria-pressed={showHints}
                aria-label={showHints ? 'Ẩn gợi ý nước hợp lệ' : 'Hiện gợi ý nước hợp lệ'}
                title={showHints ? 'Ẩn gợi ý' : 'Hiện gợi ý'}
              >
                {showHints ? <Eye size={18} aria-hidden="true" /> : <EyeSlash size={18} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSound(!sound)}
                aria-pressed={sound}
                aria-label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
                title={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
              >
                {sound ? <SpeakerHigh size={18} aria-hidden="true" /> : <SpeakerSlash size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <OthelloBoard
            board={board}
            turn={turn}
            onPlay={handlePlay}
            disabled={finished || aiThinking || !isPlayerTurn}
            lastMove={lastMove}
            lastFlipped={lastFlipped}
            showHints={showHints}
          />

          <div className="board-footer">
            <span>Nhấn vào ô có số gợi ý để kẹp và lật quân.</span>
            <span>Còn {counts.empty} ô trống</span>
          </div>
        </section>

        <aside className="play-sidebar">
          <div className="player-cards">
            <div className={`player-card ${!finished && turn === OTHELLO_BLACK ? 'is-turn' : ''}`}>
              <span className="stone stone-black" aria-hidden="true" />
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 1'
                    : settings.playerColor === OTHELLO_BLACK
                      ? 'Bạn'
                      : 'Máy (WASM)'}
                </strong>
                <span>Quân Đen · đi trước</span>
              </div>
              <div className="player-stat">
                <strong>{counts.black}</strong>
                <span>quân</span>
              </div>
            </div>

            <div className={`player-card ${!finished && turn === OTHELLO_WHITE ? 'is-turn' : ''}`}>
              <span className="stone stone-white" aria-hidden="true" />
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 2'
                    : settings.playerColor === OTHELLO_WHITE
                      ? 'Bạn'
                      : 'Máy (WASM)'}
                </strong>
                <span>Quân Trắng</span>
              </div>
              <div className="player-stat">
                <strong>{counts.white}</strong>
                <span>quân</span>
              </div>
            </div>
          </div>

          <section className="status-panel card">
            <div className="status-line">
              <span
                className={`turn-dot ${turn === OTHELLO_BLACK ? 'is-black' : 'is-white'}`}
                aria-hidden="true"
              />
              <p>
                {finished
                  ? `${resultTitle} (${counts.black} – ${counts.white}).`
                  : aiThinking
                    ? 'Máy đang tính nước lật quân…'
                    : `Đến lượt ${colorName(turn)}.`}
              </p>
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
                    onClick={() => {
                      setResignedBy(settings.opponent === 'ai' ? settings.playerColor : turn)
                      setConfirmResign(false)
                      playCaptureSound()
                    }}
                  >
                    Đầu hàng
                  </button>
                </div>
              </div>
            )}
          </section>

          {finished && resultTitle && (
            <section className="result-summary card" aria-label="Kết quả">
              <div className="result-summary-icon">
                <Trophy size={22} weight="duotone" aria-hidden="true" />
              </div>
              <div className="result-summary-text">
                <h2>{resultTitle}</h2>
                <p>
                  Tỷ số chung cuộc: Đen {counts.black} – Trắng {counts.white}.
                </p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewGame}>
                Ván mới
              </button>
            </section>
          )}

          <section className="history-panel card">
            <div className="panel-heading">
              <span>Diễn biến</span>
              <span>{history.length} nước</span>
            </div>
            {history.length === 0 ? (
              <p className="history-empty">Đen đi trước. Hãy chọn một trong bốn ô quanh tâm bàn.</p>
            ) : (
              <ol className="xq-history">
                {[...history]
                  .reverse()
                  .slice(0, 20)
                  .map((item, idx) => (
                    <li key={history.length - idx}>
                      <span className="xq-history-number">{history.length - idx}.</span>
                      <span>{item.label}</span>
                    </li>
                  ))}
              </ol>
            )}
          </section>

          <section className="settings-summary card">
            <div>
              <span className="settings-label">Ván hiện tại</span>
              <p>
                Othello ·{' '}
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

          <div className="tip-panel">
            <Lightbulb size={18} weight="duotone" aria-hidden="true" />
            <p>{tip}</p>
          </div>
        </aside>
      </div>

      <dialog ref={dialogRef} className="modal">
        <div className="modal-head">
          <h2>Ván Othello mới</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => dialogRef.current?.close()}
            aria-label="Đóng"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">
          <div className="field">
            <span className="field-label">Chế độ chơi</span>
            <div className="segmented">
              <input
                id="oth-ai"
                type="radio"
                name="oth-opp"
                checked={draft.opponent === 'ai'}
                onChange={() => setDraft({ ...draft, opponent: 'ai' })}
              />
              <label htmlFor="oth-ai">Chơi với máy</label>
              <input
                id="oth-human"
                type="radio"
                name="oth-opp"
                checked={draft.opponent === 'human'}
                onChange={() => setDraft({ ...draft, opponent: 'human' })}
              />
              <label htmlFor="oth-human">2 người cùng máy</label>
            </div>
          </div>

          {draft.opponent === 'ai' && (
            <>
              <div className="field">
                <span className="field-label">Độ khó AI</span>
                <div className="segmented">
                  {(['easy', 'medium', 'hard'] as OthelloLevel[]).map((lv) => (
                    <span key={lv}>
                      <input
                        id={`oth-lv-${lv}`}
                        type="radio"
                        name="oth-lv"
                        checked={draft.level === lv}
                        onChange={() => setDraft({ ...draft, level: lv })}
                      />
                      <label htmlFor={`oth-lv-${lv}`}>{levelLabel(lv)}</label>
                    </span>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Màu quân của bạn</span>
                <div className="segmented">
                  <input
                    id="oth-c-b"
                    type="radio"
                    name="oth-color"
                    checked={draft.playerColor === OTHELLO_BLACK}
                    onChange={() => setDraft({ ...draft, playerColor: OTHELLO_BLACK })}
                  />
                  <label htmlFor="oth-c-b">Đen (đi trước)</label>
                  <input
                    id="oth-c-w"
                    type="radio"
                    name="oth-color"
                    checked={draft.playerColor === OTHELLO_WHITE}
                    onChange={() => setDraft({ ...draft, playerColor: OTHELLO_WHITE })}
                  />
                  <label htmlFor="oth-c-w">Trắng</label>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="modal-foot">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => dialogRef.current?.close()}
          >
            Hủy
          </button>
          <button type="button" className="btn btn-primary" onClick={startNewGame}>
            Bắt đầu ván mới
          </button>
        </div>
      </dialog>

      {toast && (
        <div className={`toast is-${toast.type}`} role="status" aria-live="polite">
          <Info size={16} aria-hidden="true" />
          {toast.message}
        </div>
      )}
    </div>
  )
}

export function Othello({ tab, lessonId }: OthelloProps) {
  if (tab === 'hoc') return <OthelloLearn lessonId={lessonId} />
  return <OthelloPlay />
}

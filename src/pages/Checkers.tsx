import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowsDownUp,
  Books,
  Flag,
  GameController,
  Info,
  Lightbulb,
  SpeakerHigh,
  SpeakerSlash,
  Trophy,
  X,
} from '@phosphor-icons/react'
import { CheckersBoard } from '../components/CheckersBoard'
import { GameLessonLayout, type LessonFeedback } from '../components/GameLessonLayout'
import { GameTabs } from '../components/GameTabs'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { computeCheckersMoveAsync } from '../lib/aiClient'
import {
  applyFullMove,
  applyInteractiveStep,
  checkersWinner,
  colorName,
  countPieces,
  createCheckersBoard,
  describeCheckersMove,
  hasAnyCapture,
  indexOf,
  otherColor,
  squareLabel,
  type CheckersBoard as CheckersBoardModel,
  type CheckersColor,
  type CheckersLevel,
} from '../lib/checkers'
import { CHECKERS_LESSONS, type CheckersLesson } from '../lib/checkersLessons'
import { useGameProgress } from '../lib/gameProgress'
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

interface CheckersProps {
  tab?: GameTab
  lessonId?: string
}

interface CheckersSettings {
  opponent: 'ai' | 'human'
  level: CheckersLevel
  playerColor: CheckersColor
}

interface HistoryEntry {
  board: CheckersBoardModel
  turn: CheckersColor
  lastMove: { from: number; to: number } | null
  label: string
  captured: boolean
}

const DEFAULT_SETTINGS: CheckersSettings = {
  opponent: 'ai',
  level: 'medium',
  playerColor: 'r',
}

const TIPS = [
  'Khi có thể nhảy ăn quân đối thủ, luật Cờ Đam bắt buộc bạn phải ăn.',
  'Giữ các quân ở hàng đáy để cản đối thủ phong Vua sớm.',
  'Kiểm soát trục chéo chính giữa bàn cờ giúp Vua cơ động sang cả hai cánh.',
  'Thí một quân để mở đường nhảy liên hoàn ăn hai hoặc ba quân là đòn kinh điển.',
]

function levelLabel(level: CheckersLevel): string {
  if (level === 'easy') return 'Dễ'
  if (level === 'hard') return 'Khó'
  return 'Trung bình'
}

function buildLessonBoard(lesson: CheckersLesson): CheckersBoardModel {
  const b: CheckersBoardModel = Array(64).fill(null)
  for (const item of lesson.setup) {
    b[indexOf(item.x, item.y)] = { color: item.color, king: Boolean(item.king) }
  }
  return b
}

function CheckersLearn({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('checkers')
  const activeLesson =
    CHECKERS_LESSONS.find((l) => l.id === lessonId) ?? CHECKERS_LESSONS[0]

  const [board, setBoard] = useState<CheckersBoardModel>(() =>
    buildLessonBoard(activeLesson),
  )
  const [lockedPiece, setLockedPiece] = useState<number | null>(null)
  const [capturedSoFar, setCapturedSoFar] = useState(0)
  const [lastMove, setLastMove] = useState<{ from: number; to: number } | null>(null)
  const [solved, setSolved] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)

  useEffect(() => {
    setBoard(buildLessonBoard(activeLesson))
    setLockedPiece(null)
    setCapturedSoFar(0)
    setLastMove(null)
    setSolved(false)
    setFeedback(null)
  }, [activeLesson])

  function handleReset() {
    setBoard(buildLessonBoard(activeLesson))
    setLockedPiece(null)
    setCapturedSoFar(0)
    setLastMove(null)
    setSolved(false)
    setFeedback(null)
  }

  function handleStep(from: number, to: number, captured: number | null) {
    if (solved) return
    const obj = activeLesson.objective
    const res = applyInteractiveStep(board, from, to, captured)
    const nextCaptured = capturedSoFar + (captured !== null ? 1 : 0)

    if (obj.kind === 'captureCount') {
      setBoard(res.board)
      setLastMove({ from, to })
      setCapturedSoFar(nextCaptured)
      if (nextCaptured >= obj.count || !res.mustContinue) {
        if (nextCaptured >= obj.count) {
          setLockedPiece(null)
          setSolved(true)
          setFeedback({ type: 'success', message: obj.success })
          complete(activeLesson.id)
          playSuccessSound()
        } else {
          playInvalidSound()
          setFeedback({ type: 'info', message: 'Thử đặt lại để ăn trọn chuỗi liên hoàn nhé.' })
        }
      } else {
        setLockedPiece(to)
        playCaptureSound()
        setFeedback({ type: 'info', message: 'Tốt lắm! Tiếp tục nhảy ăn quân thứ hai!' })
      }
      return
    }

    const ok =
      obj.kind === 'anyMove'
        ? true
        : obj.kind === 'move'
          ? from === obj.from && to === obj.to
          : res.crowned

    if (ok) {
      setBoard(res.board)
      setLastMove({ from, to })
      setLockedPiece(null)
      setSolved(true)
      setFeedback({ type: 'success', message: obj.success })
      complete(activeLesson.id)
      playSuccessSound()
    } else {
      playInvalidSound()
      setFeedback({
        type: 'info',
        message: 'Nước đi chưa đúng mục tiêu của bài tập. Nhấn thử lại nhé.',
      })
    }
  }

  return (
    <GameLessonLayout
      gameName="Cờ Đam"
      gameHanTu="Checkers"
      lessons={CHECKERS_LESSONS}
      activeId={activeLesson.id}
      completed={completed}
      onSelect={(id) => navigate(`#/checkers/hoc/${id}`)}
      onReset={handleReset}
      onQuizCorrect={complete}
      success={solved}
      successText={activeLesson.objective.success}
      prompt={activeLesson.objective.prompt}
      feedback={feedback}
      playHref="#/checkers"
    >
      <CheckersBoard
        board={board}
        turn={activeLesson.toPlay}
        lockedPiece={lockedPiece}
        onStep={handleStep}
        disabled={solved}
        lastMove={lastMove}
      />
    </GameLessonLayout>
  )
}

function CheckersPlay() {
  const [settings, setSettings] = usePersistedState<CheckersSettings>(
    'covy.checkers.settings.v1',
    DEFAULT_SETTINGS,
  )
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)

  const [board, setBoard] = useState<CheckersBoardModel>(createCheckersBoard)
  const [turn, setTurn] = useState<CheckersColor>('r')
  const [lockedPiece, setLockedPiece] = useState<number | null>(null)
  const [chainBoardStart, setChainBoardStart] = useState<CheckersBoardModel | null>(null)
  const [chainPath, setChainPath] = useState<number[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [lastMove, setLastMove] = useState<{ from: number; to: number } | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [resignedBy, setResignedBy] = useState<CheckersColor | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [manualFlip, setManualFlip] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'success' } | null>(null)
  const [draft, setDraft] = useState<CheckersSettings>(settings)
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const counts = useMemo(() => countPieces(board), [board])
  const winner = useMemo(
    () =>
      resignedBy
        ? otherColor(resignedBy)
        : lockedPiece !== null
          ? null
          : checkersWinner(board, turn),
    [board, turn, resignedBy, lockedPiece],
  )
  const finished = winner !== null
  const mustCapture = !finished && hasAnyCapture(board, turn)
  const aiColor = otherColor(settings.playerColor)
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor

  useEffect(() => {
    if (finished || lockedPiece !== null || settings.opponent !== 'ai' || turn !== aiColor) {
      setAiThinking(false)
      return
    }
    let cancelled = false
    setAiThinking(true)
    computeCheckersMoveAsync(board, aiColor, settings.level).then((mv) => {
      if (cancelled) return
      setAiThinking(false)
      if (!mv) return
      const nextBoard = applyFullMove(board, mv)
      setHistory((prev) => [
        ...prev,
        {
          board,
          turn: aiColor,
          lastMove,
          label: `${colorName(aiColor)}: ${describeCheckersMove(mv)}`,
          captured: mv.captures.length > 0,
        },
      ])
      setBoard(nextBoard)
      setLastMove({ from: mv.from, to: mv.to })
      setTurn(otherColor(aiColor))
      if (checkersWinner(nextBoard, otherColor(aiColor))) playSuccessSound()
      else if (mv.captures.length > 0) playCaptureSound()
      else playStoneSound()
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, turn, finished, lockedPiece, settings.opponent, settings.level, aiColor])

  function handleStep(from: number, to: number, captured: number | null) {
    if (finished || aiThinking || !isPlayerTurn) return
    const res = applyInteractiveStep(board, from, to, captured)
    const startSnap = chainBoardStart ?? board
    const nextPath = chainPath.length > 0 ? [...chainPath, to] : [from, to]

    setBoard(res.board)
    setLastMove({ from, to })
    setConfirmResign(false)

    if (res.mustContinue) {
      setLockedPiece(to)
      setChainBoardStart(startSnap)
      setChainPath(nextPath)
      playCaptureSound()
      setToast({ message: 'Đang ăn liên hoàn — hãy nhảy tiếp!', type: 'info' })
      return
    }

    const sep = captured !== null || chainPath.length > 0 ? '×' : '→'
    const label = `${colorName(turn)}: ${nextPath.map(squareLabel).join(sep)}${
      res.crowned ? ' (Vua)' : ''
    }`
    setHistory((prev) => [
      ...prev,
      {
        board: startSnap,
        turn,
        lastMove,
        label,
        captured: captured !== null || chainPath.length > 0,
      },
    ])
    setLockedPiece(null)
    setChainBoardStart(null)
    setChainPath([])
    const nextTurn = otherColor(turn)
    setTurn(nextTurn)

    if (checkersWinner(res.board, nextTurn)) playSuccessSound()
    else if (captured !== null) playCaptureSound()
    else playStoneSound()
  }

  function handleUndo() {
    if (aiThinking) return
    if (lockedPiece !== null && chainBoardStart) {
      setBoard(chainBoardStart)
      setLockedPiece(null)
      setChainBoardStart(null)
      setChainPath([])
      return
    }
    if (history.length === 0) return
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
    setBoard(createCheckersBoard())
    setTurn('r')
    setLockedPiece(null)
    setChainBoardStart(null)
    setChainPath([])
    setHistory([])
    setLastMove(null)
    setAiThinking(false)
    setResignedBy(null)
    setConfirmResign(false)
    setManualFlip(false)
    dialogRef.current?.close()
  }

  const baseFlipped = settings.opponent === 'ai' && settings.playerColor === 'w'
  const flipped = baseFlipped !== manualFlip
  const tip = TIPS[history.length % TIPS.length]
  const resultTitle =
    winner === 'r' ? 'Đỏ thắng' : winner === 'w' ? 'Trắng thắng' : null

  return (
    <div className="play-page">
      <PlayBoardNav active="checkers" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Cờ Đam · Checkers 8×8</span>
          <h1>Chơi Cờ Đam.</h1>
          <p>
            Đi chéo trên ô tối, luật bắt quân bắt buộc, nhảy ăn liên hoàn và
            phong Vua. Kéo thả mượt 144Hz cùng engine Rust WASM ba mức độ.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/checkers/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/checkers" learnHref="#/checkers/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn Cờ Đam">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 8×8</span>
              {!finished && (
                <span className="pill">
                  <span className={`xq-turn-dot is-${turn === 'r' ? 'r' : 'b'}`} aria-hidden="true" />
                  Lượt {colorName(turn)}
                </span>
              )}
              {mustCapture && isPlayerTurn && (
                <span className="pill pill-accent">
                  {lockedPiece !== null ? 'Nhảy tiếp liên hoàn' : 'Bắt buộc ăn quân'}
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
                onClick={() => setManualFlip((v) => !v)}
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
                {sound ? <SpeakerHigh size={18} aria-hidden="true" /> : <SpeakerSlash size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="chess-board-wrap">
            <CheckersBoard
              board={board}
              turn={turn}
              lockedPiece={lockedPiece}
              onStep={handleStep}
              disabled={finished || aiThinking || !isPlayerTurn}
              flipped={flipped}
              lastMove={lastMove}
            />
          </div>

          <div className="board-footer">
            <span>Kéo thả hoặc nhấn chọn quân để đi chéo / nhảy ăn quân.</span>
            <span>Đỏ {counts.red} · Trắng {counts.white}</span>
          </div>
        </section>

        <aside className="play-sidebar">
          <div className="player-cards">
            <div className={`player-card ${!finished && turn === 'r' ? 'is-turn' : ''}`}>
              <span className="checkers-swatch is-r" aria-hidden="true" />
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 1'
                    : settings.playerColor === 'r'
                      ? 'Bạn'
                      : 'Máy (WASM)'}
                </strong>
                <span>Quân Đỏ · đi trước</span>
              </div>
              <div className="player-stat">
                <strong>{counts.red}</strong>
                <span>{counts.redKings > 0 ? `${counts.redKings} Vua` : 'quân'}</span>
              </div>
            </div>

            <div className={`player-card ${!finished && turn === 'w' ? 'is-turn' : ''}`}>
              <span className="checkers-swatch is-w" aria-hidden="true" />
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 2'
                    : settings.playerColor === 'w'
                      ? 'Bạn'
                      : 'Máy (WASM)'}
                </strong>
                <span>Quân Trắng</span>
              </div>
              <div className="player-stat">
                <strong>{counts.white}</strong>
                <span>{counts.whiteKings > 0 ? `${counts.whiteKings} Vua` : 'quân'}</span>
              </div>
            </div>
          </div>

          <section className="status-panel card">
            <div className="status-line">
              <span className={`xq-turn-dot is-${turn === 'r' ? 'r' : 'b'}`} aria-hidden="true" />
              <p>
                {finished
                  ? `${resultTitle}!`
                  : aiThinking
                    ? 'Máy đang tính nước nhảy…'
                    : lockedPiece !== null
                      ? 'Quân vừa ăn vẫn có thể nhảy tiếp — hãy tiếp tục!'
                      : mustCapture
                        ? `Lượt ${colorName(turn)} — bắt buộc nhảy ăn quân.`
                        : `Đến lượt ${colorName(turn)}.`}
              </p>
            </div>
            <div className="control-grid">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleUndo}
                disabled={(history.length === 0 && lockedPiece === null) || aiThinking}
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
                  {resignedBy
                    ? 'Ván đấu kết thúc do một bên đầu hàng.'
                    : 'Đối phương đã hết quân hoặc không còn nước đi hợp lệ.'}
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
              <p className="history-empty">Đỏ đi trước. Hãy mở một nước chéo lên trung tâm.</p>
            ) : (
              <ol className="xq-history">
                {[...history]
                  .reverse()
                  .slice(0, 20)
                  .map((item, idx) => (
                    <li key={history.length - idx}>
                      <span className="xq-history-number">{history.length - idx}.</span>
                      <span>{item.label}</span>
                      {item.captured && <span className="xq-history-capture">ăn quân</span>}
                    </li>
                  ))}
              </ol>
            )}
          </section>

          <section className="settings-summary card">
            <div>
              <span className="settings-label">Ván hiện tại</span>
              <p>
                Cờ Đam ·{' '}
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
          <h2>Ván Cờ Đam mới</h2>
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
                id="chk-ai"
                type="radio"
                name="chk-opp"
                checked={draft.opponent === 'ai'}
                onChange={() => setDraft({ ...draft, opponent: 'ai' })}
              />
              <label htmlFor="chk-ai">Chơi với máy</label>
              <input
                id="chk-human"
                type="radio"
                name="chk-opp"
                checked={draft.opponent === 'human'}
                onChange={() => setDraft({ ...draft, opponent: 'human' })}
              />
              <label htmlFor="chk-human">2 người cùng máy</label>
            </div>
          </div>

          {draft.opponent === 'ai' && (
            <>
              <div className="field">
                <span className="field-label">Độ khó AI</span>
                <div className="segmented">
                  {(['easy', 'medium', 'hard'] as CheckersLevel[]).map((lv) => (
                    <span key={lv}>
                      <input
                        id={`chk-lv-${lv}`}
                        type="radio"
                        name="chk-lv"
                        checked={draft.level === lv}
                        onChange={() => setDraft({ ...draft, level: lv })}
                      />
                      <label htmlFor={`chk-lv-${lv}`}>{levelLabel(lv)}</label>
                    </span>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Màu quân của bạn</span>
                <div className="segmented">
                  <input
                    id="chk-c-r"
                    type="radio"
                    name="chk-color"
                    checked={draft.playerColor === 'r'}
                    onChange={() => setDraft({ ...draft, playerColor: 'r' })}
                  />
                  <label htmlFor="chk-c-r">Đỏ (đi trước)</label>
                  <input
                    id="chk-c-w"
                    type="radio"
                    name="chk-color"
                    checked={draft.playerColor === 'w'}
                    onChange={() => setDraft({ ...draft, playerColor: 'w' })}
                  />
                  <label htmlFor="chk-c-w">Trắng</label>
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

export function Checkers({ tab, lessonId }: CheckersProps) {
  if (tab === 'hoc') return <CheckersLearn lessonId={lessonId} />
  return <CheckersPlay />
}

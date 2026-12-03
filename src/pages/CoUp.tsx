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
import { CoUpBoard } from '../components/CoUpBoard'
import { GameLessonLayout, type LessonFeedback } from '../components/GameLessonLayout'
import { GameTabs } from '../components/GameTabs'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { computeCoUpMoveAsync } from '../lib/aiClient'
import {
  XQ_NAMES,
  XQ_SYMBOLS,
  applyCoUpMove,
  coUpGameResult,
  colorName,
  createCoUpBoard,
  describeCoUpMove,
  isCoUpInCheck,
  otherColor,
  type CoUpBoard as CoUpBoardModel,
  type CoUpPiece,
  type XqColor,
  type XqLevel,
} from '../lib/coup'
import { COUP_LESSONS, buildCoUpLessonBoard, type CoUpLesson } from '../lib/coupLessons'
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

interface CoUpProps {
  tab?: GameTab
  lessonId?: string
}

interface CoUpSettings {
  opponent: 'ai' | 'human'
  level: XqLevel
  playerColor: XqColor
}

interface HistoryEntry {
  board: CoUpBoardModel
  turn: XqColor
  lastMove: { from: number; to: number; revealed?: boolean } | null
  label: string
  captured: CoUpPiece | null
  revealed: boolean
}

const DEFAULT_SETTINGS: CoUpSettings = {
  opponent: 'ai',
  level: 'casual',
  playerColor: 'r',
}

const TIPS = [
  'Nước đi đầu của quân úp tuân theo vị trí đứng ban đầu, sau đó mới lật ngửa quân thật.',
  'Sĩ và Tượng sau khi lật mặt được phép rời cung, qua sông tấn công tự do toàn bàn.',
  'Đếm các quân chủ lực đã lật (Xe, Pháo, Mã) để ước lượng xác suất những quân còn úp.',
  'Ăn sống quân úp đối phương ở hàng Xe/Pháo trước khi họ kịp khui mang lại lợi thế lớn.',
]

function levelLabel(level: XqLevel): string {
  if (level === 'beginner') return 'Dễ'
  if (level === 'intermediate') return 'Khó'
  return 'Trung bình'
}

function makeLessonState(lesson: CoUpLesson): CoUpBoardModel {
  return lesson.standard ? createCoUpBoard() : buildCoUpLessonBoard(lesson)
}

function CoUpLearn({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('coup')
  const activeLesson =
    COUP_LESSONS.find((l) => l.id === lessonId) ?? COUP_LESSONS[0]

  const [board, setBoard] = useState<CoUpBoardModel>(() => makeLessonState(activeLesson))
  const [lastMove, setLastMove] = useState<{ from: number; to: number; revealed?: boolean } | null>(null)
  const [solved, setSolved] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)

  useEffect(() => {
    setBoard(makeLessonState(activeLesson))
    setLastMove(null)
    setSolved(false)
    setFeedback(null)
  }, [activeLesson])

  function handleReset() {
    setBoard(makeLessonState(activeLesson))
    setLastMove(null)
    setSolved(false)
    setFeedback(null)
  }

  function handleMove(from: number, to: number) {
    if (solved || !activeLesson.objective) return
    const obj = activeLesson.objective
    const { board: nextBoard, move } = applyCoUpMove(board, from, to)

    const ok =
      obj.kind === 'revealFrom'
        ? from === obj.from && move.revealed
        : obj.kind === 'move'
          ? from === obj.from && to === obj.to
          : coUpGameResult(nextBoard, otherColor(activeLesson.toPlay))?.reason === 'checkmate'

    if (ok) {
      setBoard(nextBoard)
      setLastMove({ from, to, revealed: move.revealed })
      setSolved(true)
      setFeedback({ type: 'success', message: obj.success })
      complete(activeLesson.id)
      playSuccessSound()
    } else {
      playInvalidSound()
      setFeedback({
        type: 'info',
        message: 'Nước đi này chưa đúng mục tiêu của bài tập. Hãy thử lại nhé.',
      })
    }
  }

  return (
    <GameLessonLayout
      gameName="Cờ Úp"
      gameHanTu="暗棋"
      lessons={COUP_LESSONS}
      activeId={activeLesson.id}
      completed={completed}
      onSelect={(id) => navigate(`#/coup/hoc/${id}`)}
      onReset={handleReset}
      onQuizCorrect={complete}
      success={solved}
      successText={activeLesson.objective?.success}
      prompt={activeLesson.objective?.prompt}
      feedback={feedback}
      playHref="#/coup"
    >
      <CoUpBoard
        board={board}
        sideToMove={activeLesson.toPlay}
        onMove={handleMove}
        disabled={solved}
        readOnly={activeLesson.readOnly}
        lastMove={lastMove}
      />
    </GameLessonLayout>
  )
}

function CoUpPlay() {
  const [settings, setSettings] = usePersistedState<CoUpSettings>(
    'covy.coup.settings.v1',
    DEFAULT_SETTINGS,
  )
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)

  const [board, setBoard] = useState<CoUpBoardModel>(createCoUpBoard)
  const [turn, setTurn] = useState<XqColor>('r')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [lastMove, setLastMove] = useState<{ from: number; to: number; revealed?: boolean } | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [resignedBy, setResignedBy] = useState<XqColor | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [manualFlip, setManualFlip] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'success' } | null>(null)
  const [draft, setDraft] = useState<CoUpSettings>(settings)
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const result = useMemo(() => coUpGameResult(board, turn), [board, turn])
  const winner = resignedBy ? otherColor(resignedBy) : result?.winner ?? null
  const finished = winner !== null
  const inCheck = !finished && isCoUpInCheck(board, turn)
  const aiColor = otherColor(settings.playerColor)
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor

  const hiddenCounts = useMemo(() => {
    let red = 0
    let black = 0
    for (const p of board) {
      if (p?.hidden) {
        if (p.color === 'r') red += 1
        else black += 1
      }
    }
    return { red, black }
  }, [board])

  const capturedByRed = useMemo(
    () => history.filter((h) => h.captured && h.turn === 'r').map((h) => h.captured!),
    [history],
  )
  const capturedByBlack = useMemo(
    () => history.filter((h) => h.captured && h.turn === 'b').map((h) => h.captured!),
    [history],
  )

  function commitMove(from: number, to: number) {
    const { board: nextBoard, move } = applyCoUpMove(board, from, to)
    setHistory((prev) => [
      ...prev,
      {
        board,
        turn,
        lastMove,
        label: describeCoUpMove(move),
        captured: move.captured,
        revealed: move.revealed,
      },
    ])
    setBoard(nextBoard)
    setLastMove({ from, to, revealed: move.revealed })
    const nextTurn = otherColor(turn)
    setTurn(nextTurn)
    setConfirmResign(false)

    if (move.revealed) {
      setToast({
        message: `${colorName(turn)} khui ra quân ${XQ_NAMES[move.piece.actual]}!`,
        type: 'info',
      })
    }

    if (coUpGameResult(nextBoard, nextTurn)) playSuccessSound()
    else if (move.captured) playCaptureSound()
    else playStoneSound()
  }

  useEffect(() => {
    if (finished || settings.opponent !== 'ai' || turn !== aiColor) {
      setAiThinking(false)
      return
    }
    let cancelled = false
    setAiThinking(true)
    computeCoUpMoveAsync(board, aiColor, settings.level).then((mv) => {
      if (cancelled) return
      setAiThinking(false)
      if (mv) commitMove(mv.from, mv.to)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, turn, finished, settings.opponent, settings.level, aiColor])

  function handleMove(from: number, to: number) {
    if (finished || aiThinking || !isPlayerTurn) return
    commitMove(from, to)
  }

  function handleUndo() {
    if (aiThinking || history.length === 0) return
    const cut = settings.opponent === 'ai' ? Math.min(2, history.length) : 1
    const targetIdx = history.length - cut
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
    setBoard(createCoUpBoard())
    setTurn('r')
    setHistory([])
    setLastMove(null)
    setAiThinking(false)
    setResignedBy(null)
    setConfirmResign(false)
    setManualFlip(false)
    dialogRef.current?.close()
  }

  const baseFlipped = settings.opponent === 'ai' && settings.playerColor === 'b'
  const flipped = baseFlipped !== manualFlip
  const tip = TIPS[history.length % TIPS.length]
  const resultTitle =
    winner === 'r' ? 'Đỏ thắng' : winner === 'b' ? 'Đen thắng' : null

  return (
    <div className="play-page">
      <PlayBoardNav active="coup" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Cờ Úp · 9×10</span>
          <h1>Chơi Cờ Úp.</h1>
          <p>
            Biến thể cờ tướng đặc sắc của Việt Nam: 30 quân úp tráo ngẫu nhiên,
            đi nước đầu theo vị trí rồi lật mặt; Sĩ rời cung, Tượng qua sông tự do.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/coup/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/coup" learnHref="#/coup/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn Cờ Úp">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 9×10</span>
              {!finished && (
                <span className="pill">
                  <span className={`xq-turn-dot is-${turn}`} aria-hidden="true" />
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

          <CoUpBoard
            board={board}
            sideToMove={turn}
            onMove={handleMove}
            disabled={finished || aiThinking || !isPlayerTurn}
            flipped={flipped}
            lastMove={lastMove}
          />

          <div className="board-footer">
            <span>Kéo thả hoặc nhấn chọn quân úp/ngửa để đi.</span>
            <span>Quân úp còn: Đỏ {hiddenCounts.red} · Đen {hiddenCounts.black}</span>
          </div>
        </section>

        <aside className="play-sidebar">
          <div className="player-cards">
            <div className={`player-card ${!finished && turn === 'r' ? 'is-turn' : ''}`}>
              <span className="xq-player-swatch is-r" aria-hidden="true">帥</span>
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 1'
                    : settings.playerColor === 'r'
                      ? 'Bạn'
                      : 'Máy'}
                </strong>
                <span>Bên Đỏ · còn {hiddenCounts.red} quân úp</span>
              </div>
              <div className="player-stat">
                <strong>{capturedByRed.length}</strong>
                <span>đã ăn</span>
              </div>
            </div>

            <div className={`player-card ${!finished && turn === 'b' ? 'is-turn' : ''}`}>
              <span className="xq-player-swatch is-b" aria-hidden="true">將</span>
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 2'
                    : settings.playerColor === 'b'
                      ? 'Bạn'
                      : 'Máy'}
                </strong>
                <span>Bên Đen · còn {hiddenCounts.black} quân úp</span>
              </div>
              <div className="player-stat">
                <strong>{capturedByBlack.length}</strong>
                <span>đã ăn</span>
              </div>
            </div>
          </div>

          <section className="status-panel card">
            <div className="status-line">
              <span className={`xq-turn-dot is-${turn}`} aria-hidden="true" />
              <p>
                {finished
                  ? `${resultTitle}!`
                  : aiThinking
                    ? 'Máy đang tính nước khui quân…'
                    : inCheck
                      ? `${colorName(turn)} đang bị chiếu tướng!`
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
                  {resignedBy
                    ? 'Ván đấu kết thúc do một bên đầu hàng.'
                    : result?.reason === 'checkmate'
                      ? 'Tướng đối phương đã bị chiếu bí.'
                      : 'Đối phương không còn nước đi hợp lệ.'}
                </p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewGame}>
                Ván mới
              </button>
            </section>
          )}

          {(capturedByRed.length > 0 || capturedByBlack.length > 0) && (
            <section className="card coup-captured-panel" aria-label="Quân đã bị ăn">
              <div className="panel-heading">
                <span>Quân đã rời bàn</span>
                <span>{capturedByRed.length + capturedByBlack.length}</span>
              </div>
              <div className="coup-captured-row">
                <span className="muted">Đỏ ăn:</span>
                <span>
                  {capturedByRed.length === 0
                    ? '—'
                    : capturedByRed.map((p, i) => (
                        <span key={i} className="coup-cap-badge is-b" title={XQ_NAMES[p.actual]}>
                          {XQ_SYMBOLS.b[p.actual]}
                        </span>
                      ))}
                </span>
              </div>
              <div className="coup-captured-row">
                <span className="muted">Đen ăn:</span>
                <span>
                  {capturedByBlack.length === 0
                    ? '—'
                    : capturedByBlack.map((p, i) => (
                        <span key={i} className="coup-cap-badge is-r" title={XQ_NAMES[p.actual]}>
                          {XQ_SYMBOLS.r[p.actual]}
                        </span>
                      ))}
                </span>
              </div>
            </section>
          )}

          <section className="history-panel card">
            <div className="panel-heading">
              <span>Diễn biến</span>
              <span>{history.length} nước</span>
            </div>
            {history.length === 0 ? (
              <p className="history-empty">Đỏ đi trước. Hãy khui một quân úp ở hàng Tốt hoặc Pháo!</p>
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
                Cờ Úp ·{' '}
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
          <h2>Ván Cờ Úp mới</h2>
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
                id="coup-ai"
                type="radio"
                name="coup-opp"
                checked={draft.opponent === 'ai'}
                onChange={() => setDraft({ ...draft, opponent: 'ai' })}
              />
              <label htmlFor="coup-ai">Chơi với máy</label>
              <input
                id="coup-human"
                type="radio"
                name="coup-opp"
                checked={draft.opponent === 'human'}
                onChange={() => setDraft({ ...draft, opponent: 'human' })}
              />
              <label htmlFor="coup-human">2 người cùng máy</label>
            </div>
          </div>

          {draft.opponent === 'ai' && (
            <>
              <div className="field">
                <span className="field-label">Độ khó AI</span>
                <div className="segmented">
                  {(['beginner', 'casual', 'intermediate'] as XqLevel[]).map((lv) => (
                    <span key={lv}>
                      <input
                        id={`coup-lv-${lv}`}
                        type="radio"
                        name="coup-lv"
                        checked={draft.level === lv}
                        onChange={() => setDraft({ ...draft, level: lv })}
                      />
                      <label htmlFor={`coup-lv-${lv}`}>{levelLabel(lv)}</label>
                    </span>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Quân của bạn</span>
                <div className="segmented">
                  <input
                    id="coup-c-r"
                    type="radio"
                    name="coup-color"
                    checked={draft.playerColor === 'r'}
                    onChange={() => setDraft({ ...draft, playerColor: 'r' })}
                  />
                  <label htmlFor="coup-c-r">Đỏ (đi trước)</label>
                  <input
                    id="coup-c-b"
                    type="radio"
                    name="coup-color"
                    checked={draft.playerColor === 'b'}
                    onChange={() => setDraft({ ...draft, playerColor: 'b' })}
                  />
                  <label htmlFor="coup-c-b">Đen</label>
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
            Xáo quân &amp; bắt đầu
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

export function CoUp({ tab, lessonId }: CoUpProps) {
  if (tab === 'hoc') return <CoUpLearn lessonId={lessonId} />
  return <CoUpPlay />
}

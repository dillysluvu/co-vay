import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowsDownUp,
  Books,
  FastForward,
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
import { JanggiBoard } from '../components/JanggiBoard'
import { PlayBoardNav } from '../components/PlayBoardNav'
import { computeJanggiMoveAsync } from '../lib/aiClient'
import { useGameProgress } from '../lib/gameProgress'
import {
  applyJanggiMove,
  colorName,
  createJanggiBoard,
  describeJanggiMove,
  isJanggiInCheck,
  janggiGameResult,
  otherColor,
  type JgBoard,
  type JgColor,
  type JgLevel,
} from '../lib/janggi'
import { JANGGI_LESSONS, buildJanggiLessonBoard, type JanggiLesson } from '../lib/janggiLessons'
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

interface JanggiProps {
  tab?: GameTab
  lessonId?: string
}

interface JanggiSettings {
  opponent: 'ai' | 'human'
  level: JgLevel
  playerColor: JgColor
}

interface HistoryEntry {
  board: JgBoard
  turn: JgColor
  lastMove: { from: number | null; to: number | null } | null
  label: string
  captured: boolean
}

const DEFAULT_SETTINGS: JanggiSettings = {
  opponent: 'ai',
  level: 'medium',
  playerColor: 'c',
}

const TIPS = [
  'Pháo Janggi (包) luôn cần một quân không phải Pháo làm ngòi cho cả nước đi lẫn nước ăn.',
  'Xe và Pháo có thể trượt hoặc nhảy chéo ngay trong cung 3×3 của cả hai bên.',
  'Tượng Janggi đi 1 bước thẳng + 2 bước chéo (2×3) và tự do sang sân đối thủ.',
  'Khi không bị chiếu, bạn có thể nhấn Bỏ lượt (Han-su) để giữ thế phòng thủ kín.',
]

function levelLabel(level: JgLevel): string {
  if (level === 'easy') return 'Dễ'
  if (level === 'hard') return 'Khó'
  return 'Trung bình'
}

function makeLessonState(lesson: JanggiLesson): JgBoard {
  return lesson.standard ? createJanggiBoard() : buildJanggiLessonBoard(lesson)
}

function JanggiLearn({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('janggi')
  const activeLesson =
    JANGGI_LESSONS.find((l) => l.id === lessonId) ?? JANGGI_LESSONS[0]

  const [board, setBoard] = useState<JgBoard>(() => makeLessonState(activeLesson))
  const [lastMove, setLastMove] = useState<{ from: number | null; to: number | null } | null>(null)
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
    const nextBoard = applyJanggiMove(board, from, to)

    const ok =
      obj.kind === 'move'
        ? from === obj.from && to === obj.to
        : janggiGameResult(nextBoard, otherColor(activeLesson.toPlay))?.reason === 'checkmate'

    if (ok) {
      setBoard(nextBoard)
      setLastMove({ from, to })
      setSolved(true)
      setFeedback({ type: 'success', message: obj.success })
      complete(activeLesson.id)
      playSuccessSound()
    } else {
      playInvalidSound()
      setFeedback({
        type: 'info',
        message: 'Nước đi chưa đúng mục tiêu của bài tập. Hãy thử lại nhé.',
      })
    }
  }

  return (
    <GameLessonLayout
      gameName="Janggi"
      gameHanTu="將棋 · 장기"
      lessons={JANGGI_LESSONS}
      activeId={activeLesson.id}
      completed={completed}
      onSelect={(id) => navigate(`#/janggi/hoc/${id}`)}
      onReset={handleReset}
      onQuizCorrect={complete}
      success={solved}
      successText={activeLesson.objective?.success}
      prompt={activeLesson.objective?.prompt}
      feedback={feedback}
      playHref="#/janggi"
    >
      <JanggiBoard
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

function JanggiPlay() {
  const [settings, setSettings] = usePersistedState<JanggiSettings>(
    'covy.janggi.settings.v1',
    DEFAULT_SETTINGS,
  )
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)

  const [board, setBoard] = useState<JgBoard>(createJanggiBoard)
  const [turn, setTurn] = useState<JgColor>('c')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [lastMove, setLastMove] = useState<{ from: number | null; to: number | null } | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const [resignedBy, setResignedBy] = useState<JgColor | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [manualFlip, setManualFlip] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'info' | 'success' } | null>(null)
  const [draft, setDraft] = useState<JanggiSettings>(settings)
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const result = useMemo(() => janggiGameResult(board, turn), [board, turn])
  const winner = resignedBy ? otherColor(resignedBy) : result?.winner ?? null
  const finished = winner !== null
  const inCheck = !finished && isJanggiInCheck(board, turn)
  const aiColor = otherColor(settings.playerColor)
  const isPlayerTurn =
    settings.opponent === 'human' || turn === settings.playerColor

  const pieceCounts = useMemo(() => {
    let cho = 0
    let han = 0
    for (const p of board) {
      if (!p) continue
      if (p.color === 'c') cho += 1
      else han += 1
    }
    return { cho, han }
  }, [board])

  function commitMove(from: number | null, to: number | null) {
    const piece = from !== null ? board[from] : null
    const captured = to !== null ? board[to] : null
    const nextBoard = applyJanggiMove(board, from, to)
    const label = describeJanggiMove({ from, to, piece, captured })

    setHistory((prev) => [
      ...prev,
      { board, turn, lastMove, label, captured: Boolean(captured) },
    ])
    setBoard(nextBoard)
    setLastMove({ from, to })
    const nextTurn = otherColor(turn)
    setTurn(nextTurn)
    setConfirmResign(false)

    if (janggiGameResult(nextBoard, nextTurn)) playSuccessSound()
    else if (captured) playCaptureSound()
    else playStoneSound()
  }

  useEffect(() => {
    if (finished || settings.opponent !== 'ai' || turn !== aiColor) {
      setAiThinking(false)
      return
    }
    let cancelled = false
    setAiThinking(true)
    computeJanggiMoveAsync(board, aiColor, settings.level).then((mv) => {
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

  function handlePass() {
    if (finished || aiThinking || !isPlayerTurn || inCheck) return
    commitMove(null, null)
    setToast({ message: `${colorName(turn)} bỏ lượt (Han-su).`, type: 'info' })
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
    setBoard(createJanggiBoard())
    setTurn('c')
    setHistory([])
    setLastMove(null)
    setAiThinking(false)
    setResignedBy(null)
    setConfirmResign(false)
    setManualFlip(false)
    dialogRef.current?.close()
  }

  const baseFlipped = settings.opponent === 'ai' && settings.playerColor === 'h'
  const flipped = baseFlipped !== manualFlip
  const tip = TIPS[history.length % TIPS.length]
  const resultTitle =
    winner === 'c' ? 'Cho (Xanh) thắng' : winner === 'h' ? 'Han (Đỏ) thắng' : null

  return (
    <div className="play-page">
      <PlayBoardNav active="janggi" />
      <div className="container play-hero">
        <div>
          <span className="eyebrow">Janggi · Cờ tướng Triều Tiên 9×10</span>
          <h1>Chơi Janggi.</h1>
          <p>
            Không sông giới, quân bát giác theo cấp bậc, đường chéo cung cho Xe
            và Pháo, Tượng sải 2×3. Kéo thả mượt 144Hz với engine Rust WASM.
          </p>
        </div>
        <div className="play-hero-actions">
          <a className="btn btn-secondary" href="#/janggi/hoc">
            <Books size={18} aria-hidden="true" />
            Học luật
          </a>
          <button type="button" className="btn btn-primary" onClick={openNewGame}>
            <GameController size={18} aria-hidden="true" />
            Ván mới
          </button>
        </div>
      </div>

      <GameTabs active="choi" playHref="#/janggi" learnHref="#/janggi/hoc" />

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ Janggi">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Bàn 9×10</span>
              {!finished && (
                <span className="pill">
                  <span className={`jg-turn-dot is-${turn}`} aria-hidden="true" />
                  Lượt {colorName(turn)}
                </span>
              )}
              {inCheck && !finished && (
                <span className="pill pill-accent">Chiếu tướng (Janggun)</span>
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

          <JanggiBoard
            board={board}
            sideToMove={turn}
            onMove={handleMove}
            disabled={finished || aiThinking || !isPlayerTurn}
            flipped={flipped}
            lastMove={lastMove}
          />

          <div className="board-footer">
            <span>Kéo thả hoặc nhấn chọn quân bát giác để đi.</span>
            <span>Cho {pieceCounts.cho} · Han {pieceCounts.han}</span>
          </div>
        </section>

        <aside className="play-sidebar">
          <div className="player-cards">
            <div className={`player-card ${!finished && turn === 'c' ? 'is-turn' : ''}`}>
              <span className="jg-player-swatch is-c" aria-hidden="true">楚</span>
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 1'
                    : settings.playerColor === 'c'
                      ? 'Bạn'
                      : 'Máy (WASM)'}
                </strong>
                <span>Cho (Xanh) · đi trước</span>
              </div>
              <div className="player-stat">
                <strong>{pieceCounts.cho}</strong>
                <span>quân</span>
              </div>
            </div>

            <div className={`player-card ${!finished && turn === 'h' ? 'is-turn' : ''}`}>
              <span className="jg-player-swatch is-h" aria-hidden="true">漢</span>
              <div className="player-info">
                <strong>
                  {settings.opponent === 'human'
                    ? 'Người chơi 2'
                    : settings.playerColor === 'h'
                      ? 'Bạn'
                      : 'Máy (WASM)'}
                </strong>
                <span>Han (Đỏ)</span>
              </div>
              <div className="player-stat">
                <strong>{pieceCounts.han}</strong>
                <span>quân</span>
              </div>
            </div>
          </div>

          <section className="status-panel card">
            <div className="status-line">
              <span className={`jg-turn-dot is-${turn}`} aria-hidden="true" />
              <p>
                {finished
                  ? `${resultTitle}!`
                  : aiThinking
                    ? 'Máy đang tính nước đi Janggi…'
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
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePass}
                disabled={finished || aiThinking || !isPlayerTurn || inCheck}
                title="Bỏ lượt (Han-su) — chỉ dùng khi không bị chiếu"
              >
                <FastForward size={17} aria-hidden="true" />
                Bỏ lượt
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

          <section className="history-panel card">
            <div className="panel-heading">
              <span>Diễn biến</span>
              <span>{history.length} nước</span>
            </div>
            {history.length === 0 ? (
              <p className="history-empty">Cho (Xanh) đi trước. Hãy mở Tốt hoặc nhảy Mã!</p>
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
                Janggi ·{' '}
                {settings.opponent === 'ai'
                  ? `AI ${levelLabel(settings.level)}`
                  : 'Hai người chơi'}{' '}
                ·{' '}
                {settings.opponent === 'ai'
                  ? `bạn cầm ${colorName(settings.playerColor)}`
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
          <h2>Ván Janggi mới</h2>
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
                id="jg-ai"
                type="radio"
                name="jg-opp"
                checked={draft.opponent === 'ai'}
                onChange={() => setDraft({ ...draft, opponent: 'ai' })}
              />
              <label htmlFor="jg-ai">Chơi với máy</label>
              <input
                id="jg-human"
                type="radio"
                name="jg-opp"
                checked={draft.opponent === 'human'}
                onChange={() => setDraft({ ...draft, opponent: 'human' })}
              />
              <label htmlFor="jg-human">2 người cùng máy</label>
            </div>
          </div>

          {draft.opponent === 'ai' && (
            <>
              <div className="field">
                <span className="field-label">Độ khó AI</span>
                <div className="segmented">
                  {(['easy', 'medium', 'hard'] as JgLevel[]).map((lv) => (
                    <span key={lv}>
                      <input
                        id={`jg-lv-${lv}`}
                        type="radio"
                        name="jg-lv"
                        checked={draft.level === lv}
                        onChange={() => setDraft({ ...draft, level: lv })}
                      />
                      <label htmlFor={`jg-lv-${lv}`}>{levelLabel(lv)}</label>
                    </span>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Phe của bạn</span>
                <div className="segmented">
                  <input
                    id="jg-c-c"
                    type="radio"
                    name="jg-color"
                    checked={draft.playerColor === 'c'}
                    onChange={() => setDraft({ ...draft, playerColor: 'c' })}
                  />
                  <label htmlFor="jg-c-c">Cho · Xanh (đi trước)</label>
                  <input
                    id="jg-c-h"
                    type="radio"
                    name="jg-color"
                    checked={draft.playerColor === 'h'}
                    onChange={() => setDraft({ ...draft, playerColor: 'h' })}
                  />
                  <label htmlFor="jg-c-h">Han · Đỏ</label>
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

export function Janggi({ tab, lessonId }: JanggiProps) {
  if (tab === 'hoc') return <JanggiLearn lessonId={lessonId} />
  return <JanggiPlay />
}

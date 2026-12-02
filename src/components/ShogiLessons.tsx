import { useEffect, useState } from 'react'
import { GameLessonLayout, type LessonFeedback } from './GameLessonLayout'
import { ShogiBoard } from './ShogiBoard'
import { SHOGI_LESSONS, type ShogiLesson } from '../lib/shogiLessons'
import {
  SHOGI_SYMBOLS,
  applyShogiMove,
  createShogiPosition,
  gameResult,
  indexOf,
  movesFrom,
  type ShogiBoard as ShogiBoardState,
  type ShogiHands,
  type ShogiHandType,
  type ShogiPosition,
} from '../lib/shogi'
import { useGameProgress } from '../lib/gameProgress'
import { playInvalidSound, playStoneSound, playSuccessSound } from '../lib/sound'

function emptyHands(): ShogiHands {
  return { b: {}, w: {} }
}

function setupPosition(lesson: ShogiLesson): ShogiPosition {
  if (lesson.standard) {
    const standard = createShogiPosition()
    standard.turn = lesson.toPlay
    return standard
  }
  const board = Array.from({ length: 81 }, () => null) as ShogiBoardState
  for (const item of lesson.setup ?? []) {
    board[indexOf(item.x, item.y)] = {
      color: item.color,
      type: item.type,
      promoted: item.promoted ?? false,
    }
  }
  return {
    board,
    hands: {
      b: { ...emptyHands().b, ...(lesson.hands?.b ?? {}) },
      w: { ...emptyHands().w, ...(lesson.hands?.w ?? {}) },
    },
    turn: lesson.toPlay,
  }
}

export function ShogiLessons({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('shogi')
  const [activeId, setActiveId] = useState(() =>
    lessonId && SHOGI_LESSONS.some((item) => item.id === lessonId)
      ? lessonId
      : SHOGI_LESSONS[0].id,
  )
  const lesson =
    SHOGI_LESSONS.find((item) => item.id === activeId) ?? SHOGI_LESSONS[0]
  const [position, setPosition] = useState<ShogiPosition>(() =>
    setupPosition(lesson),
  )
  const [success, setSuccess] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)
  const [lastMove, setLastMove] = useState<{
    from: number | null
    to: number
  } | null>(null)

  const dropType =
    lesson.objective?.kind === 'drop' ? lesson.objective.type : null

  function reset(nextLesson: ShogiLesson = lesson) {
    setPosition(setupPosition(nextLesson))
    setSuccess(false)
    setFeedback(null)
    setLastMove(null)
  }

  function selectLesson(id: string) {
    const next = SHOGI_LESSONS.find((item) => item.id === id)
    if (!next) return
    setActiveId(id)
    reset(next)
  }

  useEffect(() => {
    if (!lessonId) return
    const next = SHOGI_LESSONS.find((item) => item.id === lessonId)
    if (next && next.id !== activeId) {
      setActiveId(next.id)
      reset(next)
    }
  }, [lessonId])

  function succeed(message: string) {
    setSuccess(true)
    setFeedback({ type: 'success', message })
    complete(lesson.id)
    playStoneSound()
    playSuccessSound()
  }

  function handleMove(from: number, to: number) {
    if (success) return
    const options = movesFrom(position, from).filter(
      (move) => move.drop === null && move.to === to,
    )
    if (options.length === 0) {
      playInvalidSound()
      return
    }

    const objective = lesson.objective
    const chosen =
      objective?.kind === 'move' && objective.promote !== undefined
        ? (options.find((move) => move.promote === objective.promote) ??
          options[0])
        : options[0]

    const next = applyShogiMove(position, chosen)
    setPosition(next)
    setLastMove({ from, to })

    if (objective?.kind === 'move') {
      if (from === objective.from && to === objective.to) {
        succeed(objective.success)
        return
      }
      setFeedback({
        type: 'error',
        message:
          'Nước này chưa đúng mục tiêu của bài. Hãy bấm Làm lại và thử lại.',
      })
      playInvalidSound()
      return
    }

    if (objective?.kind === 'mate') {
      const result = gameResult(next)
      if (result.over && result.winner === lesson.toPlay) {
        succeed(objective.success)
        return
      }
      setFeedback({
        type: 'error',
        message:
          'Nước này chưa phải chiếu hết. Hãy kiểm tra xem vua trắng còn ô nào để chạy, có thể bắt quân chiếu hoặc chặn không.',
      })
      playInvalidSound()
      return
    }

    playInvalidSound()
  }

  function handleDrop(type: ShogiHandType, to: number) {
    if (success) return
    const next = applyShogiMove(position, {
      from: null,
      to,
      drop: type,
      promote: false,
    })
    setPosition(next)
    setLastMove({ from: null, to })

    if (
      lesson.objective?.kind === 'drop' &&
      lesson.objective.type === type &&
      lesson.objective.to === to
    ) {
      succeed(lesson.objective.success)
      return
    }
    setFeedback({
      type: 'error',
      message:
        'Ô này chưa đúng mục tiêu. Hãy bấm Làm lại và thả quân vào ô được gợi ý.',
    })
    playInvalidSound()
  }

  return (
    <GameLessonLayout
      gameName="shogi"
      gameHanTu="将棋"
      lessons={SHOGI_LESSONS}
      activeId={lesson.id}
      completed={completed}
      onSelect={selectLesson}
      onReset={() => reset()}
      onQuizCorrect={(id) => complete(id)}
      success={success}
      successText={lesson.objective?.success}
      feedback={feedback}
      playHref="#/shogi"
    >
      {(lesson.hands || lesson.objective?.kind === 'drop') && (
        <div className="shogi-lesson-hand">
          <span className="shogi-hand-label">Trong tay</span>
          <span className={`shogi-hand-piece ${dropType ? 'is-active' : ''}`}>
            <span aria-hidden="true">
              {SHOGI_SYMBOLS[dropType ?? 'p']}
            </span>
            <small>Tốt ×1</small>
          </span>
          {dropType && <span className="shogi-hand-hint">đang chọn</span>}
        </div>
      )}
      <ShogiBoard
        position={position}
        onMove={handleMove}
        onDrop={handleDrop}
        dropType={dropType}
        disabled={success}
        readOnly={lesson.readOnly}
        lastMove={lastMove}
        ariaLabel={`Bàn shogi bài ${lesson.number}: ${lesson.title}`}
      />
      {lesson.objective && lesson.objective.kind !== 'mate' && (
        <p className="game-lesson-prompt">{lesson.objective.prompt}</p>
      )}
      {lesson.objective?.kind === 'mate' && !success && (
        <p className="game-lesson-prompt">{lesson.objective.prompt}</p>
      )}
      {lesson.readOnly && (
        <p className="game-lesson-hint">
          Đây là thế cờ chuẩn. Hãy quan sát vị trí tốt, xe, tượng và hai vua
          trước khi trả lời câu hỏi bên trái.
        </p>
      )}
      {lesson.objective?.kind === 'drop' && !success && (
        <p className="game-lesson-hint">
          Quân tốt trong tay đang được chọn. Bàn cờ tô sáng những ô hợp lệ —
          hãy bấm vào ô 5e.
        </p>
      )}
      {lesson.objective?.kind === 'mate' && !success && (
        <p className="game-lesson-hint">
          Gợi ý: kim đen đang ở 5c. Hãy tiến kim lên 5b để chiếu vua trắng.
        </p>
      )}
    </GameLessonLayout>
  )
}

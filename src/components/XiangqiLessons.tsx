import { useEffect, useState } from 'react'
import { GameLessonLayout, type LessonFeedback } from './GameLessonLayout'
import { XiangqiBoard } from './XiangqiBoard'
import { XIANGQI_LESSONS, type XiangqiLesson } from '../lib/xiangqiLessons'
import {
  applyMove,
  createXiangqiBoard,
  gameResult,
  indexOf,
  type XqBoard,
} from '../lib/xiangqi'
import { useGameProgress } from '../lib/gameProgress'
import { navigate } from '../lib/router'
import { playInvalidSound, playStoneSound, playSuccessSound } from '../lib/sound'

function setupBoard(lesson: XiangqiLesson): XqBoard {
  if (lesson.standard) return createXiangqiBoard()
  const board = Array.from(
    { length: 90 },
    () => null,
  ) as XqBoard
  for (const item of lesson.setup ?? []) {
    board[indexOf(item.x, item.y)] = { color: item.color, type: item.type }
  }
  return board
}

export function XiangqiLessons({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('xiangqi')
  const [activeId, setActiveId] = useState(() =>
    lessonId && XIANGQI_LESSONS.some((item) => item.id === lessonId)
      ? lessonId
      : XIANGQI_LESSONS[0].id,
  )
  const lesson =
    XIANGQI_LESSONS.find((item) => item.id === activeId) ?? XIANGQI_LESSONS[0]
  const [board, setBoard] = useState<XqBoard>(() => setupBoard(lesson))
  const [success, setSuccess] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)
  const [lastMove, setLastMove] = useState<{
    from: number
    to: number
  } | null>(null)

  function reset(nextLesson: XiangqiLesson = lesson) {
    setBoard(setupBoard(nextLesson))
    setSuccess(false)
    setFeedback(null)
    setLastMove(null)
  }

  function selectLesson(id: string) {
    const next = XIANGQI_LESSONS.find((item) => item.id === id)
    if (!next) return
    setActiveId(id)
    reset(next)
    navigate(`#/xiangqi/hoc/${id}`)
  }

  useEffect(() => {
    if (!lessonId) return
    const next = XIANGQI_LESSONS.find((item) => item.id === lessonId)
    if (next && next.id !== activeId) {
      setActiveId(next.id)
      reset(next)
    }
  }, [lessonId])

  function handleMove(from: number, to: number) {
    if (success) return
    const next = applyMove(board, from, to)
    setBoard(next.board)
    setLastMove({ from, to })

    let ok = false
    if (lesson.objective?.kind === 'move') {
      ok = from === lesson.objective.from && to === lesson.objective.to
    } else if (lesson.objective?.kind === 'mate') {
      const result = gameResult(next.board, 'b')
      ok = result.over && result.winner === 'r'
    }

    if (!ok) {
      setFeedback({
        type: 'error',
        message:
          lesson.objective?.kind === 'mate'
            ? 'Nước này chưa phải chiếu hết. Hãy kiểm tra xem tướng đen còn ô nào để chạy hoặc quân nào có thể chặn, bắt quân chiếu.'
            : 'Nước này chưa đúng với mục tiêu của bài. Hãy bấm Làm lại và thử hướng khác.',
      })
      playInvalidSound()
      return
    }

    setSuccess(true)
    setFeedback({
      type: 'success',
      message: lesson.objective?.success ?? 'Bạn đã hoàn thành bài học.',
    })
    complete(lesson.id)
    playStoneSound()
    playSuccessSound()
  }

  return (
    <GameLessonLayout
      gameName="cờ tướng"
      gameHanTu="象棋"
      lessons={XIANGQI_LESSONS}
      activeId={lesson.id}
      completed={completed}
      onSelect={selectLesson}
      onReset={() => reset()}
      onQuizCorrect={(id) => complete(id)}
      success={success}
      successText={lesson.objective?.success}
      prompt={lesson.objective?.prompt}
      feedback={feedback}
      playHref="#/xiangqi"
    >
      <XiangqiBoard
        board={board}
        sideToMove={lesson.toPlay}
        onMove={handleMove}
        disabled={success}
        readOnly={lesson.readOnly}
        lastMove={lastMove}
        ariaLabel={`Bàn cờ bài ${lesson.number}: ${lesson.title}`}
      />
      {lesson.readOnly && (
        <p className="game-lesson-hint">
          Đây là thế cờ chuẩn. Hãy quan sát vị trí hai tướng, cung tướng và
          hàng tốt trước khi trả lời câu hỏi bên trái.
        </p>
      )}
      {lesson.objective?.kind === 'mate' && !success && (
        <p className="game-lesson-hint">
          Gợi ý: xe đang ở cột i. Hãy đưa xe lên hàng 1 để chiếu dọc hàng cuối.
        </p>
      )}
    </GameLessonLayout>
  )
}

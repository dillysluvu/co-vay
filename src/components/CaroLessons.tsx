import { useEffect, useState } from 'react'
import { CaroBoard } from './CaroBoard'
import { GameLessonLayout, type LessonFeedback } from './GameLessonLayout'
import {
  BLACK,
  CARO_SIZE,
  applyMove,
  createCaroBoard,
  findLongestLine,
  findWinLine,
  indexOf,
  wouldWin,
  xOf,
  yOf,
  type Board,
} from '../lib/caro'
import { CARO_LESSONS, type CaroLesson } from '../lib/caroLessons'
import { useGameProgress } from '../lib/gameProgress'
import { navigate } from '../lib/router'
import { playInvalidSound, playSuccessSound } from '../lib/sound'

function setupBoard(lesson: CaroLesson): Board {
  const board = createCaroBoard()
  for (const stone of lesson.setup) {
    board[indexOf(stone.x, stone.y)] = stone.player
  }
  return board
}

function centerDistance(index: number): number {
  const center = (CARO_SIZE - 1) / 2
  return Math.abs(xOf(index) - center) + Math.abs(yOf(index) - center)
}

export function CaroLessons({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('caro')
  const [activeId, setActiveId] = useState(() =>
    lessonId && CARO_LESSONS.some((item) => item.id === lessonId)
      ? lessonId
      : CARO_LESSONS[0].id,
  )
  const lesson =
    CARO_LESSONS.find((item) => item.id === activeId) ?? CARO_LESSONS[0]

  const [board, setBoard] = useState<Board>(() => setupBoard(lesson))
  const [success, setSuccess] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)
  const [winLine, setWinLine] = useState<number[] | null>(null)
  const [lastMove, setLastMove] = useState<number | null>(null)

  function reset(nextLesson: CaroLesson = lesson) {
    setBoard(setupBoard(nextLesson))
    setSuccess(false)
    setFeedback(null)
    setWinLine(null)
    setLastMove(null)
  }

  function selectLesson(id: string) {
    const next = CARO_LESSONS.find((item) => item.id === id)
    if (!next) return
    setActiveId(id)
    reset(next)
    navigate(`#/caro/hoc/${id}`)
  }

  useEffect(() => {
    if (!lessonId) return
    const next = CARO_LESSONS.find((item) => item.id === lessonId)
    if (next && next.id !== activeId) {
      setActiveId(next.id)
      reset(next)
    }
  }, [lessonId])

  function handlePlay(index: number) {
    if (success || board[index] !== 0) return
    const stone = lesson.toPlay
    const playerWins = wouldWin(board, index, stone)
    let ok = false
    let message = lesson.objective.success

    if (lesson.objective.kind === 'win') {
      ok = playerWins
    } else if (lesson.objective.kind === 'place') {
      ok = lesson.objective.points.includes(index)
    } else if (lesson.objective.kind === 'center') {
      ok = centerDistance(index) <= lesson.objective.distance
    } else {
      const next = applyMove(board, index, stone)
      const line = findLongestLine(next, index, stone)
      ok = line.length >= lesson.objective.length
    }

    if (!ok) {
      setFeedback({
        type: 'error',
        message:
          lesson.objective.kind === 'win'
            ? 'Nước này chưa tạo được năm quân liên tiếp. Hãy nhìn lại bốn quân đang có và tìm ô còn thiếu.'
            : lesson.objective.kind === 'center'
              ? 'Nước này còn hơi xa trung tâm. Hãy thử một ô gần giữa bàn hơn.'
              : 'Nước này chưa đúng với mục tiêu của bài. Hãy thử lại ở ô khác.',
      })
      playInvalidSound()
      return
    }

    const next = applyMove(board, index, stone)
    setBoard(next)
    setLastMove(index)
    setSuccess(true)
    setFeedback({ type: 'success', message })
    complete(lesson.id)
    playSuccessSound()

    const line = findWinLine(next, index, stone)
    if (line) setWinLine(line)
    else if (lesson.objective.kind === 'line') {
      setWinLine(findLongestLine(next, index, stone))
    }
  }

  return (
    <GameLessonLayout
      gameName="caro"
      gameHanTu="五子棋"
      lessons={CARO_LESSONS}
      activeId={lesson.id}
      completed={completed}
      onSelect={selectLesson}
      onReset={() => reset()}
      onQuizCorrect={(id) => complete(id)}
      success={success}
      successText={lesson.objective.success}
      prompt={lesson.objective.prompt}
      feedback={feedback}
      playHref="#/caro"
    >
      <CaroBoard
        board={board}
        onPlay={handlePlay}
        lastMove={lastMove}
        winLine={winLine}
        disabled={success}
        ariaLabel={`Bàn cờ bài ${lesson.number}: ${lesson.title}`}
      />
      {lesson.objective.kind === 'win' && !success && (
        <p className="game-lesson-hint">
          Gợi ý: đếm bốn quân đen từ trái sang phải rồi tìm ô trống ở một trong
          hai đầu.
        </p>
      )}
      {lesson.objective.kind === 'place' && !success && (
        <p className="game-lesson-hint">
          Gợi ý: nhìn hàng ngang đang có bốn quân trắng và tìm đầu còn trống.
        </p>
      )}
      {lesson.objective.kind === 'center' && !success && (
        <p className="game-lesson-hint">
          Gợi ý: tâm bàn là giao điểm hàng 8, cột H. Hãy chọn một ô quanh đó.
        </p>
      )}
      <p className="game-lesson-turn">
        Lượt của bạn · quân {lesson.toPlay === BLACK ? 'đen' : 'trắng'}
      </p>
    </GameLessonLayout>
  )
}

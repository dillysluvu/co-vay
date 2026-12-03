import { useEffect, useState } from 'react'
import { Chess, type Square } from 'chess.js'
import { ChessBoard } from './ChessBoard'
import { GameLessonLayout, type LessonFeedback } from './GameLessonLayout'
import { CHESS_LESSONS, type ChessLesson } from '../lib/chessLessons'
import { useGameProgress } from '../lib/gameProgress'
import { navigate } from '../lib/router'
import { playInvalidSound, playStoneSound, playSuccessSound } from '../lib/sound'

export function ChessLessons({ lessonId }: { lessonId?: string }) {
  const { completed, complete } = useGameProgress('chess')
  const [activeId, setActiveId] = useState(() =>
    lessonId && CHESS_LESSONS.some((item) => item.id === lessonId)
      ? lessonId
      : CHESS_LESSONS[0].id,
  )
  const lesson =
    CHESS_LESSONS.find((item) => item.id === activeId) ?? CHESS_LESSONS[0]
  const [fen, setFen] = useState(lesson.fen)
  const [success, setSuccess] = useState(false)
  const [feedback, setFeedback] = useState<LessonFeedback>(null)
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(
    null,
  )

  const game = new Chess(fen)

  function reset(nextLesson: ChessLesson = lesson) {
    setFen(nextLesson.fen)
    setSuccess(false)
    setFeedback(null)
    setLastMove(null)
  }

  function selectLesson(id: string) {
    const next = CHESS_LESSONS.find((item) => item.id === id)
    if (!next) return
    setActiveId(id)
    reset(next)
    navigate(`#/chess/hoc/${id}`)
  }

  useEffect(() => {
    if (!lessonId) return
    const next = CHESS_LESSONS.find((item) => item.id === lessonId)
    if (next && next.id !== activeId) {
      setActiveId(next.id)
      reset(next)
    }
  }, [lessonId])

  function handleMove(from: Square, to: Square) {
    if (success) return
    const next = new Chess(fen)
    try {
      next.move({ from, to, promotion: 'q' })
    } catch {
      playInvalidSound()
      return
    }

    let ok = false
    if (lesson.objective.kind === 'move') {
      ok = from === lesson.objective.from && to === lesson.objective.to
    } else if (lesson.objective.kind === 'mate') {
      ok = next.isCheckmate()
    } else {
      ok =
        (from === 'e2' && to === 'e4') || (from === 'd2' && to === 'd4')
    }

    setFen(next.fen())
    setLastMove({ from, to })

    if (!ok) {
      setFeedback({
        type: 'error',
        message:
          lesson.objective.kind === 'mate'
            ? 'Nước này chưa phải chiếu hết. Hãy kiểm tra xem vua đối phương còn ô nào để chạy, có thể chặn hoặc bắt quân chiếu không.'
            : lesson.objective.kind === 'move'
              ? 'Chưa đúng quân hoặc ô đích của bài. Hãy thử lại — bạn có thể bấm Làm lại.'
              : 'Nước này chưa phải khai cuộc trung tâm. Hãy thử e4 hoặc d4.',
      })
      playInvalidSound()
      return
    }

    setSuccess(true)
    setFeedback({ type: 'success', message: lesson.objective.success })
    complete(lesson.id)
    playStoneSound()
    playSuccessSound()
  }

  return (
    <GameLessonLayout
      gameName="cờ vua"
      gameHanTu="國際象棋"
      lessons={CHESS_LESSONS}
      activeId={lesson.id}
      completed={completed}
      onSelect={selectLesson}
      onReset={() => reset()}
      onQuizCorrect={(id) => complete(id)}
      success={success}
      successText={lesson.objective.success}
      prompt={lesson.objective.prompt}
      feedback={feedback}
      playHref="#/chess"
    >
      <ChessBoard
        game={game}
        onMove={handleMove}
        lastMove={lastMove}
        disabled={success}
        orientation="w"
        ariaLabel={`Bàn cờ bài ${lesson.number}: ${lesson.title}`}
      />
      {!success && (
        <p className="game-lesson-hint">
          Mẹo: bấm vào quân để xem các nước hợp lệ, rồi bấm vào ô đích. Nút
          &quot;Làm lại&quot; đưa thế cờ về ban đầu.
        </p>
      )}
    </GameLessonLayout>
  )
}

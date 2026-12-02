import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowCounterClockwise,
  CheckCircle,
  Lightbulb,
  SpeakerHigh,
  SpeakerSlash,
  Target,
  WarningCircle,
} from '@phosphor-icons/react'
import { Board } from '../components/Board'
import { GameTabs } from '../components/GameTabs'
import {
  getLesson,
  lessons,
  nextLesson,
  previousLesson,
  type Lesson,
  type LessonQuiz,
} from '../lib/lessons'
import {
  BLACK,
  createGame,
  playMove,
  simulateMove,
  type GameState,
} from '../lib/go'
import { useProgress } from '../lib/progress'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { usePersistedState } from '../lib/storage'

interface LearnProps {
  lessonId?: string
}

type Feedback = { type: 'success' | 'error' | 'info'; message: string }
type QuizState = 'idle' | 'correct' | 'wrong'

function makeLessonGame(lesson: Lesson): GameState {
  return createGame(lesson.boardSize, {
    setup: lesson.setup,
    toPlay: lesson.toPlay ?? BLACK,
  })
}

function playerName(player: 1 | 2): string {
  return player === BLACK ? 'Đen' : 'Trắng'
}

function QuizCard({
  quiz,
  selected,
  state,
  onSelect,
}: {
  quiz: LessonQuiz
  selected: number | null
  state: QuizState
  onSelect: (index: number) => void
}) {
  return (
    <section className="quiz-card" aria-labelledby="quiz-question">
      <div className="quiz-label">
        <Lightbulb size={17} weight="duotone" aria-hidden="true" />
        Kiểm tra nhanh
      </div>
      <h3 id="quiz-question">{quiz.question}</h3>
      <div className="quiz-options" role="group" aria-label="Các lựa chọn">
        {quiz.options.map((option, index) => {
          const isCorrect = state === 'correct' && index === quiz.answer
          const isWrong = state === 'wrong' && selected === index
          return (
            <button
              type="button"
              key={option}
              className={`quiz-option ${isCorrect ? 'is-correct' : ''} ${
                isWrong ? 'is-wrong' : ''
              }`}
              onClick={() => onSelect(index)}
              disabled={state === 'correct'}
              aria-pressed={selected === index}
            >
              <span className="quiz-letter">
                {String.fromCharCode(65 + index)}
              </span>
              <span>{option}</span>
              {isCorrect && (
                <CheckCircle
                  size={19}
                  weight="fill"
                  className="quiz-result-icon"
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>
      <div className="quiz-feedback" aria-live="polite">
        {state === 'wrong' && (
          <p className="feedback-error">
            <WarningCircle size={17} aria-hidden="true" />
            Chưa đúng. Hãy đọc lại phần giải thích phía trên rồi thử lại.
          </p>
        )}
        {state === 'correct' && (
          <p className="feedback-success">
            <CheckCircle size={17} weight="fill" aria-hidden="true" />
            {quiz.explanation}
          </p>
        )}
      </div>
    </section>
  )
}

export function Learn({ lessonId }: LearnProps) {
  const lesson = getLesson(lessonId ?? '') ?? lessons[0]
  const next = nextLesson(lesson.id)
  const previous = previousLesson(lesson.id)
  const { complete, isComplete, count, total } = useProgress()
  const [game, setGame] = useState<GameState>(() => makeLessonGame(lesson))
  const [success, setSuccess] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [quizSelected, setQuizSelected] = useState<number | null>(null)
  const [quizState, setQuizState] = useState<QuizState>('idle')
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  useEffect(() => {
    setGame(makeLessonGame(lesson))
    setSuccess(false)
    setFeedback(null)
    setQuizSelected(null)
    setQuizState('idle')
  }, [lesson])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    titleRef.current?.focus()
  }, [lesson.id])

  const isLegal = (index: number) =>
    simulateMove(game.board, game.size, game.toPlay, index, game.ko).legal

  function finishLesson(message: string) {
    setSuccess(true)
    setFeedback({ type: 'success', message })
    complete(lesson.id)
    playSuccessSound()
  }

  function handlePlay(index: number) {
    if (success) return
    const objective = lesson.objective

    if (objective?.type === 'tryIllegal') {
      if (index !== objective.point) {
        setFeedback({
          type: 'error',
          message:
            'Hãy thử đặt quân vào đúng giao điểm đang được đánh dấu để xem bàn cờ phản hồi thế nào.',
        })
        playInvalidSound()
        return
      }
      const result = playMove(game, index)
      if (!result.ok) {
        setGame(result.state)
        if (result.error?.includes('tự sát')) {
          finishLesson(objective.success)
        } else {
          playInvalidSound()
          setFeedback({
            type: 'error',
            message: result.error ?? 'Nước đi không hợp lệ.',
          })
        }
        return
      }
      setGame(result.state)
      setFeedback({
        type: 'info',
        message:
          'Nước này lại hợp lệ vì đã bắt được quân đối phương. Hãy thử lại thế cờ ban đầu để xem trường hợp tự sát.',
      })
      return
    }

    if (!objective) return

    if (objective.type === 'placeAny' && !objective.points.includes(index)) {
      setFeedback({
        type: 'error',
        message:
          'Chưa đúng điểm. Hãy quan sát các vòng tròn được đánh dấu trên bàn cờ và thử lại.',
      })
      playInvalidSound()
      return
    }

    const result = playMove(game, index)
    if (!result.ok) {
      setFeedback({ type: 'error', message: result.error ?? 'Nước đi không hợp lệ.' })
      playInvalidSound()
      return
    }

    if (objective.type === 'capture') {
      if (result.state.board[objective.target] !== 0) {
        setFeedback({
          type: 'error',
          message:
            'Nước này chưa bắt được nhóm quân mục tiêu. Hãy tìm giao điểm là khí cuối cùng của nhóm đen.',
        })
        playInvalidSound()
        return
      }
      setGame(result.state)
      playCaptureSound()
      finishLesson(objective.success)
      return
    }

    setGame(result.state)
    playStoneSound()
    finishLesson(objective.success)
  }

  function handleReset() {
    setGame(makeLessonGame(lesson))
    setSuccess(false)
    setFeedback(null)
    setQuizSelected(null)
    setQuizState('idle')
  }

  function handleQuiz(index: number) {
    if (!lesson.quiz || quizState === 'correct') return
    setQuizSelected(index)
    if (index === lesson.quiz.answer) {
      setQuizState('correct')
      complete(lesson.id)
      playSuccessSound()
    } else {
      setQuizState('wrong')
      playInvalidSound()
    }
  }

  const completed = isComplete(lesson.id)
  const percent = Math.round((count / total) * 100)

  return (
    <div className="game-page">
      <GameTabs
        active="hoc"
        playHref="#/choi"
        learnHref="#/hoc/ban-co"
        learnLabel="Học luật cờ vây"
      />
      <div className="learn-page">
        <div className="container learn-hero">
          <div>
            <a className="learn-back-link" href="#/hoc">
              <ArrowLeft size={14} aria-hidden="true" />
              Học viện Kỳ Đạo
            </a>
            <span className="eyebrow">Học cờ vây · 圍棋</span>
            <h1>Từ nước đầu tiên đến ván đấu đầu tiên.</h1>
          <p className="learn-intro">
            Tám bài ngắn, mỗi bài là một thế cờ nhỏ để bạn tự tay thử. Không cần
            biết trước bất cứ điều gì — chỉ cần một chút tò mò.
          </p>
        </div>
        <div className="learn-progress-card">
          <div className="learn-progress-top">
            <span>Tiến độ của bạn</span>
            <strong>
              {count}/{total}
            </strong>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Tiến độ học cờ vây"
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <p>{percent === 100 ? 'Bạn đã đi hết lộ trình.' : 'Mỗi bài chỉ mất vài phút.'}</p>
        </div>
      </div>

      <div className="container learn-layout">
        <aside className="lesson-rail" aria-label="Danh sách bài học">
          <div className="lesson-rail-head">
            <span className="eyebrow">Lộ trình</span>
            <span className="lesson-rail-count">{total} bài</span>
          </div>
          <ol>
            {lessons.map((item) => {
              const done = isComplete(item.id)
              const active = item.id === lesson.id
              return (
                <li key={item.id}>
                  <a
                    href={`#/hoc/${item.id}`}
                    className={`lesson-rail-link ${active ? 'is-active' : ''} ${
                      done ? 'is-done' : ''
                    }`}
                    aria-current={active ? 'step' : undefined}
                  >
                    <span className="lesson-rail-number">
                      {String(item.number).padStart(2, '0')}
                    </span>
                    <span className="lesson-rail-text">
                      <span>{item.title}</span>
                      <small>{item.duration}</small>
                    </span>
                    {done && (
                      <CheckCircle
                        size={17}
                        weight="fill"
                        className="lesson-rail-check"
                        aria-label="Đã hoàn thành"
                      />
                    )}
                  </a>
                </li>
              )
            })}
          </ol>
          <div className="lesson-rail-foot">
            <a href="#/choi" className="text-link">
              Chơi một ván
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
        </aside>

        <article className="lesson-main">
          <header className="lesson-head">
            <div className="lesson-kicker">
              <span>Bài {String(lesson.number).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.kicker}</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.duration}</span>
              {completed && (
                <span className="pill pill-jade lesson-done-pill">
                  <CheckCircle size={13} weight="fill" aria-hidden="true" />
                  Đã hoàn thành
                </span>
              )}
            </div>
            <h2 id="lesson-title" ref={titleRef} tabIndex={-1}>
              {lesson.title}
            </h2>
            <p>{lesson.summary}</p>
          </header>

          <div className="lesson-content">
            <div className="lesson-prose">
              {lesson.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}

              <div className="lesson-points">
                {lesson.points.map((point, index) => (
                  <div className="lesson-point" key={point.title}>
                    <span className="lesson-point-index">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3>{point.title}</h3>
                      <p>{point.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lesson-board-panel">
              <div className="lesson-board-top">
                <span className="pill">
                  Bàn {lesson.boardSize}×{lesson.boardSize}
                </span>
                <span className="pill">
                  <span
                    className={`turn-dot ${game.toPlay === BLACK ? 'is-black' : 'is-white'}`}
                    aria-hidden="true"
                  />
                  Lượt {playerName(game.toPlay)}
                </span>
                <div className="lesson-board-actions">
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
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={handleReset}
                    aria-label="Thử lại thế cờ ban đầu"
                    title="Thử lại"
                  >
                    <ArrowCounterClockwise size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <Board
                size={lesson.boardSize}
                board={game.board}
                toPlay={game.toPlay}
                lastMove={game.lastMove}
                ko={game.ko}
                highlights={lesson.highlights}
                libertyGroup={lesson.libertyGroup}
                readOnly={lesson.readOnlyBoard}
                disabled={success}
                isLegal={isLegal}
                onPlay={handlePlay}
                ariaLabel={`Bàn cờ bài ${lesson.number}: ${lesson.title}`}
              />

              {lesson.objective && !success && (
                <div className="lesson-prompt">
                  <Target size={19} weight="duotone" aria-hidden="true" />
                  <p>{lesson.objective.prompt}</p>
                </div>
              )}

              {feedback && (
                <div
                  className={`lesson-feedback is-${feedback.type}`}
                  role="status"
                  aria-live="polite"
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle size={20} weight="fill" aria-hidden="true" />
                  ) : feedback.type === 'error' ? (
                    <WarningCircle size={20} weight="fill" aria-hidden="true" />
                  ) : (
                    <Lightbulb size={20} weight="fill" aria-hidden="true" />
                  )}
                  <p>{feedback.message}</p>
                </div>
              )}

              {lesson.quiz && (
                <QuizCard
                  quiz={lesson.quiz}
                  selected={quizSelected}
                  state={quizState}
                  onSelect={handleQuiz}
                />
              )}
            </div>
          </div>

          <footer className="lesson-footer">
            {previous ? (
              <a className="btn btn-ghost" href={`#/hoc/${previous.id}`}>
                <ArrowLeft size={17} aria-hidden="true" />
                Bài trước
              </a>
            ) : (
              <span />
            )}

            <div className="lesson-footer-right">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
              >
                <ArrowCounterClockwise size={16} aria-hidden="true" />
                Làm lại
              </button>
              {next ? (
                <a
                  className={`btn ${success || completed ? 'btn-primary' : 'btn-secondary'}`}
                  href={`#/hoc/${next.id}`}
                >
                  {lesson.nextLabel ?? 'Bài tiếp theo'}
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
              ) : (
                <a
                  className={`btn ${success || completed ? 'btn-primary' : 'btn-secondary'}`}
                  href="#/choi"
                >
                  {lesson.nextLabel ?? 'Chơi ván đầu tiên'}
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
              )}
            </div>
          </footer>
        </article>
      </div>
      </div>
    </div>
  )
}

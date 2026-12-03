import { useEffect, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowCounterClockwise,
  CheckCircle,
  Info,
  Lightbulb,
  SpeakerHigh,
  SpeakerSlash,
  Target,
  WarningCircle,
} from '@phosphor-icons/react'
import { LessonQuiz, type QuizData } from './LessonQuiz'
import { LearnCourseNav } from './LearnCourseNav'
import type { GameId } from '../lib/catalog'
import { setSoundEnabled } from '../lib/sound'
import { usePersistedState } from '../lib/storage'

function gameIdFromPlayHref(href: string): GameId {
  if (href.includes('/caro')) return 'caro'
  if (href.includes('/chess')) return 'chess'
  if (href.includes('/xiangqi')) return 'xiangqi'
  if (href.includes('/shogi')) return 'shogi'
  if (href.includes('/coup')) return 'coup'
  if (href.includes('/othello')) return 'othello'
  if (href.includes('/checkers')) return 'checkers'
  if (href.includes('/janggi')) return 'janggi'
  return 'go'
}

export interface GameLessonMeta {
  id: string
  number: number
  title: string
  kicker: string
  duration: string
  level: string
  summary: string
  body: string[]
  points: { title: string; text: string }[]
  quiz?: QuizData
}

export type LessonFeedback = {
  type: 'success' | 'error' | 'info'
  message: string
} | null

interface GameLessonLayoutProps {
  gameName: string
  gameHanTu?: string
  lessons: GameLessonMeta[]
  activeId: string
  completed: string[]
  onSelect: (id: string) => void
  onReset: () => void
  onQuizCorrect?: (lessonId: string) => void
  success: boolean
  successText?: string
  prompt?: string
  feedback: LessonFeedback
  playHref: string
  children: ReactNode
}

export function GameLessonLayout({
  gameName,
  gameHanTu,
  lessons,
  activeId,
  completed,
  onSelect,
  onReset,
  onQuizCorrect,
  success,
  successText,
  prompt,
  feedback,
  playHref,
  children,
}: GameLessonLayoutProps) {
  const [sound, setSound] = usePersistedState('covy.sound.v1', true)

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])

  const index = Math.max(
    0,
    lessons.findIndex((lesson) => lesson.id === activeId),
  )
  const lesson = lessons[index] ?? lessons[0]
  const previous = index > 0 ? lessons[index - 1] : null
  const next = index < lessons.length - 1 ? lessons[index + 1] : null
  const percent = Math.round((completed.length / lessons.length) * 100)

  const gameId = gameIdFromPlayHref(playHref)

  return (
    <div className="learn-page game-learn">
      <LearnCourseNav active={gameId} />
      <div className="container learn-hero">
        <div>
          <span className="eyebrow">
            Học {gameName}
            {gameHanTu ? ` · ${gameHanTu}` : ''}
          </span>
          <h1>Học luật bằng cách chạm vào bàn cờ.</h1>
          <p className="learn-intro">
            {lessons.length} bài ngắn, mỗi bài có một thế cờ nhỏ để bạn tự tay
            thử. Bài học được lưu trên trình duyệt — không cần tài khoản.
          </p>
        </div>
        <div className="learn-progress-card">
          <div className="learn-progress-top">
            <span>Tiến độ {gameName}</span>
            <strong>
              {completed.length}/{lessons.length}
            </strong>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={`Tiến độ học ${gameName}`}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <p>
            {percent === 100
              ? 'Bạn đã đi hết lộ trình.'
              : 'Mỗi bài chỉ mất vài phút.'}
          </p>
        </div>
      </div>

      <div className="container learn-layout">
        <aside className="lesson-rail" aria-label={`Danh sách bài học ${gameName}`}>
          <div className="lesson-rail-head">
            <span className="eyebrow">Lộ trình</span>
            <span className="lesson-rail-count">{lessons.length} bài</span>
          </div>
          <ol>
            {lessons.map((item) => {
              const done = completed.includes(item.id)
              const active = item.id === lesson.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`lesson-rail-link ${active ? 'is-active' : ''} ${
                      done ? 'is-done' : ''
                    }`}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => onSelect(item.id)}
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
                  </button>
                </li>
              )
            })}
          </ol>
          <div className="lesson-rail-foot">
            <a href={playHref} className="text-link">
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
              {completed.includes(lesson.id) && (
                <span className="pill pill-jade lesson-done-pill">
                  <CheckCircle size={13} weight="fill" aria-hidden="true" />
                  Đã hoàn thành
                </span>
              )}
            </div>
            <h2>{lesson.title}</h2>
            <p>{lesson.summary}</p>
          </header>

          <div className="lesson-content">
            <div className="lesson-prose">
              {lesson.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}

              <div className="lesson-points">
                {lesson.points.map((point, pointIndex) => (
                  <div className="lesson-point" key={point.title}>
                    <span className="lesson-point-index">
                      {String(pointIndex + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3>{point.title}</h3>
                      <p>{point.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              {lesson.quiz && (
                <LessonQuiz
                  quiz={lesson.quiz}
                  onCorrect={() => onQuizCorrect?.(lesson.id)}
                />
              )}
            </div>

            <div className="lesson-board-panel game-lesson-panel">
              <div className="lesson-board-top">
                <span className="pill">Thế cờ tương tác</span>
                <span className="pill">{lesson.level}</span>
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
                    onClick={onReset}
                    aria-label="Thử lại thế cờ ban đầu"
                    title="Thử lại"
                  >
                    <ArrowCounterClockwise size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {children}

              {!success && !feedback && (
                <div className="lesson-prompt">
                  <Target size={19} weight="duotone" aria-hidden="true" />
                  <p>{prompt ?? lesson.points[0]?.text ?? 'Hãy thử một nước đi trên bàn cờ.'}</p>
                </div>
              )}

              {success && (
                <div className="lesson-feedback is-success" role="status" aria-live="polite">
                  <CheckCircle size={20} weight="fill" aria-hidden="true" />
                  <p>
                    {successText ??
                      'Chính xác! Bạn đã hoàn thành bài học này.'}
                  </p>
                </div>
              )}

              {feedback && !success && (
                <div
                  className={`lesson-feedback is-${feedback.type}`}
                  role="status"
                  aria-live="polite"
                >
                  {feedback.type === 'error' ? (
                    <WarningCircle size={20} weight="fill" aria-hidden="true" />
                  ) : feedback.type === 'info' ? (
                    <Info size={20} weight="fill" aria-hidden="true" />
                  ) : (
                    <Lightbulb size={20} weight="fill" aria-hidden="true" />
                  )}
                  <p>{feedback.message}</p>
                </div>
              )}
            </div>
          </div>

          <footer className="lesson-footer">
            {previous ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onSelect(previous.id)}
              >
                <ArrowLeft size={17} aria-hidden="true" />
                Bài trước
              </button>
            ) : (
              <span />
            )}

            <div className="lesson-footer-right">
              <button type="button" className="btn btn-secondary" onClick={onReset}>
                <ArrowCounterClockwise size={16} aria-hidden="true" />
                Làm lại
              </button>
              {next ? (
                <button
                  type="button"
                  className={`btn ${success ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => onSelect(next.id)}
                >
                  Bài tiếp theo
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              ) : (
                <a
                  className={`btn ${success ? 'btn-primary' : 'btn-secondary'}`}
                  href={playHref}
                >
                  Chơi ván đầu tiên
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
              )}
            </div>
          </footer>
        </article>
      </div>
    </div>
  )
}

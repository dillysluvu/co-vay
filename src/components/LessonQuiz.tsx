import { useState } from 'react'
import { CheckCircle, XCircle } from '@phosphor-icons/react'

export interface QuizData {
  question: string
  options: string[]
  answer: number
  explanation: string
}

export function LessonQuiz({
  quiz,
  onCorrect,
}: {
  quiz: QuizData
  onCorrect?: () => void
}) {
  const [picked, setPicked] = useState<number | null>(null)
  const correct = picked === quiz.answer

  return (
    <div className="game-quiz" role="group" aria-label="Câu hỏi ôn tập">
      <span className="game-quiz-kicker">Kiểm tra nhanh</span>
      <h3>{quiz.question}</h3>
      <div className="game-quiz-options">
        {quiz.options.map((option, index) => {
          const selected = picked === index
          const isAnswer = index === quiz.answer
          return (
            <button
              key={option}
              type="button"
              className={`game-quiz-option ${selected ? (isAnswer ? 'is-correct' : 'is-wrong') : ''} ${
                picked !== null && isAnswer ? 'is-answer' : ''
              }`}
              onClick={() => {
                setPicked(index)
                if (index === quiz.answer) onCorrect?.()
              }}
              aria-pressed={selected}
            >
              <span className="game-quiz-letter">
                {String.fromCharCode(65 + index)}
              </span>
              <span>{option}</span>
              {picked !== null && isAnswer && (
                <CheckCircle size={18} weight="fill" aria-hidden="true" />
              )}
              {selected && !isAnswer && (
                <XCircle size={18} weight="fill" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <p className={`game-quiz-explain ${correct ? 'is-correct' : ''}`}>
          {correct ? 'Chính xác. ' : 'Chưa đúng. '}
          {quiz.explanation}
        </p>
      )}
    </div>
  )
}

import { memo, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  OTHELLO_BLACK,
  OTHELLO_SIZE,
  OTHELLO_WHITE,
  flippedIndices,
  indexOf,
  pointLabel,
  xOf,
  yOf,
  type OthelloBoard as OthelloBoardModel,
  type OthelloPlayer,
} from '../lib/othello'

interface OthelloBoardProps {
  board: OthelloBoardModel
  turn: OthelloPlayer
  onPlay: (index: number) => void
  disabled?: boolean
  lastMove?: number | null
  lastFlipped?: number[]
  showHints?: boolean
  ariaLabel?: string
}

const COLS = 'ABCDEFGH'
const STARS = new Set([indexOf(2, 2), indexOf(6, 2), indexOf(2, 6), indexOf(6, 6)])

export const OthelloBoard = memo(function OthelloBoard({
  board,
  turn,
  onPlay,
  disabled = false,
  lastMove = null,
  lastFlipped = [],
  showHints = true,
  ariaLabel = 'Bàn cờ Othello 8 nhân 8',
}: OthelloBoardProps) {
  const [focus, setFocus] = useState(indexOf(3, 2))
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const flippedSet = useMemo(() => new Set(lastFlipped), [lastFlipped])

  const legalMap = useMemo(() => {
    const map = new Map<number, number>()
    if (disabled) return map
    for (let i = 0; i < 64; i += 1) {
      if (board[i] === 0) {
        const fl = flippedIndices(board, i, turn)
        if (fl.length > 0) map.set(i, fl.length)
      }
    }
    return map
  }, [board, turn, disabled])

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    let x = xOf(focus)
    let y = yOf(focus)
    if (event.key === 'ArrowLeft') x -= 1
    else if (event.key === 'ArrowRight') x += 1
    else if (event.key === 'ArrowUp') y -= 1
    else if (event.key === 'ArrowDown') y += 1
    else return
    event.preventDefault()
    if (x < 0 || x >= OTHELLO_SIZE || y < 0 || y >= OTHELLO_SIZE) return
    const next = indexOf(x, y)
    setFocus(next)
    refs.current[next]?.focus()
  }

  return (
    <div className="othello-frame">
      <div className="othello-col-labels" aria-hidden="true">
        {COLS.split('').map((col) => (
          <span key={col}>{col}</span>
        ))}
      </div>
      <div className="othello-board-row">
        <div className="othello-row-labels" aria-hidden="true">
          {Array.from({ length: OTHELLO_SIZE }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <div
          className="othello-board"
          role="grid"
          aria-label={ariaLabel}
          onKeyDown={handleKey}
        >
          {Array.from({ length: 64 }, (_, index) => {
            const cell = board[index]
            const flips = legalMap.get(index) ?? 0
            const isLegal = flips > 0
            const isLast = lastMove === index
            const isFlipped = flippedSet.has(index)
            return (
              <button
                key={index}
                ref={(el) => {
                  refs.current[index] = el
                }}
                type="button"
                role="gridcell"
                className={`othello-cell ${isLegal && showHints ? 'is-legal' : ''} ${
                  isLast ? 'is-last' : ''
                } ${isFlipped ? 'is-flipped' : ''}`}
                data-star={STARS.has(index) ? 'true' : undefined}
                disabled={disabled || !isLegal}
                tabIndex={focus === index ? 0 : -1}
                onClick={() => {
                  setFocus(index)
                  if (isLegal) onPlay(index)
                }}
                onFocus={() => setFocus(index)}
                aria-label={`${pointLabel(index)}${
                  cell === OTHELLO_BLACK
                    ? ', quân đen'
                    : cell === OTHELLO_WHITE
                      ? ', quân trắng'
                      : isLegal
                        ? `, hợp lệ, lật ${flips} quân`
                        : ', ô trống'
                }`}
              >
                {cell !== 0 && (
                  <span
                    className={`othello-disc ${
                      cell === OTHELLO_BLACK ? 'is-black' : 'is-white'
                    }`}
                    aria-hidden="true"
                  />
                )}
                {cell === 0 && isLegal && showHints && (
                  <span
                    className={`othello-hint ${
                      turn === OTHELLO_BLACK ? 'is-black' : 'is-white'
                    }`}
                    aria-hidden="true"
                  >
                    {flips}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
})

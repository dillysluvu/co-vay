import { memo, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  BLACK,
  CARO_COLUMNS,
  CARO_SIZE,
  indexOf,
  WHITE,
  type Board,
} from '../lib/caro'

interface CaroBoardProps {
  board: Board
  onPlay: (index: number) => void
  disabled?: boolean
  lastMove?: number | null
  winLine?: number[] | null
  readOnly?: boolean
  ariaLabel?: string
}

const STARS = new Set([
  indexOf(3, 3),
  indexOf(11, 3),
  indexOf(3, 11),
  indexOf(11, 11),
  indexOf(7, 7),
])

const CARO_INDICES = Array.from(
  { length: CARO_SIZE * CARO_SIZE },
  (_, index) => index,
)
const CARO_ROWS = Array.from({ length: CARO_SIZE }, (_, row) => row)

export const CaroBoard = memo(function CaroBoard({
  board,
  onPlay,
  disabled,
  lastMove,
  winLine,
  readOnly,
  ariaLabel = 'Bàn cờ caro 15 nhân 15',
}: CaroBoardProps) {
  const [focus, setFocus] = useState(indexOf(7, 7))
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const winSet = useMemo(() => new Set(winLine ?? []), [winLine])

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (readOnly) return
    let next = focus
    if (event.key === 'ArrowLeft') next = focus - 1
    else if (event.key === 'ArrowRight') next = focus + 1
    else if (event.key === 'ArrowUp') next = focus - CARO_SIZE
    else if (event.key === 'ArrowDown') next = focus + CARO_SIZE
    else return

    event.preventDefault()
    if (next < 0 || next >= CARO_SIZE * CARO_SIZE) return
    // Không nhảy sang dòng khác khi đi ngang.
    if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      Math.floor(next / CARO_SIZE) !== Math.floor(focus / CARO_SIZE)
    ) {
      return
    }
    setFocus(next)
    refs.current[next]?.focus()
  }

  return (
    <div className="caro-frame">
      <div className="caro-col-labels" aria-hidden="true">
        {Array.from(CARO_COLUMNS, (letter) => (
          <span key={letter}>{letter}</span>
        ))}
      </div>
      <div className="caro-board-row">
        <div className="caro-row-labels" aria-hidden="true">
          {CARO_ROWS.map((row) => (
            <span key={row}>{row + 1}</span>
          ))}
        </div>
        <div
          className={`caro-board ${readOnly ? 'is-readonly' : ''}`}
          role="grid"
          aria-label={ariaLabel}
          onKeyDown={handleKey}
        >
          {CARO_INDICES.map((index) => {
            const value = board[index]
            const isWin = winSet.has(index)
            const isLast = lastMove === index
            return (
              <button
                key={index}
                ref={(element) => {
                  refs.current[index] = element
                }}
                type="button"
                role="gridcell"
                className={`caro-cell ${isWin ? 'is-win' : ''} ${
                  isLast ? 'is-last' : ''
                }`}
                data-star={STARS.has(index) && value === 0 ? 'true' : undefined}
                tabIndex={focus === index && !readOnly ? 0 : -1}
                disabled={readOnly || disabled || value !== 0}
                onClick={() => {
                  setFocus(index)
                  if (!disabled) onPlay(index)
                }}
                onFocus={() => setFocus(index)}
                aria-label={`${CARO_COLUMNS[index % CARO_SIZE]}${
                  Math.floor(index / CARO_SIZE) + 1
                }${value === BLACK ? ', đen' : value === WHITE ? ', trắng' : ''}`}
              >
                {value !== 0 && (
                  <span
                    className={`caro-stone ${
                      value === BLACK ? 'is-black' : 'is-white'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
})

import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  XQ_H,
  XQ_NAMES,
  XQ_SYMBOLS,
  XQ_W,
  indexOf,
  isInCheck,
  legalMovesFrom,
  xOf,
  yOf,
  type XqBoard,
  type XqColor,
} from '../lib/xiangqi'

interface XiangqiBoardProps {
  board: XqBoard
  sideToMove: XqColor
  onMove: (from: number, to: number) => void
  disabled?: boolean
  flipped?: boolean
  lastMove?: { from: number; to: number } | null
  readOnly?: boolean
  ariaLabel?: string
}

const COLS = 'abcdefghi'

function displayPosition(index: number, flipped: boolean) {
  const x = xOf(index)
  const y = yOf(index)
  return flipped ? { x: 8 - x, y: 9 - y } : { x, y }
}

export const XiangqiBoard = memo(function XiangqiBoard({
  board,
  sideToMove,
  onMove,
  disabled,
  flipped = false,
  lastMove,
  readOnly,
  ariaLabel = 'Bàn cờ tướng',
}: XiangqiBoardProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [focus, setFocus] = useState(indexOf(4, 7))
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    setSelected(null)
  }, [board])

  const targets = useMemo(
    () =>
      new Set<number>(selected === null ? [] : legalMovesFrom(board, selected)),
    [board, selected],
  )

  const checkIndex = useMemo(
    () =>
      isInCheck(board, sideToMove)
        ? board.findIndex(
            (piece) => piece?.color === sideToMove && piece.type === 'k',
          )
        : -1,
    [board, sideToMove],
  )

  function activate(index: number) {
    if (readOnly || disabled) return
    const piece = board[index]
    if (selected !== null) {
      if (selected === index) {
        setSelected(null)
        return
      }
      if (targets.has(index)) {
        onMove(selected, index)
        setSelected(null)
        return
      }
    }
    if (piece && piece.color === sideToMove) setSelected(index)
    else setSelected(null)
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (readOnly) return
    const pos = displayPosition(focus, flipped)
    let x = pos.x
    let y = pos.y
    if (event.key === 'ArrowLeft') x -= 1
    else if (event.key === 'ArrowRight') x += 1
    else if (event.key === 'ArrowUp') y -= 1
    else if (event.key === 'ArrowDown') y += 1
    else return
    event.preventDefault()
    if (x < 0 || x >= XQ_W || y < 0 || y >= XQ_H) return
    const index = flipped ? indexOf(8 - x, 9 - y) : indexOf(x, y)
    setFocus(index)
    refs.current[index]?.focus()
  }

  return (
    <div className={`xq-frame ${flipped ? 'is-flipped' : ''}`}>
      <div
        className="xq-board"
        role="grid"
        aria-label={ariaLabel}
        onKeyDown={handleKey}
      >
        <svg
          className="xq-lines"
          viewBox="0 0 900 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g className="xq-grid-lines">
            {Array.from({ length: XQ_H }, (_, row) => (
              <line
                key={`h${row}`}
                x1="50"
                y1={50 + row * 100}
                x2="850"
                y2={50 + row * 100}
              />
            ))}
            {Array.from({ length: XQ_W }, (_, col) => (
              <g key={`v${col}`}>
                {col === 0 || col === 8 ? (
                  <line
                    x1={50 + col * 100}
                    y1="50"
                    x2={50 + col * 100}
                    y2="950"
                  />
                ) : (
                  <>
                    <line
                      x1={50 + col * 100}
                      y1="50"
                      x2={50 + col * 100}
                      y2="450"
                    />
                    <line
                      x1={50 + col * 100}
                      y1="550"
                      x2={50 + col * 100}
                      y2="950"
                    />
                  </>
                )}
              </g>
            ))}
          </g>
          <g className="xq-palace-lines">
            <line x1="350" y1="50" x2="550" y2="250" />
            <line x1="550" y1="50" x2="350" y2="250" />
            <line x1="350" y1="750" x2="550" y2="950" />
            <line x1="550" y1="750" x2="350" y2="950" />
          </g>
          <g className="xq-river">
            <text x="250" y="520" textAnchor="middle">
              SÔNG
            </text>
            <text x="650" y="520" textAnchor="middle">
              GIỚI
            </text>
          </g>
        </svg>

        {Array.from({ length: XQ_W * XQ_H }, (_, index) => {
          const piece = board[index]
          const pos = displayPosition(index, flipped)
          const isSelected = selected === index
          const isLast = lastMove?.from === index || lastMove?.to === index
          const isCheck = checkIndex === index
          const isTarget = targets.has(index)
          return (
            <button
              key={index}
              ref={(element) => {
                refs.current[index] = element
              }}
              type="button"
              role="gridcell"
              className={`xq-cell ${isSelected ? 'is-selected' : ''} ${
                isLast ? 'is-last' : ''
              } ${isCheck ? 'is-check' : ''} ${
                isTarget ? 'is-target' : ''
              }`}
              style={{
                left: `${((pos.x + 0.5) / XQ_W) * 100}%`,
                top: `${((pos.y + 0.5) / XQ_H) * 100}%`,
              }}
              disabled={readOnly || disabled}
              tabIndex={focus === index ? 0 : -1}
              onClick={() => {
                setFocus(index)
                activate(index)
              }}
              onFocus={() => setFocus(index)}
              aria-label={`${COLS[xOf(index)]}${yOf(index) + 1}${
                piece
                  ? `, ${XQ_NAMES[piece.type]} ${
                      piece.color === 'r' ? 'đỏ' : 'đen'
                    }`
                  : ''
              }${isTarget ? ', có thể đi' : ''}`}
            >
              {piece && (
                <span
                  className={`xq-disc is-${piece.color}`}
                  aria-hidden="true"
                >
                  <span className="xq-disc-rim" />
                  <span className="xq-disc-char">
                    {XQ_SYMBOLS[piece.color][piece.type]}
                  </span>
                </span>
              )}
              {isTarget && (
                <span
                  className={`xq-target-dot ${piece ? 'is-capture' : ''}`}
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
})

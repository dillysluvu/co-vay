import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  SHOGI_H,
  SHOGI_W,
  indexOf,
  isInCheck,
  legalDropSquares,
  movesFrom,
  pieceName,
  pieceSymbol,
  pointName,
  xOf,
  yOf,
  type ShogiHandType,
  type ShogiPosition,
} from '../lib/shogi'

interface ShogiBoardProps {
  position: ShogiPosition
  onMove: (from: number, to: number) => void
  dropType?: ShogiHandType | null
  onDrop?: (type: ShogiHandType, to: number) => void
  disabled?: boolean
  flipped?: boolean
  lastMove?: { from: number | null; to: number } | null
  readOnly?: boolean
  ariaLabel?: string
}

const FILES = '987654321'
const RANKS = 'abcdefghi'

export function ShogiBoard({
  position,
  onMove,
  dropType = null,
  onDrop,
  disabled,
  flipped = false,
  lastMove,
  readOnly,
  ariaLabel = 'Bàn shogi 9 nhân 9',
}: ShogiBoardProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [focus, setFocus] = useState(indexOf(4, 8))
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    setSelected(null)
  }, [position])

  const targets = new Set<number>(
    dropType !== null
      ? legalDropSquares(position, dropType)
      : selected !== null
        ? movesFrom(position, selected).map((move) => move.to)
        : [],
  )

  const checkIndex = isInCheck(position, position.turn)
    ? position.board.findIndex(
        (piece) =>
          piece?.color === position.turn && piece.type === 'k',
      )
    : -1

  function activate(index: number) {
    if (readOnly || disabled) return
    if (dropType !== null) {
      if (targets.has(index) && onDrop) onDrop(dropType, index)
      return
    }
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
    const piece = position.board[index]
    if (piece && piece.color === position.turn) setSelected(index)
    else setSelected(null)
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (readOnly) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      activate(focus)
      return
    }
    if (event.key === 'Escape') {
      setSelected(null)
      return
    }

    const displayX = flipped ? 8 - xOf(focus) : xOf(focus)
    const displayY = flipped ? 8 - yOf(focus) : yOf(focus)
    let x = displayX
    let y = displayY
    if (event.key === 'ArrowLeft') x -= 1
    else if (event.key === 'ArrowRight') x += 1
    else if (event.key === 'ArrowUp') y -= 1
    else if (event.key === 'ArrowDown') y += 1
    else return
    event.preventDefault()
    if (x < 0 || x >= SHOGI_W || y < 0 || y >= SHOGI_H) return
    const index = flipped ? indexOf(8 - x, 8 - y) : indexOf(x, y)
    setFocus(index)
    refs.current[index]?.focus()
  }

  const cells = Array.from({ length: SHOGI_W * SHOGI_H }, (_, display) => {
    const displayX = display % SHOGI_W
    const displayY = Math.floor(display / SHOGI_W)
    const x = flipped ? 8 - displayX : displayX
    const y = flipped ? 8 - displayY : displayY
    return {
      index: indexOf(x, y),
      file: FILES[displayX],
      rank: RANKS[displayY],
      showFile: displayY === SHOGI_H - 1,
      showRank: displayX === SHOGI_W - 1,
    }
  })

  return (
    <div className={`shogi-frame ${flipped ? 'is-flipped' : ''}`}>
      <div
        className="shogi-board"
        role="grid"
        aria-label={ariaLabel}
        onKeyDown={handleKey}
      >
        {cells.map(({ index, file, rank, showFile, showRank }) => {
          const piece = position.board[index]
          const isSelected = selected === index
          const isLast = lastMove?.from === index || lastMove?.to === index
          const isCheck = checkIndex === index
          const isTarget = targets.has(index)
          const rotated =
            piece && piece.color === (flipped ? 'b' : 'w')

          return (
            <button
              key={index}
              ref={(element) => {
                refs.current[index] = element
              }}
              type="button"
              role="gridcell"
              className={`shogi-cell ${isSelected ? 'is-selected' : ''} ${
                isLast ? 'is-last' : ''
              } ${isCheck ? 'is-check' : ''} ${
                isTarget ? 'is-target' : ''
              }`}
              disabled={readOnly || disabled}
              tabIndex={focus === index && !readOnly ? 0 : -1}
              onClick={() => {
                setFocus(index)
                activate(index)
              }}
              onFocus={() => setFocus(index)}
              aria-label={`${pointName(index)}${
                piece
                  ? `, ${pieceName(piece)} ${
                      piece.color === 'b' ? 'tiên thủ' : 'hậu thủ'
                    }`
                  : ''
              }${isTarget ? ', có thể đi' : ''}`}
            >
              {piece && (
                <span
                  className={`shogi-piece is-${piece.color} ${
                    piece.promoted ? 'is-promoted' : ''
                  } ${rotated ? 'is-rotated' : ''}`}
                  aria-hidden="true"
                >
                  <span className="shogi-piece-face">
                    <span className="shogi-piece-char">
                      {pieceSymbol(piece)}
                    </span>
                  </span>
                </span>
              )}
              {showFile && (
                <span className="shogi-coord is-file" aria-hidden="true">
                  {file}
                </span>
              )}
              {showRank && (
                <span className="shogi-coord is-rank" aria-hidden="true">
                  {rank}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

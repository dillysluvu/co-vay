import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Chess, Color, PieceSymbol, Square } from 'chess.js'

const SYMBOLS: Record<Color, Record<PieceSymbol, string>> = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
}

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'tốt',
  n: 'mã',
  b: 'tượng',
  r: 'xe',
  q: 'hậu',
  k: 'vua',
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

interface ChessBoardProps {
  game: Chess
  onMove: (from: Square, to: Square) => void
  disabled?: boolean
  orientation?: Color
  lastMove?: { from: Square; to: Square } | null
  readOnly?: boolean
  ariaLabel?: string
}

function squareOf(row: number, col: number): Square {
  return `${FILES[col]}${8 - row}` as Square
}

export function ChessBoard({
  game,
  onMove,
  disabled,
  orientation = 'w',
  lastMove,
  readOnly,
  ariaLabel = 'Bàn cờ vua',
}: ChessBoardProps) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [focus, setFocus] = useState<Square>('e2')
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const fen = game.fen()

  useEffect(() => {
    setSelected(null)
  }, [fen])

  const targets = new Map<Square, boolean>()
  if (selected) {
    for (const move of game.moves({ square: selected, verbose: true })) {
      targets.set(move.to as Square, Boolean(move.captured))
    }
  }

  const checkSquare = (() => {
    if (!game.isCheck()) return null
    const turn = game.turn()
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = game.board()[row][col]
        if (piece && piece.type === 'k' && piece.color === turn) {
          return squareOf(row, col)
        }
      }
    }
    return null
  })()

  const rows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]
  const cols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]

  function activate(square: Square) {
    if (readOnly || disabled) return
    const piece = game.get(square)
    if (selected) {
      if (square === selected) {
        setSelected(null)
        return
      }
      if (targets.has(square)) {
        onMove(selected, square)
        setSelected(null)
        return
      }
    }
    if (piece && piece.color === game.turn()) {
      setSelected(square)
    } else {
      setSelected(null)
    }
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (readOnly) return
    const row = 8 - Number(focus[1])
    const col = FILES.indexOf(focus[0])
    let nextRow = row
    let nextCol = col
    if (event.key === 'ArrowUp') nextRow -= orientation === 'w' ? 1 : -1
    else if (event.key === 'ArrowDown') nextRow += orientation === 'w' ? 1 : -1
    else if (event.key === 'ArrowLeft') nextCol -= orientation === 'w' ? 1 : -1
    else if (event.key === 'ArrowRight') nextCol += orientation === 'w' ? 1 : -1
    else return
    event.preventDefault()
    if (nextRow < 0 || nextRow > 7 || nextCol < 0 || nextCol > 7) return
    const next = squareOf(nextRow, nextCol)
    setFocus(next)
    refs.current[next]?.focus()
  }

  return (
    <div className={`chess-frame ${orientation === 'b' ? 'is-flipped' : ''}`}>
      <div className="chess-board" role="grid" aria-label={ariaLabel} onKeyDown={handleKey}>
        {rows.map((row) =>
          cols.map((col) => {
            const square = squareOf(row, col)
            const piece = game.board()[row][col]
            const isLight = (row + col) % 2 === 0
            const isSelected = selected === square
            const isTarget = targets.has(square)
            const isCapture = isTarget && targets.get(square)
            const isLast = lastMove?.from === square || lastMove?.to === square
            const isCheck = checkSquare === square
            const showFile = orientation === 'w' ? row === 7 : row === 0
            const showRank = orientation === 'w' ? col === 0 : col === 7

            return (
              <button
                key={square}
                ref={(element) => {
                  refs.current[square] = element
                }}
                type="button"
                role="gridcell"
                className={`chess-cell ${isLight ? 'is-light' : 'is-dark'} ${
                  isSelected ? 'is-selected' : ''
                } ${isLast ? 'is-last' : ''} ${isCheck ? 'is-check' : ''}`}
                disabled={readOnly || disabled}
                tabIndex={focus === square ? 0 : -1}
                onClick={() => {
                  setFocus(square)
                  activate(square)
                }}
                onFocus={() => setFocus(square)}
                aria-label={`${square}${
                  piece
                    ? `, ${PIECE_NAMES[piece.type]} ${
                        piece.color === 'w' ? 'trắng' : 'đen'
                      }`
                    : ''
                }`}
              >
                {piece && (
                  <span
                    className={`chess-piece is-${piece.color}`}
                    aria-hidden="true"
                  >
                    {SYMBOLS[piece.color][piece.type]}
                  </span>
                )}
                {isTarget && (
                  <span
                    className={`chess-target ${isCapture ? 'is-capture' : ''}`}
                    aria-hidden="true"
                  />
                )}
                {showFile && (
                  <span className="chess-coord is-file" aria-hidden="true">
                    {FILES[col]}
                  </span>
                )}
                {showRank && (
                  <span className="chess-coord is-rank" aria-hidden="true">
                    {8 - row}
                  </span>
                )}
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
}

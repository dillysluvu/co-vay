import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { Chess, Color, PieceSymbol, Square } from 'chess.js'
import { ChessPiece } from './ChessPiece'

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'tốt',
  n: 'mã',
  b: 'tượng',
  r: 'xe',
  q: 'hậu',
  k: 'vua',
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

export interface ChessPremove {
  from: Square
  to: Square
}

interface ChessBoardProps {
  game: Chess
  onMove: (from: Square, to: Square) => void
  disabled?: boolean
  orientation?: Color
  lastMove?: { from: Square; to: Square } | null
  readOnly?: boolean
  playerColor?: Color | null
  premove?: ChessPremove | null
  onPremove?: (move: ChessPremove | null) => void
  ariaLabel?: string
}

function squareOf(row: number, col: number): Square {
  return `${FILES[col]}${8 - row}` as Square
}

function coordsOf(square: Square): [number, number] {
  return [8 - Number(square[1]), FILES.indexOf(square[0])]
}

function premoveTargetsFor(
  square: Square,
  type: PieceSymbol,
  color: Color,
): Set<Square> {
  const out = new Set<Square>()
  const [r, c] = coordsOf(square)
  const add = (nr: number, nc: number) => {
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) out.add(squareOf(nr, nc))
  }

  if (type === 'p') {
    const dir = color === 'w' ? -1 : 1
    const startRow = color === 'w' ? 6 : 1
    add(r + dir, c)
    if (r === startRow) add(r + dir * 2, c)
    add(r + dir, c - 1)
    add(r + dir, c + 1)
    return out
  }

  if (type === 'n') {
    for (const [dr, dc] of [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ]) {
      add(r + dr, c + dc)
    }
    return out
  }

  if (type === 'k') {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr !== 0 || dc !== 0) add(r + dr, c + dc)
      }
    }
    if (color === 'w' && square === 'e1') {
      out.add('g1')
      out.add('c1')
    } else if (color === 'b' && square === 'e8') {
      out.add('g8')
      out.add('c8')
    }
    return out
  }

  const dirs: Array<[number, number]> = []
  if (type === 'b' || type === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1])
  }
  if (type === 'r' || type === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1])
  }
  for (const [dr, dc] of dirs) {
    let nr = r + dr
    let nc = c + dc
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      out.add(squareOf(nr, nc))
      nr += dr
      nc += dc
    }
  }
  return out
}

interface DragState {
  from: Square
  piece: { type: PieceSymbol; color: Color }
  mode: 'move' | 'premove'
  size: number
  initialX: number
  initialY: number
}

export const ChessBoard = memo(function ChessBoard({
  game,
  onMove,
  disabled,
  orientation = 'w',
  lastMove,
  readOnly,
  playerColor = null,
  premove = null,
  onPremove,
  ariaLabel = 'Bàn cờ vua',
}: ChessBoardProps) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [focus, setFocus] = useState<Square>('e2')
  const [drag, setDrag] = useState<DragState | null>(null)
  const [dragOver, setDragOver] = useState<Square | null>(null)

  const boardRef = useRef<HTMLDivElement | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const suppressClickRef = useRef(false)
  const dragCleanupRef = useRef<(() => void) | null>(null)
  const fen = game.fen()

  const premoveAllowed = Boolean(!readOnly && disabled && playerColor && onPremove)

  useEffect(() => {
    dragCleanupRef.current?.()
    setSelected(null)
    setDrag(null)
    setDragOver(null)
  }, [fen])

  useEffect(() => () => dragCleanupRef.current?.(), [])

  const board = useMemo(() => game.board(), [game, fen])

  const targets = useMemo(() => {
    const map = new Map<Square, boolean>()
    if (!selected) return map
    if (!disabled) {
      for (const move of game.moves({ square: selected, verbose: true })) {
        map.set(move.to as Square, Boolean(move.captured))
      }
      return map
    }
    if (premoveAllowed && playerColor) {
      const piece = game.get(selected)
      if (piece && piece.color === playerColor) {
        for (const sq of premoveTargetsFor(selected, piece.type, piece.color)) {
          map.set(sq, false)
        }
      }
    }
    return map
  }, [game, fen, selected, disabled, premoveAllowed, playerColor])

  const checkSquare = useMemo(() => {
    if (!game.isCheck()) return null
    const turn = game.turn()
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = board[row][col]
        if (piece && piece.type === 'k' && piece.color === turn) {
          return squareOf(row, col)
        }
      }
    }
    return null
  }, [game, fen, board])

  const rows = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]
  const cols = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]

  function squareFromPoint(clientX: number, clientY: number): Square | null {
    const el = boardRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null
    }
    const visCol = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)))
    const visRow = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)))
    const row = orientation === 'w' ? visRow : 7 - visRow
    const col = orientation === 'w' ? visCol : 7 - visCol
    return squareOf(row, col)
  }

  function activate(square: Square) {
    if (readOnly) return
    if (disabled && !premoveAllowed) return

    const piece = game.get(square)
    if (selected) {
      if (square === selected) {
        setSelected(null)
        return
      }
      if (targets.has(square)) {
        if (!disabled) {
          onMove(selected, square)
        } else if (premoveAllowed && onPremove) {
          onPremove({ from: selected, to: square })
        }
        setSelected(null)
        return
      }
    }

    if (!disabled) {
      if (piece && piece.color === game.turn()) {
        setSelected(square)
      } else {
        setSelected(null)
      }
    } else if (premoveAllowed) {
      if (piece && piece.color === playerColor) {
        setSelected(square)
      } else {
        setSelected(null)
        if (premove && onPremove) onPremove(null)
      }
    }
  }

  function handlePointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    square: Square,
  ) {
    if (readOnly) return
    if (event.button !== 0) return
    if (disabled && !premoveAllowed) return

    const piece = game.get(square)
    const canPickMove = !disabled && piece && piece.color === game.turn()
    const canPickPremove =
      disabled && premoveAllowed && piece && piece.color === playerColor

    // Nếu đang chọn sẵn 1 quân và ô này là đích hợp lệ (ví dụ ăn quân), để click-to-move xử lý.
    if (selected && selected !== square && targets.has(square)) return
    if (!canPickMove && !canPickPremove) return

    const mode: 'move' | 'premove' = canPickMove ? 'move' : 'premove'
    const startX = event.clientX
    const startY = event.clientY
    const cellRect = event.currentTarget.getBoundingClientRect()
    const size = cellRect.width

    const validSet =
      mode === 'move'
        ? new Set(
            game
              .moves({ square, verbose: true })
              .map((m) => m.to as Square),
          )
        : premoveTargetsFor(square, piece.type, piece.color)

    const wasSelectedAtDown = selected === square
    setSelected(square)
    setFocus(square)

    let started = false
    let lastOver: Square | null = square

    const onMoveWin = (ev: PointerEvent) => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      if (!started && Math.hypot(dx, dy) > 4) {
        started = true
        setDrag({
          from: square,
          piece,
          mode,
          size,
          initialX: ev.clientX,
          initialY: ev.clientY,
        })
        setDragOver(square)
      }
      if (!started) return

      const ghost = ghostRef.current
      if (ghost) {
        ghost.style.transform = `translate3d(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px, 0) scale(1.12)`
      }
      const over = squareFromPoint(ev.clientX, ev.clientY)
      if (over !== lastOver) {
        lastOver = over
        setDragOver(over)
      }
    }

    const cleanup = () => {
      window.removeEventListener('pointermove', onMoveWin)
      window.removeEventListener('pointerup', onUpWin)
      window.removeEventListener('pointercancel', onCancelWin)
      dragCleanupRef.current = null
    }

    const finish = (ev: PointerEvent, cancelled: boolean) => {
      cleanup()
      suppressClickRef.current = true
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)

      if (!started) {
        if (!cancelled && wasSelectedAtDown) {
          setSelected(null)
        }
        return
      }

      setDrag(null)
      setDragOver(null)

      if (cancelled) return
      const dropSq = squareFromPoint(ev.clientX, ev.clientY)
      if (dropSq && dropSq !== square && validSet.has(dropSq)) {
        if (mode === 'move') {
          onMove(square, dropSq)
        } else if (onPremove) {
          onPremove({ from: square, to: dropSq })
        }
        setSelected(null)
      }
    }

    const onUpWin = (ev: PointerEvent) => finish(ev, false)
    const onCancelWin = (ev: PointerEvent) => finish(ev, true)

    dragCleanupRef.current?.()
    dragCleanupRef.current = cleanup
    window.addEventListener('pointermove', onMoveWin)
    window.addEventListener('pointerup', onUpWin)
    window.addEventListener('pointercancel', onCancelWin)
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (readOnly) return
    if (event.key === 'Escape') {
      setSelected(null)
      if (premove && onPremove) onPremove(null)
      return
    }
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
    <div
      className={`chess-frame ${orientation === 'b' ? 'is-flipped' : ''}`}
      onContextMenu={(event) => {
        if (premove || selected) {
          event.preventDefault()
          setSelected(null)
          onPremove?.(null)
        }
      }}
    >
      <div
        ref={boardRef}
        className={`chess-board ${drag ? 'is-dragging' : ''}`}
        role="grid"
        aria-label={ariaLabel}
        onKeyDown={handleKey}
      >
        {rows.map((row) =>
          cols.map((col) => {
            const square = squareOf(row, col)
            const piece = board[row][col]
            const isLight = (row + col) % 2 === 0
            const isSelected = selected === square
            const isTarget = targets.has(square)
            const isCapture = isTarget && targets.get(square)
            const isLast = lastMove?.from === square || lastMove?.to === square
            const isPremove =
              premove?.from === square || premove?.to === square
            const isCheck = checkSquare === square
            const isDragSource = drag?.from === square
            const isDragOver = dragOver === square && isTarget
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
                } ${isLast ? 'is-last' : ''} ${
                  isPremove ? 'is-premove' : ''
                } ${isCheck ? 'is-check' : ''} ${
                  isDragSource ? 'is-drag-source' : ''
                } ${isDragOver ? 'is-drag-over' : ''}`}
                disabled={Boolean(readOnly || (disabled && !premoveAllowed))}
                tabIndex={focus === square ? 0 : -1}
                onPointerDown={(event) => handlePointerDown(event, square)}
                onClick={() => {
                  if (suppressClickRef.current) return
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
                  <ChessPiece type={piece.type} color={piece.color} />
                )}
                {isTarget && (
                  <span
                    className={`chess-target ${
                      isCapture ? 'is-capture' : ''
                    } ${disabled && premoveAllowed ? 'is-premove-dot' : ''}`}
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

      {drag && (
        <div
          ref={ghostRef}
          className="board-drag-ghost"
          style={{
            width: drag.size,
            height: drag.size,
            transform: `translate3d(${drag.initialX - drag.size / 2}px, ${drag.initialY - drag.size / 2}px, 0) scale(1.12)`,
          }}
          aria-hidden="true"
        >
          <ChessPiece type={drag.piece.type} color={drag.piece.color} />
        </div>
      )}
    </div>
  )
})

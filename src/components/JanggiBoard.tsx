import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  JG_H,
  JG_NAMES,
  JG_SYMBOLS,
  JG_W,
  indexOf,
  isJanggiInCheck,
  legalJanggiMovesFrom,
  xOf,
  yOf,
  type JgBoard,
  type JgColor,
  type JgPiece,
} from '../lib/janggi'

interface JanggiBoardProps {
  board: JgBoard
  sideToMove: JgColor
  onMove: (from: number, to: number) => void
  disabled?: boolean
  flipped?: boolean
  lastMove?: { from: number | null; to: number | null } | null
  readOnly?: boolean
  ariaLabel?: string
}

interface JgDragState {
  from: number
  piece: JgPiece
  size: number
  initialX: number
  initialY: number
}

const COLS = 'abcdefghi'

function displayPosition(index: number, flipped: boolean) {
  const x = xOf(index)
  const y = yOf(index)
  return flipped ? { x: 8 - x, y: 9 - y } : { x, y }
}

function sizeClassFor(piece: JgPiece): string {
  if (piece.type === 'k') return 'is-large'
  if (piece.type === 'a' || piece.type === 'p') return 'is-small'
  return 'is-medium'
}

function JanggiPieceDisc({ piece }: { piece: JgPiece }) {
  return (
    <span
      className={`jg-piece is-${piece.color} ${sizeClassFor(piece)}`}
      aria-hidden="true"
    >
      <svg className="jg-piece-svg" viewBox="0 0 64 64" aria-hidden="true">
        <polygon
          className="jg-oct-shadow"
          points="20,5 44,5 59,20 59,44 44,59 20,59 5,44 5,20"
          transform="translate(0 2.5)"
        />
        <polygon
          className="jg-oct-bevel"
          points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
        />
        <polygon
          className="jg-oct-face"
          points="21.5,7.5 42.5,7.5 56.5,21.5 56.5,42.5 42.5,56.5 21.5,56.5 7.5,42.5 7.5,21.5"
        />
        <polygon
          className="jg-oct-rim"
          points="23,11 41,11 53,23 53,41 41,53 23,53 11,41 11,23"
        />
        <text
          className="jg-char"
          x="32"
          y="42"
          textAnchor="middle"
        >
          {JG_SYMBOLS[piece.color][piece.type]}
        </text>
      </svg>
    </span>
  )
}

export const JanggiBoard = memo(function JanggiBoard({
  board,
  sideToMove,
  onMove,
  disabled,
  flipped = false,
  lastMove,
  readOnly,
  ariaLabel = 'Bàn cờ Janggi 9 nhân 10',
}: JanggiBoardProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [focus, setFocus] = useState(indexOf(4, 8))
  const [drag, setDrag] = useState<JgDragState | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)

  const boardRef = useRef<HTMLDivElement | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const suppressClickRef = useRef(false)
  const dragCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    dragCleanupRef.current?.()
    setSelected(null)
    setDrag(null)
    setDragOver(null)
  }, [board])

  useEffect(() => () => dragCleanupRef.current?.(), [])

  const targets = useMemo(
    () =>
      new Set<number>(
        selected === null ? [] : legalJanggiMovesFrom(board, selected),
      ),
    [board, selected],
  )

  const checkIndex = useMemo(
    () =>
      isJanggiInCheck(board, sideToMove)
        ? board.findIndex(
            (piece) => piece?.color === sideToMove && piece.type === 'k',
          )
        : -1,
    [board, sideToMove],
  )

  function indexFromPoint(clientX: number, clientY: number): number | null {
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
    const visX = Math.min(
      JG_W - 1,
      Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * JG_W)),
    )
    const visY = Math.min(
      JG_H - 1,
      Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * JG_H)),
    )
    return flipped
      ? indexOf(JG_W - 1 - visX, JG_H - 1 - visY)
      : indexOf(visX, visY)
  }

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

  function handlePointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (readOnly || disabled || event.button !== 0) return
    if (selected !== null && selected !== index && targets.has(index)) return
    const piece = board[index]
    if (!piece || piece.color !== sideToMove) return

    const startX = event.clientX
    const startY = event.clientY
    const cellRect = event.currentTarget.getBoundingClientRect()
    const size = Math.max(cellRect.width, cellRect.height)
    const validSet = new Set<number>(legalJanggiMovesFrom(board, index))
    const wasSelectedAtDown = selected === index

    setSelected(index)
    setFocus(index)

    let started = false
    let lastOver: number | null = index

    const onMoveWin = (ev: PointerEvent) => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      if (!started && Math.hypot(dx, dy) > 4) {
        started = true
        setDrag({
          from: index,
          piece,
          size,
          initialX: ev.clientX,
          initialY: ev.clientY,
        })
        setDragOver(index)
      }
      if (!started) return

      const ghost = ghostRef.current
      if (ghost) {
        ghost.style.transform = `translate3d(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px, 0) scale(1.12)`
      }
      const over = indexFromPoint(ev.clientX, ev.clientY)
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
        if (!cancelled && wasSelectedAtDown) setSelected(null)
        return
      }

      setDrag(null)
      setDragOver(null)

      if (cancelled) return
      const dropIndex = indexFromPoint(ev.clientX, ev.clientY)
      if (dropIndex !== null && dropIndex !== index && validSet.has(dropIndex)) {
        onMove(index, dropIndex)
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
      return
    }
    const pos = displayPosition(focus, flipped)
    let x = pos.x
    let y = pos.y
    if (event.key === 'ArrowLeft') x -= 1
    else if (event.key === 'ArrowRight') x += 1
    else if (event.key === 'ArrowUp') y -= 1
    else if (event.key === 'ArrowDown') y += 1
    else return
    event.preventDefault()
    if (x < 0 || x >= JG_W || y < 0 || y >= JG_H) return
    const index = flipped ? indexOf(8 - x, 9 - y) : indexOf(x, y)
    setFocus(index)
    refs.current[index]?.focus()
  }

  return (
    <div className={`xq-frame jg-frame ${flipped ? 'is-flipped' : ''}`}>
      <div
        ref={boardRef}
        className={`xq-board jg-board ${drag ? 'is-dragging' : ''}`}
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
            {Array.from({ length: JG_H }, (_, row) => (
              <line
                key={`h${row}`}
                x1="50"
                y1={50 + row * 100}
                x2="850"
                y2={50 + row * 100}
              />
            ))}
            {Array.from({ length: JG_W }, (_, col) => (
              <line
                key={`v${col}`}
                x1={50 + col * 100}
                y1="50"
                x2={50 + col * 100}
                y2="950"
              />
            ))}
          </g>
          <g className="xq-palace-lines">
            <line x1="350" y1="50" x2="550" y2="250" />
            <line x1="550" y1="50" x2="350" y2="250" />
            <line x1="350" y1="750" x2="550" y2="950" />
            <line x1="550" y1="750" x2="350" y2="950" />
          </g>
        </svg>

        {Array.from({ length: JG_W * JG_H }, (_, index) => {
          const piece = board[index]
          const pos = displayPosition(index, flipped)
          const isSelected = selected === index
          const isLast = lastMove?.from === index || lastMove?.to === index
          const isCheck = checkIndex === index
          const isTarget = targets.has(index)
          const isDragSource = drag?.from === index
          const isDragOver = dragOver === index && isTarget
          return (
            <button
              key={index}
              ref={(el) => {
                refs.current[index] = el
              }}
              type="button"
              role="gridcell"
              className={`xq-cell jg-cell ${isSelected ? 'is-selected' : ''} ${
                isLast ? 'is-last' : ''
              } ${isCheck ? 'is-check' : ''} ${
                isTarget ? 'is-target' : ''
              } ${isDragSource ? 'is-drag-source' : ''} ${
                isDragOver ? 'is-drag-over' : ''
              }`}
              style={{
                left: `${((pos.x + 0.5) / JG_W) * 100}%`,
                top: `${((pos.y + 0.5) / JG_H) * 100}%`,
              }}
              disabled={readOnly || disabled}
              tabIndex={focus === index ? 0 : -1}
              onPointerDown={(ev) => handlePointerDown(ev, index)}
              onClick={() => {
                if (suppressClickRef.current) return
                setFocus(index)
                activate(index)
              }}
              onFocus={() => setFocus(index)}
              aria-label={`${COLS[xOf(index)]}${10 - yOf(index)}${
                piece
                  ? `, ${JG_NAMES[piece.type]} ${
                      piece.color === 'c' ? 'Cho (Xanh)' : 'Han (Đỏ)'
                    }`
                  : ''
              }${isTarget ? ', có thể đi' : ''}`}
            >
              {piece && <JanggiPieceDisc piece={piece} />}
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
          <JanggiPieceDisc piece={drag.piece} />
        </div>
      )}
    </div>
  )
})

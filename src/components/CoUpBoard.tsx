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
  XQ_H,
  XQ_NAMES,
  XQ_SYMBOLS,
  XQ_W,
  indexOf,
  isCoUpInCheck,
  legalCoUpMovesFrom,
  xOf,
  yOf,
  type CoUpBoard as CoUpBoardModel,
  type CoUpPiece,
  type XqColor,
} from '../lib/coup'

interface CoUpBoardProps {
  board: CoUpBoardModel
  sideToMove: XqColor
  onMove: (from: number, to: number) => void
  disabled?: boolean
  flipped?: boolean
  lastMove?: { from: number; to: number; revealed?: boolean } | null
  readOnly?: boolean
  ariaLabel?: string
}

interface CoUpDragState {
  from: number
  piece: CoUpPiece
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

function CoUpDisc({ piece }: { piece: CoUpPiece }) {
  if (piece.hidden) {
    return (
      <span className={`xq-disc is-${piece.color} is-hidden`} aria-hidden="true">
        <span className="xq-disc-rim" />
        <span className="xq-disc-back" />
      </span>
    )
  }
  return (
    <span className={`xq-disc is-${piece.color}`} aria-hidden="true">
      <span className="xq-disc-rim" />
      <span className="xq-disc-char">
        {XQ_SYMBOLS[piece.color][piece.actual]}
      </span>
    </span>
  )
}

export const CoUpBoard = memo(function CoUpBoard({
  board,
  sideToMove,
  onMove,
  disabled,
  flipped = false,
  lastMove,
  readOnly,
  ariaLabel = 'Bàn cờ úp',
}: CoUpBoardProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [focus, setFocus] = useState(indexOf(4, 7))
  const [drag, setDrag] = useState<CoUpDragState | null>(null)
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
        selected === null ? [] : legalCoUpMovesFrom(board, selected),
      ),
    [board, selected],
  )

  const checkIndex = useMemo(
    () =>
      isCoUpInCheck(board, sideToMove)
        ? board.findIndex(
            (piece) => piece?.color === sideToMove && piece.actual === 'k',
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
      XQ_W - 1,
      Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * XQ_W)),
    )
    const visY = Math.min(
      XQ_H - 1,
      Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * XQ_H)),
    )
    return flipped
      ? indexOf(XQ_W - 1 - visX, XQ_H - 1 - visY)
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
    const validSet = new Set<number>(legalCoUpMovesFrom(board, index))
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
        ghost.style.transform = `translate3d(${ev.clientX - size / 2}px, ${ev.clientY - size / 2}px, 0) scale(1.1)`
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
    if (x < 0 || x >= XQ_W || y < 0 || y >= XQ_H) return
    const index = flipped ? indexOf(8 - x, 9 - y) : indexOf(x, y)
    setFocus(index)
    refs.current[index]?.focus()
  }

  return (
    <div className={`xq-frame coup-frame ${flipped ? 'is-flipped' : ''}`}>
      <div
        ref={boardRef}
        className={`xq-board ${drag ? 'is-dragging' : ''}`}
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
              CỜ
            </text>
            <text x="650" y="520" textAnchor="middle">
              ÚP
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
              className={`xq-cell ${isSelected ? 'is-selected' : ''} ${
                isLast ? 'is-last' : ''
              } ${isCheck ? 'is-check' : ''} ${
                isTarget ? 'is-target' : ''
              } ${isDragSource ? 'is-drag-source' : ''} ${
                isDragOver ? 'is-drag-over' : ''
              }`}
              style={{
                left: `${((pos.x + 0.5) / XQ_W) * 100}%`,
                top: `${((pos.y + 0.5) / XQ_H) * 100}%`,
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
              aria-label={`${COLS[xOf(index)]}${yOf(index) + 1}${
                piece
                  ? piece.hidden
                    ? `, quân úp ${piece.color === 'r' ? 'đỏ' : 'đen'} (vị trí ${XQ_NAMES[piece.slot]})`
                    : `, ${XQ_NAMES[piece.actual]} ${piece.color === 'r' ? 'đỏ' : 'đen'}`
                  : ''
              }${isTarget ? ', có thể đi' : ''}`}
            >
              {piece && <CoUpDisc piece={piece} />}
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
            transform: `translate3d(${drag.initialX - drag.size / 2}px, ${drag.initialY - drag.size / 2}px, 0) scale(1.1)`,
          }}
          aria-hidden="true"
        >
          <CoUpDisc piece={drag.piece} />
        </div>
      )}
    </div>
  )
})

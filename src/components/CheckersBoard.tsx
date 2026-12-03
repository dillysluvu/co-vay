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
  CHECKERS_SIZE,
  indexOf,
  interactiveTargetsFrom,
  isDarkSquare,
  squareLabel,
  xOf,
  yOf,
  type CheckersBoard as CheckersBoardModel,
  type CheckersColor,
  type CheckersPiece,
} from '../lib/checkers'

interface CheckersBoardProps {
  board: CheckersBoardModel
  turn: CheckersColor
  lockedPiece?: number | null
  onStep: (from: number, to: number, captured: number | null) => void
  disabled?: boolean
  flipped?: boolean
  lastMove?: { from: number; to: number } | null
  readOnly?: boolean
  ariaLabel?: string
}

interface CheckersDragState {
  from: number
  piece: CheckersPiece
  size: number
  initialX: number
  initialY: number
}

const FILES = 'abcdefgh'

function CheckersDisc({ piece }: { piece: CheckersPiece }) {
  return (
    <span
      className={`checkers-disc is-${piece.color} ${piece.king ? 'is-king' : ''}`}
      aria-hidden="true"
    >
      <span className="checkers-disc-ring" />
      {piece.king && (
        <svg className="checkers-crown" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 17h16l1.2-9-5 3.8L12 5.5 7.8 11.8l-5-3.8L4 17zm1 2.2h14v1.8H5v-1.8z" />
        </svg>
      )}
    </span>
  )
}

export const CheckersBoard = memo(function CheckersBoard({
  board,
  turn,
  lockedPiece = null,
  onStep,
  disabled = false,
  flipped = false,
  lastMove = null,
  readOnly = false,
  ariaLabel = 'Bàn cờ đam 8 nhân 8',
}: CheckersBoardProps) {
  const [selected, setSelected] = useState<number | null>(lockedPiece)
  const [focus, setFocus] = useState(indexOf(1, 5))
  const [drag, setDrag] = useState<CheckersDragState | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)

  const boardRef = useRef<HTMLDivElement | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const suppressClickRef = useRef(false)
  const dragCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    dragCleanupRef.current?.()
    setSelected(lockedPiece)
    setDrag(null)
    setDragOver(null)
  }, [board, lockedPiece])

  useEffect(() => () => dragCleanupRef.current?.(), [])

  const targetMap = useMemo(() => {
    const map = new Map<number, number | null>()
    if (selected === null || readOnly || disabled) return map
    for (const t of interactiveTargetsFrom(board, turn, selected, lockedPiece)) {
      map.set(t.to, t.captured)
    }
    return map
  }, [board, turn, selected, lockedPiece, readOnly, disabled])

  const movablePieces = useMemo(() => {
    const set = new Set<number>()
    if (readOnly || disabled) return set
    for (let i = 0; i < 64; i += 1) {
      if (interactiveTargetsFrom(board, turn, i, lockedPiece).length > 0) {
        set.add(i)
      }
    }
    return set
  }, [board, turn, lockedPiece, readOnly, disabled])

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]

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
    const visX = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)))
    const visY = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)))
    return flipped ? indexOf(7 - visX, 7 - visY) : indexOf(visX, visY)
  }

  function activate(index: number) {
    if (readOnly || disabled) return
    if (selected !== null) {
      if (selected === index && lockedPiece === null) {
        setSelected(null)
        return
      }
      if (targetMap.has(index)) {
        onStep(selected, index, targetMap.get(index) ?? null)
        return
      }
    }
    if (movablePieces.has(index)) setSelected(index)
    else if (lockedPiece === null) setSelected(null)
  }

  function handlePointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (readOnly || disabled || event.button !== 0) return
    if (selected !== null && selected !== index && targetMap.has(index)) return
    if (!movablePieces.has(index)) return
    const piece = board[index]
    if (!piece) return

    const startX = event.clientX
    const startY = event.clientY
    const cellRect = event.currentTarget.getBoundingClientRect()
    const size = cellRect.width
    const stepTargets = new Map<number, number | null>()
    for (const t of interactiveTargetsFrom(board, turn, index, lockedPiece)) {
      stepTargets.set(t.to, t.captured)
    }
    const wasSelectedAtDown = selected === index && lockedPiece === null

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
      const dropIdx = indexFromPoint(ev.clientX, ev.clientY)
      if (dropIdx !== null && stepTargets.has(dropIdx)) {
        onStep(index, dropIdx, stepTargets.get(dropIdx) ?? null)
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
    if (event.key === 'Escape' && lockedPiece === null) {
      setSelected(null)
      return
    }
    let x = xOf(focus)
    let y = yOf(focus)
    if (event.key === 'ArrowLeft') x += flipped ? 1 : -1
    else if (event.key === 'ArrowRight') x += flipped ? -1 : 1
    else if (event.key === 'ArrowUp') y += flipped ? 1 : -1
    else if (event.key === 'ArrowDown') y += flipped ? -1 : 1
    else return
    event.preventDefault()
    if (x < 0 || x >= CHECKERS_SIZE || y < 0 || y >= CHECKERS_SIZE) return
    const next = indexOf(x, y)
    setFocus(next)
    refs.current[next]?.focus()
  }

  return (
    <div className={`checkers-frame ${flipped ? 'is-flipped' : ''}`}>
      <div
        ref={boardRef}
        className={`checkers-board ${drag ? 'is-dragging' : ''}`}
        role="grid"
        aria-label={ariaLabel}
        onKeyDown={handleKey}
      >
        {rows.map((y) =>
          cols.map((x) => {
            const index = indexOf(x, y)
            const dark = isDarkSquare(x, y)
            const piece = board[index]
            const isSelected = selected === index
            const isTarget = targetMap.has(index)
            const isCaptureTarget = isTarget && targetMap.get(index) !== null
            const isLast = lastMove?.from === index || lastMove?.to === index
            const isMovable = movablePieces.has(index)
            const isDragSource = drag?.from === index
            const isDragOver = dragOver === index && isTarget
            const showFile = flipped ? y === 0 : y === 7
            const showRank = flipped ? x === 7 : x === 0

            return (
              <button
                key={index}
                ref={(el) => {
                  refs.current[index] = el
                }}
                type="button"
                role="gridcell"
                className={`checkers-cell ${dark ? 'is-dark' : 'is-light'} ${
                  isSelected ? 'is-selected' : ''
                } ${isLast ? 'is-last' : ''} ${
                  isMovable && lockedPiece === index ? 'is-locked' : ''
                } ${isDragSource ? 'is-drag-source' : ''} ${
                  isDragOver ? 'is-drag-over' : ''
                }`}
                disabled={readOnly || disabled || !dark}
                tabIndex={focus === index ? 0 : -1}
                onPointerDown={(ev) => handlePointerDown(ev, index)}
                onClick={() => {
                  if (suppressClickRef.current) return
                  setFocus(index)
                  activate(index)
                }}
                onFocus={() => setFocus(index)}
                aria-label={`${squareLabel(index)}${
                  piece
                    ? `, quân ${piece.color === 'r' ? 'đỏ' : 'trắng'}${
                        piece.king ? ' Vua' : ''
                      }`
                    : ''
                }${isTarget ? ', có thể đi' : ''}`}
              >
                {piece && <CheckersDisc piece={piece} />}
                {isTarget && (
                  <span
                    className={`checkers-target ${isCaptureTarget ? 'is-capture' : ''}`}
                    aria-hidden="true"
                  />
                )}
                {showFile && (
                  <span className="chess-coord is-file" aria-hidden="true">
                    {FILES[x]}
                  </span>
                )}
                {showRank && (
                  <span className="chess-coord is-rank" aria-hidden="true">
                    {8 - y}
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
          <CheckersDisc piece={drag.piece} />
        </div>
      )}
    </div>
  )
})

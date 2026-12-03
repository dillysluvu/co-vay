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
  SHOGI_H,
  SHOGI_W,
  indexOf,
  isInCheck,
  legalDropSquares,
  movesFrom,
  pieceName,
  pointName,
  xOf,
  yOf,
  type ShogiHandType,
  type ShogiPiece as ShogiPieceModel,
  type ShogiPosition,
} from '../lib/shogi'
import { ShogiPiece } from './ShogiPiece'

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

interface ShogiDragState {
  from: number
  piece: ShogiPieceModel
  rotated: boolean
  size: number
  initialX: number
  initialY: number
}

const FILES = '987654321'
const RANKS = 'abcdefghi'

export const ShogiBoard = memo(function ShogiBoard({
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
  const [drag, setDrag] = useState<ShogiDragState | null>(null)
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
  }, [position])

  useEffect(() => () => dragCleanupRef.current?.(), [])

  const targets = useMemo(
    () =>
      new Set<number>(
        dropType !== null
          ? legalDropSquares(position, dropType)
          : selected !== null
            ? movesFrom(position, selected).map((move) => move.to)
            : [],
      ),
    [position, dropType, selected],
  )

  const checkIndex = useMemo(
    () =>
      isInCheck(position, position.turn)
        ? position.board.findIndex(
            (piece) => piece?.color === position.turn && piece.type === 'k',
          )
        : -1,
    [position],
  )

  const cells = useMemo(
    () =>
      Array.from({ length: SHOGI_W * SHOGI_H }, (_, display) => {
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
      }),
    [flipped],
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
      SHOGI_W - 1,
      Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * SHOGI_W)),
    )
    const visY = Math.min(
      SHOGI_H - 1,
      Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * SHOGI_H)),
    )
    return flipped
      ? indexOf(SHOGI_W - 1 - visX, SHOGI_H - 1 - visY)
      : indexOf(visX, visY)
  }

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

  function handlePointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (readOnly || disabled || dropType !== null) return
    if (event.button !== 0) return

    if (selected !== null && selected !== index && targets.has(index)) return
    const piece = position.board[index]
    if (!piece || piece.color !== position.turn) return

    const startX = event.clientX
    const startY = event.clientY
    const cellRect = event.currentTarget.getBoundingClientRect()
    const size = Math.max(cellRect.width, cellRect.height)
    const validSet = new Set<number>(
      movesFrom(position, index).map((move) => move.to),
    )
    const rotated = piece.color === (flipped ? 'b' : 'w')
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
          rotated,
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
        if (!cancelled && wasSelectedAtDown) {
          setSelected(null)
        }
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

  return (
    <div className={`shogi-frame ${flipped ? 'is-flipped' : ''}`}>
      <div
        ref={boardRef}
        className={`shogi-board ${drag ? 'is-dragging' : ''}`}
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
          const isDragSource = drag?.from === index
          const isDragOver = dragOver === index && isTarget
          const rotated = Boolean(
            piece && piece.color === (flipped ? 'b' : 'w'),
          )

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
              } ${isDragSource ? 'is-drag-source' : ''} ${
                isDragOver ? 'is-drag-over' : ''
              }`}
              disabled={readOnly || disabled}
              tabIndex={focus === index && !readOnly ? 0 : -1}
              onPointerDown={(event) => handlePointerDown(event, index)}
              onClick={() => {
                if (suppressClickRef.current) return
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
              {piece && <ShogiPiece piece={piece} rotated={rotated} />}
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
          <ShogiPiece piece={drag.piece} rotated={drag.rotated} />
        </div>
      )}
    </div>
  )
})

import {
  memo,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import {
  BLACK,
  WHITE,
  getGroup,
  pointLabel,
  starPoints,
  territoryOwners,
  type Board as BoardData,
  type Player,
} from '../lib/go'

interface BoardProps {
  size: number
  board: BoardData
  toPlay: Player
  lastMove?: number | null
  ko?: number | null
  highlights?: number[]
  libertyGroup?: number | null
  deadStones?: ReadonlySet<number>
  scoring?: boolean
  disabled?: boolean
  readOnly?: boolean
  isLegal?: (index: number) => boolean
  onPlay?: (index: number) => void
  onToggleDead?: (index: number) => void
  ariaLabel?: string
}

interface Geometry {
  pad: number
  cell: number
}

const EMPTY_POINTS: number[] = []
const EMPTY_DEAD = new Set<number>()

function geometry(width: number, size: number): Geometry {
  const pad =
    size >= 19
      ? Math.max(20, Math.min(40, width * 0.055))
      : Math.max(24, Math.min(46, width * 0.075))
  const cell = (width - pad * 2) / Math.max(1, size - 1)
  return { pad, cell }
}

function drawWood(
  context: CanvasRenderingContext2D,
  width: number,
  size: number,
): void {
  const gradient = context.createLinearGradient(0, 0, width, width)
  gradient.addColorStop(0, '#e9c793')
  gradient.addColorStop(0.46, '#ddb277')
  gradient.addColorStop(1, '#cf9c5b')
  context.fillStyle = gradient
  context.fillRect(0, 0, width, width)

  context.save()
  context.strokeStyle = 'rgba(104, 67, 24, 0.055)'
  context.lineWidth = 1
  for (let line = 0; line < 34; line += 1) {
    const base = ((line + 0.5) / 34) * width
    context.beginPath()
    for (let x = 0; x <= width; x += 18) {
      const wave = Math.sin(x * 0.018 + line * 1.7) * (1.2 + (line % 3) * 0.7)
      const drift = Math.sin(x * 0.006 + line) * 3
      const y = base + wave + drift
      if (x === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.stroke()
  }
  context.restore()

  const vignette = context.createRadialGradient(
    width * 0.48,
    width * 0.44,
    width * 0.2,
    width * 0.5,
    width * 0.5,
    width * 0.78,
  )
  vignette.addColorStop(0, 'rgba(80, 48, 12, 0)')
  vignette.addColorStop(1, 'rgba(80, 48, 12, 0.14)')
  context.fillStyle = vignette
  context.fillRect(0, 0, width, width)

  // Một chút vân dọc để bàn cờ không phẳng lì.
  context.save()
  context.strokeStyle = 'rgba(255, 246, 220, 0.09)'
  context.lineWidth = 2
  for (let line = 0; line < 9; line += 1) {
    const x = ((line + 0.5) / 9) * width
    context.beginPath()
    context.moveTo(x, 0)
    context.bezierCurveTo(
      x + 5,
      width * 0.3,
      x - 6,
      width * 0.65,
      x + 2,
      width,
    )
    context.stroke()
  }
  context.restore()

  if (size >= 13) {
    context.save()
    context.globalAlpha = 0.12
    context.strokeStyle = '#7a4c16'
    context.lineWidth = 1
    context.strokeRect(0.5, 0.5, width - 1, width - 1)
    context.restore()
  }
}

function drawGrid(
  context: CanvasRenderingContext2D,
  width: number,
  size: number,
  geo: Geometry,
): void {
  const { pad, cell } = geo
  const end = width - pad

  context.save()
  context.strokeStyle = 'rgba(63, 43, 23, 0.82)'
  context.lineWidth = 1
  context.beginPath()
  for (let index = 0; index < size; index += 1) {
    const position = pad + index * cell
    context.moveTo(pad, position)
    context.lineTo(end, position)
    context.moveTo(position, pad)
    context.lineTo(position, end)
  }
  context.stroke()

  context.strokeStyle = 'rgba(53, 35, 17, 0.9)'
  context.lineWidth = 1.6
  context.strokeRect(pad, pad, end - pad, end - pad)
  context.restore()

  const radius = Math.max(2.1, cell * 0.085)
  context.save()
  context.fillStyle = 'rgba(53, 35, 17, 0.9)'
  for (const point of starPoints(size)) {
    const col = point % size
    const row = Math.floor(point / size)
    context.beginPath()
    context.arc(pad + col * cell, pad + row * cell, radius, 0, Math.PI * 2)
    context.fill()
  }
  context.restore()

  const labelSize = Math.max(9, Math.min(12, width * 0.018))
  const labelGap = Math.max(11, pad * 0.46)
  context.save()
  context.fillStyle = 'rgba(74, 52, 32, 0.74)'
  context.font = `500 ${labelSize}px "Be Vietnam Pro", sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  for (let col = 0; col < size; col += 1) {
    const x = pad + col * cell
    const label = String.fromCharCode(65 + col + (col >= 8 ? 1 : 0))
    context.fillText(label, x, pad - labelGap)
    context.fillText(label, x, end + labelGap)
  }

  for (let row = 0; row < size; row += 1) {
    const y = pad + row * cell
    const label = String(size - row)
    context.fillText(label, pad - labelGap, y)
    context.fillText(label, end + labelGap, y)
  }
  context.restore()
}

function drawStone(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: Player,
  alpha = 1,
): void {
  context.save()
  context.globalAlpha = alpha
  context.beginPath()
  context.arc(x, y, radius, 0, Math.PI * 2)
  context.shadowColor = 'rgba(35, 20, 4, 0.35)'
  context.shadowBlur = radius * 0.2
  context.shadowOffsetY = radius * 0.09
  context.fillStyle = color === BLACK ? '#0b0b0b' : '#f8f4e8'
  context.fill()
  context.shadowColor = 'transparent'

  const gradient = context.createRadialGradient(
    x - radius * 0.36,
    y - radius * 0.4,
    radius * 0.08,
    x,
    y,
    radius,
  )
  if (color === BLACK) {
    gradient.addColorStop(0, 'rgba(112, 112, 112, 0.95)')
    gradient.addColorStop(0.35, 'rgba(44, 44, 44, 0.98)')
    gradient.addColorStop(1, 'rgba(3, 3, 3, 1)')
  } else {
    gradient.addColorStop(0, 'rgba(255, 255, 252, 1)')
    gradient.addColorStop(0.55, 'rgba(246, 241, 228, 1)')
    gradient.addColorStop(1, 'rgba(210, 201, 182, 1)')
  }
  context.fillStyle = gradient
  context.beginPath()
  context.arc(x, y, radius, 0, Math.PI * 2)
  context.fill()

  if (color === WHITE) {
    context.strokeStyle = 'rgba(120, 105, 80, 0.42)'
    context.lineWidth = Math.max(0.6, radius * 0.035)
    context.stroke()
  }
  context.restore()
}

function drawMarkers(
  context: CanvasRenderingContext2D,
  geo: Geometry,
  board: BoardData,
  size: number,
  highlights: number[],
  libertyGroup: number | null | undefined,
  ko: number | null | undefined,
): void {
  const { pad, cell } = geo
  const radius = cell * 0.47

  context.save()
  context.strokeStyle = 'rgba(124, 63, 8, 0.9)'
  context.fillStyle = 'rgba(180, 83, 9, 0.15)'
  context.lineWidth = Math.max(1.4, cell * 0.035)
  context.setLineDash([Math.max(2, cell * 0.1), Math.max(2, cell * 0.08)])
  for (const point of highlights) {
    if (point < 0 || point >= board.length || board[point] !== 0) continue
    const col = point % size
    const row = Math.floor(point / size)
    const x = pad + col * cell
    const y = pad + row * cell
    context.beginPath()
    context.arc(x, y, Math.max(4, radius * 0.88), 0, Math.PI * 2)
    context.fill()
    context.stroke()
  }
  context.restore()

  if (libertyGroup !== null && libertyGroup !== undefined) {
    const group = getGroup(board, size, libertyGroup)
    if (group.stones.length > 0) {
      context.save()
      context.strokeStyle = 'rgba(6, 78, 59, 0.95)'
      context.fillStyle = 'rgba(16, 185, 129, 0.24)'
      context.lineWidth = Math.max(1.2, cell * 0.03)
      for (const point of group.liberties) {
        const col = point % size
        const row = Math.floor(point / size)
        const x = pad + col * cell
        const y = pad + row * cell
        context.beginPath()
        context.arc(x, y, Math.max(3, cell * 0.13), 0, Math.PI * 2)
        context.fill()
        context.stroke()
      }
      context.restore()
    }
  }

  if (ko !== null && ko !== undefined && ko >= 0 && ko < board.length) {
    const col = ko % size
    const row = Math.floor(ko / size)
    const x = pad + col * cell
    const y = pad + row * cell
    const side = Math.max(7, cell * 0.32)
    context.save()
    context.strokeStyle = 'rgba(185, 28, 28, 0.95)'
    context.fillStyle = 'rgba(185, 28, 28, 0.08)'
    context.lineWidth = Math.max(1.5, cell * 0.045)
    context.fillRect(x - side, y - side, side * 2, side * 2)
    context.strokeRect(x - side, y - side, side * 2, side * 2)
    context.restore()
  }
}

function drawTerritory(
  context: CanvasRenderingContext2D,
  geo: Geometry,
  owners: Int8Array,
  size: number,
  deadStones: ReadonlySet<number>,
  board: BoardData,
): void {
  const { pad, cell } = geo
  context.save()
  for (let index = 0; index < owners.length; index += 1) {
    const owner = owners[index]
    if (owner === 0 || board[index] !== 0 || deadStones.has(index)) continue
    const col = index % size
    const row = Math.floor(index / size)
    const x = pad + col * cell
    const y = pad + row * cell
    const side = Math.max(3.5, cell * 0.2)
    if (owner === BLACK) {
      context.fillStyle = 'rgba(10, 10, 10, 0.32)'
      context.fillRect(x - side / 2, y - side / 2, side, side)
    } else {
      context.fillStyle = 'rgba(255, 253, 247, 0.68)'
      context.strokeStyle = 'rgba(80, 64, 42, 0.4)'
      context.lineWidth = 0.8
      context.fillRect(x - side / 2, y - side / 2, side, side)
      context.strokeRect(x - side / 2, y - side / 2, side, side)
    }
  }
  context.restore()
}

export const Board = memo(function Board({
  size,
  board,
  toPlay,
  lastMove = null,
  ko = null,
  highlights = EMPTY_POINTS,
  libertyGroup = null,
  deadStones = EMPTY_DEAD,
  scoring = false,
  disabled = false,
  readOnly = false,
  isLegal,
  onPlay,
  onToggleDead,
  ariaLabel,
}: BoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const staticLayerRef = useRef<{
    key: string
    canvas: HTMLCanvasElement
  } | null>(null)
  const hoverRef = useRef<number | null>(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const [cursor, setCursor] = useState(() =>
    Math.floor(size * size * 0.5),
  )
  const [focused, setFocused] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const instructionsId = useId()

  const territory = useMemo(
    () => (scoring ? territoryOwners(board, size, deadStones) : null),
    [scoring, board, size, deadStones],
  )

  useEffect(() => {
    setCursor(Math.floor(size * size * 0.5))
    hoverRef.current = null
    setHover(null)
  }, [size])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0]?.contentRect.width ?? 0)
      if (next > 0) setWidth((previous) => (previous === next ? previous : next))
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width <= 0) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const targetSize = Math.round(width * dpr)
    if (canvas.width !== targetSize || canvas.height !== targetSize) {
      canvas.width = targetSize
      canvas.height = targetSize
    }
    const context = canvas.getContext('2d')
    if (!context) return
    context.setTransform(dpr, 0, 0, dpr, 0, 0)

    const geo = geometry(width, size)
    const { pad, cell } = geo
    const layerKey = `${targetSize}:${size}:${dpr}`
    if (staticLayerRef.current?.key !== layerKey) {
      const offscreen = document.createElement('canvas')
      offscreen.width = targetSize
      offscreen.height = targetSize
      const offCtx = offscreen.getContext('2d')
      if (offCtx) {
        offCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawWood(offCtx, width, size)
        drawGrid(offCtx, width, size, geo)
        staticLayerRef.current = { key: layerKey, canvas: offscreen }
      }
    }

    if (staticLayerRef.current) {
      context.drawImage(staticLayerRef.current.canvas, 0, 0, width, width)
    } else {
      context.clearRect(0, 0, width, width)
      drawWood(context, width, size)
      drawGrid(context, width, size, geo)
    }

    if (scoring && territory) {
      drawTerritory(
        context,
        geo,
        territory,
        size,
        deadStones,
        board,
      )
    }

    drawMarkers(
      context,
      geo,
      board,
      size,
      highlights,
      libertyGroup,
      ko,
    )

    const radius = Math.max(4, cell * 0.47)
    for (let index = 0; index < board.length; index += 1) {
      const color = board[index]
      if (color !== BLACK && color !== WHITE) continue
      const col = index % size
      const row = Math.floor(index / size)
      const x = pad + col * cell
      const y = pad + row * cell
      const dead = deadStones.has(index)
      drawStone(context, x, y, radius, color, dead ? 0.32 : 1)

      if (lastMove === index && !dead) {
        context.save()
        context.fillStyle =
          color === BLACK ? 'rgba(248, 244, 232, 0.9)' : 'rgba(12, 12, 12, 0.8)'
        context.beginPath()
        context.arc(x, y, Math.max(1.8, radius * 0.2), 0, Math.PI * 2)
        context.fill()
        context.restore()
      }

      if (dead) {
        context.save()
        context.strokeStyle = 'rgba(185, 28, 28, 0.9)'
        context.lineWidth = Math.max(1.8, radius * 0.12)
        context.lineCap = 'round'
        const offset = radius * 0.42
        context.beginPath()
        context.moveTo(x - offset, y - offset)
        context.lineTo(x + offset, y + offset)
        context.moveTo(x + offset, y - offset)
        context.lineTo(x - offset, y + offset)
        context.stroke()
        context.restore()
      }
    }

    if (
      scoring &&
      hover !== null &&
      hover >= 0 &&
      hover < board.length &&
      board[hover] !== 0
    ) {
      const col = hover % size
      const row = Math.floor(hover / size)
      const x = pad + col * cell
      const y = pad + row * cell
      context.save()
      context.strokeStyle = 'rgba(185, 28, 28, 0.85)'
      context.lineWidth = Math.max(1.4, cell * 0.04)
      context.setLineDash([Math.max(2, cell * 0.09), Math.max(2, cell * 0.07)])
      context.beginPath()
      context.arc(x, y, Math.max(5, radius * 0.92), 0, Math.PI * 2)
      context.stroke()
      context.restore()
    }

    if (
      hover !== null &&
      hover >= 0 &&
      hover < board.length &&
      board[hover] === 0 &&
      !disabled &&
      !readOnly &&
      !scoring
    ) {
      const col = hover % size
      const row = Math.floor(hover / size)
      const x = pad + col * cell
      const y = pad + row * cell
      const legal = isLegal ? isLegal(hover) : true
      if (!legal) {
        context.save()
        context.strokeStyle = 'rgba(185, 28, 28, 0.75)'
        context.fillStyle = 'rgba(185, 28, 28, 0.08)'
        context.lineWidth = Math.max(1.4, cell * 0.035)
        context.beginPath()
        context.arc(x, y, Math.max(4, radius * 0.88), 0, Math.PI * 2)
        context.fill()
        context.stroke()
        context.beginPath()
        context.moveTo(x - radius * 0.32, y - radius * 0.32)
        context.lineTo(x + radius * 0.32, y + radius * 0.32)
        context.moveTo(x + radius * 0.32, y - radius * 0.32)
        context.lineTo(x - radius * 0.32, y + radius * 0.32)
        context.stroke()
        context.restore()
      } else {
        drawStone(context, x, y, radius, toPlay, 0.36)
      }
    }

    if (focused && !readOnly) {
      const col = cursor % size
      const row = Math.floor(cursor / size)
      const x = pad + col * cell
      const y = pad + row * cell
      context.save()
      context.strokeStyle = 'rgba(180, 83, 9, 0.95)'
      context.lineWidth = Math.max(1.8, cell * 0.05)
      context.beginPath()
      context.arc(x, y, Math.max(5, radius * 0.92), 0, Math.PI * 2)
      context.stroke()
      context.restore()
    }
  }, [
    width,
    size,
    board,
    toPlay,
    lastMove,
    ko,
    highlights,
    libertyGroup,
    deadStones,
    scoring,
    territory,
    disabled,
    readOnly,
    hover,
    cursor,
    focused,
    isLegal,
  ])

  function pointFromEvent(event: PointerEvent<HTMLCanvasElement>): number | null {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const geo = geometry(rect.width, size)
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const col = Math.round((x - geo.pad) / geo.cell)
    const row = Math.round((y - geo.pad) / geo.cell)
    if (col < 0 || col >= size || row < 0 || row >= size) return null
    const targetX = geo.pad + col * geo.cell
    const targetY = geo.pad + row * geo.cell
    const distance = Math.hypot(x - targetX, y - targetY)
    if (distance > geo.cell * 0.72) return null
    return row * size + col
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (readOnly || (disabled && !scoring)) return
    const next = pointFromEvent(event)
    if (next !== hoverRef.current) {
      hoverRef.current = next
      setHover(next)
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (readOnly || (disabled && !scoring)) return
    event.preventDefault()
    const point = pointFromEvent(event)
    const canvas = canvasRef.current
    canvas?.focus({ preventScroll: true })
    if (point === null) return

    if (scoring) {
      if (board[point] !== 0 && onToggleDead) onToggleDead(point)
      return
    }

    if (board[point] !== 0) {
      setAnnouncement(
        `${pointLabel(size, point)} đã có quân. Hãy chọn giao điểm khác.`,
      )
      return
    }

    onPlay?.(point)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    if (readOnly || (disabled && !scoring)) return
    const col = cursor % size
    const row = Math.floor(cursor / size)

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      let nextCol = col
      let nextRow = row
      if (event.key === 'ArrowLeft') nextCol = Math.max(0, col - 1)
      if (event.key === 'ArrowRight') nextCol = Math.min(size - 1, col + 1)
      if (event.key === 'ArrowUp') nextRow = Math.max(0, row - 1)
      if (event.key === 'ArrowDown') nextRow = Math.min(size - 1, row + 1)
      const next = nextRow * size + nextCol
      setCursor(next)
      const value = board[next]
      setAnnouncement(
        `${pointLabel(size, next)}, ${
          value === BLACK ? 'quân đen' : value === WHITE ? 'quân trắng' : 'trống'
        }.`,
      )
      return
    }

    if (event.key === 'Home') {
      event.preventDefault()
      setCursor(0)
      setAnnouncement(pointLabel(size, 0))
      return
    }

    if (event.key === 'End') {
      event.preventDefault()
      const last = size * size - 1
      setCursor(last)
      setAnnouncement(pointLabel(size, last))
      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (scoring) {
        if (board[cursor] !== 0 && onToggleDead) onToggleDead(cursor)
        return
      }
      if (board[cursor] !== 0) {
        setAnnouncement(`${pointLabel(size, cursor)} đã có quân.`)
        return
      }
      onPlay?.(cursor)
    }
  }

  const label =
    ariaLabel ??
    (readOnly
      ? `Sơ đồ bàn cờ vây ${size} nhân ${size}`
      : `Bàn cờ vây ${size} nhân ${size}. Lượt ${
          toPlay === BLACK ? 'Đen' : 'Trắng'
        }.`)

  return (
    <div className={`board ${readOnly ? 'board-static' : ''}`}>
      <canvas
        ref={canvasRef}
        className="board-canvas"
        role={readOnly ? 'img' : 'application'}
        aria-label={label}
        aria-describedby={readOnly ? undefined : instructionsId}
        tabIndex={readOnly ? -1 : 0}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerLeave={() => {
          if (hoverRef.current !== null) {
            hoverRef.current = null
            setHover(null)
          }
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {!readOnly && (
        <p id={instructionsId} className="sr-only">
          Dùng phím mũi tên để di chuyển con trỏ trên bàn cờ, Enter hoặc Space
          để đặt quân. Trong chế độ đếm điểm, chọn một quân để đánh dấu nhóm
          quân đã chết.
        </p>
      )}
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>
    </div>
  )
})

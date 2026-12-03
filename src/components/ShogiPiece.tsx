import { memo } from 'react'
import {
  pieceSymbol,
  type ShogiBaseType,
  type ShogiColor,
  type ShogiPiece as ShogiPieceData,
} from '../lib/shogi'

const PIECE_SCALE: Record<ShogiBaseType, number> = {
  k: 1,
  r: 0.97,
  b: 0.97,
  g: 0.93,
  s: 0.93,
  n: 0.92,
  l: 0.91,
  p: 0.87,
}

export const ShogiPiece = memo(function ShogiPiece({
  piece,
  rotated = false,
  compact = false,
}: {
  piece: ShogiPieceData | { color: ShogiColor; type: ShogiBaseType; promoted?: boolean }
  rotated?: boolean
  compact?: boolean
}) {
  const promoted = Boolean(piece.promoted)
  const symbol = pieceSymbol({
    color: piece.color,
    type: piece.type,
    promoted,
  })
  const scale = compact ? 1 : PIECE_SCALE[piece.type]

  return (
    <span
      className={`shogi-piece is-${piece.color} ${
        promoted ? 'is-promoted' : ''
      } ${rotated ? 'is-rotated' : ''} ${compact ? 'is-compact' : ''}`}
      style={scale < 1 ? { transform: rotated ? `rotate(180deg) scale(${scale})` : `scale(${scale})` } : undefined}
      aria-hidden="true"
    >
      <svg className="shogi-piece-svg" viewBox="0 0 64 70" focusable="false">
        <path
          d="M11 65.5L53 65.5L56.5 68.5L7.5 68.5Z"
          className="sp-shadow"
        />
        <path
          d="M32 3.5L55 13.5L59.5 62.5L4.5 62.5L9 13.5Z"
          className="sp-bevel"
        />
        <path
          d="M4.5 62.5L9 66.5L55 66.5L59.5 62.5Z"
          className="sp-base"
        />
        <path
          d="M32 6.8L51.8 15.6L55.6 59.5L8.4 59.5L12.2 15.6Z"
          className="sp-face"
        />
        <path
          d="M32 6.8L12.2 15.6L10.4 36L52.6 24.4L51.8 15.6Z"
          className="sp-sheen"
        />
        {promoted && (
          <path
            d="M32 10.6L48.4 17.8L51.6 56.2L12.4 56.2L15.6 17.8Z"
            className="sp-promo-ring"
          />
        )}
        <text
          x="32"
          y="46.5"
          textAnchor="middle"
          className="sp-char"
        >
          {symbol}
        </text>
      </svg>
    </span>
  )
})

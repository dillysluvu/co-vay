import { memo, type ReactNode } from 'react'
import type { Color, PieceSymbol } from 'chess.js'

const PIECE_ART: Record<PieceSymbol, ReactNode> = {
  p: (
    <>
      <ellipse cx="32" cy="58.5" rx="15.5" ry="2.6" className="cp-shadow" />
      <g className="cp-body">
        <circle cx="32" cy="17.5" r="7.4" />
        <path d="M24 25.5c2.2-1.4 13.8-1.4 16 0 1 1.6.4 3.4-1.8 4.2H25.8c-2.2-.8-2.8-2.6-1.8-4.2z" />
        <path d="M26.8 29.7h10.4c.4 6.6 2.3 11.4 5.3 15.3H21.5c3-3.9 4.9-8.7 5.3-15.3z" />
        <path d="M18.5 45h27c1.6 1.5 1.8 3.6 0 4.6h-27c-1.8-1-1.6-3.1 0-4.6z" />
        <path d="M15.5 49.6h33l2 6.4H13.5z" />
      </g>
      <g className="cp-shine">
        <path d="M28.5 13.2a4.6 4.6 0 0 0-1.6 5.6" />
        <path d="M29.4 32.5c-.4 4.2-1.2 7.5-2.6 10.3" />
      </g>
      <g className="cp-detail">
        <path d="M23.5 47.4h17" />
        <path d="M17.5 53h29" />
      </g>
    </>
  ),
  n: (
    <>
      <ellipse cx="32" cy="58.5" rx="18" ry="2.8" className="cp-shadow" />
      <g className="cp-body">
        <path d="M20.5 47.5c.8-7.4 4.2-12.5 8.2-16.2-2.7.5-5.6 1.6-8.4 3.6-2.4 1.7-5.6 1.2-6.8-1-1-1.8-.6-4.2 1.1-5.8l7.5-7.6c.4-2.8 1.2-5.6 2.8-8.2l3.8 3.5c2.2-1.4 4.9-2.2 7.8-2.2 7.8 0 13.5 6 14 14.8.4 6.7-1.6 13-3.6 19.1z" />
        <path d="M16.5 47.5h31c1.6 1.4 1.6 3.2 0 4.2h-31c-1.6-1-1.6-2.8 0-4.2z" />
        <path d="M14 51.7h36l1.8 5H12.2z" />
      </g>
      <g className="cp-shine">
        <path d="M37.5 18.2c5.4 1.5 8.4 6.5 8.2 13.6-.1 4.2-1 8.4-2.1 12.2" />
        <path d="M21 26.8l4.5-4.3" />
      </g>
      <circle cx="26.5" cy="23.5" r="1.6" className="cp-eye" />
      <circle cx="17.8" cy="30.6" r="1.15" className="cp-eye" />
      <g className="cp-detail">
        <path d="M36 17.5c4.6 2.2 6.8 6.8 6.4 13.2-.2 3.8-1.2 8.2-2.4 12.5" />
        <path d="M40.5 22.8l3.5-1.2M42.4 28.4l3.5-.6M42.2 34.4l3.3.2M40.8 40l3 .7" />
        <path d="M18.5 54h27" />
      </g>
    </>
  ),
  b: (
    <>
      <ellipse cx="32" cy="58.5" rx="17.5" ry="2.8" className="cp-shadow" />
      <g className="cp-body">
        <circle cx="32" cy="9.2" r="3" />
        <path d="M32 12.6c6.6 5.4 10.6 11.4 10.6 17.4 0 5-3.2 8.2-7 9.4h-7.2c-3.8-1.2-7-4.4-7-9.4 0-6 4-12 10.6-17.4z" />
        <path d="M23.5 39.4h17c1.4 1.2 1.4 3 0 4h-17c-1.4-1-1.4-2.8 0-4z" />
        <path d="M25.5 43.4h13l2.2 4.6H23.3z" />
        <path d="M17.5 48h29c1.5 1.3 1.5 3 0 4h-29c-1.5-1-1.5-2.7 0-4z" />
        <path d="M14 52h36l1.8 4.8H12.2z" />
      </g>
      <g className="cp-shine">
        <path d="M29.4 17.6c-3.2 3.4-4.8 7.4-4.8 11.4 0 2.6 1 4.8 2.6 6.2" />
      </g>
      <g className="cp-detail">
        <path d="M32 21.5v10.2M27.5 26.6h9" />
        <path d="M38.8 18.6l-6.2 6.8" />
        <path d="M26 41.4h12" />
        <path d="M17.5 54.4h29" />
      </g>
    </>
  ),
  r: (
    <>
      <ellipse cx="32" cy="58.5" rx="18" ry="2.8" className="cp-shadow" />
      <g className="cp-body">
        <path d="M16 11h7.5v5.2h5.2V11h6.6v5.2h5.2V11H48v11.6l-3.8 3.2H19.8L16 22.6z" />
        <path d="M21 25.8h22l1.8 19.2H19.2z" />
        <path d="M16.5 45h31c1.6 1.4 1.6 3.2 0 4.4h-31c-1.6-1.2-1.6-3 0-4.4z" />
        <path d="M13.5 49.4h37l2 7.2H11.5z" />
      </g>
      <g className="cp-shine">
        <path d="M24.2 28.5l-.9 13.8" />
        <path d="M19.2 14v6.5" />
      </g>
      <g className="cp-detail">
        <path d="M19.8 22.6h24.4" />
        <path d="M21.8 32.2h20.4M21 38.6h22" />
        <path d="M17 53h30" />
      </g>
    </>
  ),
  q: (
    <>
      <ellipse cx="32" cy="58.5" rx="19" ry="2.8" className="cp-shadow" />
      <g className="cp-body">
        <circle cx="12.5" cy="18.2" r="2.6" />
        <circle cx="22" cy="12.6" r="2.6" />
        <circle cx="32" cy="10.2" r="2.8" />
        <circle cx="42" cy="12.6" r="2.6" />
        <circle cx="51.5" cy="18.2" r="2.6" />
        <path d="M13.8 20.6l7 17.4h22.4l7-17.4-8.4 8.6-2.4-13.8-7.4 11.8-7.4-11.8-2.4 13.8z" />
        <path d="M20 38h24c1.5 1.4 1.5 3.2 0 4.4H20c-1.5-1.2-1.5-3 0-4.4z" />
        <path d="M22.2 42.4h19.6l2.4 5.2H19.8z" />
        <path d="M16.5 47.6h31c1.6 1.3 1.6 3 0 4h-31c-1.6-1-1.6-2.7 0-4z" />
        <path d="M13.5 51.6h37l1.8 5.2H11.7z" />
      </g>
      <g className="cp-shine">
        <path d="M22.2 21.5l1.6 13" />
        <path d="M30.8 18l-.6 16.5" />
      </g>
      <g className="cp-detail">
        <path d="M22.4 40.2h19.2" />
        <path d="M21.4 45.2h21.2" />
        <path d="M16.8 54.2h30.4" />
      </g>
    </>
  ),
  k: (
    <>
      <ellipse cx="32" cy="58.5" rx="19" ry="2.8" className="cp-shadow" />
      <g className="cp-body">
        <path d="M29.8 5.5h4.4v4.6h4.6v4.2h-4.6v4.5h-4.4v-4.5h-4.6v-4.2h4.6z" />
        <path d="M32 22c-3.8-4.2-11.6-4.2-15.4.6-3.2 4-2.4 10.6 1.8 15.8h27.2c4.2-5.2 5-11.8 1.8-15.8-3.8-4.8-11.6-4.8-15.4-.6z" />
        <path d="M19.5 38.4h25c1.5 1.4 1.5 3.2 0 4.4h-25c-1.5-1.2-1.5-3 0-4.4z" />
        <path d="M21.8 42.8h20.4l2.4 4.8H19.4z" />
        <path d="M16.5 47.6h31c1.6 1.3 1.6 3 0 4h-31c-1.6-1-1.6-2.7 0-4z" />
        <path d="M13.5 51.6h37l1.8 5.2H11.7z" />
      </g>
      <g className="cp-shine">
        <path d="M20.2 24.4c-2.2 2.4-2.2 6.8-.2 10.8" />
        <path d="M32 24v12" />
      </g>
      <g className="cp-detail">
        <path d="M32 22v16.4" />
        <path d="M21.8 40.6h20.4" />
        <path d="M21 45.2h22" />
        <path d="M16.8 54.2h30.4" />
      </g>
    </>
  ),
}

export const ChessPiece = memo(function ChessPiece({
  type,
  color,
}: {
  type: PieceSymbol
  color: Color
}) {
  return (
    <span className={`chess-piece is-${color}`} aria-hidden="true">
      <svg className="chess-piece-svg" viewBox="0 0 64 64" focusable="false">
        {PIECE_ART[type]}
      </svg>
    </span>
  )
})

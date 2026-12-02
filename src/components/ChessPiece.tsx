import type { ReactNode } from 'react'
import type { Color, PieceSymbol } from 'chess.js'

const BODY: Record<PieceSymbol, ReactNode> = {
  p: (
    <>
      <circle cx="32" cy="16" r="7.5" />
      <path d="M25 24h14l-1.4 5H26.4z" />
      <path d="M27 29h10c0 5-1.5 8-1 11h-8c.5-3-1-6-1-11z" />
      <path d="M20 42h24v4H20z" />
      <path d="M14 52h36l-2 6H16z" />
    </>
  ),
  n: (
    <>
      <path d="M25 50c0-7 2-12 6-16-3-3-5-7-3-12l4-6 4 5c7-1 13 4 14 11 1 6-3 11-8 13l-1 5z" />
      <circle cx="36" cy="27" r="1.8" className="cp-eye" />
      <path d="M31 17c4 1 8 5 9 10" className="cp-detail" />
      <path d="M24 50h15v4H24z" />
      <path d="M14 55h36l-2 5H16z" />
    </>
  ),
  b: (
    <>
      <path d="M32 7c6 7 9 13 9 18 0 4-4 7-9 7s-9-3-9-7c0-5 3-11 9-18z" />
      <path d="M32 15v10" className="cp-detail" />
      <circle cx="32" cy="7" r="2.2" />
      <path d="M25 33h14l-1.2 4H26.2z" />
      <path d="M28 37h8l-1 7h-6z" />
      <path d="M20 44h24v4H20z" />
      <path d="M14 53h36l-2 6H16z" />
    </>
  ),
  r: (
    <>
      <path d="M16 10h6v5h6v-5h8v5h6v-5h6v13H16z" />
      <path d="M21 23h22l-2 5H23z" />
      <path d="M23 28h18l-2 13H25z" />
      <path d="M18 41h28v4H18z" />
      <path d="M13 50h38l-2 7H15z" />
      <path d="M24 33h16M25 37h14" className="cp-detail" />
    </>
  ),
  q: (
    <>
      <circle cx="16" cy="17" r="2.5" />
      <circle cx="24" cy="23" r="2.5" />
      <circle cx="32" cy="11" r="2.5" />
      <circle cx="40" cy="23" r="2.5" />
      <circle cx="48" cy="17" r="2.5" />
      <path d="M16 20l4 14h24l4-14-8 6-6-10-6 10z" />
      <path d="M22 34h20l-1.5 5h-17z" />
      <path d="M25 39h14l-1.5 7h-11z" />
      <path d="M19 46h26v4H19z" />
      <path d="M13 55h38l-2 5H15z" />
    </>
  ),
  k: (
    <>
      <path d="M29 5h6v6h6v6h-6v6h-6v-6h-6V11h6z" />
      <path d="M20 24h24l-2 8H22z" />
      <path d="M24 32h16l-2 12H26z" />
      <path d="M19 44h26v4H19z" />
      <path d="M13 53h38l-2 6H15z" />
      <path d="M26 37h12" className="cp-detail" />
    </>
  ),
}

export function ChessPiece({
  type,
  color,
}: {
  type: PieceSymbol
  color: Color
}) {
  return (
    <span className={`chess-piece is-${color}`} aria-hidden="true">
      <svg
        className="chess-piece-svg"
        viewBox="0 0 64 64"
        focusable="false"
      >
        <g className="cp-body">{BODY[type]}</g>
      </svg>
    </span>
  )
}

import type { GameId } from '../lib/catalog'

export function GameThumb({
  kind,
  className = 'game-thumb-svg',
}: {
  kind: GameId
  className?: string
}) {
  if (kind === 'go') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#d9a868" />
        <g stroke="#5a4128" strokeOpacity=".45" strokeWidth="1.2">
          {[20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <path d={`M${v} 12V108`} />
              <path d={`M12 ${v}H108`} />
            </g>
          ))}
        </g>
        <circle cx="51" cy="49" r="14" fill="#080808" />
        <circle cx="46" cy="44" r="4" fill="#fff" fillOpacity=".18" />
        <circle cx="71" cy="71" r="13" fill="#faf5e9" stroke="#b7a98f" />
      </svg>
    )
  }
  if (kind === 'caro') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#f0e4cd" />
        <g stroke="#c9b18d" strokeWidth="1">
          {[15, 30, 45, 60, 75, 90, 105].map((v) => (
            <g key={v}>
              <path d={`M${v} 8V112`} />
              <path d={`M8 ${v}H112`} />
            </g>
          ))}
        </g>
        {[
          [30, 45],
          [45, 45],
          [60, 45],
          [75, 45],
        ].map(([x, y]) => (
          <circle key={`b${x}`} cx={x} cy={y} r="7" fill="#111" />
        ))}
        {[
          [45, 60],
          [60, 60],
          [75, 60],
        ].map(([x, y]) => (
          <circle
            key={`w${x}`}
            cx={x}
            cy={y}
            r="7"
            fill="#fffdf8"
            stroke="#a9977c"
          />
        ))}
        <circle cx="90" cy="60" r="7" fill="#111" />
        <rect
          x="72"
          y="42"
          width="6"
          height="6"
          rx="1"
          fill="none"
          stroke="#c2410c"
          strokeWidth="2"
        />
      </svg>
    )
  }
  if (kind === 'chess') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#eedbb8" />
        {Array.from({ length: 16 }, (_, i) => {
          const x = (i % 4) * 30
          const y = Math.floor(i / 4) * 30
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="30"
              height="30"
              fill={(i + Math.floor(i / 4)) % 2 === 0 ? '#eedbb8' : '#b58863'}
            />
          )
        })}
        <g transform="translate(26 24) scale(1.12)">
          <ellipse cx="32" cy="58.5" rx="18" ry="2.8" fill="rgba(26,18,8,0.28)" />
          <g fill="#26211c" stroke="#0b0907" strokeWidth="2.1" strokeLinejoin="round">
            <path d="M20.5 47.5c.8-7.4 4.2-12.5 8.2-16.2-2.7.5-5.6 1.6-8.4 3.6-2.4 1.7-5.6 1.2-6.8-1-1-1.8-.6-4.2 1.1-5.8l7.5-7.6c.4-2.8 1.2-5.6 2.8-8.2l3.8 3.5c2.2-1.4 4.9-2.2 7.8-2.2 7.8 0 13.5 6 14 14.8.4 6.7-1.6 13-3.6 19.1z" />
            <path d="M16.5 47.5h31c1.6 1.4 1.6 3.2 0 4.2h-31c-1.6-1-1.6-2.8 0-4.2z" />
            <path d="M14 51.7h36l1.8 5H12.2z" />
          </g>
          <circle cx="26.5" cy="23.5" r="1.7" fill="#c7b59a" />
          <path d="M36 17.5c4.6 2.2 6.8 6.8 6.4 13.2" fill="none" stroke="#c7b59a" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </svg>
    )
  }
  if (kind === 'xiangqi') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <rect width="120" height="120" rx="18" fill="#e8c48f" />
        <g stroke="#6b4a2a" strokeOpacity=".55" strokeWidth="1.2">
          {[20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <path d={`M${v} 14V106`} />
              <path d={`M14 ${v}H106`} />
            </g>
          ))}
          <path d="M40 20l40 40M80 20L40 60M40 60l40 40M80 60L40 100" />
        </g>
        <circle
          cx="40"
          cy="40"
          r="15"
          fill="#f7e7c8"
          stroke="#9c2b1b"
          strokeWidth="2"
        />
        <text
          x="40"
          y="47"
          textAnchor="middle"
          fontSize="18"
          fill="#9c2b1b"
          fontFamily="serif"
          fontWeight="700"
        >
          帥
        </text>
        <circle
          cx="80"
          cy="80"
          r="15"
          fill="#f7e7c8"
          stroke="#1f2937"
          strokeWidth="2"
        />
        <text
          x="80"
          y="87"
          textAnchor="middle"
          fontSize="18"
          fill="#1f2937"
          fontFamily="serif"
          fontWeight="700"
        >
          將
        </text>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect width="120" height="120" rx="18" fill="#e5c38b" />
      <g stroke="#9b7340" strokeOpacity=".55" strokeWidth="1">
        {[15, 30, 45, 60, 75, 90, 105].map((v) => (
          <g key={v}>
            <path d={`M${v} 8V112`} />
            <path d={`M8 ${v}H112`} />
          </g>
        ))}
      </g>
      <g transform="translate(14 14) scale(0.72)">
        <path d="M32 3.5L55 13.5L59.5 62.5L4.5 62.5L9 13.5Z" fill="#a87639" stroke="#6f481c" strokeWidth="1.6" />
        <path d="M32 7L51.8 15.8L55.6 59.5L8.4 59.5L12.2 15.8Z" fill="#f7e4bc" />
        <text x="32" y="46" textAnchor="middle" fontSize="29" fill="#1e1308" fontFamily="serif" fontWeight="700">
          王
        </text>
      </g>
      <g transform="translate(60 56) scale(0.72)">
        <path d="M32 3.5L55 13.5L59.5 62.5L4.5 62.5L9 13.5Z" fill="#9c6c32" stroke="#684118" strokeWidth="1.6" />
        <path d="M32 7L51.8 15.8L55.6 59.5L8.4 59.5L12.2 15.8Z" fill="#f3dbb0" />
        <text x="32" y="46" textAnchor="middle" fontSize="29" fill="#b91c1c" fontFamily="serif" fontWeight="700">
          龍
        </text>
      </g>
    </svg>
  )
}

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
        <rect width="120" height="120" rx="18" fill="#f0d9b5" />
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
              fill={(i + Math.floor(i / 4)) % 2 === 0 ? '#f0d9b5' : '#b58863'}
            />
          )
        })}
        <text
          x="60"
          y="86"
          textAnchor="middle"
          fontSize="62"
          fill="#141414"
          fontFamily="serif"
        >
          ♞
        </text>
        <text
          x="88"
          y="112"
          textAnchor="middle"
          fontSize="30"
          fill="#faf6ec"
          stroke="#7a6852"
          strokeWidth=".6"
          fontFamily="serif"
        >
          ♔
        </text>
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
      <rect width="120" height="120" rx="18" fill="#e9d3a8" />
      <g stroke="#b08a53" strokeWidth="1">
        {[15, 30, 45, 60, 75, 90, 105].map((v) => (
          <g key={v}>
            <path d={`M${v} 8V112`} />
            <path d={`M8 ${v}H112`} />
          </g>
        ))}
      </g>
      <path d="M28 24h34l6 8-6 24H28l-6-24z" fill="#c99551" stroke="#7a5426" />
      <text
        x="45"
        y="43"
        textAnchor="middle"
        fontSize="20"
        fill="#2b1c0c"
        fontFamily="serif"
        fontWeight="700"
      >
        王
      </text>
      <path
        d="M62 64h34l6 8-6 24H62l-6-24z"
        fill="#b47a35"
        stroke="#6b4720"
        transform="rotate(180 79 80)"
      />
      <text
        x="79"
        y="83"
        textAnchor="middle"
        fontSize="20"
        fill="#fdf4e3"
        fontFamily="serif"
        fontWeight="700"
      >
        玉
      </text>
    </svg>
  )
}

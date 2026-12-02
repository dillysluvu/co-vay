export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="kd-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d4d3c" />
          <stop offset="1" stopColor="#071913" />
        </linearGradient>
        <linearGradient id="kd-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8e5bb" />
          <stop offset=".55" stopColor="#d9ad66" />
          <stop offset="1" stopColor="#a9793a" />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="16" fill="url(#kd-bg)" />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="13.5"
        fill="none"
        stroke="url(#kd-gold)"
        strokeOpacity=".8"
        strokeWidth="1.3"
      />

      <g stroke="#e9c88c" strokeOpacity=".12" strokeWidth="1">
        <path d="M21.3 0v64M42.6 0v64M0 21.3h64M0 42.6h64" />
      </g>

      <path
        d="M33 6.5a25.5 25.5 0 1 1-20.8 43.6"
        fill="none"
        stroke="url(#kd-gold)"
        strokeOpacity=".5"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="120 28"
        transform="rotate(-14 32 32)"
      />

      <text
        x="32"
        y="45.5"
        textAnchor="middle"
        fontFamily="'Lora Variable', Lora, Georgia, serif"
        fontSize="35"
        fontWeight="600"
        fill="url(#kd-gold)"
      >
        棋
      </text>
    </svg>
  )
}

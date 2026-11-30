export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="11" fill="#d9a868" />
      <rect
        x="7"
        y="7"
        width="34"
        height="34"
        rx="2"
        fill="none"
        stroke="#4a3420"
        strokeOpacity=".55"
      />
      <g stroke="#4a3420" strokeOpacity=".55" strokeWidth="1.1">
        <path d="M15 7v34M23 7v34M31 7v34M39 7v34M7 15h34M7 23h34M7 31h34M7 39h34" />
      </g>
      <circle cx="23" cy="23" r="6" fill="#0b0b0b" />
      <circle cx="23" cy="23" r="5.2" fill="url(#logo-black)" />
      <circle
        cx="31"
        cy="31"
        r="6"
        fill="#fbf7ec"
        stroke="#b7a98f"
        strokeWidth=".7"
      />
      <defs>
        <radialGradient id="logo-black" cx=".34" cy=".3" r=".85">
          <stop offset="0" stopColor="#5a5a5a" />
          <stop offset="1" stopColor="#050505" />
        </radialGradient>
      </defs>
    </svg>
  )
}

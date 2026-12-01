export function WorkshopIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 440 330" fill="none" className="w-full text-primary">
      <rect x="42" y="20" width="356" height="290" rx="24" className="fill-background" />
      <rect x="158" y="48" width="124" height="10" rx="5" className="fill-border" />
      <rect x="117" y="83" width="206" height="9" rx="4.5" className="fill-border" />
      {[130, 202].flatMap((y) =>
        [96, 176, 256].map((x) => (
          <g key={`${x}:${y}`} transform={`translate(${x} ${y})`}>
            <rect
              x="9"
              width="38"
              height="34"
              rx="10"
              fill="currentColor"
              opacity={x === 176 && y === 130 ? 1 : 0.18}
            />
            <path
              d="M4 28v17h48V28M13 45v10m30-10v10"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={x === 176 && y === 130 ? 1 : 0.35}
            />
          </g>
        )),
      )}
      <circle cx="352" cy="263" r="29" fill="currentColor" />
      <path
        d="m340 263 8 8 16-17"
        className="stroke-primary-foreground"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

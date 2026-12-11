/**
 * Small ink line drawings, one per project. Every stroke uses
 * pathLength="1" so it draws itself when its InView wrapper is reached.
 * `--d` staggers strokes.
 */

const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function d(n: number) {
  return { ["--d" as string]: n } as React.CSSProperties;
}

export function Motif({ id, className }: { id: string; className?: string }) {
  switch (id) {
    case "proctoring":
      return (
        <svg viewBox="0 0 320 160" className={className} aria-hidden>
          {/* many student laptops → one server that only passes video along */}
          {Array.from({ length: 12 }, (_, n) => {
            const x = 30 + (n % 3) * 26;
            const y = 34 + Math.floor(n / 3) * 26;
            return <rect key={n} x={x - 9} y={y - 7} width="18" height="13" rx="2.5" {...S} pathLength={1} style={d(n * 0.3)} />;
          })}
          <path d="M112 80 H186" {...S} pathLength={1} style={d(4)} />
          <path d="M176 72 l10 8 -10 8" {...S} pathLength={1} style={d(5)} />
          <rect x="196" y="46" width="64" height="68" rx="8" {...S} pathLength={1} style={d(5)} />
          <path d="M206 80 H250" {...S} strokeDasharray="4 5" className="nodraw text-signal" />
          <path d="M260 80 H300" {...S} pathLength={1} style={d(7)} />
          <path d="M290 72 l10 8 -10 8" {...S} pathLength={1} style={d(8)} />
          <path d="M218 128 h20" {...S} pathLength={1} style={d(8)} />
        </svg>
      );
    case "ai":
      return (
        <svg viewBox="0 0 320 160" className={className} aria-hidden>
          <path d="M40 40 h120 a14 14 0 0 1 14 14 v36 a14 14 0 0 1 -14 14 h-80 l-22 18 v-18 h-18 a14 14 0 0 1 -14 -14 v-36 a14 14 0 0 1 14 -14z" {...S} pathLength={1} style={d(0)} />
          <path d="M60 62 h80 M60 80 h56" {...S} pathLength={1} style={d(3)} />
          <path d="M204 52 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z" {...S} pathLength={1} style={d(5)} className="text-signal" />
          <path d="M236 70 h44 a10 10 0 0 1 10 10 v28 a10 10 0 0 1 -10 10 h-44 a10 10 0 0 1 -10 -10 v-28 a10 10 0 0 1 10 -10z" {...S} pathLength={1} style={d(6)} />
          <path d="M246 94 l9 9 17 -18" {...S} pathLength={1} style={d(9)} />
        </svg>
      );
    case "messaging":
      return (
        <svg viewBox="0 0 320 160" className={className} aria-hidden>
          {/* a person in two rooms: their own, and the open chat */}
          <rect x="40" y="36" width="130" height="92" rx="14" {...S} pathLength={1} style={d(0)} />
          <rect x="140" y="52" width="140" height="76" rx="14" {...S} pathLength={1} style={d(2)} />
          <circle cx="155" cy="90" r="9" {...S} pathLength={1} style={d(4)} className="text-signal" />
          <path d="M60 58 h40 M60 72 h28" {...S} pathLength={1} style={d(5)} />
          <path d="M196 76 h60 a8 8 0 0 1 0 16 h-60 a8 8 0 0 1 0 -16z" {...S} pathLength={1} style={d(6)} />
          <path d="M210 104 h52" {...S} pathLength={1} style={d(7)} />
        </svg>
      );
    case "tracklane":
      return (
        <svg viewBox="0 0 320 160" className={className} aria-hidden>
          <path d="M28 96 C 80 60, 120 120, 170 86 S 260 60, 296 84" {...S} pathLength={1} style={d(0)} />
          {[
            [28, 96],
            [92, 86],
            [150, 96],
            [206, 78],
            [256, 72],
            [296, 84],
          ].map(([x, y], n) => (
            <circle
              key={n}
              cx={x}
              cy={y}
              r={n === 0 ? 8 : 6}
              {...S}
              fill={n === 0 ? "var(--signal)" : "var(--card)"}
              stroke={n === 0 ? "var(--signal)" : "currentColor"}
              pathLength={1}
              style={d(2 + n)}
            />
          ))}
          <path d="M20 128 h34 M84 128 h20" {...S} pathLength={1} style={d(8)} />
        </svg>
      );
    default:
      return null;
  }
}

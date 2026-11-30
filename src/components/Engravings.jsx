// Line engravings in the manner of a celestial atlas. All are drawn with
// currentColor so the surrounding text colour inks them.

const range = (n) => Array.from({ length: n }, (_, i) => i);

// A graduated ring with an inclined orbit: the device used for the warp
// control, the threshold and the loop.
export function Astrolabe({ className = "" }) {
  return (
    <svg
      viewBox="-100 -100 200 200"
      className={`engraving ${className}`}
      aria-hidden="true"
    >
      <circle r="98" />
      <circle r="90" />
      <circle r="62" />
      <circle r="34" strokeDasharray="1 4" />
      {range(72).map((i) => (
        <line
          key={i}
          y1="-90"
          y2={i % 6 === 0 ? -98 : -94}
          transform={`rotate(${i * 5})`}
        />
      ))}
      <line x1="-90" x2="90" />
      <line y1="-90" y2="90" />
      <ellipse rx="62" ry="23" transform="rotate(-23)" />
      <circle r="5" />
      <circle cx="62" r="3" fill="currentColor" />
      <circle cx="-24" cy="-24" r="2" fill="currentColor" />
    </svg>
  );
}

// Short names sit east and west, where there is least room.
const WINDS = [
  "Husserl",
  "Buddhism",
  "Kant",
  "Vedanta",
  "Gnostics",
  "Physics",
  "James",
  "Bostrom",
];

// Eight of the book's critics (Appendix A), all aimed at one centre.
export function CompassRose() {
  return (
    <svg viewBox="-170 -170 340 340" className="engraving" aria-hidden="true">
      <circle r="118" />
      <circle r="112" />
      <circle r="58" strokeDasharray="1 4" />
      {range(32).map((i) => (
        <line
          key={i}
          y1="-112"
          y2="-118"
          transform={`rotate(${i * 11.25})`}
        />
      ))}
      {WINDS.map((name, i) => {
        const length = i % 2 === 0 ? 106 : 70;
        const angle = (i * Math.PI) / 4;
        return (
          <g key={name}>
            <g transform={`rotate(${i * 45})`}>
              <path
                d={`M0 0 L8 ${-length * 0.26} L0 ${-length} Z`}
                fill="currentColor"
                fillOpacity="0.28"
              />
              <path d={`M0 0 L-8 ${-length * 0.26} L0 ${-length} Z`} />
            </g>
            <text
              x={Math.sin(angle) * 144}
              y={-Math.cos(angle) * 144}
              fontSize="13"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {name}
            </text>
          </g>
        );
      })}
      <circle r="10" fill="var(--color-ground)" />
      <circle r="3.5" className="mark" />
    </svg>
  );
}

// Two sealed worlds. Each holds one real soul and the echo of the other.
export function SealedWorlds() {
  return (
    <svg viewBox="0 0 400 220" className="engraving" aria-hidden="true">
      {[105, 295].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="110" r="92" />
          <circle cx={cx} cy="110" r="86" />
          <circle cx={cx} cy="110" r="40" strokeDasharray="1 4" />
        </g>
      ))}
      <path d="M295 110 Q222 30 152 80" strokeDasharray="3 4" />
      <path d="M105 110 Q178 190 248 140" strokeDasharray="3 4" />
      <circle cx="152" cy="80" r="9" strokeDasharray="2 2" />
      <circle cx="248" cy="140" r="9" strokeDasharray="2 2" />
      <circle cx="105" cy="110" r="4" className="mark" />
      <circle cx="295" cy="110" r="4" fill="var(--color-vellum)" stroke="none" />
      <text x="105" y="134" fontSize="12" textAnchor="middle">
        you
      </text>
      <text x="295" y="134" fontSize="12" textAnchor="middle">
        her
      </text>
      <text x="152" y="60" fontSize="10" textAnchor="middle">
        echo
      </text>
      <text x="248" y="166" fontSize="10" textAnchor="middle">
        echo
      </text>
    </svg>
  );
}

const ORBITS = [30, 46, 62, 78, 94, 110];

// Every sealed life on its own orbit around what they all came from.
export function ObserverRings() {
  return (
    <svg viewBox="-120 -120 240 240" className="engraving" aria-hidden="true">
      {range(12).map((i) => (
        <line
          key={i}
          y1="-16"
          y2="-110"
          strokeOpacity="0.25"
          transform={`rotate(${i * 30})`}
        />
      ))}
      {ORBITS.map((r, ring) => {
        const count = Math.round(r / 5);
        return (
          <g key={r}>
            <circle r={r} strokeOpacity="0.45" />
            {range(count).map((j) => {
              const angle = ((j / count) * 360 + ring * 37) * (Math.PI / 180);
              return (
                <circle
                  key={j}
                  cx={Math.cos(angle) * r}
                  cy={Math.sin(angle) * r}
                  r="1.4"
                  fill="currentColor"
                  stroke="none"
                />
              );
            })}
          </g>
        );
      })}
      <circle r="16" fill="var(--color-ground)" stroke="var(--color-rubric)" />
      <circle r="4" className="mark" />
    </svg>
  );
}

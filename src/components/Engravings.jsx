// A line engraving, drawn with currentColor so the surrounding colour inks it.

const range = (n) => Array.from({ length: n }, (_, i) => i);

// A graduated ring with an inclined orbit: the device that stretches the
// stars, where the strip comes round again.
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

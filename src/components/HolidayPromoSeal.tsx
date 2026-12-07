/**
 * Holiday promotion seal — a gold medallion with circular lettering, a
 * centered "15% OFF", and a sprig of holly. Pure SVG so it stays crisp at any
 * size; a PNG render lives at /promo/holiday-2026-seal.png for email.
 */
export default function HolidayPromoSeal({
  percent = 15,
  endsShort = "Jan 6",
  className,
}: {
  percent?: number;
  endsShort?: string;
  className?: string;
}) {
  const gold = "#D4AF6A";
  const goldDeep = "#A8823F";
  const ink = "#3E0A14";

  // Small dots around the outer ring
  const dots = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    // Rounded so server and browser render identical attribute strings.
    return { x: (200 + Math.cos(a) * 186).toFixed(2), y: (200 + Math.sin(a) * 186).toFixed(2) };
  });

  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label={`Holiday savings: ${percent}% off all custom framing through ${endsShort}`}
    >
      <defs>
        <radialGradient id="hps-face" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#8E1F33" />
          <stop offset="100%" stopColor="#4F0D19" />
        </radialGradient>
        <linearGradient id="hps-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F1D9A0" />
          <stop offset="50%" stopColor={gold} />
          <stop offset="100%" stopColor={goldDeep} />
        </linearGradient>
        <path id="hps-top" d="M 200 200 m -142 0 a 142 142 0 1 1 284 0" />
        <path id="hps-bottom" d="M 200 200 m -158 0 a 158 158 0 0 0 316 0" />
      </defs>

      {/* Outer ring */}
      <circle cx="200" cy="200" r="196" fill="url(#hps-gold)" />
      <circle cx="200" cy="200" r="190" fill={ink} />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="1.8" fill={gold} />
      ))}
      <circle cx="200" cy="200" r="178" fill="none" stroke="url(#hps-gold)" strokeWidth="2" />

      {/* Lettering band */}
      <text fill={gold} fontFamily="Georgia, 'Times New Roman', serif" fontSize="26" fontWeight="700" letterSpacing="7">
        <textPath href="#hps-top" startOffset="50%" textAnchor="middle">
          HOLIDAY SAVINGS
        </textPath>
      </text>
      <text fill={gold} fontFamily="Georgia, 'Times New Roman', serif" fontSize="16" fontWeight="700" letterSpacing="3.5">
        <textPath href="#hps-bottom" startOffset="50%" textAnchor="middle">
          {`CUSTOM FRAMING · THRU ${endsShort.toUpperCase()}`}
        </textPath>
      </text>

      {/* Stars separating the bands */}
      <g fill={gold}>
        <Star cx={52} cy={200} r={8} />
        <Star cx={348} cy={200} r={8} />
      </g>

      {/* Inner face */}
      <circle cx="200" cy="200" r="122" fill="url(#hps-face)" stroke="url(#hps-gold)" strokeWidth="3" />
      <circle cx="200" cy="200" r="114" fill="none" stroke={gold} strokeOpacity="0.35" strokeWidth="1" />

      {/* Holly sprig */}
      <g transform="translate(200 116) scale(1.3)">
        <path d="M0 0 C -14 -10 -34 -8 -42 2 C -34 2 -30 10 -36 16 C -22 12 -12 10 0 0 Z" fill="url(#hps-gold)" />
        <path d="M0 0 C 14 -10 34 -8 42 2 C 34 2 30 10 36 16 C 22 12 12 10 0 0 Z" fill="url(#hps-gold)" />
        <path d="M0 0 C -20 -6 -32 -2 -42 2" stroke={goldDeep} strokeWidth="1.2" fill="none" />
        <path d="M0 0 C 20 -6 32 -2 42 2" stroke={goldDeep} strokeWidth="1.2" fill="none" />
        <circle cx="-6" cy="2" r="6" fill="#C8243B" stroke="#F1D9A0" strokeWidth="1" />
        <circle cx="6" cy="2" r="6" fill="#D8304A" stroke="#F1D9A0" strokeWidth="1" />
        <circle cx="0" cy="-7" r="6" fill="#B01E35" stroke="#F1D9A0" strokeWidth="1" />
        <circle cx="-2" cy="-9" r="1.6" fill="#fff" fillOpacity="0.6" />
      </g>

      {/* Percent */}
      <text
        x="200"
        y="236"
        textAnchor="middle"
        fill="url(#hps-gold)"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="96"
        fontWeight="700"
      >
        {percent}%
      </text>
      <text
        x="200"
        y="274"
        textAnchor="middle"
        fill="#F5EBD6"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="30"
        fontWeight="700"
        letterSpacing="12"
      >
        OFF
      </text>
      <line x1="150" y1="292" x2="250" y2="292" stroke={gold} strokeOpacity="0.6" strokeWidth="1" />
    </svg>
  );
}

function Star({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.42;
    return `${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`;
  }).join(" ");
  return <polygon points={pts} />;
}

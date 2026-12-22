const INK = 'var(--contour)';

interface GiftBoxArtProps {
  to: string;
  from: string;
}

/** Paket in Teilen: Schleife, Band und Deckel werden per CSS einzeln bewegt */
export function GiftBoxArt({ to, from }: GiftBoxArtProps) {
  return (
    <svg className="unbox-art" viewBox="0 0 300 290" aria-hidden="true">
      <ellipse cx="150" cy="274" rx="118" ry="11" fill="var(--contour)" opacity="0.22" />
      <g className="unbox-body">
        <path d="M44 116h212v138a14 14 0 0 1-14 14H58a14 14 0 0 1-14-14Z" fill="var(--gift-paper)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <g fill="var(--gift-dot)">
          {[78, 110, 190, 222].flatMap((x, col) =>
            [150, 184, 218, 252].map((y, row) => (
              <circle key={`${x}-${y}`} cx={x + ((row + col) % 2) * 6} cy={y} r="4.5" />
            )),
          )}
        </g>
        <path d="M46 118h208v14H46Z" fill="var(--contour)" opacity="0.18" />
      </g>
      <g className="unbox-ribbon">
        <path d="M134 74h32v192h-32Z" fill="var(--gift-ribbon)" stroke={INK} strokeWidth="4" />
        <path d="M141 78v184" stroke="var(--gift-shine)" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g className="unbox-lid">
        <rect x="32" y="74" width="236" height="46" rx="11" fill="var(--gift-lid)" stroke={INK} strokeWidth="5" />
        <path d="M46 86h70" stroke="var(--gift-shine)" strokeWidth="5" strokeLinecap="round" />
        <path className="unbox-lid-ribbon" d="M134 76h32v42h-32Z" fill="var(--gift-ribbon)" stroke={INK} strokeWidth="4" />
      </g>
      <g className="unbox-bow" stroke={INK} strokeWidth="5" strokeLinejoin="round">
        <path d="M142 72l-34 34 18 0 6 14 22-44Z" fill="var(--gift-ribbon)" />
        <path d="M158 72l34 34-18 0-6 14-22-44Z" fill="var(--gift-ribbon)" />
        <path d="M148 60C120 14 70 18 72 48c2 26 48 30 76 18Z" fill="var(--gift-ribbon)" />
        <path d="M152 60c28-46 78-42 76-12-2 26-48 30-76 18Z" fill="var(--gift-ribbon)" />
        <path d="M92 44q20-12 42 12M208 44q-20-12-42 12" fill="none" stroke="var(--gift-shine)" strokeWidth="4" strokeLinecap="round" />
        <rect x="134" y="46" width="32" height="30" rx="10" fill="var(--gift-ribbon)" />
      </g>
      <g className="unbox-tag">
        <path d="M168 78q22 26 28 66" fill="none" stroke={INK} strokeWidth="2.5" />
        <g transform="rotate(7 200 178)">
          <path d="M160 156l16-14h76a7 7 0 0 1 7 7v58a7 7 0 0 1-7 7h-76l-16-14Z" fill="var(--room-paper)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <circle cx="173" cy="178" r="4.5" fill="var(--contour)" />
          <text x="218" y="173" textAnchor="middle" fontFamily="var(--f-display)" fontWeight="800" fontSize={to.length > 8 ? 13 : 18} fill="var(--room-paper-ink)">
            {to.length > 12 ? `${to.slice(0, 11)}…` : to}
          </text>
          {from && (
            <text x="218" y="194" textAnchor="middle" fontFamily="var(--f-body)" fontWeight="600" fontSize="12" fill="var(--room-paper-ink)">
              von {from.length > 10 ? `${from.slice(0, 9)}…` : from}
            </text>
          )}
        </g>
      </g>
    </svg>
  );
}

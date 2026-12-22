const INK = 'var(--contour)';

interface GiftBoxArtProps {
  to: string;
  from: string;
}

/**
 * Paket in Schichten, von innen nach außen: Truhe, Truhendeckel mit Schloss, Papier, Band mit
 * Siegeln, Schleife mit Anhänger. Jede Schicht wird per CSS einzeln entfernt.
 */
export function GiftBoxArt({ to, from }: GiftBoxArtProps) {
  return (
    <svg className="unbox-art" viewBox="0 0 300 290" aria-hidden="true">
      <ellipse cx="150" cy="274" rx="118" ry="11" fill="var(--contour)" opacity="0.22" />
      <g className="unbox-chest" stroke={INK} strokeLinejoin="round">
        <path className="unbox-light" d="M60 116L30 10h240l-30 106Z" fill="var(--room-lamp-on)" stroke="none" />
        <path d="M48 118h204v136a14 14 0 0 1-14 14H62a14 14 0 0 1-14-14Z" fill="var(--room-wood)" strokeWidth="5" />
        <path d="M50 158h200M50 196h200M50 234h200" fill="none" stroke="var(--room-wood-dark)" strokeWidth="3.5" />
        <path d="M72 138h34M178 146h44M88 176h58M196 214h38M66 216h40M150 252h52" fill="none" stroke="var(--room-wood-dark)" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M66 118h22v150H66ZM212 118h22v150h-22Z" fill="var(--room-steel)" strokeWidth="4" />
        {[132, 194, 252].flatMap((y) => [77, 223].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" fill="var(--contour)" stroke="none" />))}
        <path d="M50 120h200v10H50Z" fill="var(--room-shadow-strong)" stroke="none" />
      </g>
      <g className="unbox-lid" stroke={INK} strokeLinejoin="round">
        <path d="M40 120V104q0-26 26-26h168q26 0 26 26v16Z" fill="var(--room-wood-light)" strokeWidth="5" />
        <path d="M46 102h208" fill="none" stroke="var(--room-wood-dark)" strokeWidth="3" />
        <path d="M66 79h22v41H66ZM212 79h22v41h-22Z" fill="var(--room-steel)" strokeWidth="4" />
        <path d="M100 89h44" stroke="var(--gift-shine)" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M136 118v-12q0-14 14-14t14 14v12" fill="none" strokeWidth="12" />
        <path d="M136 118v-12q0-14 14-14t14 14v12" fill="none" stroke="var(--room-steel)" strokeWidth="5" />
        <rect x="122" y="114" width="56" height="48" rx="10" fill="var(--room-sun)" strokeWidth="4.5" />
        <path d="M150 131a6 6 0 0 1 3.5 10.8l2 9.2h-11l2-9.2A6 6 0 0 1 150 131Z" fill={INK} stroke="none" />
      </g>
      <g className="unbox-paper">
        <path d="M44 116h212v138a14 14 0 0 1-14 14H58a14 14 0 0 1-14-14Z" fill="var(--gift-paper)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <g fill="var(--gift-dot)">
          {[78, 110, 190, 222].flatMap((x, col) =>
            [150, 184, 218, 252].map((y, row) => (
              <circle key={`${x}-${y}`} cx={x + ((row + col) % 2) * 6} cy={y} r="4.5" />
            )),
          )}
        </g>
        <path d="M46 118h208v14H46Z" fill="var(--contour)" opacity="0.18" />
        <rect x="32" y="74" width="236" height="46" rx="11" fill="var(--gift-lid)" stroke={INK} strokeWidth="5" />
        <path d="M46 86h70" stroke="var(--gift-shine)" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className="unbox-ribbon" stroke={INK}>
        <path d="M134 118h32v149h-32Z" fill="var(--gift-ribbon)" strokeWidth="4" />
        <path d="M133 75h34v45h-34Z" fill="var(--gift-ribbon)" strokeWidth="4" />
        <path d="M141 80v180" stroke="var(--gift-shine)" strokeWidth="4" strokeLinecap="round" />
        {[162, 202, 242].map((y) => (
          <g key={y} strokeLinejoin="round">
            <path d={`M150 ${y - 18}q9-2 12 5 8 3 7 12 1 9-7 13-4 7-12 6-9 1-13-6-8-4-7-12 0-9 8-12 4-7 12-6Z`} fill="var(--gift-wax)" strokeWidth="3" />
            <path d={`M150 ${y + 8}c-11-7-10-14-5-15q4 0 5 4 1-4 5-4c5 1 6 8-5 15Z`} fill="var(--gift-wax-dark)" strokeWidth="1.8" />
          </g>
        ))}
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

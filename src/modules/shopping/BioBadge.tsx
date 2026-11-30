interface BioBadgeProps {
  /** Breite in Pixeln (Seitenverhältnis 38:26) */
  width?: number;
  /** Dezent dargestellt, wenn Bio im Umschalter noch nicht aktiv ist */
  muted?: boolean;
  className?: string;
}

/** Exakt berechneter 12-Sterne-Pfad des EU-Bio-Logos (Euro-Blatt) für ViewBox 0 0 38 26 */
const EURO_LEAF_STARS_PATH =
  'M7.60 17.75L8.06 18.97L9.36 19.03L8.34 19.84L8.69 21.10L7.60 20.38L6.51 21.10L6.86 19.84L5.84 19.03L7.14 18.97Z' +
  'M11.30 15.60L11.77 16.85L13.11 16.91L12.06 17.75L12.42 19.04L11.30 18.30L10.18 19.04L10.54 17.75L9.49 16.91L10.83 16.85Z' +
  'M11.00 11.35L11.48 12.64L12.85 12.70L11.78 13.55L12.15 14.88L11.00 14.12L9.85 14.88L10.22 13.55L9.15 12.70L10.52 12.64Z' +
  'M13.30 7.70L13.79 9.02L15.20 9.08L14.10 9.96L14.48 11.32L13.30 10.54L12.12 11.32L12.50 9.96L11.40 9.08L12.81 9.02Z' +
  'M17.10 5.60L17.59 6.92L19.00 6.98L17.90 7.86L18.28 9.22L17.10 8.44L15.92 9.22L16.30 7.86L15.20 6.98L16.61 6.92Z' +
  'M21.40 4.80L21.89 6.12L23.30 6.18L22.20 7.06L22.58 8.42L21.40 7.64L20.22 8.42L20.60 7.06L19.50 6.18L20.91 6.12Z' +
  'M25.80 4.95L26.28 6.24L27.65 6.30L26.58 7.15L26.95 8.48L25.80 7.72L24.65 8.48L25.02 7.15L23.95 6.30L25.32 6.24Z' +
  'M30.40 4.60L30.89 5.92L32.30 5.98L31.20 6.86L31.58 8.22L30.40 7.44L29.22 8.22L29.60 6.86L28.50 5.98L29.91 5.92Z' +
  'M28.30 9.20L28.79 10.52L30.20 10.58L29.10 11.46L29.48 12.82L28.30 12.04L27.12 12.82L27.50 11.46L26.40 10.58L27.81 10.52Z' +
  'M24.90 12.90L25.39 14.22L26.80 14.28L25.70 15.16L26.08 16.52L24.90 15.74L23.72 16.52L24.10 15.16L23.00 14.28L24.41 14.22Z' +
  'M20.50 15.40L20.99 16.72L22.40 16.78L21.30 17.66L21.68 19.02L20.50 18.24L19.32 19.02L19.70 17.66L18.60 16.78L20.01 16.72Z' +
  'M15.80 16.25L16.28 17.54L17.65 17.60L16.58 18.45L16.95 19.78L15.80 19.02L14.65 19.78L15.02 18.45L13.95 17.60L15.32 17.54Z';

/** EU-Bio-Logo (Euro-Blatt) im „Sky & Tactile“-Stil mit 12 weißen Sternen */
export function BioBadge({ width = 30, muted = false, className = '' }: BioBadgeProps) {
  const height = Math.round((width * 26) / 38);
  const classes = `bio-logo ${muted ? 'bio-logo-muted' : ''} ${className}`.trim();

  return (
    <svg
      className={classes}
      width={width}
      height={height}
      viewBox="0 0 38 26"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2.5" y="3.5" width="34.5" height="22" rx="6" fill="#141B26" />
      <rect x="2" y="2" width="34" height="22" rx="5.5" fill="#77A926" stroke="#141B26" strokeWidth="2" />
      <path d={EURO_LEAF_STARS_PATH} fill="#FFFFFF" />
    </svg>
  );
}

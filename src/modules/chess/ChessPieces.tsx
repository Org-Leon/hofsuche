import type { ChessColor, ChessPieceType } from './chessEngine';

interface ChessPieceIconProps {
  color: ChessColor;
  type: ChessPieceType;
  size?: number;
  className?: string;
}

/**
 * Staunton-inspirierte Vektor-Schachfiguren im „Sky & Tactile“-Stil (2px-Kontur + klares Highlight),
 * auf jedem hellen oder dunklen Brettfeld optimal erkennbar.
 */
export function ChessPieceIcon({ color, type, size = 38, className = '' }: ChessPieceIconProps) {
  const fill = color === 'w' ? '#FFFDF8' : '#263140';
  const stroke = '#141B26';
  const detail = color === 'w' ? '#141B26' : '#DCE7F4';
  const accent = color === 'w' ? '#E4ECF5' : '#3B4B60';

  return (
    <svg
      className={`chess-piece-svg ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Dezent verankerter Bodenschatten */}
      <ellipse cx="22" cy="38.5" rx="12.5" ry="2.6" fill="#141B26" fillOpacity="0.24" />

      {type === 'p' && (
        <>
          <circle cx="22" cy="14" r="5.5" fill={fill} stroke={stroke} strokeWidth="2.2" />
          <path
            d="M17.5 19.5H26.5L25 22.8H19L17.5 19.5Z"
            fill={accent}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M19.2 22.8H24.8L28.5 33.5H15.5L19.2 22.8Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect
            x="12"
            y="33.5"
            width="20"
            height="4"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </>
      )}

      {type === 'r' && (
        <>
          <path
            d="M12.5 10H16.5V13.5H19.8V10H24.2V13.5H27.5V10H31.5V17.5L28.5 20H15.5L12.5 17.5V10Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M15.8 20H28.2L29.5 33.5H14.5L15.8 20Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M16 20H28" stroke={detail} strokeWidth="1.6" strokeLinecap="round" />
          <rect
            x="11"
            y="33.5"
            width="22"
            height="4"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </>
      )}

      {type === 'n' && (
        <>
          <path
            d="M15 33.5C15.5 27.5 17.5 25 19.5 23C16.2 23.2 13.5 24 11.5 22.5C10.5 21.7 10.6 19.8 11.8 18.6L16.5 13.5L16 9.5L20.5 11.5C25.5 11.2 29.8 14.5 31 20.5C32 25.5 30.8 30 30 33.5H15Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="16.5" r="1.4" fill={detail} />
          <path
            d="M25.5 15.5C27.5 18 28.2 22 27.2 27.5"
            stroke={detail}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <rect
            x="11"
            y="33.5"
            width="22"
            height="4"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </>
      )}

      {type === 'b' && (
        <>
          <circle cx="22" cy="8.5" r="2.3" fill={fill} stroke={stroke} strokeWidth="2" />
          <path
            d="M22 11C17 13.8 14.8 18.2 16 23.5L18 26.5H26L28 23.5C29.2 18.2 27 13.8 22 11Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M22 15.5V22.5M19 19H25" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          <path
            d="M17.5 26.5H26.5L29 33.5H15L17.5 26.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect
            x="11"
            y="33.5"
            width="22"
            height="4"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </>
      )}

      {type === 'q' && (
        <>
          <circle cx="10.5" cy="13" r="2.1" fill={fill} stroke={stroke} strokeWidth="1.9" />
          <circle cx="16.2" cy="10" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.9" />
          <circle cx="22" cy="8.5" r="2.3" fill={fill} stroke={stroke} strokeWidth="1.9" />
          <circle cx="27.8" cy="10" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.9" />
          <circle cx="33.5" cy="13" r="2.1" fill={fill} stroke={stroke} strokeWidth="1.9" />
          <path
            d="M11 15L15 28.5H29L33 15L27.5 21.5L27 12.5L22 20.5L17 12.5L16.5 21.5L11 15Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M15.5 28.5H28.5L30 33.5H14L15.5 28.5Z" fill={accent} stroke={stroke} strokeWidth="2.1" />
          <rect
            x="11"
            y="33.5"
            width="22"
            height="4"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </>
      )}

      {type === 'k' && (
        <>
          <path d="M22 6V13.5M18.5 9.2H25.5" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M14.5 16.5C14.5 13.8 18.5 13.5 22 15.8C25.5 13.5 29.5 13.8 29.5 16.5C31.5 19.2 30.2 25.5 28 28.5H16C13.8 25.5 12.5 19.2 14.5 16.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M22 16.5V26.5" stroke={detail} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M15.5 28.5H28.5L30 33.5H14L15.5 28.5Z" fill={accent} stroke={stroke} strokeWidth="2.1" />
          <rect
            x="11"
            y="33.5"
            width="22"
            height="4"
            rx="2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </>
      )}
    </svg>
  );
}

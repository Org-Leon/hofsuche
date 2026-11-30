import type { BrightSkyIcon } from '../../core/weather';

interface WeatherIconProps {
  icon: BrightSkyIcon;
  size?: number;
  className?: string;
}

/** Wetter-Badges im „Sky & Tactile“-Stil (2px-Kontur + harter Versatzschatten, ViewBox 0 0 44 44) */
export function WeatherIcon({ icon, size = 36, className = '' }: WeatherIconProps) {
  const classes = `weather-icon ${className}`.trim();

  let bg = '#DDF0FF';
  if (icon === 'clear-night' || icon === 'partly-cloudy-night') bg = '#273D63';
  else if (icon === 'rain' || icon === 'sleet' || icon === 'hail') bg = '#CFE2F5';
  else if (icon === 'thunderstorm') bg = '#3A4B69';
  else if (icon === 'snow') bg = '#E8F4FF';
  else if (icon === 'fog' || icon === 'cloudy') bg = '#E6EEF5';

  return (
    <svg
      className={classes}
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="38" height="37" rx="11" fill="#141B26" />
      <rect x="2" y="2" width="38" height="37" rx="11" fill={bg} stroke="#141B26" strokeWidth="2.2" />

      {icon === 'clear-day' && (
        <>
          <circle cx="21" cy="20.5" r="7" fill="#FFD447" stroke="#141B26" strokeWidth="2" />
          <path
            d="M21 8.5V11M21 30V32.5M9 20.5H11.5M30.5 20.5H33M12.6 12.1L14.4 13.9M27.6 27.1L29.4 28.9M29.4 12.1L27.6 13.9M14.4 27.1L12.6 28.9"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {icon === 'clear-night' && (
        <>
          <path
            d="M26.5 26.8A9 9 0 0 1 16.2 12.4A8.5 8.5 0 1 0 28.8 25.4A8.9 8.9 0 0 1 26.5 26.8Z"
            fill="#FFE066"
            stroke="#141B26"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="12" r="1.5" fill="#FFF7D1" />
          <circle cx="32" cy="17" r="1.1" fill="#FFF7D1" />
        </>
      )}

      {icon === 'partly-cloudy-day' && (
        <>
          <circle cx="16.5" cy="15.5" r="5.5" fill="#FFD447" stroke="#141B26" strokeWidth="1.9" />
          <path
            d="M16.5 7.5V9M9 15.5H10.5M11.2 10.2L12.3 11.3M21.8 10.2L20.7 11.3"
            stroke="#141B26"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M15.5 29H29A4.5 4.5 0 0 0 29.4 20.1A6 6 0 0 0 18 19A4.8 4.8 0 0 0 15.5 29Z"
            fill="#FFFFFF"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}

      {icon === 'partly-cloudy-night' && (
        <>
          <path
            d="M21 18.8A5.5 5.5 0 0 1 14.8 10.2A5.2 5.2 0 1 0 22.3 17.8Z"
            fill="#FFE066"
            stroke="#141B26"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 29.5H29A4.5 4.5 0 0 0 29.4 20.6A6 6 0 0 0 18 19.5A4.8 4.8 0 0 0 15.5 29.5Z"
            fill="#F4F8FF"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      )}

      {icon === 'cloudy' && (
        <>
          <path
            d="M12.5 27.5H29.5A5 5 0 0 0 30 17.6A6.8 6.8 0 0 0 17 16.4A5.4 5.4 0 0 0 12.5 27.5Z"
            fill="#FFFFFF"
            stroke="#141B26"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </>
      )}

      {icon === 'fog' && (
        <>
          <path
            d="M12.5 21.5H29.5A4.2 4.2 0 0 0 29.8 13.2A5.8 5.8 0 0 0 18.6 12.2A4.6 4.6 0 0 0 12.5 21.5Z"
            fill="#FFFFFF"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M10 26H32M13 30.5H29"
            stroke="#5D738C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {icon === 'wind' && (
        <>
          <path
            d="M9 17H25.5A3.2 3.2 0 1 0 23 12"
            stroke="#141B26"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M10 22.5H30A3.2 3.2 0 1 1 27.5 27.5"
            stroke="#1B83D6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M13 28H21" stroke="#141B26" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {(icon === 'rain' || icon === 'sleet' || icon === 'hail') && (
        <>
          <path
            d="M12.5 22.5H29.5A4.5 4.5 0 0 0 30 13.6A6.2 6.2 0 0 0 18 12.4A5 5 0 0 0 12.5 22.5Z"
            fill="#FFFFFF"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M15 26.5L13.5 31.5M21 26.5L19.5 31.5M27 26.5L25.5 31.5"
            stroke="#1B83D6"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {icon === 'snow' && (
        <>
          <path
            d="M12.5 22H29.5A4.5 4.5 0 0 0 30 13.1A6.2 6.2 0 0 0 18 11.9A5 5 0 0 0 12.5 22Z"
            fill="#FFFFFF"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="14.5" cy="28" r="1.8" fill="#1B83D6" stroke="#141B26" strokeWidth="1.2" />
          <circle cx="21" cy="30.5" r="1.8" fill="#1B83D6" stroke="#141B26" strokeWidth="1.2" />
          <circle cx="27.5" cy="28" r="1.8" fill="#1B83D6" stroke="#141B26" strokeWidth="1.2" />
        </>
      )}

      {icon === 'thunderstorm' && (
        <>
          <path
            d="M12.5 21.5H29.5A4.5 4.5 0 0 0 30 12.6A6.2 6.2 0 0 0 18 11.4A5 5 0 0 0 12.5 21.5Z"
            fill="#DCE7F5"
            stroke="#141B26"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M22.5 21.5L17.5 28H21.2L19.5 33.5L25.5 26.2H21.8L22.5 21.5Z"
            fill="#FFD447"
            stroke="#141B26"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

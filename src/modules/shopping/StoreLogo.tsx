import { getPresetStore } from './stores';

interface StoreLogoProps {
  /** Preset-ID, eigener Ladenname oder leer */
  store?: string | null;
  size?: number;
  className?: string;
}

/**
 * Cartoony Laden-Badge (2px-Kontur + harter Versatzschatten).
 * Presets nutzen die freigegebenen Marken-Vektoren, eigene Läden ein Token-gestyltes Initial-Badge.
 */
export function StoreLogo({ store, size = 24, className = '' }: StoreLogoProps) {
  const preset = getPresetStore(store);
  const classes = `store-logo ${className}`.trim();

  if (preset) {
    return (
      <svg
        className={classes}
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        focusable="false"
        // Statischer, im Code hinterlegter SVG-Inhalt – keine Nutzereingaben.
        dangerouslySetInnerHTML={{ __html: preset.svg }}
      />
    );
  }

  const label = store?.trim() ?? '';
  const initial = label ? label[0].toLocaleUpperCase('de') : '–';

  return (
    <svg
      className={`${classes} ${label ? 'store-logo-custom' : 'store-logo-none'}`}
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="store-logo-shadow" x="3" y="4" width="38" height="37" rx="11" />
      <rect className="store-logo-face" x="2" y="2" width="38" height="37" rx="11" strokeWidth="2.2" />
      <text
        className="store-logo-initial"
        x="21"
        y="27.5"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontWeight="900"
        fontSize="17"
      >
        {initial}
      </text>
    </svg>
  );
}

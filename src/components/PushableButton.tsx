// From Uiverse.io by cssbuttons-io - https://uiverse.io/cssbuttons-io/evil-monkey-41
// MIT License, Copyright (c) cssbuttons-io (cssbuttons.io)

import type { ComponentPropsWithoutRef } from 'react';

export interface PushableButtonProps extends ComponentPropsWithoutRef<'button'> {
  /** Farb-Token-Variante: Standard-Akzent (Himmelblau / Weihnachtsrot), Warm-Akzent oder Gefahr (Rot) */
  tone?: 'accent' | 'warm' | 'danger';
  /** Kompakte oder reguläre Größe */
  size?: 'md' | 'sm';
  /** Nimmt volle verfügbare Breite ein (z. B. in Grid-Formularen) */
  fullWidth?: boolean;
}

/**
 * Taktiler 3D-Pushable-Button im „Sky & Tactile“-Stil (basiert auf Uiverse.io / cssbuttons-io),
 * eingefärbt über die zentralen Design-Tokens der jeweiligen Himmel-Szene.
 */
export function PushableButton({
  tone = 'accent',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: PushableButtonProps) {
  const classes = [
    'pushable-btn',
    `pushable-tone-${tone}`,
    size === 'sm' ? 'pushable-sm' : '',
    fullWidth ? 'pushable-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      <span className="pushable-shadow" aria-hidden="true" />
      <span className="pushable-edge" aria-hidden="true" />
      <span className="pushable-front">{children}</span>
    </button>
  );
}

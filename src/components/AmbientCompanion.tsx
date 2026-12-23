import { useEffect, useId, useRef } from 'react';
import { onCheer } from '../core/cheer';
import { launchFullscreenConfetti } from './AmbientConfetti';
import { CompanionArt } from './CompanionArt';
import type { CompanionId } from './CompanionArt';

const COMPANION_LABELS: Record<CompanionId, string> = {
  xmasTree: 'Tannenbaum',
  snowman: 'Schneemann',
  giftBox: 'Geschenk',
  gingerbread: 'Lebkuchenmann',
  reindeer: 'Rentier Rudolf',
  xmasBell: 'Weihnachtsglocke',
  xmasCandle: 'Adventskerze',
  xmasStocking: 'Nikolausstrumpf',
  happySun: 'Sonne',
  paperPlane: 'Papierflieger',
  flowerPot: 'Blumentopf',
  kite: 'Drachen',
  umbrella: 'Regenschirm',
  rubberDuck: 'Pfützen-Ente',
  rainCloud: 'Regenwolke',
  mushroom: 'Glückspilz',
  pumpkin: 'Kürbis',
  autumnLeaf: 'Herbstblatt',
  teaMug: 'Heiße Tasse',
  acorn: 'Eichel',
  balloons: 'Luftballons',
  cake: 'Geburtstagstorte',
  partyHat: 'Partyhut',
  starSpark: 'Glücksstern',
  penguin: 'Pinguin',
  bee: 'Biene',
  frog: 'Frosch',
  hedgehog: 'Igel',
  mouse: 'Maus',
};

interface BurstOptions {
  count: number;
  colors: readonly string[];
  shape: 'needle' | 'crumb' | 'drop';
  originX: number;
  originY: number;
  angleMin: number;
  angleMax: number;
  speedMin: number;
  speedMax: number;
  sizeMin: number;
  sizeMax: number;
  gravity: number;
  duration: number;
}

function spawnLocalBurst(containerEl: HTMLElement, options: BurstOptions): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const rect = containerEl.getBoundingClientRect();
  const ox = rect.width * options.originX;
  const oy = rect.height * options.originY;

  for (let i = 0; i < options.count; i++) {
    const p = document.createElement('span');
    p.className = 'ambient-fx-particle';
    const color = options.colors[i % options.colors.length];
    const size = options.sizeMin + Math.random() * (options.sizeMax - options.sizeMin);

    p.style.left = `${ox}px`;
    p.style.top = `${oy}px`;
    p.style.background = color;

    if (options.shape === 'needle') {
      p.style.width = `${size * 1.45}px`;
      p.style.height = `${size * 0.7}px`;
      p.style.borderRadius = '2px 8px 2px 8px';
    } else if (options.shape === 'crumb') {
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.borderRadius = '3px';
    } else {
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.borderRadius = '999px';
    }

    containerEl.appendChild(p);

    const angle =
      (options.angleMin + Math.random() * (options.angleMax - options.angleMin)) *
      (Math.PI / 180);
    const speed = options.speedMin + Math.random() * (options.speedMax - options.speedMin);
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed;
    const spin = (Math.random() - 0.5) * 480;

    p.animate(
      [
        {
          transform: 'translate(-50%, -50%) translate(0px, 0px) rotate(0deg) scale(0.8)',
          opacity: 1,
        },
        {
          transform: `translate(-50%, -50%) translate(${dx * 0.55}px, ${dy * 0.55}px) rotate(${spin * 0.5}deg) scale(1.05)`,
          opacity: 1,
          offset: 0.45,
        },
        {
          transform: `translate(-50%, -50%) translate(${dx}px, ${dy + options.gravity}px) rotate(${spin}deg) scale(0.5)`,
          opacity: 0,
        },
      ],
      {
        duration: options.duration + Math.random() * 220,
        easing: 'cubic-bezier(0.18, 0.7, 0.35, 1)',
        fill: 'forwards',
      },
    ).onfinish = () => p.remove();
  }
}

interface AmbientCompanionProps {
  id: CompanionId;
  calm: boolean;
}

export function AmbientCompanion({ id, calm }: AmbientCompanionProps) {
  const hostRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const headStateRef = useRef({ x: 0, y: 0, angle: 0, rolled: false });
  const treeStateRef = useRef<'full' | 'busy' | 'bare'>('full');
  const bitesRef = useRef(0);
  const reactId = useId();
  const maskId = `gb-mask-${reactId.replace(/:/g, '')}`;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Wird irgendwo etwas abgehakt, hüpfen alle sichtbaren Begleiter mit
  useEffect(() => {
    if (calm) return;
    return onCheer(() => {
      const host = hostRef.current;
      if (!host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      host.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(3px) scale(1.08, 0.88)', offset: 0.15 },
          { transform: 'translateY(-16px) scale(0.94, 1.08) rotate(-5deg)', offset: 0.45 },
          { transform: 'translateY(2px) scale(1.05, 0.94)', offset: 0.75 },
          { transform: 'none' },
        ],
        { duration: 620, delay: Math.random() * 260, iterations: 2, easing: 'ease-in-out' },
      );
    });
  }, [calm]);

  function clearTimers() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function animateSnowmanHead(hostEl: HTMLElement, toRolled: boolean) {
    const head = hostEl.querySelector<SVGGElement>('.snowman-head');
    if (!head) return;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const st = headStateRef.current;

    if (toRolled) {
      hostEl.classList.add('is-head-rolling');
      let vx = 1.15;
      let vy = -0.9;
      const gravity = 0.24;
      const groundY = 34;
      const radius = 14;
      let lastTime = performance.now();

      const step = (now: number) => {
        const dt = Math.min(2.2, (now - lastTime) / 16.67);
        lastTime = now;

        vy += gravity * dt;
        st.x += vx * dt;
        st.y += vy * dt;
        st.angle += ((vx * dt) / radius) * (180 / Math.PI);

        if (st.y >= groundY) {
          st.y = groundY;
          if (Math.abs(vy) > 0.85) {
            vy = -vy * 0.38;
            vx *= 0.86;
          } else {
            vy = 0;
            vx *= Math.pow(0.92, dt);
          }
        }

        head.setAttribute(
          'transform',
          `translate(${st.x.toFixed(2)}, ${st.y.toFixed(2)}) rotate(${st.angle.toFixed(1)} 48 39)`,
        );

        const stillMoving = Math.abs(vx) > 0.04 || Math.abs(vy) > 0.04 || st.y < groundY - 0.2;
        if (stillMoving && st.x < 46) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    } else {
      const startX = st.x;
      const startY = st.y;
      const startAngle = st.angle;
      const targetAngle = Math.round(startAngle / 360) * 360;
      const duration = 560;
      const startTime = performance.now();

      const stepBack = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        const arcY = -Math.sin(t * Math.PI) * 18;

        st.x = startX * (1 - ease);
        st.y = startY * (1 - ease) + arcY;
        st.angle = startAngle + (targetAngle - startAngle) * ease;

        head.setAttribute(
          'transform',
          `translate(${st.x.toFixed(2)}, ${st.y.toFixed(2)}) rotate(${st.angle.toFixed(1)} 48 39)`,
        );

        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(stepBack);
        } else {
          st.x = 0;
          st.y = 0;
          st.angle = 0;
          head.removeAttribute('transform');
          hostEl.classList.remove('is-head-rolling');
          rafRef.current = null;
        }
      };

      rafRef.current = window.requestAnimationFrame(stepBack);
    }
  }

  function regrowTree(
    hostEl: HTMLElement,
    tiers: SVGGElement[],
    ornaments: SVGGElement | null,
  ) {
    treeStateRef.current = 'busy';

    tiers.forEach((tier, i) => {
      tier.animate(
        [
          { transform: 'scale(0.05)', opacity: 0 },
          { transform: 'scale(1.07)', opacity: 1, offset: 0.72 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        {
          duration: 560,
          delay: i * 160,
          easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)',
          fill: 'forwards',
        },
      );
    });

    if (ornaments) {
      ornaments.animate(
        [
          { transform: 'scale(0.2)', opacity: 0 },
          { transform: 'scale(1.1)', opacity: 1, offset: 0.75 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        {
          duration: 420,
          delay: 480,
          easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          fill: 'forwards',
        },
      );
    }

    timerRef.current = window.setTimeout(() => {
      hostEl.classList.remove('is-tree-bare');
      treeStateRef.current = 'full';
    }, 920);
  }

  function handleClick() {
    const hostEl = hostRef.current;
    if (!hostEl) return;

    if (id === 'giftBox') {
      hostEl.classList.add('is-gift-burst');
      launchFullscreenConfetti(hostEl);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => hostEl.classList.remove('is-gift-burst'), 1500);
      return;
    }

    if (id === 'snowman') {
      const nextRolled = !headStateRef.current.rolled;
      headStateRef.current.rolled = nextRolled;
      animateSnowmanHead(hostEl, nextRolled);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (nextRolled) {
        timerRef.current = window.setTimeout(() => {
          headStateRef.current.rolled = false;
          animateSnowmanHead(hostEl, false);
        }, 3400);
      }
      return;
    }

    if (id === 'xmasTree') {
      const tiers = [
        hostEl.querySelector<SVGGElement>('.tree-tier-bottom'),
        hostEl.querySelector<SVGGElement>('.tree-tier-mid'),
        hostEl.querySelector<SVGGElement>('.tree-tier-top'),
      ].filter((el): el is SVGGElement => el !== null);
      const ornaments = hostEl.querySelector<SVGGElement>('.tree-ornaments');
      if (tiers.length === 0) return;

      if (treeStateRef.current === 'bare') {
        clearTimers();
        regrowTree(hostEl, tiers, ornaments);
        return;
      }
      if (treeStateRef.current === 'busy') return;

      treeStateRef.current = 'busy';
      hostEl.classList.add('is-tree-shedding', 'is-tree-bare');

      spawnLocalBurst(hostEl, {
        count: 22,
        colors: ['#186b4a', '#1d7a52', '#145c3f', '#278f60', '#e03a3e', '#ffd447'],
        shape: 'needle',
        originX: 0.5,
        originY: 0.45,
        angleMin: -165,
        angleMax: -15,
        speedMin: 20,
        speedMax: 64,
        sizeMin: 6,
        sizeMax: 10,
        gravity: 82,
        duration: 900,
      });

      tiers.forEach((tier, i) => {
        tier.animate(
          [
            { transform: 'translateY(0px) scale(1)', opacity: 1 },
            {
              transform: `translateY(${24 + i * 6}px) scale(0.84) rotate(${i % 2 ? -6 : 6}deg)`,
              opacity: 0,
            },
          ],
          {
            duration: 480 + i * 70,
            easing: 'cubic-bezier(0.55, 0.05, 0.67, 0.19)',
            fill: 'forwards',
          },
        );
      });

      if (ornaments) {
        ornaments.animate(
          [
            { transform: 'translateY(0px)', opacity: 1 },
            { transform: 'translateY(28px)', opacity: 0 },
          ],
          { duration: 420, easing: 'ease-in', fill: 'forwards' },
        );
      }

      window.setTimeout(() => {
        hostEl.classList.remove('is-tree-shedding');
        treeStateRef.current = 'bare';
      }, 520);

      clearTimers();
      timerRef.current = window.setTimeout(() => regrowTree(hostEl, tiers, ornaments), 2400);
      return;
    }

    if (id === 'gingerbread') {
      const next = (bitesRef.current + 1) % 6;
      bitesRef.current = next;

      for (let b = 1; b <= 5; b++) {
        const biteGroup = hostEl.querySelector(`.bite-${b}`);
        if (biteGroup) biteGroup.setAttribute('opacity', b <= next ? '1' : '0');
      }
      const crumbs = hostEl.querySelector('.gb-crumbs');
      if (crumbs) crumbs.setAttribute('opacity', next === 5 ? '1' : '0');

      hostEl.classList.remove('chomp-now');
      void hostEl.offsetWidth;
      hostEl.classList.add('chomp-now');

      if (next > 0) {
        spawnLocalBurst(hostEl, {
          count: 9,
          colors: ['#c98042', '#a8622a', '#ffd9a0', '#186b4a'],
          shape: 'crumb',
          originX: 0.5,
          originY: 0.5,
          angleMin: -160,
          angleMax: -20,
          speedMin: 20,
          speedMax: 50,
          sizeMin: 4,
          sizeMax: 7,
          gravity: 65,
          duration: 600,
        });
      }
      return;
    }

    if (id === 'reindeer') {
      hostEl.classList.remove('is-reindeer-glow');
      void hostEl.offsetWidth;
      hostEl.classList.add('is-reindeer-glow');
      spawnLocalBurst(hostEl, {
        count: 14,
        colors: ['#ff474c', '#ffd447', '#ffffff'],
        shape: 'drop',
        originX: 0.5,
        originY: 0.56,
        angleMin: -170,
        angleMax: -10,
        speedMin: 24,
        speedMax: 60,
        sizeMin: 5,
        sizeMax: 9,
        gravity: 35,
        duration: 750,
      });
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(
        () => hostEl.classList.remove('is-reindeer-glow'),
        1100,
      );
      return;
    }

    if (id === 'xmasBell') {
      const bell = hostEl.querySelector<SVGGElement>('.bell-pendulum');
      if (bell) {
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
        const start = performance.now();
        const duration = 1450;
        const ringStep = (now: number) => {
          const t = (now - start) / 1000;
          const p = Math.min(1, (now - start) / duration);
          const deg = Math.sin(t * 21) * 28 * Math.pow(1 - p, 1.55);
          bell.style.transform = `rotate(${deg.toFixed(2)}deg)`;
          if (p < 1) {
            rafRef.current = window.requestAnimationFrame(ringStep);
          } else {
            bell.style.transform = '';
            rafRef.current = null;
          }
        };
        rafRef.current = window.requestAnimationFrame(ringStep);
      }

      const notes = ['♪', '♫', '✦', '♪'] as const;
      const colors = ['#ffd447', '#c42d34', '#186b4a', '#ffffff'] as const;
      const rect = hostEl.getBoundingClientRect();
      notes.forEach((sym, i) => {
        const el = document.createElement('span');
        el.className = 'ambient-fx-text';
        el.textContent = sym;
        el.style.color = colors[i % colors.length];
        el.style.left = `${rect.width * 0.5}px`;
        el.style.top = `${rect.height * 0.35}px`;
        hostEl.appendChild(el);
        const dx = (i - 1.5) * 26 + (Math.random() - 0.5) * 12;
        const dy = -34 - Math.random() * 24;
        el.animate(
          [
            { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 1 },
            {
              transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${(i - 1.5) * 18}deg) scale(1.15)`,
              opacity: 0,
            },
          ],
          {
            duration: 900 + i * 110,
            easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
            fill: 'forwards',
          },
        ).onfinish = () => el.remove();
      });
      return;
    }

    if (id === 'xmasCandle') {
      const isOut = hostEl.classList.toggle('is-candle-out');
      if (isOut) {
        const rect = hostEl.getBoundingClientRect();
        for (let i = 0; i < 6; i++) {
          const puff = document.createElement('span');
          puff.className = 'ambient-fx-smoke';
          puff.style.left = `${rect.width * 0.5}px`;
          puff.style.top = `${rect.height * 0.28}px`;
          puff.style.width = `${8 + i * 2}px`;
          puff.style.height = `${8 + i * 2}px`;
          puff.style.opacity = '0';
          hostEl.appendChild(puff);
          puff.animate(
            [
              { transform: 'translate(-50%, -50%) translate(0px, 0px) scale(0.3)', opacity: 0 },
              {
                transform: `translate(-50%, -50%) translate(${(i % 2 ? 1 : -1) * 4}px, -8px) scale(0.85)`,
                opacity: 0.9,
                offset: 0.2,
              },
              {
                transform: `translate(-50%, -50%) translate(${(i % 2 ? 1 : -1) * (8 + i * 3)}px, ${-30 - i * 8}px) scale(1.3)`,
                opacity: 0,
              },
            ],
            { duration: 920 + i * 110, delay: i * 95, easing: 'ease-out', fill: 'both' },
          ).onfinish = () => puff.remove();
        }
      } else {
        spawnLocalBurst(hostEl, {
          count: 10,
          colors: ['#ffd447', '#ff9c3b', '#fff7cc'],
          shape: 'drop',
          originX: 0.5,
          originY: 0.24,
          angleMin: -160,
          angleMax: -20,
          speedMin: 18,
          speedMax: 44,
          sizeMin: 4,
          sizeMax: 7,
          gravity: 25,
          duration: 550,
        });
      }
      return;
    }

    if (id === 'xmasStocking') {
      hostEl.classList.add('is-stocking-pop');
      spawnLocalBurst(hostEl, {
        count: 14,
        colors: ['#ffd447', '#e02f35', '#ffffff', '#186b4a'],
        shape: 'drop',
        originX: 0.56,
        originY: 0.25,
        angleMin: -140,
        angleMax: -35,
        speedMin: 26,
        speedMax: 62,
        sizeMin: 5,
        sizeMax: 9,
        gravity: 68,
        duration: 820,
      });
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(
        () => hostEl.classList.remove('is-stocking-pop'),
        950,
      );
      return;
    }

    // Saisonale & Wetter-Elemente
    hostEl.classList.remove('pop-now');
    void hostEl.offsetWidth;
    hostEl.classList.add('pop-now');

    if (id === 'balloons' || id === 'cake' || id === 'partyHat' || id === 'starSpark' || id === 'mouse') {
      launchFullscreenConfetti(hostEl, ['#e84c7c', '#15a68a', '#ffd447', '#38a3eb', '#ff9c70']);
    } else if (id === 'rubberDuck' || id === 'umbrella' || id === 'rainCloud') {
      spawnLocalBurst(hostEl, {
        count: 14,
        colors: ['#7dcad4', '#38a3eb', '#ffffff'],
        shape: 'drop',
        originX: 0.5,
        originY: 0.55,
        angleMin: -150,
        angleMax: -30,
        speedMin: 25,
        speedMax: 60,
        sizeMin: 5,
        sizeMax: 8,
        gravity: 80,
        duration: 700,
      });
    }
  }

  return (
    <button
      ref={hostRef}
      type="button"
      className={`ambient-companion companion-${id} ${calm ? 'is-calm' : ''}`}
      onClick={handleClick}
      title={COMPANION_LABELS[id]}
      aria-label={COMPANION_LABELS[id]}
    >
      <CompanionArt id={id} maskId={maskId} />
    </button>
  );
}

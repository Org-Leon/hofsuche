import { useEffect, useId, useRef } from 'react';
import { launchFullscreenConfetti } from './AmbientConfetti';

export type CompanionId =
  | 'xmasTree'
  | 'snowman'
  | 'giftBox'
  | 'gingerbread'
  | 'reindeer'
  | 'xmasBell'
  | 'xmasCandle'
  | 'xmasStocking'
  | 'happySun'
  | 'paperPlane'
  | 'flowerPot'
  | 'kite'
  | 'umbrella'
  | 'rubberDuck'
  | 'rainCloud'
  | 'mushroom'
  | 'pumpkin'
  | 'autumnLeaf'
  | 'teaMug'
  | 'acorn'
  | 'balloons'
  | 'cake'
  | 'partyHat'
  | 'starSpark';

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

    if (id === 'balloons' || id === 'cake' || id === 'partyHat' || id === 'starSpark') {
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
      className={`ambient-companion ${calm ? 'is-calm' : ''}`}
      onClick={handleClick}
      title={COMPANION_LABELS[id]}
      aria-label={COMPANION_LABELS[id]}
    >
      <CompanionSvg id={id} maskId={maskId} />
    </button>
  );
}

function CompanionSvg({ id, maskId }: { id: CompanionId; maskId: string }) {
  switch (id) {
    case 'xmasTree':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="tree-shake-wrap anim-sway" style={{ transformOrigin: '48px 84px' }}>
            <rect x="42" y="40" width="12" height="46" rx="3" fill="#8f563b" stroke="#141b26" strokeWidth="3" />
            <g className="tree-bare" stroke="#6e412c" strokeWidth="3.2" strokeLinecap="round">
              <line x1="48" y1="28" x2="48" y2="46" />
              <line x1="46" y1="40" x2="26" y2="33" />
              <line x1="50" y1="44" x2="70" y2="37" />
              <line x1="46" y1="55" x2="22" y2="49" />
              <line x1="50" y1="59" x2="74" y2="53" />
              <line x1="46" y1="69" x2="26" y2="65" />
              <line x1="50" y1="69" x2="70" y2="66" />
              <ellipse cx="30" cy="86" rx="10" ry="3.5" fill="#186b4a" stroke="#141b26" strokeWidth="2" />
              <ellipse cx="64" cy="86" rx="11" ry="3.5" fill="#1d7a52" stroke="#141b26" strokeWidth="2" />
            </g>
            <g className="tree-tier-bottom" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}>
              <polygon points="48,44 13,76 83,76" fill="#145c3f" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            </g>
            <g className="tree-tier-mid" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}>
              <polygon points="48,30 16,66 80,66" fill="#186b4a" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            </g>
            <g className="tree-tier-top" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}>
              <polygon points="48,14 20,52 76,52" fill="#1d7a52" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            </g>
            <g className="tree-ornaments" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}>
              <circle cx="38" cy="46" r="4.5" fill="#e03a3e" stroke="#141b26" strokeWidth="2" className="anim-twinkle" />
              <circle cx="56" cy="54" r="4.5" fill="#ffd447" stroke="#141b26" strokeWidth="2" className="anim-twinkle-2" />
              <circle cx="34" cy="67" r="4.5" fill="#6ec3ff" stroke="#141b26" strokeWidth="2" className="anim-twinkle-3" />
              <circle cx="62" cy="68" r="4.5" fill="#e03a3e" stroke="#141b26" strokeWidth="2" className="anim-twinkle" />
            </g>
            <polygon
              points="48,4 51.5,11 59,11.5 53.2,16 55,23 48,19 41,23 42.8,16 37,11.5 44.5,11"
              fill="#ffd447"
              stroke="#141b26"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'snowman':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-bob">
            <g className="anim-wave">
              <path d="M64,56 L82,42 M76,47 L82,50" stroke="#7d4c32" strokeWidth="3.5" strokeLinecap="round" />
            </g>
            <path d="M32,56 L16,48" stroke="#7d4c32" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="48" cy="68" r="20" fill="#ffffff" stroke="#141b26" strokeWidth="3" />
            <rect x="34" y="48" width="28" height="7" rx="3.5" fill="#c42d34" stroke="#141b26" strokeWidth="2.5" />
            <path d="M54,54 L60,67 L52,68 L48,55 Z" fill="#c42d34" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="48" cy="63" r="2.2" fill="#141b26" />
            <circle cx="48" cy="72" r="2.2" fill="#141b26" />
            <g className="snowman-head">
              <circle cx="48" cy="39" r="14" fill="#ffffff" stroke="#141b26" strokeWidth="3" />
              <circle cx="43" cy="37" r="2.2" fill="#141b26" />
              <circle cx="53" cy="37" r="2.2" fill="#141b26" />
              <polygon points="48,39 60,42 48,44" fill="#f0764a" stroke="#141b26" strokeWidth="2" strokeLinejoin="round" />
              <rect x="34" y="23" width="28" height="4.5" rx="2" fill="#175c41" stroke="#141b26" strokeWidth="2.5" />
              <rect x="38" y="9" width="20" height="15" rx="3" fill="#175c41" stroke="#141b26" strokeWidth="2.5" />
              <rect x="38" y="18" width="20" height="4" fill="#c42d34" />
            </g>
          </g>
        </svg>
      );

    case 'giftBox':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-hop">
            <polygon
              className="gift-pop-flash"
              points="48,14 54,32 72,26 60,42 74,52 54,50 48,66 42,50 22,52 36,42 24,26 42,32"
              fill="#ffd447"
              stroke="#141b26"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <g className="gift-left-flap">
              <path d="M20,42 H48 V84 H27 A7,7 0 0 1 20,77 Z" fill="#c42d34" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
              <rect x="43" y="42" width="5" height="42" fill="#ffd447" />
            </g>
            <g className="gift-right-flap">
              <path d="M48,42 H76 V77 A7,7 0 0 1 69,84 H48 Z" fill="#b3242a" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
              <rect x="48" y="42" width="5" height="42" fill="#ffd447" />
            </g>
            <g className="gift-lid">
              <rect x="16" y="32" width="64" height="14" rx="5" fill="#de3c43" stroke="#141b26" strokeWidth="3" />
              <rect x="43" y="32" width="10" height="14" fill="#ffd447" stroke="#141b26" strokeWidth="2.5" />
              <path d="M48,32 C38,16 24,20 30,30 C33,34 43,32 48,32 Z" fill="#ffd447" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M48,32 C58,16 72,20 66,30 C63,34 53,32 48,32 Z" fill="#ffd447" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </g>
        </svg>
      );

    case 'gingerbread':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="96" height="96" fill="white" />
              <g className="bite-1" opacity="0">
                <circle cx="75" cy="49" r="14" fill="black" />
                <circle cx="65" cy="43" r="8" fill="black" />
              </g>
              <g className="bite-2" opacity="0">
                <circle cx="21" cy="49" r="14" fill="black" />
                <circle cx="31" cy="44" r="8" fill="black" />
              </g>
              <g className="bite-3" opacity="0">
                <circle cx="36" cy="79" r="16" fill="black" />
                <circle cx="44" cy="68" r="9" fill="black" />
              </g>
              <g className="bite-4" opacity="0">
                <circle cx="61" cy="76" r="18" fill="black" />
                <circle cx="48" cy="56" r="14" fill="black" />
              </g>
              <g className="bite-5" opacity="0">
                <rect x="0" y="0" width="96" height="96" fill="black" />
              </g>
            </mask>
          </defs>
          <g className="gb-crumbs" opacity="0">
            <circle cx="34" cy="80" r="3.5" fill="#c98042" stroke="#141b26" strokeWidth="1.8" />
            <circle cx="48" cy="83" r="4.5" fill="#c98042" stroke="#141b26" strokeWidth="1.8" />
            <circle cx="61" cy="79" r="3" fill="#c98042" stroke="#141b26" strokeWidth="1.8" />
            <circle cx="43" cy="75" r="2.3" fill="#186b4a" stroke="#141b26" strokeWidth="1.4" />
            <circle cx="55" cy="84" r="2.3" fill="#c42d34" stroke="#141b26" strokeWidth="1.4" />
          </g>
          <g className="anim-sway" mask={`url(#${maskId})`}>
            <path
              d="M48,18 C57,18 63,24 63,32 C63,36 61,39 58,41 L74,45 C78,46 80,50 79,54 C78,58 74,59 70,58 L58,54 L65,78 C66,82 64,86 60,87 C56,88 53,86 52,82 L48,68 L44,82 C43,86 40,88 36,87 C32,86 30,82 31,78 L38,54 L26,58 C22,59 18,58 17,54 C16,50 18,46 22,45 L38,41 C35,39 33,36 33,32 C33,24 39,18 48,18 Z"
              fill="#c98042"
              stroke="#141b26"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="43" cy="30" r="2.5" fill="#141b26" />
            <circle cx="53" cy="30" r="2.5" fill="#141b26" />
            <path d="M42,36 Q48,41 54,36" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="48" cy="49" r="3" fill="#186b4a" stroke="#141b26" strokeWidth="1.8" />
            <circle cx="48" cy="59" r="3" fill="#c42d34" stroke="#141b26" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case 'reindeer':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="reindeer-body anim-bob">
            <path d="M36,34 L28,16 M31,24 L21,21 M33,26 L36,15" fill="none" stroke="#6e412c" strokeWidth="3.6" strokeLinecap="round" />
            <path d="M60,34 L68,16 M65,24 L75,21 M63,26 L60,15" fill="none" stroke="#6e412c" strokeWidth="3.6" strokeLinecap="round" />
            <ellipse cx="26" cy="40" rx="8" ry="4.5" transform="rotate(-22 26 40)" fill="#b87647" stroke="#141b26" strokeWidth="2.6" />
            <ellipse cx="70" cy="40" rx="8" ry="4.5" transform="rotate(22 70 40)" fill="#b87647" stroke="#141b26" strokeWidth="2.6" />
            <path d="M31,70 C31,60 65,60 65,70 L67,85 C67,87 63,88 48,88 C33,88 29,87 29,85 Z" fill="#a8673a" stroke="#141b26" strokeWidth="3" />
            <rect x="31" y="64" width="34" height="8" rx="4" fill="#186b4a" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="48" cy="75" r="4" fill="#ffd447" stroke="#141b26" strokeWidth="2" />
            <ellipse cx="48" cy="48" rx="19" ry="18" fill="#c78352" stroke="#141b26" strokeWidth="3" />
            <ellipse cx="48" cy="56" rx="12" ry="9" fill="#f3d2b3" stroke="#141b26" strokeWidth="2.2" />
            <circle cx="41" cy="44" r="2.6" fill="#141b26" />
            <circle cx="55" cy="44" r="2.6" fill="#141b26" />
            <circle className="reindeer-glow" cx="48" cy="55" r="14" fill="#ff474c" fillOpacity="0.45" />
            <circle cx="48" cy="55" r="5.5" fill="#e02f35" stroke="#141b26" strokeWidth="2.4" />
            <circle cx="46" cy="53" r="1.6" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'xmasBell':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="bell-pendulum" style={{ transformOrigin: '48px 18px' }}>
            <circle cx="48" cy="77" r="7" fill="#d49622" stroke="#141b26" strokeWidth="2.8" />
            <path
              d="M48,20 C31,20 25,36 23,54 L16,70 C15,73 17,75 21,75 H75 C79,75 81,73 80,70 L73,54 C71,36 65,20 48,20 Z"
              fill="#ffd447"
              stroke="#141b26"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M34,34 C31,42 30,52 27,62" fill="none" stroke="#fff7cc" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="36" cy="21" rx="9" ry="5" transform="rotate(-24 36 21)" fill="#186b4a" stroke="#141b26" strokeWidth="2.4" />
            <ellipse cx="60" cy="21" rx="9" ry="5" transform="rotate(24 60 21)" fill="#186b4a" stroke="#141b26" strokeWidth="2.4" />
            <circle cx="48" cy="20" r="6" fill="#c42d34" stroke="#141b26" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case 'xmasCandle':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="candle-flame">
            <path d="M48,8 C56,18 56,28 48,31 C40,28 40,18 48,8 Z" fill="#ff9c3b" stroke="#141b26" strokeWidth="2.5" className="anim-flicker" />
            <path d="M48,16 C52,21 52,27 48,29 C44,27 44,21 48,16 Z" fill="#fff29c" />
          </g>
          <line x1="48" y1="30" x2="48" y2="37" stroke="#141b26" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="30" y="36" width="36" height="44" rx="7" fill="#c42d34" stroke="#141b26" strokeWidth="3" />
          <path d="M30,43 Q37,51 42,44 Q48,55 54,45 Q60,50 66,43 V39 A4,4 0 0 0 62,36 H34 A4,4 0 0 0 30,39 Z" fill="#fff8e7" stroke="#141b26" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="48" cy="82" rx="30" ry="7" fill="#ffd447" stroke="#141b26" strokeWidth="3" />
          <ellipse cx="26" cy="81" rx="9" ry="4" transform="rotate(-14 26 81)" fill="#186b4a" stroke="#141b26" strokeWidth="2" />
          <ellipse cx="70" cy="81" rx="9" ry="4" transform="rotate(14 70 81)" fill="#186b4a" stroke="#141b26" strokeWidth="2" />
        </svg>
      );

    case 'xmasStocking':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="stocking-wrap anim-sway" style={{ transformOrigin: '48px 16px' }}>
            <g className="stocking-treat">
              <path d="M56,36 V18 C56,10 68,10 68,18" fill="none" stroke="#141b26" strokeWidth="11" strokeLinecap="round" />
              <path d="M56,36 V18 C56,10 68,10 68,18" fill="none" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M56,32 V18 C56,10 68,10 68,18" fill="none" stroke="#e02f35" strokeWidth="6.5" strokeDasharray="5 5" strokeLinecap="round" />
            </g>
            <path d="M36,24 C32,16 39,12 43,19" fill="none" stroke="#ffd447" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M36,34 H64 V60 C64,74 52,85 36,85 C23,85 18,76 22,68 C25,62 32,60 36,56 Z" fill="#c42d34" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <path d="M23,68 C29,68 32,76 28,83 C21,81 19,74 23,68 Z" fill="#186b4a" stroke="#141b26" strokeWidth="2.4" />
            <path d="M64,56 C57,56 54,62 58,68 C62,65 64,61 64,56 Z" fill="#186b4a" stroke="#141b26" strokeWidth="2.4" />
            <rect x="31" y="24" width="38" height="14" rx="7" fill="#fffdf8" stroke="#141b26" strokeWidth="3" />
            <circle cx="49" cy="54" r="4" fill="#ffd447" stroke="#141b26" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case 'happySun':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-spin">
            <g stroke="#141b26" strokeWidth="3" strokeLinecap="round">
              <line x1="48" y1="8" x2="48" y2="18" />
              <line x1="48" y1="78" x2="48" y2="88" />
              <line x1="8" y1="48" x2="18" y2="48" />
              <line x1="78" y1="48" x2="88" y2="48" />
              <line x1="20" y1="20" x2="27" y2="27" />
              <line x1="69" y1="69" x2="76" y2="76" />
              <line x1="76" y1="20" x2="69" y2="27" />
              <line x1="27" y1="69" x2="20" y2="76" />
            </g>
          </g>
          <circle cx="48" cy="48" r="22" fill="#ffd447" stroke="#141b26" strokeWidth="3" />
          <circle cx="41" cy="45" r="2.5" fill="#141b26" />
          <circle cx="55" cy="45" r="2.5" fill="#141b26" />
          <circle cx="36" cy="51" r="3.5" fill="#ff9c70" opacity="0.7" />
          <circle cx="60" cy="51" r="3.5" fill="#ff9c70" opacity="0.7" />
          <path d="M42,53 Q48,59 54,53" fill="none" stroke="#141b26" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'paperPlane':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-flutter">
            <path d="M12,72 Q22,64 28,68" fill="none" stroke="#141b26" strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
            <polygon points="18,46 82,22 56,74 44,54" fill="#ffffff" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="82,22 44,54 47,68 56,58" fill="#bfe4ff" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'flowerPot':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-sway">
            <line x1="48" y1="60" x2="48" y2="34" stroke="#18864f" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="38" cy="48" rx="9" ry="5" transform="rotate(-25 38 48)" fill="#24b375" stroke="#141b26" strokeWidth="2.5" />
            <ellipse cx="58" cy="46" rx="9" ry="5" transform="rotate(25 58 46)" fill="#24b375" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="48" cy="20" r="8" fill="#ff9c70" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="38" cy="28" r="8" fill="#ff9c70" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="58" cy="28" r="8" fill="#ff9c70" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="48" cy="34" r="8" fill="#ff9c70" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="48" cy="27" r="7" fill="#ffd447" stroke="#141b26" strokeWidth="2.5" />
          </g>
          <polygon points="32,60 64,60 58,86 38,86" fill="#f0764a" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
          <rect x="28" y="56" width="40" height="8" rx="3" fill="#ff8f66" stroke="#141b26" strokeWidth="3" />
        </svg>
      );

    case 'kite':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-bob">
            <path d="M52,66 Q66,74 60,84 Q56,90 70,90" fill="none" stroke="#141b26" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="48,12 72,38 48,66 24,38" fill="#38a3eb" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="48,12 72,38 48,38" fill="#ffd447" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="48,38 48,66 24,38" fill="#ff9c70" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'umbrella':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-sway">
            <path d="M48,18 L48,74 C48,82 38,82 38,75" fill="none" stroke="#141b26" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M14,50 C14,28 30,18 48,18 C66,18 82,28 82,50 Q71,44 60,50 Q48,44 36,50 Q25,44 14,50 Z" fill="#f7c744" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <path d="M36,50 C36,30 41,20 48,18 C55,20 60,30 60,50" fill="#1e8fa3" stroke="#141b26" strokeWidth="2.5" />
          </g>
        </svg>
      );

    case 'rubberDuck':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <ellipse cx="48" cy="80" rx="30" ry="7" fill="#7dcad4" stroke="#141b26" strokeWidth="2.5" />
          <g className="anim-bob">
            <path d="M24,58 C24,44 36,42 46,44 C56,46 68,48 72,60 C75,70 64,76 46,76 C30,76 24,69 24,58 Z" fill="#ffd447" stroke="#141b26" strokeWidth="3" />
            <circle cx="38" cy="36" r="14" fill="#ffd447" stroke="#141b26" strokeWidth="3" />
            <path d="M24,36 L14,39 L24,43 Z" fill="#f0764a" stroke="#141b26" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="34" cy="34" r="2.4" fill="#141b26" />
            <path d="M42,58 Q54,54 58,64 Q48,68 42,58 Z" fill="#f4b61f" stroke="#141b26" strokeWidth="2.4" />
          </g>
        </svg>
      );

    case 'rainCloud':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-bob">
            <path d="M26,56 H70 C78,56 82,50 82,44 C82,37 76,32 69,32 C67,22 58,16 48,16 C37,16 28,23 26,33 C19,34 14,39 14,46 C14,52 19,56 26,56 Z" fill="#cfe6f7" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="40" cy="40" r="2.2" fill="#141b26" />
            <circle cx="56" cy="40" r="2.2" fill="#141b26" />
            <path d="M44,46 Q48,49 52,46" fill="none" stroke="#141b26" strokeWidth="2.3" strokeLinecap="round" />
          </g>
          <path d="M32,66 L29,76" stroke="#1e8fa3" strokeWidth="3.5" strokeLinecap="round" className="anim-twinkle" />
          <path d="M48,68 L45,78" stroke="#4272cc" strokeWidth="3.5" strokeLinecap="round" className="anim-twinkle-2" />
          <path d="M64,66 L61,76" stroke="#1e8fa3" strokeWidth="3.5" strokeLinecap="round" className="anim-twinkle-3" />
        </svg>
      );

    case 'mushroom':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-hop">
            <path d="M38,52 L58,52 L61,82 C61,85 56,87 48,87 C40,87 35,85 35,82 Z" fill="#fff5e4" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <path d="M16,54 C16,28 32,16 48,16 C64,16 80,28 80,54 Z" fill="#d45a32" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="34" cy="36" r="5" fill="#fff5e4" stroke="#141b26" strokeWidth="2" />
            <circle cx="54" cy="29" r="6" fill="#fff5e4" stroke="#141b26" strokeWidth="2" />
            <circle cx="64" cy="44" r="4" fill="#fff5e4" stroke="#141b26" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'pumpkin':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-bob">
            <path d="M48,26 C48,16 56,14 58,18" fill="none" stroke="#4d7b63" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="32" cy="56" rx="18" ry="26" fill="#e67332" stroke="#261812" strokeWidth="3" />
            <ellipse cx="64" cy="56" rx="18" ry="26" fill="#e67332" stroke="#261812" strokeWidth="3" />
            <ellipse cx="48" cy="56" rx="18" ry="28" fill="#f58d3d" stroke="#261812" strokeWidth="3" />
            <circle cx="41" cy="52" r="2.6" fill="#261812" />
            <circle cx="55" cy="52" r="2.6" fill="#261812" />
            <path d="M42,60 Q48,65 54,60" fill="none" stroke="#261812" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'autumnLeaf':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-flutter">
            <path d="M48,14 L56,34 L76,30 L64,48 L78,60 L54,62 L48,80 L42,62 L18,60 L32,48 L20,30 L40,34 Z" fill="#d98a16" stroke="#261812" strokeWidth="3" strokeLinejoin="round" />
            <path d="M48,24 L48,86" stroke="#261812" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'teaMug':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <path d="M36,24 Q33,16 38,10" fill="none" stroke="#261812" strokeWidth="2.5" strokeLinecap="round" className="anim-twinkle" />
          <path d="M48,22 Q45,14 50,8" fill="none" stroke="#261812" strokeWidth="2.5" strokeLinecap="round" className="anim-twinkle-2" />
          <path d="M60,24 Q57,16 62,10" fill="none" stroke="#261812" strokeWidth="2.5" strokeLinecap="round" className="anim-twinkle-3" />
          <path d="M66,44 H75 C81,44 83,50 83,56 C83,62 80,68 74,68 H66" fill="none" stroke="#261812" strokeWidth="3.5" />
          <rect x="24" y="34" width="44" height="48" rx="10" fill="#a64276" stroke="#261812" strokeWidth="3" />
          <ellipse cx="46" cy="36" rx="20" ry="5" fill="#ffd9a0" stroke="#261812" strokeWidth="2.5" />
        </svg>
      );

    case 'acorn':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-sway">
            <path d="M48,14 L48,24" stroke="#261812" strokeWidth="4" strokeLinecap="round" />
            <path d="M26,44 C26,66 36,80 48,84 C60,80 70,66 70,44 Z" fill="#d98a16" stroke="#261812" strokeWidth="3" strokeLinejoin="round" />
            <path d="M20,44 C20,28 32,22 48,22 C64,22 76,28 76,44 Z" fill="#8f563b" stroke="#261812" strokeWidth="3" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'balloons':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-bob">
            <path d="M36,60 Q32,74 40,86" fill="none" stroke="#141b26" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M60,54 Q66,70 56,86" fill="none" stroke="#141b26" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="36" cy="38" rx="18" ry="22" fill="#e84c7c" stroke="#141b26" strokeWidth="3" />
            <ellipse cx="60" cy="32" rx="17" ry="21" fill="#15a68a" stroke="#141b26" strokeWidth="3" />
            <circle cx="30" cy="30" r="4" fill="#ffffff" opacity="0.6" />
            <circle cx="54" cy="24" r="4" fill="#ffffff" opacity="0.6" />
          </g>
        </svg>
      );

    case 'cake':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <rect x="44" y="22" width="8" height="20" rx="2" fill="#38a3eb" stroke="#141b26" strokeWidth="2.5" />
          <path d="M48,8 C53,14 53,20 48,22 C43,20 43,14 48,8 Z" fill="#ffd447" stroke="#141b26" strokeWidth="2" className="anim-flicker" />
          <rect x="20" y="42" width="56" height="40" rx="8" fill="#fff4bd" stroke="#141b26" strokeWidth="3" />
          <path d="M20,52 Q30,60 40,52 Q48,60 56,52 Q66,60 76,52 L76,42 L20,42 Z" fill="#e84c7c" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );

    case 'partyHat':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-hop">
            <polygon points="48,18 20,80 76,80" fill="#ffd447" stroke="#141b26" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="48" cy="16" r="7" fill="#e84c7c" stroke="#141b26" strokeWidth="2.5" />
            <circle cx="42" cy="48" r="4" fill="#15a68a" />
            <circle cx="56" cy="60" r="4.5" fill="#e84c7c" />
            <circle cx="38" cy="68" r="4" fill="#2a9df4" />
          </g>
        </svg>
      );

    case 'starSpark':
      return (
        <svg viewBox="0 0 96 96" className="ambient-svg" aria-hidden="true">
          <g className="anim-sway">
            <polygon
              points="48,12 58,36 84,38 64,55 70,82 48,68 26,82 32,55 12,38 38,36"
              fill="#ffd447"
              stroke="#141b26"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="42" cy="48" r="2.5" fill="#141b26" />
            <circle cx="54" cy="48" r="2.5" fill="#141b26" />
            <path d="M43,55 Q48,60 53,55" fill="none" stroke="#141b26" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </svg>
      );
  }
}

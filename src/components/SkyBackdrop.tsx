import { useEffect, useRef } from 'react';
import type { SkySceneMeta } from '../core/skyScene';
import { SkyFlyer } from './SkyFlyer';

interface SkyBackdropProps {
  scene: SkySceneMeta;
  calm: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  rot: number;
  vr: number;
  color: string;
}

const CONFETTI_COLORS = ['#ff6b6b', '#ffd859', '#3ec483', '#38a3eb', '#ff9b6a'] as const;

export function SkyBackdrop({ scene, calm }: SkyBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (calm || prefersReduced || scene.fx === 'none') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let particles: Particle[] = [];

    const setup = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      particles = [];

      const count =
        scene.fx === 'rain' ? 56 : scene.fx === 'snow' ? 52 : scene.fx === 'confetti' ? 42 : 24;

      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * (scene.fx === 'dusk' ? canvas.height * 0.45 : canvas.height),
          vx: scene.fx === 'rain' ? -1.1 : -0.4 + Math.random() * 0.8,
          vy:
            scene.fx === 'rain'
              ? 6 + Math.random() * 4.5
              : scene.fx === 'dusk'
                ? 0
                : 0.55 + Math.random() * 1.05,
          size:
            scene.fx === 'rain'
              ? 10 + Math.random() * 7
              : scene.fx === 'snow'
                ? 1.5 + Math.random() * 2.6
                : 1 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.07,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        });
      }
    };

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (scene.fx === 'rain') {
        ctx.strokeStyle = 'rgba(235, 246, 255, 0.42)';
        ctx.lineWidth = 1.35;
        for (const p of particles) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 2.2, p.y + p.size);
          ctx.stroke();
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > canvas.height) {
            p.y = -14;
            p.x = Math.random() * canvas.width;
          }
        }
      } else if (scene.fx === 'snow') {
        for (const p of particles) {
          p.phase += 0.028;
          const alpha = 0.52 + 0.34 * Math.sin(p.phase);
          ctx.fillStyle = `rgba(255, 252, 240, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          p.y += p.vy;
          p.x += p.vx + Math.sin(p.phase) * 0.22;
          if (p.y > canvas.height) {
            p.y = -10;
            p.x = Math.random() * canvas.width;
          }
        }
      } else if (scene.fx === 'confetti') {
        for (const p of particles) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-4, -2.5, 8, 5);
          ctx.restore();
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vr;
          if (p.y > canvas.height) {
            p.y = -10;
            p.x = Math.random() * canvas.width;
          }
        }
      } else if (scene.fx === 'dusk') {
        for (const p of particles) {
          p.phase += 0.024;
          const alpha = 0.35 + 0.45 * Math.sin(p.phase);
          ctx.fillStyle = `rgba(255, 245, 210, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    setup();
    window.addEventListener('resize', setup);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', setup);
      window.cancelAnimationFrame(rafId);
    };
  }, [scene.fx, calm]);

  return (
    <div
      className={`sky-backdrop ${calm ? 'is-calm' : ''}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="sky-canvas" />

      <div className="sky-clouds" style={{ opacity: scene.cloudOpacity }}>
        <svg className="sky-cloud sky-cloud-top-left" viewBox="0 0 380 140" fill="none">
          <ellipse cx="110" cy="86" rx="82" ry="34" fill="white" fillOpacity="0.72" />
          <circle cx="95" cy="64" r="42" fill="white" fillOpacity="0.88" />
          <circle cx="150" cy="68" r="36" fill="white" fillOpacity="0.82" />
          <circle cx="195" cy="82" r="28" fill="white" fillOpacity="0.72" />
          <ellipse cx="145" cy="94" rx="95" ry="26" fill="#d9ecfa" fillOpacity="0.52" />
        </svg>

        <svg className="sky-cloud sky-cloud-right" viewBox="0 0 540 360" fill="none">
          <circle cx="385" cy="118" r="78" fill="#ffffff" fillOpacity="0.96" />
          <circle cx="315" cy="152" r="68" fill="#ffffff" fillOpacity="0.92" />
          <circle cx="445" cy="182" r="88" fill="#ffffff" fillOpacity="0.96" />
          <circle cx="245" cy="215" r="72" fill="#f7fbff" fillOpacity="0.92" />
          <circle cx="350" cy="240" r="95" fill="#ffffff" />
          <circle cx="170" cy="272" r="64" fill="#eef6fd" fillOpacity="0.88" />
          <circle cx="280" cy="295" r="86" fill="#e6f2fc" fillOpacity="0.95" />
          <circle cx="455" cy="290" r="96" fill="#eef6fd" />
          <ellipse cx="365" cy="165" rx="54" ry="22" fill="#cde3f6" fillOpacity="0.45" />
          <ellipse cx="265" cy="248" rx="68" ry="26" fill="#c3dcf3" fillOpacity="0.45" />
        </svg>

        <svg className="sky-cloud sky-cloud-left" viewBox="0 0 420 260" fill="none">
          <circle cx="80" cy="140" r="72" fill="#ffffff" fillOpacity="0.94" />
          <circle cx="165" cy="175" r="68" fill="#ffffff" fillOpacity="0.92" />
          <circle cx="245" cy="205" r="56" fill="#f3f9fe" fillOpacity="0.86" />
          <circle cx="115" cy="215" r="76" fill="#e6f2fc" fillOpacity="0.92" />
          <ellipse cx="148" cy="195" rx="65" ry="22" fill="#c7dff4" fillOpacity="0.45" />
        </svg>
      </div>

      <SkyFlyer scene={scene.id} />
    </div>
  );
}

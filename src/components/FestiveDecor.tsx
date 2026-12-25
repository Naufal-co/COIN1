import { useMemo, useState } from 'react';
import type { AccentVariant } from '../types';

interface SnowfallOverlayProps {
  enabled: boolean;
  isDark: boolean;
  accent: AccentVariant;
}

export function SnowfallOverlay({ enabled, isDark, accent }: SnowfallOverlayProps) {
  const flakes = useMemo(() => {
    if (!enabled) return [];
    return Array.from({ length: 40 }, (_, i) => {
      const seed = (i * 37 + 13) % 100;
      const left = (i * 2.5 + (seed % 4)) % 100;
      const size = 2.4 + (i % 4) * 1.3;
      const duration = 9 + (seed % 10);
      const delay = -(seed % 16);
      const drift = (i % 2 === 0 ? 1 : -1) * (14 + (seed % 26));
      const opacity = isDark
        ? 0.4 + ((i % 4) * 0.14)
        : 0.55 + ((i % 4) * 0.12);
      const tone = i % 3 === 0 ? 'blue' : i % 3 === 1 ? 'green' : 'white';
      return { id: i, left, size, duration, delay, drift, opacity, tone };
    });
  }, [enabled, isDark]);

  if (!enabled) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {flakes.map((flake) => {
        const color = isDark
          ? flake.tone === 'blue'
            ? 'rgba(138, 208, 245, 0.92)'
            : flake.tone === 'green'
              ? 'rgba(118, 232, 189, 0.72)'
              : 'rgba(241, 248, 252, 0.92)'
          : accent === 'cemara'
            ? flake.tone === 'green'
              ? 'rgba(20, 128, 92, 0.4)'
              : 'rgba(46, 141, 199, 0.45)'
            : flake.tone === 'blue'
              ? 'rgba(46, 141, 199, 0.52)'
              : flake.tone === 'green'
                ? 'rgba(14, 122, 86, 0.35)'
                : 'rgba(255, 255, 255, 0.95)';

        return (
          <span
            key={flake.id}
            className="snowflake"
            style={
              {
                left: `${flake.left}%`,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                backgroundColor: color,
                boxShadow: isDark
                  ? '0 0 7px rgba(138, 208, 245, 0.45)'
                  : '0 0 4px rgba(46, 141, 199, 0.22)',
                '--flake-duration': `${flake.duration}s`,
                '--flake-delay': `${flake.delay}s`,
                '--flake-drift': `${flake.drift}px`,
                '--flake-opacity': `${flake.opacity}`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

export interface BurstParticle {
  id: number;
  x: number;
  y: number;
  bx: number;
  by: number;
  br: number;
  size: number;
  color: string;
}

export function SnowBurstLayer({ particles }: { particles: BurstParticle[] }) {
  if (particles.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <svg
          key={p.id}
          viewBox="0 0 24 24"
          className="burst-particle"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              color: p.color,
              '--bx': `${p.bx}px`,
              '--by': `${p.by}px`,
              '--br': `${p.br}deg`,
            } as React.CSSProperties
          }
          fill="currentColor"
        >
          <path d="M12 1l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-3.2L12 1z" />
        </svg>
      ))}
    </div>
  );
}

const BULB_POSITIONS = [
  { x: 46, y: 20, delay: '' },
  { x: 124, y: 27, delay: 'fairy-bulb-delay-1' },
  { x: 208, y: 18, delay: 'fairy-bulb-delay-2' },
  { x: 298, y: 26, delay: 'fairy-bulb-delay-3' },
  { x: 388, y: 18, delay: '' },
  { x: 478, y: 27, delay: 'fairy-bulb-delay-1' },
  { x: 558, y: 19, delay: 'fairy-bulb-delay-2' },
];

export function InteractiveFairyGarland({
  lightsOn,
  isDark,
  className = '',
}: {
  lightsOn: boolean;
  isDark: boolean;
  className?: string;
}) {
  const [litMask, setLitMask] = useState<boolean[]>(() => BULB_POSITIONS.map(() => true));

  const toggleBulb = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setLitMask((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <svg
      viewBox="0 0 600 44"
      preserveAspectRatio="none"
      className={`w-full h-10 ${className}`}
      aria-label="Lampu hias Natal interaktif"
    >
      <defs>
        <radialGradient id="redGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isDark ? '#ff8080' : '#ff3b30'} stopOpacity="0.95" />
          <stop offset="48%" stopColor={isDark ? '#e53935' : '#d62828'} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#d62828" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="greenGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isDark ? '#69f0ae' : '#1fb86a'} stopOpacity="0.95" />
          <stop offset="48%" stopColor={isDark ? '#22c55e' : '#0f8a4b'} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0f8a4b" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path
        d="M -10 8 Q 75 36, 160 16 T 340 16 T 520 16 T 620 10"
        fill="none"
        stroke={isDark ? 'rgba(195,220,210,0.34)' : 'rgba(14,107,79,0.28)'}
        strokeWidth="1.4"
      />

      {BULB_POSITIONS.map((b, idx) => {
        const active = lightsOn && litMask[idx];
        const isGreen = idx % 2 === 1;
        return (
          <g
            key={idx}
            onClick={(e) => toggleBulb(idx, e)}
            className={`cursor-pointer ${active ? `fairy-bulb ${b.delay}` : ''}`}
            style={{ opacity: active ? 1 : 0.3 }}
          >
            <circle cx={b.x} cy={b.y + 1} r="14" fill="transparent" />
            {active && (
              <circle
                cx={b.x}
                cy={b.y + 1}
                r="12"
                fill={isGreen ? 'url(#greenGlow)' : 'url(#redGlow)'}
              />
            )}
            <rect
              x={b.x - 1.5}
              y={b.y - 4.2}
              width="3"
              height="2.6"
              rx="0.8"
              fill={isDark ? '#3a554c' : '#2f5d48'}
            />
            <circle
              cx={b.x}
              cy={b.y + 1.4}
              r="3.4"
              fill={
                active
                  ? isGreen
                    ? isDark
                      ? '#4ade80'
                      : '#158f4f'
                    : isDark
                      ? '#ff5a52'
                      : '#dc2626'
                  : isDark
                    ? '#294957'
                    : '#b9ccd6'
              }
            />
            {active && (
              <circle
                cx={b.x - 1}
                cy={b.y + 0.3}
                r="1.05"
                fill={isGreen ? '#e6fff2' : '#ffe5e5'}
                opacity="0.9"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function HollySprig({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 32" className={className} fill="none" aria-hidden="true">
      <path
        d="M23 18C18 11 9 10 5 15C10 17 12 22 9 25C15 24 20 22 23 18Z"
        fill="#0E6B4F"
        fillOpacity="0.92"
      />
      <path
        d="M25 18C30 11 39 10 43 15C38 17 36 22 39 25C33 24 28 22 25 18Z"
        fill="#1D8B68"
        fillOpacity="0.92"
      />
      <circle cx="24" cy="18" r="3.4" fill="#1B72A8" />
      <circle cx="20.5" cy="21" r="2.8" fill="#2E8DC7" />
      <circle cx="27.5" cy="21" r="2.8" fill="#5CB8EB" />
      <circle cx="23.2" cy="17" r="0.9" fill="#E6F6FF" />
    </svg>
  );
}

export function CoinkuEmblem({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9 text-base rounded-xl'
      : size === 'lg'
        ? 'h-12 w-12 text-xl rounded-2xl'
        : 'h-10 w-10 text-lg rounded-xl';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center font-display font-semibold shadow-sm ${dims}`}
      style={{
        background: 'linear-gradient(145deg, var(--accent-primary), var(--accent-secondary))',
        color: '#ffffff',
      }}
    >
      <span>C</span>
      <svg
        viewBox="0 0 24 14"
        className="absolute -top-2 -right-2 h-4 w-6 drop-shadow-sm"
        fill="none"
        aria-hidden="true"
      >
        <path d="M11 8C8 3 3 3 1 6C4 7 5 10 4 12C7 11 10 10 11 8Z" fill="#0E6B4F" />
        <path d="M13 8C16 3 21 3 23 6C20 7 19 10 20 12C17 11 14 10 13 8Z" fill="#22A078" />
        <circle cx="12" cy="8.5" r="2.6" fill="#2E8DC7" />
        <circle cx="11.4" cy="7.9" r="0.8" fill="#E8F7FF" />
      </svg>
    </div>
  );
}

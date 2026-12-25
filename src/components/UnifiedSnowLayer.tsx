import { useEffect, useRef } from 'react';
import type { AccentVariant } from '../types';

interface UnifiedSnowLayerProps {
  snowEnabled: boolean;
  isDark: boolean;
  accent: AccentVariant;
  /** Used to refresh ledges immediately when active tab switches */
  activeTab: string;
}

const BINS = 48;
const FLOOR_BINS = 80;
const MAX_CANVAS_BACKING_H = 2600;

interface Ledge {
  id: string;
  el: HTMLElement;
  /** Canvas-local coordinates (invariant during scrolling!) */
  left: number;
  right: number;
  top: number;
  width: number;
  radius: number;
  heights: Float32Array;
  maxH: number;
}

interface Snowball {
  id: number;
  /** Stored strictly in canvas-local pixels (inside scrolling <main>) */
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  dragging: boolean;
  peakY: number;
  /** Ball ID this ball is stacked neatly on top of */
  restingOnId: number | null;
  /** Smooth horizontal UX auto-alignment target when stacked */
  alignTargetX: number | null;
  /** Soft elastic squash factor (0 = round, >0 = slightly squashed) */
  squash: number;
  squashV: number;
  /** Prevent immediate shatter on initial spawn */
  justSpawned: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  tone: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

/** Smooth cubic step 0..1 */
function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Exact rounded-corner vertical drop at horizontal position px inside [left, right] */
function cornerDropAt(px: number, left: number, right: number, radius: number): number {
  const r = Math.max(4, Math.min(radius, (right - left) / 2));
  if (px < left + r) {
    const dx = left + r - px;
    return r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  if (px > right - r) {
    const dx = px - (right - r);
    return r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  return 0;
}

/** Smooth mask that tapers snow height to 0 cleanly before the outer edge of the rounded corner */
function edgeMaskAt(px: number, left: number, right: number, radius: number): number {
  const taper = Math.max(18, radius * 1.15);
  const edgePad = 3;
  if (px <= left + edgePad || px >= right - edgePad) return 0;
  if (px < left + edgePad + taper) {
    return smoothstep((px - (left + edgePad)) / taper);
  }
  if (px > right - edgePad - taper) {
    return smoothstep((right - edgePad - px) / taper);
  }
  return 1;
}

export function UnifiedSnowLayer({
  snowEnabled,
  isDark,
  accent,
  activeTab,
}: UnifiedSnowLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef<{ w: number; h: number; dprX: number; dprY: number }>({
    w: 1,
    h: 1,
    dprX: 1,
    dprY: 1,
  });
  const ledgesRef = useRef<Ledge[]>([]);
  const floorHeightsRef = useRef<Float32Array>(new Float32Array(FLOOR_BINS));
  const ballsRef = useRef<Snowball[]>([]);
  const flakesRef = useRef<Flake[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const snowEnabledRef = useRef(snowEnabled);
  const isDarkRef = useRef(isDark);
  const accentRef = useRef(accent);
  const seqRef = useRef(1);
  const seededRef = useRef(false);

  const dragRef = useRef<{
    ballId: number;
    carriedIds: number[];
    offsetX: number;
    offsetY: number;
  } | null>(null);

  useEffect(() => {
    snowEnabledRef.current = snowEnabled;
  }, [snowEnabled]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

  // Seed soft initial floor drift once
  useEffect(() => {
    const fArr = floorHeightsRef.current;
    for (let i = 0; i < FLOOR_BINS; i++) {
      const nx = i / (FLOOR_BINS - 1);
      fArr[i] = 11 + Math.sin(nx * Math.PI * 3.2) * 4 + Math.cos(nx * Math.PI * 6.4) * 2;
    }
  }, []);

  // Helper to get floor baseline Y inside the canvas (sits above mobile bottom tab bar)
  const getFloorBaseY = (h: number) => (window.innerWidth < 1024 ? Math.max(120, h - 70) : h);

  // Re-scan [data-snow-ledge] DOM elements inside canvas parent
  useEffect(() => {
    const scan = () => {
      const canvas = canvasRef.current;
      const parent = canvas?.parentElement;
      if (!canvas || !parent) return;
      const cRect = canvas.getBoundingClientRect();
      const els = Array.from(parent.querySelectorAll<HTMLElement>('[data-snow-ledge="true"]'));
      const existingMap = new Map(ledgesRef.current.map((l) => [l.id, l]));
      const next: Ledge[] = [];

      els.forEach((el) => {
        const id = el.dataset.snowId || el.id || `ledge-${next.length}`;
        const radius = Number(el.dataset.snowRadius || 18);
        const initialH = Number(el.dataset.snowInit || 10);
        const maxH = Number(el.dataset.snowMax || 26);
        const rect = el.getBoundingClientRect();
        if (rect.width < 60 || rect.height < 24) return;

        const left = rect.left - cRect.left;
        const right = rect.right - cRect.left;
        const top = rect.top - cRect.top;
        const width = rect.width;

        const prev = existingMap.get(id);
        let heights = prev?.heights;
        if (!heights) {
          heights = new Float32Array(BINS);
          for (let i = 0; i < BINS; i++) {
            const nx = i / (BINS - 1);
            const px = left + nx * width;
            const mask = edgeMaskAt(px, left, right, radius);
            const lump =
              Math.sin(nx * Math.PI * 2.7 + 0.5) * 2.8 +
              Math.sin(nx * Math.PI * 5.8 + 1.1) * 1.4;
            heights[i] = Math.max(0, (initialH + lump) * mask);
          }
        }

        next.push({ id, el, left, right, top, width, radius, heights, maxH });
      });

      ledgesRef.current = next;

      // Seed 2 starter snowballs on the Hero Balance Card ledge (only once)
      if (!seededRef.current && next.length > 0 && snowEnabledRef.current) {
        const hero = next.find((l) => l.id === 'hero-card') || next[0];
        ballsRef.current = [
          {
            id: seqRef.current++,
            x: hero.left + hero.width * 0.25,
            y: hero.top - 20,
            vx: 0,
            vy: 0,
            r: 11,
            angle: 0,
            dragging: false,
            peakY: hero.top - 20,
            restingOnId: null,
            alignTargetX: null,
            squash: 0,
            squashV: 0,
            justSpawned: true,
          },
          {
            id: seqRef.current++,
            x: hero.left + hero.width * 0.72,
            y: hero.top - 18,
            vx: 0,
            vy: 0,
            r: 8.5,
            angle: 0,
            dragging: false,
            peakY: hero.top - 18,
            restingOnId: null,
            alignTargetX: null,
            squash: 0,
            squashV: 0,
            justSpawned: true,
          },
        ];
        seededRef.current = true;
      }
    };

    const t = window.setTimeout(scan, 60);
    window.addEventListener('resize', scan);
    const observer = new MutationObserver(() => {
      window.requestAnimationFrame(scan);
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-snow-ledge'],
      subtree: true,
    });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', scan);
      observer.disconnect();
    };
  }, [activeTab]);

  // Re-seed balls if snow toggled off & back on with no balls left
  useEffect(() => {
    if (!snowEnabled) {
      dragRef.current = null;
      flakesRef.current = [];
    } else if (ballsRef.current.length === 0 && ledgesRef.current.length > 0) {
      const hero = ledgesRef.current.find((l) => l.id === 'hero-card') || ledgesRef.current[0];
      ballsRef.current = [
        {
          id: seqRef.current++,
          x: hero.left + hero.width * 0.25,
          y: hero.top - 20,
          vx: 0,
          vy: 0,
          r: 11,
          angle: 0,
          dragging: false,
          peakY: hero.top - 20,
          restingOnId: null,
          alignTargetX: null,
          squash: 0,
          squashV: 0,
          justSpawned: true,
        },
        {
          id: seqRef.current++,
          x: hero.left + hero.width * 0.72,
          y: hero.top - 18,
          vx: 0,
          vy: 0,
          r: 8.5,
          angle: 0,
          dragging: false,
          peakY: hero.top - 18,
          restingOnId: null,
          alignTargetX: null,
          squash: 0,
          squashV: 0,
          justSpawned: true,
        },
      ];
    }
  }, [snowEnabled]);

  // Main physics + render loop (entirely in canvas-local coordinates = zero scroll lag!)
  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const resizeCanvas = () => {
      const w = Math.max(1, parent.offsetWidth);
      const h = Math.max(1, parent.offsetHeight);
      const baseDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const dprX = baseDpr;
      const dprY = Math.min(baseDpr, MAX_CANVAS_BACKING_H / h);
      const bw = Math.max(1, Math.round(w * dprX));
      const bh = Math.max(1, Math.round(h * dprY));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      sizeRef.current = { w, h, dprX, dprY };
      syncLedgeRects();
    };

    const syncLedgeRects = () => {
      const cRect = canvas.getBoundingClientRect();
      for (const l of ledgesRef.current) {
        const rect = l.el.getBoundingClientRect();
        l.left = rect.left - cRect.left;
        l.right = rect.right - cRect.left;
        l.top = rect.top - cRect.top;
        l.width = rect.width;
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(parent);
    window.addEventListener('resize', resizeCanvas);

    const sampleLedgeH = (ledge: Ledge, lx: number): number => {
      const nx = Math.max(0, Math.min(1, (lx - ledge.left) / Math.max(1, ledge.width)));
      const f = nx * (BINS - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(BINS - 1, i0 + 1);
      const t = f - i0;
      return ledge.heights[i0] * (1 - t) + ledge.heights[i1] * t;
    };

    const depositOnLedge = (ledge: Ledge, lx: number, amount: number, spread = 4.5) => {
      const center = ((lx - ledge.left) / Math.max(1, ledge.width)) * (BINS - 1);
      for (let i = 0; i < BINS; i++) {
        const dist = Math.abs(i - center);
        if (dist <= spread) {
          const nx = i / (BINS - 1);
          const px = ledge.left + nx * ledge.width;
          const mask = edgeMaskAt(px, ledge.left, ledge.right, ledge.radius);
          const falloff = 1 - dist / spread;
          ledge.heights[i] = Math.min(ledge.maxH * mask, ledge.heights[i] + amount * falloff * mask);
        }
      }
    };

    /** Actually scoops snow away down to 0 when a snowball rolls across a card ledge */
    const scoopLedge = (ledge: Ledge, lx: number, radius: number, stepDist: number): number => {
      const binWidthPx = Math.max(1, ledge.width / (BINS - 1));
      const brushBins = Math.max(2.0, (radius * 1.35) / binWidthPx);
      const center = ((lx - ledge.left) / Math.max(1, ledge.width)) * (BINS - 1);
      const strength = Math.min(1.0, 0.22 + stepDist * 0.085);
      let scooped = 0;

      for (let i = 0; i < BINS; i++) {
        const dist = Math.abs(i - center);
        if (dist <= brushBins && ledge.heights[i] > 0.05) {
          const profile = Math.cos((dist / brushBins) * Math.PI * 0.5);
          const take = ledge.heights[i] * profile * strength;
          // Snap tiny dust residue cleanly to 0 so the rolled path looks genuinely cleared!
          const nextH = ledge.heights[i] - take;
          if (nextH < 1.25 && profile > 0.55) {
            scooped += ledge.heights[i];
            ledge.heights[i] = 0;
          } else {
            scooped += take;
            ledge.heights[i] = Math.max(0, nextH);
          }
        }
      }
      return scooped;
    };

    const sampleFloorH = (lx: number, w: number): number => {
      const arr = floorHeightsRef.current;
      const f = Math.max(0, Math.min(FLOOR_BINS - 1, (lx / Math.max(1, w)) * (FLOOR_BINS - 1)));
      const i0 = Math.floor(f);
      const i1 = Math.min(FLOOR_BINS - 1, i0 + 1);
      return arr[i0] * (1 - (f - i0)) + arr[i1] * (f - i0);
    };

    const depositOnFloor = (lx: number, w: number, amount: number, spread = 5) => {
      const arr = floorHeightsRef.current;
      const center = (lx / Math.max(1, w)) * (FLOOR_BINS - 1);
      for (let i = 0; i < FLOOR_BINS; i++) {
        const dist = Math.abs(i - center);
        if (dist <= spread) {
          const falloff = 1 - dist / spread;
          arr[i] = Math.min(54, arr[i] + amount * falloff);
        }
      }
    };

    /** Actually scoops bottom snowdrift down to 0 when rolling across the floor */
    const scoopFloor = (lx: number, w: number, radius: number, stepDist: number): number => {
      const arr = floorHeightsRef.current;
      const binWidthPx = Math.max(1, w / (FLOOR_BINS - 1));
      const brushBins = Math.max(2.0, (radius * 1.35) / binWidthPx);
      const center = (lx / Math.max(1, w)) * (FLOOR_BINS - 1);
      const strength = Math.min(1.0, 0.22 + stepDist * 0.085);
      let scooped = 0;

      for (let i = 0; i < FLOOR_BINS; i++) {
        const dist = Math.abs(i - center);
        if (dist <= brushBins && arr[i] > 0.05) {
          const profile = Math.cos((dist / brushBins) * Math.PI * 0.5);
          const take = arr[i] * profile * strength;
          const nextH = arr[i] - take;
          if (nextH < 1.25 && profile > 0.55) {
            scooped += arr[i];
            arr[i] = 0;
          } else {
            scooped += take;
            arr[i] = Math.max(0, nextH);
          }
        }
      }
      return scooped;
    };

    const emitParticles = (x: number, y: number, count: number, shatter = false) => {
      const palette = isDarkRef.current
        ? ['#ffffff', '#dcf0fa', '#8ad0f5', '#7be3be']
        : ['#ffffff', '#edf6fc', '#b6dcf2', '#95e0c3'];
      for (let i = 0; i < count; i++) {
        const angle = shatter
          ? -Math.PI * (0.04 + Math.random() * 0.92)
          : -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = shatter ? 65 + Math.random() * 175 : 18 + Math.random() * 55;
        particlesRef.current.push({
          x: x + (Math.random() - 0.5) * (shatter ? 14 : 6),
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (shatter ? 45 : 12),
          r: shatter ? 2.4 + Math.random() * 4.4 : 1.6 + Math.random() * 2.2,
          life: 0,
          maxLife: shatter ? 0.55 + Math.random() * 0.48 : 0.32 + Math.random() * 0.24,
          color: palette[i % palette.length],
        });
      }
    };

    const getStackedAbove = (rootId: number): number[] => {
      const result: number[] = [];
      const queue = [rootId];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        for (const b of ballsRef.current) {
          if (b.restingOnId === curr && !result.includes(b.id)) {
            result.push(b.id);
            queue.push(b.id);
          }
        }
      }
      return result;
    };

    const computeStacks = (balls: Snowball[]): Snowball[][] => {
      const roots = balls.filter((b) => b.restingOnId === null);
      const chains: Snowball[][] = [];
      for (const root of roots) {
        const chain: Snowball[] = [root];
        let curr = root;
        while (true) {
          const next = balls.find((b) => b.restingOnId === curr.id);
          if (!next) break;
          chain.push(next);
          curr = next;
        }
        chains.push(chain);
      }
      return chains;
    };

    const drawSnowball = (
      ctx: CanvasRenderingContext2D,
      vx: number,
      vy: number,
      r: number,
      angle: number,
      squash: number,
      dark: boolean
    ) => {
      ctx.save();
      ctx.translate(vx, vy);
      ctx.scale(1 + squash * 0.42, 1 - squash * 0.36);

      // Soft contact shadow
      ctx.beginPath();
      ctx.ellipse(0, r * 0.86, r * 0.82, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = dark ? 'rgba(2, 14, 22, 0.36)' : 'rgba(18, 90, 128, 0.14)';
      ctx.fill();

      // Volumetric radial snow sphere
      const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.1, 0, 0, r * 1.05);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.68, dark ? '#dfeff9' : '#f1f8fd');
      grad.addColorStop(1, dark ? '#8ebed9' : '#b7d7eb');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle rotation sparkles
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.48)' : 'rgba(27,114,168,0.16)';
      ctx.beginPath();
      ctx.arc(r * 0.34, -r * 0.12, Math.max(1, r * 0.11), 0, Math.PI * 2);
      ctx.arc(-r * 0.24, r * 0.32, Math.max(0.9, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = dark ? 'rgba(214,240,255,0.46)' : 'rgba(27,114,168,0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    };

    const drawCostume = (
      ctx: CanvasRenderingContext2D,
      chain: Snowball[],
      nowSec: number
    ) => {
      if (chain.length < 2) return;
      const mid = chain[1];
      const mx = mid.x;
      const my = mid.y;
      const wave = chain.length >= 3 ? Math.sin(nowSec * 5.2) * 0.26 : 0.06;

      // Twig arms
      ctx.strokeStyle = '#5c4636';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.save();
      ctx.translate(mx - mid.r * 0.85, my);
      ctx.rotate(-0.42 - wave);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-Math.max(10, mid.r * 0.95), -4.5);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(mx + mid.r * 0.85, my);
      ctx.rotate(0.42 + wave);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.max(10, mid.r * 0.95), -4.5);
      ctx.stroke();
      ctx.restore();

      // Pine-green & Ice-blue winter scarf
      ctx.fillStyle = '#0e6b4f';
      ctx.beginPath();
      ctx.roundRect(mx - mid.r * 0.88, my - mid.r * 0.84, mid.r * 1.76, 5.2, 2.6);
      ctx.fill();
      ctx.fillStyle = '#2e8dc7';
      ctx.beginPath();
      ctx.roundRect(mx + mid.r * 0.28, my - mid.r * 0.66, 4.4, 11, 2.2);
      ctx.fill();

      // Cute head & winter beanie on 3+ stack
      if (chain.length >= 3) {
        const head = chain[2];
        const hx = head.x;
        const hy = head.y;
        const hr = head.r;

        // Eyes
        ctx.fillStyle = '#0e2833';
        ctx.beginPath();
        ctx.arc(hx - hr * 0.3, hy - hr * 0.14, Math.max(1.2, hr * 0.12), 0, Math.PI * 2);
        ctx.arc(hx + hr * 0.3, hy - hr * 0.14, Math.max(1.2, hr * 0.12), 0, Math.PI * 2);
        ctx.fill();

        // Carrot nose
        ctx.fillStyle = '#e88b3a';
        ctx.beginPath();
        ctx.moveTo(hx, hy + hr * 0.02);
        ctx.lineTo(hx + hr * 0.72, hy + hr * 0.16);
        ctx.lineTo(hx, hy + hr * 0.3);
        ctx.closePath();
        ctx.fill();

        // Happy dotted smile
        ctx.fillStyle = '#0e2833';
        ctx.beginPath();
        ctx.arc(hx - hr * 0.22, hy + hr * 0.36, Math.max(0.8, hr * 0.07), 0, Math.PI * 2);
        ctx.arc(hx, hy + hr * 0.44, Math.max(0.8, hr * 0.07), 0, Math.PI * 2);
        ctx.arc(hx + hr * 0.22, hy + hr * 0.36, Math.max(0.8, hr * 0.07), 0, Math.PI * 2);
        ctx.fill();

        // Knit beanie (ice blue + pine green brim + fluffy white pom-pom)
        ctx.fillStyle = '#1b72a8';
        ctx.beginPath();
        ctx.arc(hx, hy - hr * 0.56, hr * 0.84, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0e6b4f';
        ctx.beginPath();
        ctx.roundRect(hx - hr * 0.94, hy - hr * 0.72, hr * 1.88, 4.2, 2.1);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, hy - hr * 1.44, Math.max(2.6, hr * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawLedgeSnow = (ctx: CanvasRenderingContext2D, l: Ledge, dark: boolean) => {
      // Very gentle neighbor smoothing ONLY inside filled areas so rolled bare tracks STAY cleared!
      for (let i = 1; i < BINS - 1; i++) {
        if (l.heights[i] <= 0.15) continue;
        const px = l.left + (i / (BINS - 1)) * l.width;
        const mask = edgeMaskAt(px, l.left, l.right, l.radius);
        const avg = (l.heights[i - 1] + l.heights[i] + l.heights[i + 1]) / 3;
        if (avg > l.heights[i]) {
          l.heights[i] = Math.min(l.maxH * mask, l.heights[i] * 0.996 + avg * 0.004);
        }
      }

      // Draw each contiguous non-empty snow patch separately so cleared spots are genuinely bare!
      let start = -1;
      for (let i = 0; i <= BINS; i++) {
        const hasSnow = i < BINS && l.heights[i] > 0.35;
        if (hasSnow && start === -1) {
          start = i;
        } else if (!hasSnow && start !== -1) {
          const end = i - 1;
          const sIdx = Math.max(0, start - 1);
          const eIdx = Math.min(BINS - 1, end + 1);

          ctx.beginPath();
          for (let k = sIdx; k <= eIdx; k++) {
            const nx = k / (BINS - 1);
            const px = l.left + nx * l.width;
            const cardSurfaceY = l.top + cornerDropAt(px, l.left, l.right, l.radius);
            const h = l.heights[k];
            const py = cardSurfaceY - h;
            if (k === sIdx) ctx.moveTo(px, cardSurfaceY + 0.5);
            else {
              const prevNx = (k - 1) / (BINS - 1);
              const prevPx = l.left + prevNx * l.width;
              const prevY =
                l.top + cornerDropAt(prevPx, l.left, l.right, l.radius) - l.heights[k - 1];
              ctx.quadraticCurveTo(prevPx, prevY, (prevPx + px) / 2, (prevY + py) / 2);
            }
          }
          const lastPx = l.left + (eIdx / (BINS - 1)) * l.width;
          ctx.lineTo(lastPx, l.top + cornerDropAt(lastPx, l.left, l.right, l.radius) + 0.5);

          // Scalloped drip scaled by local snow thickness -> vanishes completely when scooped to 0!
          for (let k = eIdx; k >= sIdx; k--) {
            const nx = k / (BINS - 1);
            const px = l.left + nx * l.width;
            const mask = edgeMaskAt(px, l.left, l.right, l.radius);
            const thickFactor = smoothstep(l.heights[k] / 4.5);
            const cardSurfaceY = l.top + cornerDropAt(px, l.left, l.right, l.radius);
            const drip =
              (3.2 + Math.sin(nx * Math.PI * 5.2 + 0.3) * 2.2 + Math.cos(nx * Math.PI * 9.1) * 1.1) *
              mask *
              thickFactor;
            ctx.lineTo(px, cardSurfaceY + drip);
          }
          ctx.closePath();

          // Fast translucent offset shadow (replaces expensive Gaussian shadowBlur!)
          ctx.save();
          ctx.translate(0, 2);
          ctx.fillStyle = dark ? 'rgba(0, 10, 18, 0.22)' : 'rgba(18, 92, 130, 0.09)';
          ctx.fill();
          ctx.restore();

          // Subtle lower icy tint band
          const bandGrad = ctx.createLinearGradient(0, l.top - l.maxH, 0, l.top + 8);
          if (dark) {
            bandGrad.addColorStop(0, '#f4fafe');
            bandGrad.addColorStop(0.65, '#d4eaf6');
            bandGrad.addColorStop(1, '#a2cbe3');
          } else {
            bandGrad.addColorStop(0, '#ffffff');
            bandGrad.addColorStop(0.74, '#eff8fc');
            bandGrad.addColorStop(1, '#cde5f3');
          }
          ctx.fillStyle = bandGrad;
          ctx.fill();

          // Soft top highlight glint only along snowy ridge
          ctx.beginPath();
          for (let k = start; k <= end; k++) {
            const nx = k / (BINS - 1);
            const px = l.left + nx * l.width;
            const py = l.top + cornerDropAt(px, l.left, l.right, l.radius) - l.heights[k] + 0.6;
            if (k === start) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = dark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.92)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          start = -1;
        }
      }
    };

    const drawFloorSnow = (ctx: CanvasRenderingContext2D, w: number, floorBaseY: number, dark: boolean) => {
      const fArr = floorHeightsRef.current;
      for (let i = 1; i < FLOOR_BINS - 1; i++) {
        if (fArr[i] <= 0.15) continue;
        const avg = (fArr[i - 1] + fArr[i] + fArr[i + 1]) / 3;
        if (avg > fArr[i]) {
          fArr[i] = Math.min(54, fArr[i] * 0.996 + avg * 0.004);
        }
      }

      let start = -1;
      for (let i = 0; i <= FLOOR_BINS; i++) {
        const hasSnow = i < FLOOR_BINS && fArr[i] > 0.35;
        if (hasSnow && start === -1) {
          start = i;
        } else if (!hasSnow && start !== -1) {
          const end = i - 1;
          const sIdx = Math.max(0, start - 1);
          const eIdx = Math.min(FLOOR_BINS - 1, end + 1);

          ctx.beginPath();
          const firstX = (sIdx / (FLOOR_BINS - 1)) * w;
          ctx.moveTo(firstX, floorBaseY);
          for (let k = sIdx; k <= eIdx; k++) {
            const px = (k / (FLOOR_BINS - 1)) * w;
            const py = floorBaseY - fArr[k];
            if (k === sIdx) ctx.lineTo(px, py);
            else {
              const prevX = ((k - 1) / (FLOOR_BINS - 1)) * w;
              const prevY = floorBaseY - fArr[k - 1];
              ctx.quadraticCurveTo(prevX, prevY, (prevX + px) / 2, (prevY + py) / 2);
            }
          }
          const lastX = (eIdx / (FLOOR_BINS - 1)) * w;
          ctx.lineTo(lastX, floorBaseY - fArr[eIdx]);
          ctx.lineTo(lastX, floorBaseY);
          ctx.closePath();

          const grad = ctx.createLinearGradient(0, floorBaseY - 54, 0, floorBaseY);
          if (dark) {
            grad.addColorStop(0, 'rgba(235, 246, 253, 0.45)');
            grad.addColorStop(0.55, 'rgba(182, 220, 240, 0.38)');
            grad.addColorStop(1, 'rgba(140, 194, 224, 0.36)');
          } else {
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            grad.addColorStop(0.65, 'rgba(230, 243, 251, 0.92)');
            grad.addColorStop(1, 'rgba(196, 226, 243, 0.9)');
          }
          ctx.fillStyle = grad;
          ctx.fill();

          start = -1;
        }
      }
    };

    let rafId = 0;
    let lastTime = performance.now();
    let lastSyncTime = 0;
    const ctx = canvas.getContext('2d', { alpha: true });

    const frame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!ctx) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const { w, h, dprX, dprY } = sizeRef.current;
      const floorBaseY = getFloorBaseY(h);
      const dark = isDarkRef.current;
      const enabled = snowEnabledRef.current;

      // Refresh card coordinates sparingly (not every frame!) to avoid layout thrashing
      if (now - lastSyncTime > 650) {
        lastSyncTime = now;
        syncLedgeRects();
      }

      ctx.setTransform(dprX, 0, 0, dprY, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const ledges = ledgesRef.current;

      // 1. Smooth Batched Snowfall (3 fill calls total instead of 100+!)
      if (enabled) {
        const targetFlakes = Math.min(64, Math.max(36, Math.round((w * Math.min(h, 1200)) / 18000)));
        while (flakesRef.current.length < targetFlakes) {
          flakesRef.current.push({
            x: Math.random() * w,
            y: Math.random() * floorBaseY,
            r: 1.8 + Math.random() * 2.6,
            vx: -10 + Math.random() * 20,
            vy: 30 + Math.random() * 38,
            phase: Math.random() * Math.PI * 2,
            tone: flakesRef.current.length % 3,
          });
        }
        if (flakesRef.current.length > targetFlakes) {
          flakesRef.current.length = targetFlakes;
        }

        const tonePaths: [number, number, number][][] = [[], [], []];

        for (const f of flakesRef.current) {
          f.phase += dt * 1.6;
          const prevY = f.y;
          f.x += (f.vx + Math.sin(f.phase) * 14) * dt;
          f.y += f.vy * dt;
          if (f.x < -8) f.x = w + 8;
          if (f.x > w + 8) f.x = -8;

          let landed = false;
          for (const l of ledges) {
            if (f.x > l.left + 8 && f.x < l.right - 8) {
              const surfY =
                l.top + cornerDropAt(f.x, l.left, l.right, l.radius) - sampleLedgeH(l, f.x);
              if (prevY <= surfY + 4 && f.y >= surfY) {
                depositOnLedge(l, f.x, 0.36, 4.2);
                landed = true;
                break;
              }
            }
          }

          const floorY = floorBaseY - sampleFloorH(f.x, w);
          if (!landed && f.y >= floorY) {
            depositOnFloor(f.x, w, 0.42, 5.2);
            landed = true;
          }

          if (landed) {
            f.y = -6 - Math.random() * 24;
            f.x = Math.random() * w;
          }

          tonePaths[f.tone].push([f.x, f.y, f.r]);
        }

        const toneColors = dark
          ? ['rgba(138, 208, 245, 0.85)', 'rgba(122, 232, 192, 0.6)', 'rgba(241, 248, 252, 0.92)']
          : accentRef.current === 'cemara'
            ? ['rgba(46, 141, 199, 0.45)', 'rgba(14, 122, 86, 0.38)', 'rgba(255, 255, 255, 0.95)']
            : ['rgba(46, 141, 199, 0.45)', 'rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.95)'];

        for (let t = 0; t < 3; t++) {
          const pts = tonePaths[t];
          if (pts.length === 0) continue;
          ctx.beginPath();
          for (let j = 0; j < pts.length; j++) {
            const [fx, fy, fr] = pts[j];
            ctx.moveTo(fx + fr, fy);
            ctx.arc(fx, fy, fr, 0, Math.PI * 2);
          }
          ctx.fillStyle = toneColors[t];
          ctx.fill();
        }
      }

      // 2. Seamless Rounded Snowcaps on Cards & Bottom Floor Drift
      if (enabled) {
        for (const l of ledges) {
          drawLedgeSnow(ctx, l, dark);
        }
        drawFloorSnow(ctx, w, floorBaseY, dark);
      }

      // 3. Cross-Card Snowball Gravity, Free-Fall, UX Auto-Alignment, & Drop-to-Shatter
      if (enabled) {
        const balls = ballsRef.current;
        const shatteredIds = new Set<number>();
        const ordered = [...balls].sort((a, b) => b.y - a.y);

        for (const b of ordered) {
          b.squashV += (0 - b.squash) * 200 * dt;
          b.squashV *= 0.8;
          b.squash += b.squashV * dt;

          if (!b.dragging && b.alignTargetX !== null) {
            const dxAlign = b.alignTargetX - b.x;
            b.x += dxAlign * Math.min(1, dt * 16);
            if (Math.abs(dxAlign) < 0.35) {
              b.x = b.alignTargetX;
              b.alignTargetX = null;
            }
          }

          if (b.dragging) continue;

          // Highest supporting surface underneath this ball (ledge OR floor OR another ball)
          let supportY = floorBaseY - sampleFloorH(b.x, w) - b.r * 0.72;
          let supportBall: Snowball | null = null;
          let landedOnLedge: Ledge | null = null;

          for (const l of ledges) {
            const pad = Math.min(10, l.radius * 0.45);
            if (b.x >= l.left + pad && b.x <= l.right - pad) {
              const ledgeSurfY =
                l.top + cornerDropAt(b.x, l.left, l.right, l.radius) - sampleLedgeH(l, b.x);
              const ledgeSupportY = ledgeSurfY - b.r * 0.72;
              if (ledgeSupportY >= b.y - 12 && ledgeSupportY < supportY) {
                supportY = ledgeSupportY;
                landedOnLedge = l;
              }
            }
          }

          for (const other of balls) {
            if (other.id === b.id || other.dragging || shatteredIds.has(other.id)) continue;
            const dx = Math.abs(b.x - other.x);
            const snapRadius = Math.max(other.r * 1.18, 16);
            if (dx <= snapRadius && other.y > b.y - 4) {
              const candidateY = other.y - (other.r + b.r) * 0.78;
              if (candidateY < supportY) {
                supportY = candidateY;
                supportBall = other;
                landedOnLedge = null;
              }
            }
          }

          if (b.y < supportY - 1 || b.vy < 0) {
            b.restingOnId = null;
            b.vy += 640 * dt;
            b.y += b.vy * dt;
            b.x += b.vx * dt;
            b.vx *= 0.96;

            if (b.x < b.r + 6) {
              b.x = b.r + 6;
              b.vx = Math.abs(b.vx) * 0.4;
            }
            if (b.x > w - b.r - 6) {
              b.x = w - b.r - 6;
              b.vx = -Math.abs(b.vx) * 0.4;
            }

            if (b.y >= supportY) {
              const impactSpeed = b.vy;
              const dropDist = supportY - b.peakY;
              b.y = supportY;
              b.vy = 0;
              b.vx = 0;

              if (!b.justSpawned && !supportBall && (dropDist > 42 || impactSpeed > 265)) {
                shatteredIds.add(b.id);
                for (const kidId of getStackedAbove(b.id)) {
                  shatteredIds.add(kidId);
                }
                emitParticles(b.x, b.y, 24, true);
                if (landedOnLedge) {
                  depositOnLedge(landedOnLedge, b.x, b.r * 0.55, 6);
                } else {
                  depositOnFloor(b.x, w, b.r * 0.65, 7);
                }
              } else {
                b.justSpawned = false;
                b.restingOnId = supportBall ? supportBall.id : null;
                b.peakY = b.y;
                b.squash = Math.min(0.32, impactSpeed / 520 + 0.12);

                if (supportBall) {
                  b.alignTargetX = supportBall.x;
                  emitParticles(supportBall.x, b.y + b.r * 0.4, 7, false);
                } else if (impactSpeed > 80) {
                  emitParticles(b.x, b.y + b.r * 0.6, 5, false);
                }
              }
            }
          } else {
            b.y = supportY;
            b.vy = 0;
            b.justSpawned = false;
            b.restingOnId = supportBall ? supportBall.id : null;
            if (supportBall && Math.abs(b.x - supportBall.x) > 1.5 && b.alignTargetX === null) {
              b.alignTargetX = supportBall.x;
            }
            b.peakY = b.y;
          }
        }

        if (shatteredIds.size > 0) {
          ballsRef.current = ballsRef.current.filter((b) => !shatteredIds.has(b.id));
        }

        const drawList = [...ballsRef.current].sort((a, b) => b.y - a.y);
        for (const b of drawList) {
          drawSnowball(ctx, b.x, b.y, b.r, b.angle, b.squash, dark);
        }

        const chains = computeStacks(ballsRef.current);
        for (const chain of chains) {
          drawCostume(ctx, chain, now / 1000);
        }
      }

      // 4. Flying shatter debris & puffs
      const nextParticles: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 290 * dt;
        const a = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.65 + a * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        nextParticles.push(p);
      }
      particlesRef.current = nextParticles;

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    const isInteractiveTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest('button, a, input, select, textarea, [role="dialog"]'));
    };

    const toLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { lx: e.clientX - rect.left, ly: e.clientY - rect.top };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!snowEnabledRef.current) return;
      const { lx, ly } = toLocal(e);
      const { w, h } = sizeRef.current;
      const floorBaseY = getFloorBaseY(h);

      // 1. Direct grab on ANY existing snowball
      const candidates = [...ballsRef.current].sort((a, b) => a.y - b.y);
      const hitBall = candidates.find(
        (b) => Math.hypot(lx - b.x, ly - b.y) <= Math.max(20, b.r + 12)
      );

      if (hitBall) {
        e.preventDefault();
        const carriedIds = getStackedAbove(hitBall.id);
        hitBall.dragging = true;
        hitBall.restingOnId = null;
        hitBall.alignTargetX = null;
        hitBall.peakY = hitBall.y;
        for (const cid of carriedIds) {
          const cb = ballsRef.current.find((item) => item.id === cid);
          if (cb) {
            cb.dragging = true;
            cb.alignTargetX = null;
            cb.peakY = cb.y;
          }
        }
        dragRef.current = {
          ballId: hitBall.id,
          carriedIds,
          offsetX: hitBall.x - lx,
          offsetY: hitBall.y - ly,
        };
        return;
      }

      if (isInteractiveTarget(e.target)) return;

      // 2. Tap on snow sitting on ANY card ledge or floor drift to start rolling a new snowball
      let hitY: number | null = null;
      let sourceLedge: Ledge | null = null;
      for (const l of ledgesRef.current) {
        if (lx >= l.left + 8 && lx <= l.right - 8) {
          const localH = sampleLedgeH(l, lx);
          if (localH < 0.8) continue; // Can't scoop snow from a bare cleared spot!
          const surfY = l.top + cornerDropAt(lx, l.left, l.right, l.radius) - localH;
          if (ly >= surfY - 18 && ly <= l.top + cornerDropAt(lx, l.left, l.right, l.radius) + 8) {
            hitY = surfY - 6;
            sourceLedge = l;
            break;
          }
        }
      }

      if (hitY === null) {
        const localFloorH = sampleFloorH(lx, w);
        const floorY = floorBaseY - localFloorH;
        if (localFloorH >= 0.8 && ly >= floorY - 18 && ly <= floorBaseY + 6) {
          hitY = floorY - 7;
        }
      }

      if (hitY !== null) {
        e.preventDefault();
        if (ballsRef.current.length >= 9) {
          const oldest = ballsRef.current.shift();
          if (oldest) emitParticles(oldest.x, oldest.y, 10, true);
        }
        const nb: Snowball = {
          id: seqRef.current++,
          x: lx,
          y: hitY,
          vx: 0,
          vy: 0,
          r: 7.5,
          angle: 0,
          dragging: true,
          peakY: hitY,
          restingOnId: null,
          alignTargetX: null,
          squash: 0,
          squashV: 0,
          justSpawned: false,
        };
        if (sourceLedge) {
          scoopLedge(sourceLedge, lx, nb.r, 4);
        } else {
          scoopFloor(lx, w, nb.r, 4);
        }
        ballsRef.current.push(nb);
        emitParticles(nb.x, nb.y, 4, false);
        dragRef.current = {
          ballId: nb.id,
          carriedIds: [],
          offsetX: 0,
          offsetY: -4,
        };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const dr = dragRef.current;
      if (!dr) return;
      e.preventDefault();
      const { lx, ly } = toLocal(e);
      const { w, h } = sizeRef.current;
      const floorBaseY = getFloorBaseY(h);

      const ball = ballsRef.current.find((b) => b.id === dr.ballId);
      if (!ball) return;

      const prevX = ball.x;
      const prevY = ball.y;
      const nextX = Math.max(14, Math.min(w - 14, lx + dr.offsetX));
      const nextY = Math.max(14, Math.min(floorBaseY - 10, ly + dr.offsetY));
      const dx = nextX - prevX;
      const dy = nextY - prevY;

      ball.x = nextX;
      ball.y = nextY;
      ball.peakY = Math.min(ball.peakY, nextY);
      ball.angle += dx / Math.max(6, ball.r);

      // Carry stacked balls together when lifting a snowman
      for (const cid of dr.carriedIds) {
        const cb = ballsRef.current.find((item) => item.id === cid);
        if (cb) {
          cb.x += dx;
          cb.y += dy;
          cb.peakY = Math.min(cb.peakY, cb.y);
        }
      }

      // Scoop snow cleanly along the full rolled path (substepped so fast swipes leave zero gaps!)
      if (dr.carriedIds.length === 0 && Math.abs(dx) > 0.35) {
        const steps = Math.max(1, Math.min(8, Math.ceil(Math.abs(dx) / 6)));
        const stepDist = Math.abs(dx) / steps;
        let totalScooped = 0;

        for (let s = 1; s <= steps; s++) {
          const sx = prevX + (dx * s) / steps;
          const sy = prevY + (dy * s) / steps;
          let scoopedHere = 0;
          let touchedSurface = false;

          for (const l of ledgesRef.current) {
            if (sx >= l.left + 4 && sx <= l.right - 4) {
              const cardTopAtX = l.top + cornerDropAt(sx, l.left, l.right, l.radius);
              const surfY = cardTopAtX - sampleLedgeH(l, sx);
              if (sy >= surfY - ball.r - 18 && sy <= cardTopAtX + 12) {
                touchedSurface = true;
                scoopedHere = scoopLedge(l, sx, ball.r, stepDist);
                break;
              }
            }
          }

          if (!touchedSurface) {
            const floorY = floorBaseY - sampleFloorH(sx, w);
            if (sy >= floorY - ball.r - 18 && sy <= floorBaseY + 10) {
              scoopedHere = scoopFloor(sx, w, ball.r, stepDist);
            }
          }

          totalScooped += scoopedHere;
        }

        if (totalScooped > 0.05) {
          // Ball visibly grows from the exact snow it scooped up!
          ball.r = Math.min(20, Math.sqrt(ball.r * ball.r + totalScooped * 1.15));
          if (Math.random() < 0.65) {
            emitParticles(nextX, nextY + ball.r * 0.6, 1, false);
          }
        }
      }
    };

    const onPointerUp = () => {
      const dr = dragRef.current;
      if (!dr) return;
      const ball = ballsRef.current.find((b) => b.id === dr.ballId);
      if (ball) {
        ball.dragging = false;
        ball.peakY = ball.y;
        ball.vy = 16;
      }
      for (const cid of dr.carriedIds) {
        const cb = ballsRef.current.find((item) => item.id === cid);
        if (cb) {
          cb.dragging = false;
          cb.peakY = cb.y;
          cb.vy = 16;
        }
      }
      dragRef.current = null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current) e.preventDefault();
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: false });
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={snowEnabled ? 'pointer-events-none absolute top-0 left-0 z-[25]' : 'hidden'}
      aria-hidden="true"
    />
  );
}

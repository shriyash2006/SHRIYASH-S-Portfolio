import { useEffect, useRef } from "react";

const TAU = 2 * Math.PI;
const speeds = { Ready: 0.72, Typing: 1.3, Thinking: 2.7, Replying: 1.9 };
export type Phase = keyof typeof speeds;

// Project rings of a rippling hemisphere onto a shared, softly lit silhouette.
export function ParticleOrb({ phase }: { phase: Phase }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speed = useRef(speeds[phase]);
  useEffect(() => {
    speed.current = speeds[phase];
  }, [phase]);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = 0,
      time = 1,
      velocity = speed.current;
    const angles = Array.from({ length: 108 }, (_, i) => (i * TAU) / 108);
    const rings = Array.from({ length: 38 }, (_, i) =>
      Math.sin(((i + 1) * Math.PI) / 76),
    );
    function render(now: number) {
      if (!ctx) return;
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      if (!motion.matches) frame = requestAnimationFrame(render);
      if (last && now - last < 32 && !motion.matches) return;
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      velocity += (speed.current - velocity) * 0.12;
      time += dt * velocity;
      const t = time;
      ctx.setTransform(2, 0, 0, 2, 160, 160);
      ctx.clearRect(-80, -80, 160, 160);
      const glow = ctx.createRadialGradient(-7, -12, 10, 0, 0, 79);
      glow.addColorStop(0, "#638aff66");
      glow.addColorStop(1, "#497cff00");
      ctx.fillStyle = glow;
      ctx.fillRect(-80, -80, 160, 160);
      const radius = (a: number) =>
        58 +
        5 * Math.sin(3 * a + t) +
        4 * Math.cos(4 * a - t * 1.4) +
        2 * Math.sin(6 * a + t * 0.6);
      ctx.beginPath();
      for (const a of angles)
        ctx.lineTo(Math.cos(a) * radius(a), Math.sin(a) * radius(a));
      ctx.closePath();
      const light = ctx.createLinearGradient(-24, -58, 22, 61);
      light.addColorStop(0, "#a5cfff");
      light.addColorStop(0.26, "#527afa");
      light.addColorStop(0.55, "#253dc7");
      light.addColorStop(0.84, "#0c164e");
      light.addColorStop(1, "#5369ee");
      ctx.fillStyle = light;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const wave = (x: number) =>
        Math.sin(x * 0.055 + t) * 12 + Math.cos(0.09 * x - t * 0.62) * 5;
      ctx.beginPath();
      for (let x = -72; x <= 72; x += 2) ctx.lineTo(x, wave(x) - 10);
      ctx.strokeStyle = "#b2caff";
      ctx.lineWidth = 6;
      ctx.filter = "blur(8px)";
      ctx.stroke();
      ctx.filter = "none";
      const ink = ctx.createLinearGradient(-60, 20, 62, -10);
      ink.addColorStop(0, "#66ebff");
      ink.addColorStop(0.45, "#f5fbff");
      ink.addColorStop(0.8, "#ccb5ff");
      ink.addColorStop(1, "#ff8ee9");
      ctx.fillStyle = ink;
      for (const r of rings) {
        const z = Math.sqrt(1 - r * r);
        const count = Math.max(6, Math.round(104 * r));
        const twist = z * 0.85 + Math.sin(t * 0.6 + z * 3) * 0.24;
        ctx.globalAlpha = 0.43 + 0.5 * r;
        ctx.beginPath();
        for (let j = 0; j < count; j++) {
          const a = (TAU * j) / count + twist;
          const d = r * radius(a);
          const x = Math.cos(a) * d + z * 5 * Math.sin(t);
          const y = Math.sin(a) * d + z * (wave(x) * 0.55 + 4);
          const size = 0.57 + 0.46 * (0.5 + 0.5 * Math.cos(a * 2 + t + z * 5));
          ctx.moveTo(x + size, y);
          ctx.arc(x, y, size, 0, TAU);
        }
        ctx.fill();
      }
      ctx.restore();
    }
    function refresh() {
      last = 0;
      render(performance.now());
    }
    refresh();
    motion.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return (
    <canvas
      aria-hidden="true"
      className="chatOrb"
      ref={canvas}
      width={320}
      height={320}
    />
  );
}

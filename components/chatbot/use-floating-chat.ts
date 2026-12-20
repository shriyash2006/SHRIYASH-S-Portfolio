import { useEffect, useRef, useState, type PointerEvent } from "react";
type Point = { left: number; top: number };
const storageKey = "portfolio-chat-position";
function clamp(p: Point, w: number, h: number): Point {
  return {
    left: Math.max(8, Math.min(p.left, innerWidth - w - 8)),
    top: Math.max(8, Math.min(p.top, innerHeight - h - 8)),
  };
}
export function useFloatingChat(open: boolean) {
  const dock = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    start: Point;
  } | null>(null);
  const beforeOpen = useRef<Point | null>(null);
  const moved = useRef(false);
  const [point, setPoint] = useState<Point>();
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (Number.isFinite(saved?.left) && Number.isFinite(saved?.top))
        setPoint(saved);
    } catch {}
  }, []);
  useEffect(() => {
    const box = dock.current!;
    const fit = () =>
      setPoint((p) =>
        p ? clamp(p, box.offsetWidth, box.offsetHeight) : undefined,
      );
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  function save(p: Point) {
    setPoint(p);
    try {
      localStorage.setItem(storageKey, JSON.stringify(p));
    } catch {}
  }
  function position() {
    const rect = dock.current!.getBoundingClientRect();
    return { left: rect.left, top: rect.top };
  }
  function togglePosition() {
    if (open && beforeOpen.current) {
      save(clamp(beforeOpen.current, 64, 64));
      beforeOpen.current = null;
      return;
    }
    if (!open) beforeOpen.current = point ?? null;
    const p = position();
    const width = Math.min(390, innerWidth - 32);
    const height = Math.min(540, innerHeight - 32);
    const left = p.left + (open ? width : 64) / 2 > innerWidth / 2;
    const top = p.top + (open ? height : 64) / 2 > innerHeight / 2;
    if (!point) return;
    const delta = open ? 1 : -1;
    const next = clamp(
      {
        left: p.left + (left ? delta * (width - 64) : 0),
        top: p.top + (top ? delta * (height - 64) : 0),
      },
      open ? 64 : width,
      open ? 64 : height,
    );
    if (open) save(next);
    else setPoint(next);
  }
  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0) return;
      moved.current = false;
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        start: position(),
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y;
      if (!moved.current && Math.hypot(dx, dy) < 5) return;
      moved.current = true;
      beforeOpen.current = null;
      const box = dock.current!;
      setPoint(
        clamp(
          { left: d.start.left + dx, top: d.start.top + dy },
          box.offsetWidth,
          box.offsetHeight,
        ),
      );
    },
    onLostPointerCapture(e: PointerEvent<HTMLElement>) {
      if (drag.current?.id !== e.pointerId) return;
      drag.current = null;
      if (moved.current) save(position());
    },
  };
  return { dock, point, handlers, moved, togglePosition };
}

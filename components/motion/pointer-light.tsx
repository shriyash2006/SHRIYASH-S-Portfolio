"use client";

import { useEffect, useRef } from "react";

export function PointerLight({ local = false }: { local?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const field = layer.current!;
    const surface = local ? field.parentElement! : document.documentElement;
    const enabled = matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let frame = 0;
    let x = 0;
    let y = 0;

    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      field.removeAttribute("data-active");
    }

    function paint() {
      frame = 0;
      const bounds = field.getBoundingClientRect();
      const left = x - bounds.left;
      const top = y - bounds.top;
      if (left < 0 || top < 0 || left > bounds.width || top > bounds.height) {
        hide();
        return;
      }
      field.style.setProperty("--px", left + "px");
      field.style.setProperty("--py", top + "px");
      field.style.setProperty(
        "--drift-x",
        (left / bounds.width - 0.5) * 36 + "px",
      );
      field.style.setProperty(
        "--drift-y",
        (top / bounds.height - 0.5) * 28 + "px",
      );
      field.dataset.active = "true";
    }

    function move(event: PointerEvent) {
      if (!enabled.matches || event.pointerType !== "mouse") return hide();
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    surface.addEventListener("pointermove", move, { passive: true });
    surface.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    enabled.addEventListener("change", hide);
    return () => {
      hide();
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
      enabled.removeEventListener("change", hide);
    };
  }, [local]);

  return (
    <div ref={layer} aria-hidden="true" className="pointer-light">
      <div />
    </div>
  );
}

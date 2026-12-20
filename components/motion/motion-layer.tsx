"use client";

import * as React from "react";
import { CursorGatherCanvas } from "@/components/motion/cursor-gather-canvas";

const revealSelector = "main > section, [data-reveal]";

export function MotionLayer() {
  const progressLabelRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    
    // Wait for hydration to complete before adding motion classes
    // This prevents hydration mismatches
    const initMotion = () => {
      root.classList.add("motion-ready");

      const observer =
        !prefersReducedMotion && "IntersectionObserver" in window
          ? new IntersectionObserver(
              (entries) => {
                entries.forEach((entry) => {
                  if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer?.unobserve(entry.target);
                  }
                });
              },
              { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
            )
          : null;

      const seenElements = new WeakSet<HTMLElement>();
      let revealIndex = 0;

      const register = (element: HTMLElement) => {
        if (seenElements.has(element)) return;
        seenElements.add(element);
        element.dataset.reveal = "";
        element.style.setProperty("--reveal-delay", `${Math.min((revealIndex++ % 5) * 55, 220)}ms`);

        if (prefersReducedMotion || !observer) {
          element.classList.add("is-visible");
        } else {
          observer.observe(element);
        }
      };

      const scan = (node: ParentNode) => {
        if (node instanceof Element && node.matches(revealSelector)) {
          register(node as HTMLElement);
        }
        node.querySelectorAll<HTMLElement>(revealSelector).forEach(register);
      };

      scan(document);

      const mutations = new MutationObserver((records) => {
        records.forEach((record) => {
          record.addedNodes.forEach((node) => {
            if (node instanceof Element) scan(node);
          });
        });
      });
      mutations.observe(document.body, { childList: true, subtree: true });

      return () => {
        observer?.disconnect();
        mutations.disconnect();
        root.classList.remove("motion-ready");
      };
    };

    // Defer motion initialization to after hydration
    const cleanup = initMotion();
    
    return cleanup;
  }, []);

  React.useEffect(() => {
    const root = document.documentElement;
    let frame: number | null = null;

    const updateScrollProgress = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollableHeight > 0 ? Math.min(Math.max(window.scrollY / scrollableHeight, 0), 1) : 0;
      root.style.setProperty("--scroll-progress", progress.toString());
      if (progressLabelRef.current) {
        progressLabelRef.current.textContent = `${Math.round(progress * 100)
          .toString()
          .padStart(3, "0")}%`;
      }
      frame = null;
    };

    const scheduleUpdate = () => {
      if (frame === null) frame = window.requestAnimationFrame(updateScrollProgress);
    };

    updateScrollProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <CursorGatherCanvas />
      <div className="scroll-progress" aria-hidden="true" />

      <aside className="scroll-rail" aria-hidden="true">
        <span className="scroll-rail__label">READING</span>
        <span className="scroll-rail__track">
          <span className="scroll-rail__fill" />
        </span>
        <span ref={progressLabelRef} className="scroll-rail__value">
          000%
        </span>
      </aside>

    </>
  );
}

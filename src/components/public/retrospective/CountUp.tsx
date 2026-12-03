"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Número que conta de 0 até o valor quando o slide entra em cena (data-active do
 * slide). O HTML do servidor já traz o valor final (sem JS, ou com movimento
 * reduzido, fica parado); leitores de tela leem só o valor final.
 */
export function CountUp({ value, format }: { value: number; format: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const slide = ref.current?.closest("[data-slide]");
    if (!slide || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      if (slide.getAttribute("data-active") !== "true") return;
      const start = performance.now();
      const duration = Math.min(1800, 700 + value * 6);
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const mo = new MutationObserver(run);
    mo.observe(slide, { attributes: true, attributeFilter: ["data-active"] });
    run();
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  const n = shown ?? value;
  return (
    <>
      <span ref={ref} aria-hidden="true">
        {new Intl.NumberFormat(format).format(n)}
      </span>
      <span className="sr-only">{new Intl.NumberFormat(format).format(value)}</span>
    </>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Locomotive } from "@/components/public/motion/Locomotive";
import "./retro.css";

export interface DeckLabels {
  deckLabel: string;
  prev: string;
  next: string;
  present: string;
  exitPresent: string;
  autoplay: string;
  pause: string;
  slideOf: string;
  hint: string;
  railLabel: string;
  exit: string;
}

/** Tempo de cada slide na reprodução automática (telão em evento). */
const AUTOPLAY_MS = 9000;

const slideFromHash = (hash: string, total: number): number | null => {
  const m = /^#s-(\d+)$/.exec(hash);
  if (!m) return null;
  const n = Number(m[1]) - 1;
  return n >= 0 && n < total ? n : null;
};

/** Tecla vinda de um campo, do player ou de um controle que já usa a tecla. */
const isTypingTarget = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(t.tagName));

/**
 * Palco da retrospectiva: um slide por vez, com teclado (setas, espaço, Home/End, F),
 * deslizar no celular, endereço por slide (#s-3), tela cheia e reprodução automática.
 * Os slides chegam prontos do servidor; sem JS, ficam empilhados como uma página longa
 * (data-deck="off"). Slides fora de cena ficam `inert`, fora da leitura e do Tab.
 */
export function RetroDeck({ slides, titles, labels, exitHref }: { slides: ReactNode[]; titles: string[]; labels: DeckLabels; exitHref: string }) {
  const total = slides.length;
  const root = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);
  const [settled, setSettled] = useState(false);
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [moving, setMoving] = useState(false);
  // sentido da última troca (1 = avançou): a cortina laranja passa no mesmo sentido
  const [dir, setDir] = useState<1 | -1>(1);
  const inView = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(total - 1, to));
      if (next === index) return;
      setDir(next > index ? 1 : -1);
      setIndex(next);
      setMoving(true);
      history.replaceState(null, "", next === 0 ? location.pathname + location.search : `#s-${next + 1}`);
    },
    [index, total],
  );

  // Liga o palco depois da hidratação e abre no slide do endereço (#s-N). A rolagem até a
  // âncora (do navegador ou do Next) para abaixo do cabeçalho: scroll-margin-top em retro.css.
  useEffect(() => {
    const fromHash = slideFromHash(location.hash, total);
    const toTop = () => window.scrollTo({ top: 0, behavior: "instant" });
    let settle = 0;
    const id = setTimeout(() => {
      setEnhanced(true);
      if (fromHash !== null) {
        setIndex(fromHash);
        toTop();
      }
      // transições só depois que o palco já foi desenhado uma vez (dois quadros): a troca
      // página longa → palco não anima. Em aba oculta, espera a aba aparecer.
      settle = requestAnimationFrame(() => (settle = requestAnimationFrame(() => setSettled(true))));
    }, 0);
    const onHash = () => {
      const n = slideFromHash(location.hash, total);
      if (n !== null) setIndex(n);
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      clearTimeout(id);
      cancelAnimationFrame(settle);
      window.removeEventListener("hashchange", onHash);
    };
  }, [total]);

  // O palco ocupa a tela abaixo do cabeçalho fixo (a altura dele muda com a largura).
  // palco em tela inteira (cobre o cabeçalho do site): a página por trás não rola
  useEffect(() => {
    if (!enhanced) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [enhanced]);

  useEffect(() => {
    const el = root.current;
    const header = document.querySelector("header");
    if (!el || !header) return;
    const measure = () => el.style.setProperty("--retro-top", `${header.getBoundingClientRect().height}px`);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // Teclado só quando o palco ocupa a tela (não sequestra a rolagem do resto da página).
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => (inView.current = e.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inView.current || e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      const onControl = e.target instanceof HTMLElement && /^(BUTTON|A)$/.test(e.target.tagName);
      let handled = true;
      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
          go(index + 1);
          break;
        case "ArrowLeft":
        case "PageUp":
          go(index - 1);
          break;
        case " ":
          if (onControl) return; // espaço num botão ou link é o clique dele
          go(e.shiftKey ? index - 1 : index + 1);
          break;
        case "Escape":
          if (document.fullscreenElement) return;
          window.location.assign(exitHref);
          break;
        case "Home":
          go(0);
          break;
        case "End":
          go(total - 1);
          break;
        case "f":
        case "F":
          void toggleFullscreen();
          break;
        default:
          handled = false;
      }
      if (handled) {
        e.preventDefault();
        setPlaying(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Reprodução automática: avança sozinha e para no último slide.
  useEffect(() => {
    if (!playing) return;
    if (index >= total - 1) {
      const id = setTimeout(() => setPlaying(false), 0);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => go(index + 1), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [playing, index, total, go]);

  useEffect(() => {
    if (!moving) return;
    const id = setTimeout(() => setMoving(false), 750);
    return () => clearTimeout(id);
  }, [moving]);

  async function toggleFullscreen() {
    const el = root.current;
    if (!el || !document.fullscreenEnabled) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el.requestFullscreen();
    } catch {
      // navegador recusou (ex.: iframe sem permissão): segue na página
    }
  }

  const progress = total > 1 ? (index / (total - 1)) * 100 : 0;
  const counter = labels.slideOf.replace("{n}", String(index + 1)).replace("{total}", String(total));

  return (
    <div
      ref={root}
      className="retro"
      data-theme="dark"
      data-deck={enhanced ? "on" : "off"}
      data-settled={settled}
      data-moving={moving}
      data-dir={dir === 1 ? "next" : "prev"}
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.deckLabel}
      onClick={(e) => {
        // links internos (#s-N: "Começar", estações da linha) trocam de slide sem rolar a página
        const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#s-"]') : null;
        const n = a && enhanced ? slideFromHash(a.getAttribute("href") ?? "", total) : null;
        if (n === null) return;
        e.preventDefault();
        setPlaying(false);
        go(n);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") touch.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!start || !enhanced) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          setPlaying(false);
          go(index + (dx < 0 ? 1 : -1));
        }
      }}
    >
      <div className="retro-stage">
        {slides.map((slide, i) => {
          const pos = !enhanced ? undefined : i === index ? "active" : i < index ? "before" : "after";
          const hidden = enhanced && i !== index;
          return (
            <section
              key={i}
              id={`s-${i + 1}`}
              className="retro-slide"
              data-slide
              data-pos={pos}
              data-near={!enhanced || Math.abs(i - index) <= 1 ? "" : undefined}
              data-active={enhanced ? i === index : undefined}
              aria-roledescription="slide"
              aria-label={`${titles[i]} (${labels.slideOf.replace("{n}", String(i + 1)).replace("{total}", String(total))})`}
              aria-hidden={hidden || undefined}
              inert={hidden}
            >
              {slide}
            </section>
          );
        })}
      </div>

      {/* troca de slide: faixa laranja com o trem do curso cruzando o palco */}
      {enhanced && moving && (
        <div key={index} className="retro-wipe" aria-hidden="true">
          <span className="retro-wipe-band" />
          <span className="retro-wipe-train">
            <Locomotive running cars={1} steam={false} className="w-full" />
          </span>
        </div>
      )}

      {enhanced && (
        <div className="retro-controls">
          <button type="button" className="retro-btn" onClick={() => { setPlaying(false); go(index - 1); }} disabled={index === 0} aria-label={labels.prev}>
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className="retro-btn" onClick={() => { setPlaying(false); go(index + 1); }} disabled={index === total - 1} aria-label={labels.next}>
            <span aria-hidden="true">→</span>
          </button>

          <nav className="retro-rail" aria-label={labels.railLabel}>
            <span className="retro-rail-fill" style={{ width: `${progress}%` }} aria-hidden="true" />
            {titles.map((t, i) => (
              <button
                key={i}
                type="button"
                className="retro-dot"
                style={{ left: `${total > 1 ? (i / (total - 1)) * 100 : 0}%` }}
                onClick={() => { setPlaying(false); go(i); }}
                aria-label={`${labels.railLabel} ${i + 1}: ${t}`}
                aria-current={i === index ? "step" : undefined}
                data-done={i <= index}
                title={t}
              />
            ))}
            <span className="retro-train" style={{ left: `${progress}%` }} aria-hidden="true">
              <Locomotive steam={false} className="w-full" />
            </span>
          </nav>

          <span className="hidden min-w-16 text-center text-sm font-bold tabular-nums sm:inline" aria-live="polite">
            {counter}
          </span>
          <button type="button" className="retro-btn" onClick={() => setPlaying((p) => !p)} aria-pressed={playing} aria-label={playing ? labels.pause : labels.autoplay} title={playing ? labels.pause : labels.autoplay}>
            <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
          </button>
          <button type="button" className="retro-btn hidden sm:inline-flex" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? labels.exitPresent : labels.present} title={`${fullscreen ? labels.exitPresent : labels.present} (F)`}>
            <span aria-hidden="true">{fullscreen ? "⤡" : "⤢"}</span>
          </button>
          <a href={exitHref} className="retro-btn" aria-label={labels.exit} title={labels.exit}>
            <span aria-hidden="true">✕</span>
          </a>
          <p className="sr-only">{labels.hint}</p>
        </div>
      )}
    </div>
  );
}

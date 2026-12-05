import "./locomotive.css";

/** Largura de um vagão no desenho (unidades do viewBox). */
const CAR_W = 62;
const LOCO_W = 128;

/** Rodeiro: roda escura, cubo laranja e um raio claro (para ver girar). */
function Wheel({ cx, cy = 43, r = 5.5 }: { cx: number; cy?: number; r?: number }) {
  return (
    <g className="loco-wheel">
      <circle cx={cx} cy={cy} r={r} fill="var(--loco-wheel)" />
      <circle cx={cx} cy={cy} r={r - 1.6} fill="none" stroke="var(--loco-rim)" strokeWidth="0.8" />
      <rect x={cx - 0.6} y={cy - r + 1} width="1.2" height={(r - 1) * 2} rx="0.6" fill="var(--loco-rim)" />
      <circle cx={cx} cy={cy} r="1.8" fill="var(--loco-body)" />
    </g>
  );
}

/** Vagão de passageiros, desenhado a partir de x = 0. */
function Car({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="4" y="38" width="54" height="3.5" rx="1.5" fill="var(--loco-frame)" />
      <rect x="2" y="14" width="58" height="25" rx="5" fill="var(--loco-car)" />
      <rect x="6" y="11" width="50" height="4" rx="2" fill="var(--loco-roof)" />
      {[8, 22, 36].map((wx) => (
        <rect key={wx} x={wx} y="18" width="11" height="8" rx="2" fill="var(--loco-glass-light)" />
      ))}
      <rect x="2" y="29" width="58" height="3" fill="var(--loco-stripe)" />
      <rect x="-2" y="34" width="5" height="2.5" rx="1" fill="var(--loco-frame)" />
      <Wheel cx={14} r={4.8} />
      <Wheel cx={48} r={4.8} />
    </g>
  );
}

/**
 * Trem do curso (decorativo): locomotiva laranja com a faixa e o farol amarelos do logo,
 * de frente para a direita, com fumacinha opcional e vagões opcionais. `running` faz as
 * rodas girarem, a caixa balançar de leve e o farol pulsar (tudo some com movimento reduzido).
 * Cores próprias por variável (--loco-*), para funcionar em fundo claro e escuro.
 */
export function Locomotive({ className = "", running = false, steam = true, cars = 0 }: { className?: string; running?: boolean; steam?: boolean; cars?: number }) {
  const n = Math.max(0, Math.min(4, Math.floor(cars)));
  const offset = n * CAR_W;
  const width = LOCO_W + offset;
  return (
    <span aria-hidden="true" className={`loco relative inline-block ${running ? "loco-run" : ""} ${className}`}>
      {steam && (
        <span className="steam absolute top-0 block h-1 w-1" style={{ left: `${((offset + 31) / width) * 100}%` }}>
          <i />
          <i />
          <i />
        </span>
      )}
      <svg viewBox={`0 0 ${width} 52`} className="block h-auto w-full overflow-visible">
        {/* trilho */}
        <rect x="0" y="49" width={width} height="1.6" rx="0.8" fill="var(--loco-rail)" />
        <g className="loco-body">
          {Array.from({ length: n }, (_, i) => (
            <Car key={i} x={i * CAR_W} />
          ))}
          <g transform={`translate(${offset} 0)`}>
            {/* chassi e truques */}
            <rect x="8" y="36" width="110" height="4" rx="1.5" fill="var(--loco-frame)" />
            <rect x="17" y="39" width="28" height="4" rx="2" fill="var(--loco-frame)" />
            <rect x="77" y="39" width="28" height="4" rx="2" fill="var(--loco-frame)" />
            {/* chaminé e teto */}
            <rect x="28" y="3" width="7" height="8" rx="2" fill="var(--loco-roof)" />
            <rect x="16" y="8" width="78" height="5" rx="2.5" fill="var(--loco-roof)" />
            {/* caixa com nariz arredondado */}
            <path d="M15 12 H94 C109 12 120 21 123 33 V38 H10 V17 C10 14.2 12.2 12 15 12 Z" fill="var(--loco-body)" />
            {/* brilho no teto */}
            <path d="M16 15 H92" stroke="var(--loco-shine)" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
            {/* janelas laterais e porta */}
            <rect x="19" y="17" width="12" height="8" rx="2" fill="var(--loco-glass-light)" />
            <rect x="35" y="17" width="12" height="8" rx="2" fill="var(--loco-glass-light)" />
            <rect x="51" y="17" width="12" height="8" rx="2" fill="var(--loco-glass-light)" />
            <rect x="74" y="16" width="10" height="20" rx="2" fill="none" stroke="var(--loco-roof)" strokeWidth="1.2" />
            {/* para-brisa da cabine */}
            <path d="M99 16 C107.5 17 113.5 22 116.5 28 H99 Z" fill="var(--loco-glass)" />
            <path d="M102 18.5 L106 18.8" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
            {/* faixa amarela (o amarelo do logo) */}
            <path d="M10 29 H120.6 L121.4 32 H10 Z" fill="var(--loco-stripe)" />
            {/* farol */}
            <circle className="loco-glow" cx="119.5" cy="34.5" r="5" fill="var(--loco-light)" opacity="0.35" />
            <circle cx="119.5" cy="34.5" r="2.1" fill="var(--loco-light)" />
            {/* engate traseiro e limpa-trilhos */}
            <rect x="4" y="34" width="7" height="2.5" rx="1" fill="var(--loco-frame)" />
            <path d="M114 38 H124 L127 44 H117 Z" fill="var(--loco-frame)" />
            <Wheel cx={24} />
            <Wheel cx={38} />
            <Wheel cx={84} />
            <Wheel cx={98} />
          </g>
        </g>
      </svg>
    </span>
  );
}

import "./locomotive.css";

/** Largura de um vagão no desenho (unidades do viewBox). */
const CAR_W = 62;
const LOCO_W = 128;

/** Rodeiro: roda escura com raios, aro claro e cubo laranja (gira com `running`). */
function Wheel({ cx, cy = 43, r = 5.5 }: { cx: number; cy?: number; r?: number }) {
  return (
    <g className="loco-wheel">
      <circle cx={cx} cy={cy} r={r} fill="var(--loco-wheel)" />
      <circle cx={cx} cy={cy} r={r - 1.4} fill="none" stroke="var(--loco-rim)" strokeWidth="0.7" />
      <path d={`M${cx - r + 1.4} ${cy} H${cx + r - 1.4} M${cx} ${cy - r + 1.4} V${cy + r - 1.4}`} stroke="var(--loco-rim)" strokeWidth="0.8" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="1.7" fill="var(--loco-body)" />
    </g>
  );
}

/** Biela ligando duas rodas de um truque: gira em círculo junto com as rodas. */
function Rod({ x1, x2, cy = 43 }: { x1: number; x2: number; cy?: number }) {
  return (
    <g className="loco-rod">
      <rect x={x1 - 1} y={cy - 0.9} width={x2 - x1 + 2} height="1.8" rx="0.9" fill="var(--loco-rod)" />
      <circle cx={x1} cy={cy} r="1.1" fill="var(--loco-rod)" />
      <circle cx={x2} cy={cy} r="1.1" fill="var(--loco-rod)" />
    </g>
  );
}

/** Passageiro na janela (cabeça e ombros), balança de leve com o trem. */
function Rider({ x, y = 25, delay = 0 }: { x: number; y?: number; delay?: number }) {
  return (
    <g className="loco-rider" style={{ animationDelay: `${delay}s` }}>
      <circle cx={x} cy={y - 4} r="2" fill="var(--loco-rider)" />
      <path d={`M${x - 3.2} ${y} C${x - 3.2} ${y - 2.6} ${x + 3.2} ${y - 2.6} ${x + 3.2} ${y} Z`} fill="var(--loco-rider)" />
    </g>
  );
}

/** Vagão de passageiros, desenhado a partir de x = 0. */
function Car({ x, index }: { x: number; index: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="4" y="38" width="54" height="3.5" rx="1.5" fill="var(--loco-frame)" />
      <rect x="2" y="14" width="58" height="25" rx="5" fill="var(--loco-car)" />
      <rect x="6" y="11" width="50" height="4" rx="2" fill="var(--loco-roof)" />
      <path d="M6 16.5 H56" stroke="var(--loco-shine)" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
      {[8, 22, 36].map((wx, k) => (
        <g key={wx}>
          <rect x={wx} y="18" width="11" height="8" rx="2" fill="var(--loco-glass-light)" />
          {(k + index) % 2 === 0 && <Rider x={wx + 5.5} y={26} delay={k * 0.13} />}
        </g>
      ))}
      <rect x="2" y="29" width="58" height="3" fill="var(--loco-stripe)" />
      <rect x="-2" y="34" width="5" height="2.5" rx="1" fill="var(--loco-frame)" />
      <Wheel cx={14} r={4.8} />
      <Wheel cx={48} r={4.8} />
    </g>
  );
}

/**
 * Trem do curso (decorativo): locomotiva laranja com a faixa e o farol amarelos do logo, de frente para a
 * direita, com vagões opcionais. `running` liga o movimento: rodas e bielas girando, caixa balançando,
 * passageiros, fumaça indo para trás, linhas de velocidade e o facho do farol. Com movimento reduzido,
 * fica parado. Cores próprias por variável (--loco-*), para fundo claro e escuro.
 */
export function Locomotive({ className = "", running = false, steam = true, cars = 0 }: { className?: string; running?: boolean; steam?: boolean; cars?: number }) {
  const n = Math.max(0, Math.min(4, Math.floor(cars)));
  const offset = n * CAR_W;
  const width = LOCO_W + offset;
  return (
    <span aria-hidden="true" className={`loco relative inline-block ${running ? "loco-run" : ""} ${className}`}>
      {steam && (
        <span className="steam absolute top-0 block h-1 w-1" style={{ left: `${((offset + 31 + 14) / (width + 34)) * 100}%` }}>
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      <svg viewBox={`-14 0 ${width + 34} 52`} className="block h-auto w-full overflow-visible">
        <defs>
          <linearGradient id="loco-beam" x1="0" x2="1">
            <stop offset="0" stopColor="var(--loco-light)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--loco-light)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* sombra e trilho */}
        <ellipse cx={width / 2} cy="49.5" rx={width / 2 - 4} ry="2" fill="#000" opacity="0.18" />
        <rect x="-14" y="49" width={width + 34} height="1.6" rx="0.8" fill="var(--loco-rail)" />
        {/* linhas de velocidade atrás do trem */}
        <g className="loco-speed" stroke="var(--loco-speed)" strokeWidth="1.3" strokeLinecap="round">
          <path d="M-12 20 H-3" />
          <path d="M-13 28 H-1" />
          <path d="M-10 36 H-2" />
        </g>
        {/* facho do farol */}
        <path className="loco-beam" d={`M${offset + 120} 34.5 L${offset + 140} 27 V42 Z`} fill="url(#loco-beam)" />
        <g className="loco-body">
          {Array.from({ length: n }, (_, i) => (
            <Car key={i} x={i * CAR_W} index={i} />
          ))}
          <g transform={`translate(${offset} 0)`}>
            {/* chassi e truques */}
            <rect x="8" y="36" width="110" height="4" rx="1.5" fill="var(--loco-frame)" />
            <rect x="17" y="39" width="28" height="4" rx="2" fill="var(--loco-frame)" />
            <rect x="77" y="39" width="28" height="4" rx="2" fill="var(--loco-frame)" />
            {/* chaminé e teto */}
            <rect x="27" y="2.5" width="8" height="8.5" rx="2" fill="var(--loco-roof)" />
            <rect x="25.5" y="1.5" width="11" height="2.5" rx="1.2" fill="var(--loco-frame)" />
            <rect x="16" y="8" width="78" height="5" rx="2.5" fill="var(--loco-roof)" />
            {/* sino no teto */}
            <path d="M58 8 C58 5.2 63 5.2 63 8 Z" fill="var(--loco-stripe)" />
            {/* caixa com nariz arredondado */}
            <path d="M15 12 H94 C109 12 120 21 123 33 V38 H10 V17 C10 14.2 12.2 12 15 12 Z" fill="var(--loco-body)" />
            <path d="M16 15 H92" stroke="var(--loco-shine)" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
            {/* janelas com passageiros */}
            {[19, 35, 51].map((wx, k) => (
              <g key={wx}>
                <rect x={wx} y="17" width="12" height="8" rx="2" fill="var(--loco-glass-light)" />
                {k !== 1 && <Rider x={wx + 6} y={25} delay={0.2 + k * 0.11} />}
              </g>
            ))}
            <rect x="74" y="16" width="10" height="20" rx="2" fill="none" stroke="var(--loco-roof)" strokeWidth="1.2" />
            <circle cx="82" cy="26" r="0.8" fill="var(--loco-roof)" />
            {/* para-brisa com o maquinista */}
            <path d="M99 16 C107.5 17 113.5 22 116.5 28 H99 Z" fill="var(--loco-glass)" />
            <circle cx="104" cy="22.5" r="2" fill="var(--loco-rider-light)" />
            <path d="M101 28 C101 25.5 107 25.5 107 28 Z" fill="var(--loco-rider-light)" />
            <path d="M102 18.5 L106 18.8" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
            {/* faixa amarela (o amarelo do logo) */}
            <path d="M10 29 H120.6 L121.4 32 H10 Z" fill="var(--loco-stripe)" />
            {/* número do curso na lateral */}
            <text x="44" y="35.6" fontSize="4.2" fontWeight="900" fill="var(--loco-stripe)" fontFamily="inherit" letterSpacing="0.4">EFM</text>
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
            <Rod x1={24} x2={38} />
            <Rod x1={84} x2={98} />
          </g>
        </g>
      </svg>
    </span>
  );
}

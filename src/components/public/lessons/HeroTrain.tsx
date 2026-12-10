import type { CSSProperties } from "react";
import "./hero-train.css";

/**
 * Trem do topo da página Aulas (AULAS-003): composição de carga com locomotiva diesel-elétrica nas duas
 * pontas e três vagões plataforma com contêineres. Atravessa a tela para a direita e volta para a
 * esquerda sem virar (a locomotiva de trás vira a da frente); o farol acende na ponta que lidera e as
 * rodas giram no sentido do movimento. Só CSS (hero-train.css); com movimento reduzido fica parado.
 * Decorativo: aria-hidden.
 */

const LOCO_W = 150;
const WAGON_W = 118;
const GAP = 6;
const CONTAINERS = [
  { body: "#c63d0e", rib: "#a8330b" },
  { body: "#3d444e", rib: "#2a2f36" },
  { body: "#2f5d8a", rib: "#244a6f" },
];

function Wheel({ cx, r = 7 }: { cx: number; r?: number }) {
  return (
    <g className="ht-wheel">
      <circle cx={cx} cy={53} r={r} fill="#1b1e22" />
      <circle cx={cx} cy={53} r={r - 1.6} fill="none" stroke="#9aa1a9" strokeWidth="0.9" />
      <path d={`M${cx - r + 2} 53 H${cx + r - 2} M${cx} ${53 - r + 2} V${53 + r - 2}`} stroke="#9aa1a9" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx={cx} cy={53} r="1.8" fill="#e84e1b" />
    </g>
  );
}

/** Locomotiva virada para a direita, desenhada a partir de x = 0. `lamp` liga o farol desta ponta. */
function Locomotive({ lamp }: { lamp: "front" | "rear" }) {
  return (
    <g>
      {/* facho do farol (só aparece quando esta ponta lidera) */}
      <path className={`ht-beam ht-beam-${lamp}`} d="M147 24 L205 10 V40 Z" fill="url(#ht-beam)" />
      <g className="ht-body">
        {/* engates */}
        <rect x="-5" y="39.5" width="10" height="3.4" rx="1.2" fill="#1f2328" />
        <rect x="144" y="39.5" width="10" height="3.4" rx="1.2" fill="#1f2328" />
        {/* estrado, saia e tanque */}
        <rect x="4" y="37" width="142" height="7.5" rx="1.5" fill="#1f2328" />
        <rect x="4" y="43" width="142" height="1.6" fill="#ffd43b" />
        <rect x="63" y="44" width="24" height="8" rx="3.5" fill="#2a2f36" />
        {/* capô longo com portas e venezianas */}
        <rect x="10" y="14" width="97" height="24" rx="2.5" fill="#e84e1b" />
        <g stroke="#c63d0e" strokeWidth="0.9">
          {[22, 34, 46, 58, 70, 82, 94].map((x) => (
            <path key={x} d={`M${x} 16 V27`} />
          ))}
        </g>
        <g stroke="#7a2508" strokeWidth="0.8">
          {[74, 77, 80, 83, 86, 89, 92, 95, 98].map((x) => (
            <path key={x} d={`M${x} 17 V22`} />
          ))}
        </g>
        {/* teto: ventiladores, escapamento e buzina */}
        <rect x="12" y="11.5" width="93" height="3" rx="1.5" fill="#b8380c" />
        <ellipse cx="30" cy="11.6" rx="8" ry="2.2" fill="#2a2f36" />
        <ellipse cx="50" cy="11.6" rx="8" ry="2.2" fill="#2a2f36" />
        <rect x="76" y="6" width="5" height="6" rx="1" fill="#2a2f36" />
        {/* cabine com para-brisa inclinado */}
        <path d="M106 38 V8 Q106 3.5 110.5 3.5 H129 Q135 3.5 138 10 L146 28 V38 Z" fill="#e84e1b" />
        <rect x="104" y="2.5" width="28" height="2.4" rx="1.2" fill="#b8380c" />
        <rect x="111" y="8.5" width="13" height="11" rx="1.8" fill="#1f2933" />
        <path d="M112.5 10 L116 10" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
        <path d="M128 8.5 H132.5 Q135.5 8.5 137.3 13 L140.5 20.5 H128 Z" fill="#1f2933" />
        <path d="M129.5 10.5 L133 10.5" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" strokeLinecap="round" />
        <rect x="126" y="22" width="1.6" height="12" rx="0.8" fill="#b8380c" />
        {/* faixas amarela e escura (as cores do logo) */}
        <path d="M10 28 H141.6 L143 31.4 H10 Z" fill="#ffd43b" />
        <path d="M10 31.4 H143 L143.8 33.2 H10 Z" fill="#b8380c" />
        <text x="58" y="36.3" fontSize="3.6" fontWeight="900" fill="#ffd43b" fontFamily="inherit" letterSpacing="0.6">
          EFM
        </text>
        {/* corrimão do passadiço */}
        <path d="M8 26 H104" stroke="#f3f4f6" strokeWidth="0.8" />
        <g stroke="#f3f4f6" strokeWidth="0.7">
          {[8, 20, 32, 44, 56, 68, 80, 92, 104].map((x) => (
            <path key={x} d={`M${x} 26 V37`} />
          ))}
        </g>
        {/* farol, luzes baixas e lanterna */}
        <circle className={`ht-glow ht-glow-${lamp}`} cx="145" cy="24" r="5" fill="#ffe45c" opacity="0.45" />
        <circle cx="145" cy="24" r="2" fill="#ffe45c" />
        <circle cx="143.6" cy="35.4" r="1.1" fill="#ffe45c" />
        <circle cx="7.5" cy="34.6" r="1.1" fill="#ff5a4a" />
      </g>
      {/* truques e rodeiros */}
      <rect x="17" y="45.5" width="46" height="5" rx="2" fill="#2a2f36" />
      <rect x="87" y="45.5" width="46" height="5" rx="2" fill="#2a2f36" />
      <Wheel cx={28} />
      <Wheel cx={52} />
      <Wheel cx={98} />
      <Wheel cx={122} />
    </g>
  );
}

function Wagon({ body, rib }: { body: string; rib: string }) {
  return (
    <g>
      <g className="ht-body" style={{ animationDelay: "-0.17s" } as CSSProperties}>
        <rect x="-3" y="39.5" width="8" height="3.4" rx="1.2" fill="#1f2328" />
        <rect x="113" y="39.5" width="8" height="3.4" rx="1.2" fill="#1f2328" />
        <rect x="2" y="37" width="114" height="6.5" rx="1.5" fill="#1f2328" />
        <rect x="6" y="9" width="106" height="28.5" rx="1.5" fill={body} />
        <g stroke={rib} strokeWidth="1.1">
          {Array.from({ length: 16 }, (_, k) => 12 + k * 6.2).map((x) => (
            <path key={x} d={`M${x} 11.5 V35`} />
          ))}
        </g>
        <rect x="6" y="9" width="106" height="2.6" rx="1" fill={rib} />
        <rect x="6" y="34.8" width="106" height="2.6" fill={rib} />
        <path d="M107 13 V33 M109.5 13 V33" stroke="#f3f4f6" strokeOpacity="0.5" strokeWidth="0.8" />
      </g>
      <rect x="10" y="45.5" width="31" height="4.6" rx="2" fill="#2a2f36" />
      <rect x="77" y="45.5" width="31" height="4.6" rx="2" fill="#2a2f36" />
      <Wheel cx={18} r={6.4} />
      <Wheel cx={33} r={6.4} />
      <Wheel cx={85} r={6.4} />
      <Wheel cx={100} r={6.4} />
    </g>
  );
}

export function HeroTrain({ className = "" }: { className?: string }) {
  const width = LOCO_W * 2 + CONTAINERS.length * (WAGON_W + GAP) + GAP;
  const frontX = width - LOCO_W;
  return (
    <div aria-hidden="true" className={`ht-scene pointer-events-none ${className}`}>
      <div className="ht-track" />
      <div className="ht-train">
        <svg viewBox={`-8 -2 ${width + 70} 62`} className="block h-auto w-full overflow-visible">
          <defs>
            <linearGradient id="ht-beam" x1="0" x2="1">
              <stop offset="0" stopColor="#ffe45c" stopOpacity="0.6" />
              <stop offset="1" stopColor="#ffe45c" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* locomotiva de trás, espelhada: lidera na volta */}
          <g transform={`translate(${LOCO_W} 0) scale(-1 1)`}>
            <Locomotive lamp="rear" />
          </g>
          {CONTAINERS.map((c, k) => (
            <g key={c.body} transform={`translate(${LOCO_W + GAP + k * (WAGON_W + GAP)} 0)`}>
              <Wagon body={c.body} rib={c.rib} />
            </g>
          ))}
          <g transform={`translate(${frontX} 0)`}>
            <Locomotive lamp="front" />
          </g>
        </svg>
      </div>
    </div>
  );
}

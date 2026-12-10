import type { CSSProperties, ReactNode } from "react";
import type { EmblemKind } from "@/content/lesson-catalog";
import "./lessons.css";

export type { EmblemKind };

/**
 * Emblemas das disciplinas da página Aulas (AULAS-002/003). Cada emblema é montado em camadas, de baixo
 * para cima; ao passar o mouse (ou focar) no cartão, as camadas caem uma a uma, o conjunto "explode"
 * rápido e volta ao tamanho original (lessons.css). Parado, o emblema aparece completo; com movimento
 * reduzido, nunca anima. Decorativo: aria-hidden. Desenho novo: uma função aqui, o número de camadas em
 * LAYERS e o tom do fundo em EMBLEM_TONE.
 */

const C = {
  orange: "#e84e1b",
  orangeDeep: "#c63d0e",
  yellow: "#ffd43b",
  dark: "#141619",
  steel: "#3d444e",
  steelLight: "#a3aab3",
  concrete: "#c3c8ce",
  brown: "#8a5a3b",
  brownLight: "#c9935f",
  sand: "#d9b48a",
  white: "#ffffff",
  blue: "#1d5bb8",
  blueLight: "#9cc3ff",
  green: "#1b9e5a",
  red: "#d92d20",
  purple: "#5b2d91",
} as const;

/** Uma camada: `i` dá a ordem de queda; `dy` o quanto ela se afasta do centro na explosão. */
function L({ i, dy = 0, children }: { i: number; dy?: number; children: ReactNode }) {
  return (
    <g className="em-burst" style={{ "--dy": `${dy}px` } as CSSProperties}>
      <g className="em-layer" style={{ "--i": i } as CSSProperties}>
        {children}
      </g>
    </g>
  );
}

/** Eixos x/y com setas (Cálculo). */
function Axes() {
  return (
    <g stroke={C.steel} strokeWidth="2.4" strokeLinecap="round" fill="none">
      <path d="M18 100 H106 M100 95 L106 100 L100 105" />
      <path d="M22 104 V16 M17 22 L22 16 L27 22" />
    </g>
  );
}

/* ───────────────────────── Ciclo básico ───────────────────────── */

function Calculo1() {
  return (
    <>
      <L i={0} dy={6}>
        <Axes />
      </L>
      <L i={1} dy={2}>
        <path d="M24 88 C44 86 50 40 66 38 S92 70 104 24" fill="none" stroke={C.orange} strokeWidth="5" strokeLinecap="round" />
      </L>
      <L i={2} dy={-2}>
        <path d="M40 30 L94 46" stroke={C.dark} strokeWidth="3" strokeLinecap="round" />
      </L>
      <L i={3} dy={-5}>
        <circle cx="66" cy="38" r="6" fill={C.yellow} stroke={C.dark} strokeWidth="2.5" />
      </L>
      <L i={4} dy={-8}>
        <rect x="64" y="66" width="40" height="22" rx="6" fill={C.blue} />
        <text x="84" y="82" textAnchor="middle" fontSize="13" fontWeight="900" fill={C.white} fontFamily="inherit">
          f′(x)
        </text>
      </L>
    </>
  );
}

function Calculo2() {
  const bars = [32, 44, 56, 68, 80];
  const top = (x: number) => 78 - 34 * Math.sin(((x + 6 - 26) / 70) * Math.PI);
  return (
    <>
      <L i={0} dy={6}>
        <Axes />
      </L>
      {bars.map((x, k) => (
        <L key={x} i={1 + k} dy={2}>
          <rect x={x} y={top(x)} width="11" height={100 - top(x)} rx="1.5" fill={k % 2 ? "#ffb08f" : "#ff8a5b"} />
        </L>
      ))}
      <L i={6} dy={-3}>
        <path d="M26 78 C40 40 70 30 98 62" fill="none" stroke={C.orangeDeep} strokeWidth="4.5" strokeLinecap="round" />
      </L>
      <L i={7} dy={-8}>
        <text x="40" y="46" textAnchor="middle" fontSize="40" fontWeight="900" fill={C.blue} fontFamily="Georgia, serif" fontStyle="italic">
          ∫
        </text>
      </L>
    </>
  );
}

function Fisica1() {
  // plano inclinado com bloco e forças
  return (
    <>
      <L i={0} dy={7}>
        <path d="M10 102 H110 V96 L10 102 Z" fill={C.steel} />
        <path d="M14 100 L106 100 L106 46 Z" fill={C.sand} />
        <path d="M92 100 A14 14 0 0 0 90 92" fill="none" stroke={C.steel} strokeWidth="2" />
      </L>
      <L i={1} dy={2}>
        <g transform="rotate(-30.4 62 62)">
          <rect x="48" y="46" width="28" height="20" rx="3" fill={C.orange} />
          <rect x="52" y="50" width="20" height="3" rx="1.5" fill="#ffb08f" />
        </g>
      </L>
      <L i={2} dy={-2}>
        <g stroke={C.dark} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M66 62 V96 M61 90 L66 96 L71 90" />
        </g>
      </L>
      <L i={3} dy={-5}>
        <g stroke={C.blue} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M60 48 L44 20 M42 28 L44 20 L52 22" />
        </g>
      </L>
      <L i={4} dy={-8}>
        <text x="94" y="30" textAnchor="middle" fontSize="15" fontWeight="900" fill={C.purple} fontFamily="inherit">
          F=ma
        </text>
      </L>
    </>
  );
}

function Fisica2() {
  // oscilação (mola e massa), onda e termômetro
  return (
    <>
      <L i={0} dy={7}>
        <path d="M10 92 C22 76 34 76 46 92 S70 108 82 92 S106 76 110 84" fill="none" stroke={C.blue} strokeWidth="4" strokeLinecap="round" />
      </L>
      <L i={1} dy={4}>
        <rect x="26" y="12" width="68" height="7" rx="3.5" fill={C.steel} />
      </L>
      <L i={2} dy={0}>
        <path d="M60 19 V24 L50 28 L70 34 L50 40 L70 46 L50 52 L60 56 V60" fill="none" stroke={C.steel} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </L>
      <L i={3} dy={-3}>
        <rect x="46" y="58" width="28" height="18" rx="4" fill={C.orange} />
        <text x="60" y="71.5" textAnchor="middle" fontSize="11" fontWeight="900" fill={C.white} fontFamily="inherit">
          m
        </text>
      </L>
      <L i={4} dy={-6}>
        <rect x="94" y="30" width="8" height="34" rx="4" fill={C.white} stroke={C.steel} strokeWidth="2" />
        <rect x="96.5" y="44" width="3" height="18" rx="1.5" fill={C.red} />
        <circle cx="98" cy="66" r="6" fill={C.red} stroke={C.steel} strokeWidth="2" />
      </L>
    </>
  );
}

function Fisica3() {
  // ímã em ferradura, linhas de campo e faísca
  return (
    <>
      <L i={0} dy={7}>
        <g fill="none" stroke={C.blueLight} strokeWidth="2.2" strokeDasharray="4 4">
          <path d="M38 96 C10 96 10 40 40 40" />
          <path d="M82 96 C110 96 110 40 80 40" />
          <path d="M40 104 C0 104 2 30 44 30" />
          <path d="M80 104 C120 104 118 30 76 30" />
        </g>
      </L>
      <L i={1} dy={3}>
        <path d="M34 50 V74 A26 26 0 0 0 86 74 V50 H72 V74 A12 12 0 0 1 48 74 V50 Z" fill={C.red} />
      </L>
      <L i={2} dy={0}>
        <rect x="34" y="40" width="14" height="12" fill={C.concrete} />
        <rect x="72" y="40" width="14" height="12" fill={C.concrete} />
        <text x="41" y="50" textAnchor="middle" fontSize="9" fontWeight="900" fill={C.dark} fontFamily="inherit">
          N
        </text>
        <text x="79" y="50" textAnchor="middle" fontSize="9" fontWeight="900" fill={C.dark} fontFamily="inherit">
          S
        </text>
      </L>
      <L i={3} dy={-8}>
        <path d="M64 6 L50 28 H60 L54 42 L72 20 H62 Z" fill={C.yellow} stroke={C.orangeDeep} strokeWidth="2" strokeLinejoin="round" />
      </L>
    </>
  );
}

/* ───────────────────────── Via e veículos ───────────────────────── */

/** Via em perspectiva: plataforma, lastro, dormentes um a um, trilhos e fixações. */
function Via() {
  const sleepers = Array.from({ length: 6 }, (_, k) => ({ y: 88 - k * 11, hw: 40 - k * 4.2, h: 7 - k * 0.75 }));
  const railX = (y: number, side: -1 | 1) => 60 + side * (24 - ((94 - y) / 68) * 16);
  const stones: Array<[number, number]> = [
    [24, 94], [34, 90], [46, 95], [62, 92], [76, 95], [90, 91], [98, 95], [30, 80], [92, 80], [38, 68], [84, 68], [42, 56], [80, 56], [46, 44], [76, 44],
  ];
  return (
    <>
      <L i={0} dy={9}>
        <path d="M2 100 L36 22 H84 L118 100 Z" fill={C.brownLight} />
        <path d="M2 100 H118 V112 H2 Z" fill={C.brown} />
        <path d="M10 106 H30 M44 108 H66 M80 105 H108" stroke="#6e4329" strokeWidth="2" strokeLinecap="round" />
      </L>
      <L i={1} dy={6}>
        <path d="M12 98 L42 24 H78 L108 98 Z" fill="#b4bac2" />
        <path d="M12 98 H108 V104 H12 Z" fill="#8b939c" />
        {stones.map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={cy > 85 ? 2.2 : 1.6} fill="#7c848e" />
        ))}
      </L>
      {sleepers.map((s, k) => (
        <L key={s.y} i={2 + k} dy={3 - k * 0.6}>
          <rect x={60 - s.hw} y={s.y - s.h} width={s.hw * 2} height={s.h} rx="1.5" fill={C.concrete} />
          <rect x={60 - s.hw} y={s.y - s.h * 0.35} width={s.hw * 2} height={s.h * 0.35} rx="1" fill="#9aa1a9" />
        </L>
      ))}
      <L i={8} dy={-5}>
        {([-1, 1] as const).map((side) => {
          const xb = railX(96, side);
          const xt = railX(24, side);
          return (
            <g key={side}>
              <path d={`M${xb - 3.4} 96 L${xb + 3.4} 96 L${xt + 1.3} 24 L${xt - 1.3} 24 Z`} fill={C.steel} />
              <path d={`M${xb - side * 1.2} 95 L${xt - side * 0.4} 25`} stroke="#e9ecef" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          );
        })}
      </L>
      <L i={9} dy={-8}>
        {sleepers.map((s) =>
          ([-1, 1] as const).map((side) => {
            const x = railX(s.y - s.h / 2, side);
            const w = (2.2 - (88 - s.y) * 0.015) * 1.6;
            return (
              <g key={`${s.y}${side}`} fill={C.orange}>
                <rect x={x - 3 - w} y={s.y - s.h * 0.8} width={w} height={s.h * 0.55} rx="0.6" />
                <rect x={x + 3} y={s.y - s.h * 0.8} width={w} height={s.h * 0.55} rx="0.6" />
              </g>
            );
          }),
        )}
      </L>
    </>
  );
}

function Locomotiva() {
  return (
    <>
      <L i={0} dy={8}>
        <rect x="4" y="96" width="112" height="4" rx="2" fill={C.steel} />
        {[10, 26, 42, 58, 74, 90, 106].map((x) => (
          <rect key={x} x={x - 4} y="100" width="8" height="5" rx="1" fill={C.brown} />
        ))}
      </L>
      <L i={1} dy={5}>
        {[24, 40, 80, 96].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="88" r="8" fill="#2a201b" />
            <circle cx={cx} cy="88" r="5.5" fill="none" stroke="#c9b8ad" strokeWidth="1.2" />
            <circle cx={cx} cy="88" r="2" fill={C.orange} />
          </g>
        ))}
        <rect x="18" y="82" width="28" height="3" rx="1.5" fill="#d9cfc8" />
        <rect x="74" y="82" width="28" height="3" rx="1.5" fill="#d9cfc8" />
      </L>
      <L i={2} dy={2}>
        <rect x="8" y="74" width="104" height="7" rx="2" fill="#3a2a22" />
        <rect x="52" y="80" width="18" height="7" rx="3" fill="#3a2a22" />
      </L>
      <L i={3} dy={-1}>
        <path d="M14 40 H84 C98 40 108 50 111 62 V75 H10 V44 C10 41.8 11.8 40 14 40 Z" fill={C.orange} />
        <path d="M10 64 H110.4 L111 69 H10 Z" fill={C.yellow} />
        <g stroke="#b8380c" strokeWidth="1.4">
          {[16, 21, 26, 31, 36, 41].map((x) => (
            <path key={x} d={`M${x} 46 V58`} />
          ))}
        </g>
      </L>
      <L i={4} dy={-4}>
        <rect x="50" y="46" width="12" height="9" rx="2" fill="#fff1e6" />
        <rect x="68" y="45" width="10" height="18" rx="2" fill="none" stroke="#b8380c" strokeWidth="1.6" />
        <path d="M88 45 C97 46 103 51 106 57 H88 Z" fill="#1f2933" />
        <path d="M6 72 H114" stroke="#d9cfc8" strokeWidth="1.4" />
      </L>
      <L i={5} dy={-7}>
        <rect x="14" y="34" width="72" height="7" rx="3.5" fill="#b8380c" />
        <circle cx="30" cy="34" r="4" fill={C.steel} />
        <circle cx="44" cy="34" r="4" fill={C.steel} />
        <rect x="58" y="27" width="9" height="9" rx="2" fill="#b8380c" />
      </L>
      <L i={6} dy={-9}>
        <path d="M110 66 L120 60 V80 Z" fill={C.yellow} opacity="0.35" />
        <circle cx="108" cy="70" r="3.2" fill="#ffe45c" />
      </L>
    </>
  );
}

function Vagoes() {
  return (
    <>
      <L i={0} dy={8}>
        <rect x="4" y="96" width="112" height="4" rx="2" fill={C.steel} />
        {[10, 26, 42, 58, 74, 90, 106].map((x) => (
          <rect key={x} x={x - 4} y="100" width="8" height="5" rx="1" fill={C.brown} />
        ))}
      </L>
      <L i={1} dy={5}>
        {[22, 36, 84, 98].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="89" r="6.5" fill="#2a201b" />
            <circle cx={cx} cy="89" r="2" fill={C.concrete} />
          </g>
        ))}
        <rect x="16" y="82" width="26" height="4" rx="2" fill={C.steel} />
        <rect x="78" y="82" width="26" height="4" rx="2" fill={C.steel} />
      </L>
      <L i={2} dy={2}>
        <rect x="8" y="76" width="104" height="6" rx="2" fill={C.dark} />
        <rect x="2" y="77" width="7" height="3" rx="1" fill={C.dark} />
        <rect x="111" y="77" width="7" height="3" rx="1" fill={C.dark} />
      </L>
      <L i={3} dy={-2}>
        <path d="M12 42 H108 L100 76 H20 Z" fill={C.steel} />
        <g stroke="#59616c" strokeWidth="2">
          {[30, 46, 62, 78, 92].map((x) => (
            <path key={x} d={`M${x} 44 V74`} />
          ))}
        </g>
        <rect x="12" y="40" width="96" height="5" rx="2" fill="#59616c" />
      </L>
      <L i={4} dy={-7}>
        <path d="M16 41 C26 24 40 22 52 30 C62 18 80 20 88 30 C96 26 104 32 106 41 Z" fill={C.brown} />
        {[[30, 34], [46, 30], [62, 28], [78, 30], [94, 36], [38, 38], [70, 36]].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.4" fill="#6e4329" />
        ))}
      </L>
    </>
  );
}

function Dinamica() {
  // seção em curva: via superelevada, veículo inclinado e forças
  return (
    <>
      <L i={0} dy={8}>
        <path d="M8 104 H112 V96 L8 104 Z" fill={C.brown} />
        <path d="M14 100 L106 92 L94 80 L24 86 Z" fill="#b4bac2" />
      </L>
      <L i={1} dy={4}>
        <g transform="rotate(-6 60 80)">
          <rect x="22" y="76" width="76" height="6" rx="2" fill={C.concrete} />
          <rect x="32" y="70" width="8" height="6" rx="1" fill={C.steel} />
          <rect x="80" y="70" width="8" height="6" rx="1" fill={C.steel} />
        </g>
      </L>
      <L i={2} dy={0}>
        <g transform="rotate(-6 60 50)">
          <rect x="26" y="26" width="68" height="40" rx="8" fill={C.orange} />
          <rect x="32" y="32" width="18" height="12" rx="2" fill="#fff1e6" />
          <rect x="54" y="32" width="18" height="12" rx="2" fill="#fff1e6" />
          <rect x="26" y="52" width="68" height="4" fill={C.yellow} />
        </g>
      </L>
      <L i={3} dy={-4}>
        <g stroke={C.blue} strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M60 48 H108 M101 42 L108 48 L101 54" />
        </g>
      </L>
      <L i={4} dy={-8}>
        <g stroke={C.dark} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M60 48 V78 M54 72 L60 78 L66 72" />
        </g>
        <text x="16" y="20" fontSize="13" fontWeight="900" fill={C.purple} fontFamily="inherit">
          v²/R
        </text>
      </L>
    </>
  );
}

function Roda() {
  return (
    <>
      <L i={0} dy={8}>
        <rect x="6" y="100" width="108" height="5" rx="2" fill={C.steel} />
        <rect x="6" y="98" width="108" height="3" rx="1.5" fill="#e9ecef" />
      </L>
      <L i={1} dy={4}>
        <circle cx="60" cy="68" r="31" fill="#2a201b" />
        <circle cx="60" cy="68" r="27" fill="#3a2a22" />
        <circle cx="60" cy="68" r="19" fill="none" stroke="#c9b8ad" strokeWidth="2" />
        <g stroke="#c9b8ad" strokeWidth="2.4" strokeLinecap="round">
          {[0, 60, 120].map((a) => (
            <path key={a} d="M60 52 V84" transform={`rotate(${a} 60 68)`} />
          ))}
        </g>
      </L>
      <L i={2} dy={0}>
        <rect x="48" y="58" width="24" height="20" rx="4" fill={C.orange} />
        <circle cx="60" cy="68" r="4" fill={C.yellow} />
      </L>
      <L i={3} dy={-4}>
        <path d="M50 56 L70 52 L50 48 L70 44 L50 40 L70 36 L50 32" fill="none" stroke={C.blue} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round" />
      </L>
      <L i={4} dy={-8}>
        <rect x="14" y="20" width="92" height="12" rx="4" fill={C.steel} />
        <rect x="14" y="20" width="92" height="4" rx="2" fill="#59616c" />
      </L>
    </>
  );
}

/* ───────────────────────── Sistemas ───────────────────────── */

function Sinalizacao() {
  return (
    <>
      <L i={0} dy={8}>
        <rect x="20" y="104" width="80" height="6" rx="3" fill={C.steel} />
        <rect x="52" y="96" width="16" height="10" rx="2" fill="#59616c" />
      </L>
      <L i={1} dy={5}>
        <rect x="57" y="40" width="6" height="58" fill={C.steel} />
      </L>
      <L i={2} dy={1}>
        <rect x="42" y="6" width="36" height="64" rx="10" fill={C.dark} />
      </L>
      <L i={3} dy={-3}>
        <circle cx="60" cy="20" r="7" fill="#5a1410" />
        <circle cx="60" cy="38" r="7" fill="#5a4a10" />
        <circle cx="60" cy="56" r="11" fill={C.green} opacity="0.3" />
        <circle cx="60" cy="56" r="7" fill="#3ee08a" />
      </L>
      <L i={4} dy={-8}>
        <g fill="none" stroke={C.blue} strokeWidth="3" strokeLinecap="round">
          <path d="M86 26 A12 12 0 0 1 86 46" />
          <path d="M94 18 A22 22 0 0 1 94 54" />
          <path d="M34 26 A12 12 0 0 0 34 46" />
          <path d="M26 18 A22 22 0 0 0 26 54" />
        </g>
      </L>
    </>
  );
}

function Operacao() {
  // gráfico de trens (espaço x tempo) num painel do centro de controle
  return (
    <>
      <L i={0} dy={8}>
        <rect x="48" y="94" width="24" height="10" fill={C.steel} />
        <rect x="34" y="102" width="52" height="6" rx="3" fill={C.steel} />
      </L>
      <L i={1} dy={4}>
        <rect x="8" y="14" width="104" height="80" rx="8" fill={C.dark} />
      </L>
      <L i={2} dy={1}>
        <g stroke="#2e343b" strokeWidth="1.4">
          {[30, 46, 62, 78].map((y) => (
            <path key={y} d={`M16 ${y} H104`} />
          ))}
          {[34, 54, 74, 94].map((x) => (
            <path key={x} d={`M${x} 22 V86`} />
          ))}
        </g>
      </L>
      <L i={3} dy={-3}>
        <g strokeWidth="3.6" strokeLinecap="round" fill="none">
          <path d="M18 84 L50 30" stroke={C.orange} />
          <path d="M42 84 L74 30" stroke={C.yellow} />
          <path d="M66 84 L98 30" stroke="#3ee08a" />
          <path d="M100 82 L70 30" stroke={C.blueLight} />
        </g>
      </L>
      <L i={4} dy={-8}>
        <circle cx="96" cy="16" r="12" fill={C.white} stroke={C.steel} strokeWidth="3" />
        <path d="M96 9 V16 L101 19" stroke={C.dark} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </L>
    </>
  );
}

function Tracao() {
  return (
    <>
      <L i={0} dy={8}>
        <rect x="4" y="104" width="112" height="4" rx="2" fill={C.steel} />
        {[20, 36, 84, 100].map((cx) => (
          <circle key={cx} cx={cx} cy="98" r="5.5" fill="#2a201b" />
        ))}
      </L>
      <L i={1} dy={5}>
        <rect x="8" y="60" width="104" height="34" rx="8" fill={C.orange} />
        <rect x="16" y="68" width="16" height="12" rx="2" fill="#fff1e6" />
        <rect x="38" y="68" width="16" height="12" rx="2" fill="#fff1e6" />
        <rect x="60" y="68" width="16" height="12" rx="2" fill="#fff1e6" />
        <rect x="8" y="84" width="104" height="4" fill={C.yellow} />
      </L>
      <L i={2} dy={1}>
        <rect x="6" y="8" width="5" height="54" fill={C.steel} />
        <rect x="6" y="12" width="26" height="3" fill={C.steel} />
      </L>
      <L i={3} dy={-3}>
        <path d="M10 22 C40 32 80 32 116 22" fill="none" stroke={C.steel} strokeWidth="1.6" />
        <path d="M10 30 H116" stroke={C.dark} strokeWidth="2.2" />
        <g stroke={C.steel} strokeWidth="1.2">
          {[40, 60, 80].map((x) => (
            <path key={x} d={`M${x} 27 V30`} />
          ))}
        </g>
      </L>
      <L i={4} dy={-5}>
        <g fill="none" stroke={C.dark} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M60 60 L48 46 L60 32 L72 46 Z" />
          <path d="M50 31 H70" strokeWidth="3" strokeLinecap="round" />
        </g>
        <rect x="52" y="58" width="16" height="4" rx="1" fill={C.dark} />
      </L>
      <L i={5} dy={-9}>
        <path d="M78 34 L70 46 H76 L71 56 L84 42 H78 L82 34 Z" fill={C.yellow} stroke={C.orangeDeep} strokeWidth="1.6" strokeLinejoin="round" />
      </L>
    </>
  );
}

/* ───────────────────────── Manutenção e gestão ───────────────────────── */

function Gear({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  return (
    <g fill={fill}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x={cx - r * 0.22} y={cy - r * 1.28} width={r * 0.44} height={r * 0.5} rx={r * 0.08} transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r * 0.4} fill="#f4f1ec" />
    </g>
  );
}

function Wrench({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path d="M0 -6 H58 V6 H0 Z" fill={C.orange} />
      <path d="M58 -14 A16 16 0 1 1 58 14 L64 6 V-6 Z" fill={C.orange} />
      <path d="M68 -6 H82 V6 H68 Z" fill="#f4f1ec" />
      <circle cx="8" cy="0" r="3" fill="#f4f1ec" />
    </g>
  );
}

function Manutencao1() {
  return (
    <>
      <L i={0} dy={6}>
        <Gear cx={48} cy={60} r={26} fill={C.steel} />
      </L>
      <L i={1} dy={3}>
        <Gear cx={88} cy={34} r={14} fill={C.steelLight} />
      </L>
      <L i={2} dy={-2}>
        <Wrench transform="translate(16 98) rotate(-42)" />
      </L>
      <L i={3} dy={-8}>
        <circle cx="94" cy="92" r="14" fill={C.green} />
        <path d="M87 92 L92 97 L101 86" fill="none" stroke={C.white} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </L>
    </>
  );
}

function Manutencao2() {
  // inspeção programada: prancheta com itens marcados e chave
  return (
    <>
      <L i={0} dy={7}>
        <rect x="20" y="14" width="66" height="94" rx="8" fill={C.brownLight} />
        <rect x="26" y="22" width="54" height="80" rx="4" fill={C.white} />
        <rect x="40" y="8" width="26" height="12" rx="4" fill={C.steel} />
      </L>
      {[38, 58, 78].map((y, k) => (
        <L key={y} i={1 + k} dy={3 - k * 2}>
          <rect x="32" y={y - 6} width="12" height="12" rx="2.5" fill="none" stroke={C.steel} strokeWidth="2" />
          <path d={`M34.5 ${y} L37.5 ${y + 3} L43 ${y - 4}`} fill="none" stroke={C.green} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="50" y={y - 2} width="24" height="4" rx="2" fill={C.steelLight} />
        </L>
      ))}
      <L i={4} dy={-8}>
        <Wrench transform="translate(66 108) rotate(-62) scale(0.72)" />
      </L>
    </>
  );
}

function Acidentes() {
  // investigação: via, triângulo de alerta e lupa
  return (
    <>
      <L i={0} dy={8}>
        <rect x="4" y="100" width="112" height="4" rx="2" fill={C.steel} />
        <rect x="4" y="108" width="112" height="4" rx="2" fill={C.steel} />
        {[14, 32, 50, 68, 86, 104].map((x) => (
          <rect key={x} x={x - 4} y="97" width="8" height="18" rx="1.5" fill={C.brown} />
        ))}
      </L>
      <L i={1} dy={4}>
        <path d="M50 10 L92 84 H8 Z" fill={C.yellow} stroke={C.dark} strokeWidth="4" strokeLinejoin="round" />
      </L>
      <L i={2} dy={0}>
        <rect x="46.5" y="36" width="7" height="26" rx="3.5" fill={C.dark} />
        <circle cx="50" cy="71" r="4" fill={C.dark} />
      </L>
      <L i={3} dy={-8}>
        <circle cx="88" cy="50" r="17" fill="#e4ecfa" fillOpacity="0.85" stroke={C.blue} strokeWidth="5" />
        <path d="M100 62 L112 76" stroke={C.blue} strokeWidth="7" strokeLinecap="round" />
      </L>
    </>
  );
}

function Gestao() {
  const bars = [
    { x: 22, h: 26 },
    { x: 44, h: 42 },
    { x: 66, h: 56 },
    { x: 88, h: 72 },
  ];
  return (
    <>
      <L i={0} dy={8}>
        <rect x="12" y="98" width="98" height="4" rx="2" fill={C.steel} />
      </L>
      {bars.map((b, k) => (
        <L key={b.x} i={1 + k} dy={4 - k * 2}>
          <rect x={b.x} y={98 - b.h} width="16" height={b.h} rx="3" fill={k === bars.length - 1 ? C.orange : C.steelLight} />
        </L>
      ))}
      <L i={5} dy={-8}>
        <path d="M18 64 L44 50 L64 56 L100 22" fill="none" stroke={C.green} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M88 20 H102 V34" fill="none" stroke={C.green} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </L>
    </>
  );
}

function Intro() {
  // mapa de linhas: rotas, estações e o marcador
  return (
    <>
      <L i={0} dy={7}>
        <path d="M14 30 C30 10 70 8 96 20 C116 30 112 70 100 90 C84 112 34 110 18 90 C6 74 4 44 14 30 Z" fill="#e3f3e9" stroke="#b7dcc6" strokeWidth="2" />
      </L>
      <L i={1} dy={3}>
        <path d="M20 84 C40 80 44 56 60 54 S90 40 102 26" fill="none" stroke={C.orange} strokeWidth="6" strokeLinecap="round" />
      </L>
      <L i={2} dy={0}>
        <path d="M24 34 C44 44 56 60 60 54 S78 80 98 86" fill="none" stroke={C.blue} strokeWidth="6" strokeLinecap="round" />
      </L>
      <L i={3} dy={-4}>
        {[
          [20, 84],
          [60, 54],
          [102, 26],
          [24, 34],
          [98, 86],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={cx === 60 ? 8 : 5.5} fill={C.white} stroke={C.dark} strokeWidth="3" />
        ))}
      </L>
      <L i={4} dy={-8}>
        <path d="M60 6 C51 6 46 13 46 20 C46 30 60 42 60 42 C60 42 74 30 74 20 C74 13 69 6 60 6 Z" fill={C.orangeDeep} />
        <circle cx="60" cy="20" r="5" fill={C.white} />
      </L>
    </>
  );
}

/** Sem desenho próprio: placa de estação com a sigla da disciplina sobre um trecho de via. */
function Generico({ code }: { code: string }) {
  const label = (code || "?").slice(0, 4).toUpperCase();
  return (
    <>
      <L i={0} dy={8}>
        <rect x="8" y="94" width="104" height="4" rx="2" fill={C.steel} />
        <rect x="8" y="104" width="104" height="4" rx="2" fill={C.steel} />
        {[16, 32, 48, 64, 80, 96].map((x) => (
          <rect key={x} x={x} y="91" width="8" height="20" rx="1.5" fill={C.brown} />
        ))}
      </L>
      <L i={1} dy={4}>
        <rect x="56" y="58" width="8" height="34" rx="2" fill="#565e69" />
      </L>
      <L i={2} dy={0}>
        <rect x="18" y="20" width="84" height="42" rx="10" fill={C.orangeDeep} />
        <rect x="23" y="25" width="74" height="32" rx="7" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
      </L>
      <L i={3} dy={-6}>
        <text x="60" y="49" textAnchor="middle" fontSize={label.length > 2 ? 18 : 22} fontWeight="900" fill="#fff" fontFamily="inherit" letterSpacing="1">
          {label}
        </text>
      </L>
    </>
  );
}

/** Camadas de cada emblema (define quando a "explosão" acontece: logo depois da última cair). */
const LAYERS: Record<EmblemKind, number> = {
  calculo1: 5,
  calculo2: 8,
  fisica1: 5,
  fisica2: 5,
  fisica3: 4,
  intro: 5,
  via: 10,
  locomotiva: 7,
  vagoes: 5,
  dinamica: 5,
  roda: 5,
  sinalizacao: 5,
  operacao: 5,
  tracao: 6,
  manutencao1: 4,
  manutencao2: 5,
  acidentes: 4,
  gestao: 6,
  generico: 4,
};

/** Tom do fundo do emblema por família (lessons.css). */
export const EMBLEM_TONE: Record<EmblemKind, "math" | "physics" | "track" | "rolling" | "systems" | "ops"> = {
  calculo1: "math",
  calculo2: "math",
  fisica1: "physics",
  fisica2: "physics",
  fisica3: "physics",
  intro: "systems",
  via: "track",
  locomotiva: "rolling",
  vagoes: "rolling",
  dinamica: "rolling",
  roda: "rolling",
  sinalizacao: "systems",
  operacao: "systems",
  tracao: "systems",
  manutencao1: "ops",
  manutencao2: "ops",
  acidentes: "ops",
  gestao: "ops",
  generico: "ops",
};

/** Intervalo entre camadas (s); a explosão vem logo depois da última. */
const STEP = 0.07;

function Body({ kind, code }: { kind: EmblemKind; code: string }) {
  switch (kind) {
    case "calculo1":
      return <Calculo1 />;
    case "calculo2":
      return <Calculo2 />;
    case "fisica1":
      return <Fisica1 />;
    case "fisica2":
      return <Fisica2 />;
    case "fisica3":
      return <Fisica3 />;
    case "intro":
      return <Intro />;
    case "via":
      return <Via />;
    case "locomotiva":
      return <Locomotiva />;
    case "vagoes":
      return <Vagoes />;
    case "dinamica":
      return <Dinamica />;
    case "roda":
      return <Roda />;
    case "sinalizacao":
      return <Sinalizacao />;
    case "operacao":
      return <Operacao />;
    case "tracao":
      return <Tracao />;
    case "manutencao1":
      return <Manutencao1 />;
    case "manutencao2":
      return <Manutencao2 />;
    case "acidentes":
      return <Acidentes />;
    case "gestao":
      return <Gestao />;
    default:
      return <Generico code={code} />;
  }
}

export function DisciplineEmblem({ kind, code = "", className = "" }: { kind: EmblemKind; code?: string; className?: string }) {
  const burst = (LAYERS[kind] - 1) * STEP + 0.26;
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className={`em-svg block overflow-visible ${className}`}
      data-emblem={kind}
      style={{ "--burst-at": `${burst}s`, "--step": `${STEP}s` } as CSSProperties}
    >
      <Body kind={kind} code={code} />
    </svg>
  );
}

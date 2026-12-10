import type { CSSProperties, ReactNode } from "react";
import "./lessons.css";

/**
 * Emblemas das disciplinas da página Aulas (AULAS-002). Cada emblema é montado em camadas, de baixo para
 * cima; ao passar o mouse (ou focar) no cartão, as camadas caem uma a uma, o conjunto "explode" rápido e
 * volta ao tamanho original (lessons.css). Parado, o emblema aparece completo; com movimento reduzido,
 * nunca anima. Decorativo: aria-hidden.
 *
 * Disciplina nova: acrescente o desenho aqui e a regra em `emblemKind`. Sem desenho próprio, a
 * disciplina recebe o emblema genérico com a sigla.
 */
export type EmblemKind = "via" | "locomotiva" | "generico";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function emblemKind(code: string, name: string): EmblemKind {
  const n = norm(`${code} ${name}`);
  if (/\bvp\b|via permanente/.test(n)) return "via";
  if (/locomotiv|material rodante|tracao/.test(n)) return "locomotiva";
  return "generico";
}

/** Uma camada: `i` dá a ordem de queda; `dy` o quanto ela se afasta do centro na explosão. */
function Layer({ i, dy, children }: { i: number; dy: number; children: ReactNode }) {
  return (
    <g className="em-burst" style={{ "--dy": `${dy}px` } as CSSProperties}>
      <g className="em-layer" style={{ "--i": i } as CSSProperties}>
        {children}
      </g>
    </g>
  );
}

/** Seção transversal da via: subleito, sublastro, lastro, dormente, trilhos, fixações e rodeiro. */
function ViaPermanente() {
  const stones = [
    [38, 70], [46, 66], [54, 72], [62, 67], [70, 72], [78, 66], [84, 71], [50, 75], [66, 76], [42, 75], [76, 76], [58, 63],
  ];
  return (
    <>
      <Layer i={0} dy={9}>
        <rect x="6" y="88" width="108" height="24" rx="4" fill="#8a5a3b" />
        <path d="M14 96 H34 M44 103 H70 M80 96 H104 M20 107 H36 M86 106 H100" stroke="#6e4329" strokeWidth="2" strokeLinecap="round" />
      </Layer>
      <Layer i={1} dy={6}>
        <path d="M14 89 L26 77 H94 L106 89 Z" fill="#c9935f" />
      </Layer>
      <Layer i={2} dy={3}>
        <path d="M24 78 L38 60 H82 L96 78 Z" fill="#a3aab3" />
        {stones.map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.1" fill="#7c848e" />
        ))}
      </Layer>
      <Layer i={3} dy={0}>
        <rect x="28" y="53" width="64" height="8" rx="2" fill="#c3c8ce" />
        <rect x="28" y="58" width="64" height="3" rx="1.5" fill="#9aa1a9" />
      </Layer>
      <Layer i={4} dy={-3}>
        {[36, 74].map((x) => (
          <g key={x} fill="#3d444e">
            <rect x={x} y="50" width="12" height="3.2" rx="1" />
            <rect x={x + 4.6} y="42" width="2.8" height="9" />
            <rect x={x + 2} y="37" width="8" height="5.5" rx="1.5" />
            <rect x={x + 2.6} y="37.4" width="6.8" height="1.6" rx="0.8" fill="#dfe3e8" />
          </g>
        ))}
      </Layer>
      <Layer i={5} dy={-5}>
        {[36, 74].map((x) => (
          <g key={x} fill="#e84e1b">
            <path d={`M${x - 3} 53 Q${x - 3} 47 ${x + 2} 49 L${x + 2} 51 Q${x - 1} 51 ${x - 1} 53 Z`} />
            <path d={`M${x + 15} 53 Q${x + 15} 47 ${x + 10} 49 L${x + 10} 51 Q${x + 13} 51 ${x + 13} 53 Z`} />
          </g>
        ))}
      </Layer>
      <Layer i={6} dy={-9}>
        {/* rodeiro em corte: eixo e duas rodas apoiadas no boleto, com o friso por dentro da via */}
        <rect x="46" y="21" width="28" height="4.5" rx="2" fill="#e84e1b" />
        {[
          { x: 36, flange: 46 },
          { x: 74, flange: 73 },
        ].map(({ x, flange }) => (
          <g key={x} fill="#141619">
            <path d={`M${x} 16 Q${x} 13 ${x + 3} 13 H${x + 9} Q${x + 12} 13 ${x + 12} 16 V36.5 H${x} Z`} />
            <rect x={flange} y="28" width="3" height="11" rx="1.4" />
            <circle cx={x + 6} cy="23" r="2" fill="#ffd43b" />
          </g>
        ))}
      </Layer>
    </>
  );
}

/** Locomotiva de lado: trilho, rodeiros, chassi, caixa, cabine e farol. */
function Locomotiva() {
  return (
    <>
      <Layer i={0} dy={8}>
        <rect x="4" y="96" width="112" height="4" rx="2" fill="#3d444e" />
        {[10, 26, 42, 58, 74, 90, 106].map((x) => (
          <rect key={x} x={x - 4} y="100" width="8" height="5" rx="1" fill="#8a5a3b" />
        ))}
      </Layer>
      <Layer i={1} dy={5}>
        {[24, 40, 80, 96].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="88" r="8" fill="#2a201b" />
            <circle cx={cx} cy="88" r="5.5" fill="none" stroke="#c9b8ad" strokeWidth="1.2" />
            <circle cx={cx} cy="88" r="2" fill="#e84e1b" />
          </g>
        ))}
      </Layer>
      <Layer i={2} dy={2}>
        <rect x="10" y="74" width="100" height="7" rx="2" fill="#3a2a22" />
        <rect x="16" y="79" width="32" height="5" rx="2" fill="#3a2a22" />
        <rect x="72" y="79" width="32" height="5" rx="2" fill="#3a2a22" />
      </Layer>
      <Layer i={3} dy={-1}>
        <path d="M14 40 H84 C98 40 108 50 111 62 V75 H10 V44 C10 41.8 11.8 40 14 40 Z" fill="#e84e1b" />
        <path d="M10 64 H110.4 L111 69 H10 Z" fill="#ffd43b" />
      </Layer>
      <Layer i={4} dy={-4}>
        <rect x="18" y="47" width="12" height="9" rx="2" fill="#fff1e6" />
        <rect x="36" y="47" width="12" height="9" rx="2" fill="#fff1e6" />
        <rect x="56" y="45" width="10" height="18" rx="2" fill="none" stroke="#b8380c" strokeWidth="1.6" />
        <path d="M88 45 C97 46 103 51 106 57 H88 Z" fill="#1f2933" />
      </Layer>
      <Layer i={5} dy={-7}>
        <rect x="16" y="34" width="70" height="7" rx="3.5" fill="#b8380c" />
        <rect x="26" y="26" width="9" height="10" rx="2" fill="#b8380c" />
      </Layer>
      <Layer i={6} dy={-9}>
        <circle cx="108" cy="70" r="7" fill="#ffe45c" opacity="0.35" />
        <circle cx="108" cy="70" r="3" fill="#ffe45c" />
      </Layer>
    </>
  );
}

/** Sem desenho próprio: placa de estação com a sigla da disciplina sobre um trecho de via. */
function Generico({ code }: { code: string }) {
  const label = (code || "?").slice(0, 4).toUpperCase();
  return (
    <>
      <Layer i={0} dy={8}>
        <rect x="8" y="94" width="104" height="4" rx="2" fill="#3d444e" />
        <rect x="8" y="104" width="104" height="4" rx="2" fill="#3d444e" />
        {[16, 32, 48, 64, 80, 96].map((x) => (
          <rect key={x} x={x} y="91" width="8" height="20" rx="1.5" fill="#8a5a3b" />
        ))}
      </Layer>
      <Layer i={1} dy={4}>
        <rect x="56" y="58" width="8" height="34" rx="2" fill="#565e69" />
      </Layer>
      <Layer i={2} dy={0}>
        <rect x="18" y="20" width="84" height="42" rx="10" fill="#c63d0e" />
        <rect x="23" y="25" width="74" height="32" rx="7" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
      </Layer>
      <Layer i={3} dy={-6}>
        <text x="60" y="49" textAnchor="middle" fontSize={label.length > 2 ? 18 : 22} fontWeight="900" fill="#fff" fontFamily="inherit" letterSpacing="1">
          {label}
        </text>
      </Layer>
    </>
  );
}

export function DisciplineEmblem({ kind, code, className = "" }: { kind: EmblemKind; code: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" className={`em-svg block overflow-visible ${className}`} data-emblem={kind}>
      {kind === "via" ? <ViaPermanente /> : kind === "locomotiva" ? <Locomotiva /> : <Generico code={code} />}
    </svg>
  );
}

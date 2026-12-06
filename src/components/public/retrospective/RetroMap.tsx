import type { CSSProperties } from "react";
import { GAZETTEER, placeCoords, type RetroPlace } from "@/lib/content/places";
import "./retro-map.css";

/** Recorte do mapa (Sul e Sudeste): longitude e latitude dos cantos. */
const LON0 = -51.7;
const LON1 = -44.9;
const LAT0 = -29.3; // sul
const LAT1 = -22.8; // norte
const W = 1000;
const KX = Math.cos((26 * Math.PI) / 180); // achatamento da longitude na latitude do curso
const H = Math.round((W * (LAT1 - LAT0)) / ((LON1 - LON0) * KX));

const project = ([lat, lon]: readonly [number, number]) => ({ x: ((lon - LON0) / (LON1 - LON0)) * W, y: ((LAT1 - lat) / (LAT1 - LAT0)) * H });

/** Litoral aproximado (pontos reais da costa, de norte para sul), só para dar referência ao mapa. */
const COAST: Array<[number, number]> = [
  [-22.95, -43.2], [-23.0, -44.3], [-23.43, -45.07], [-23.8, -45.4], [-23.97, -46.33], [-24.32, -47.0], [-24.7, -47.55],
  [-25.02, -47.93], [-25.55, -48.35], [-25.88, -48.57], [-26.24, -48.55], [-26.91, -48.64], [-27.6, -48.45], [-28.03, -48.62],
  [-28.48, -48.77], [-28.95, -49.35], [-29.33, -49.72], [-29.98, -50.12], [-30.6, -50.4],
];
const STATES: Array<{ uf: string; at: [number, number] }> = [
  { uf: "SC", at: [-27.4, -50.4] },
  { uf: "PR", at: [-24.6, -50.8] },
  { uf: "SP", at: [-23.3, -48.4] },
  { uf: "RS", at: [-29.05, -51.0] },
];

/**
 * Mapa da Retrospectiva (RETRO-003): Joinville no centro e uma linha até cada cidade do ano, com o litoral
 * e as divisas de referência. Posições reais (GAZETTEER); quem não tem coordenada fica fora do mapa.
 * As linhas se desenham quando o mapa aparece (slide ativo ou bloco revelado pela rolagem).
 */
export function RetroMap({ places, labels }: { places: RetroPlace[]; labels: { home: string; ocean: string; trip: string } }) {
  const home = project(GAZETTEER.joinville);
  const stops = places
    .filter((p) => !p.home)
    .map((p) => ({ p, c: placeCoords(p.name) }))
    .filter((s): s is { p: RetroPlace; c: readonly [number, number] } => s.c !== null)
    .map(({ p, c }) => ({ p, ...project(c) }));

  // rótulos: à esquerda de quem fica a oeste de Joinville; sem encavalar (empurra para baixo)
  const placed: Array<{ side: "l" | "r"; y: number }> = [];
  const label = stops
    .slice()
    .sort((a, b) => a.y - b.y)
    .map((s) => {
      const side: "l" | "r" = s.x < home.x - 20 ? "l" : "r";
      let ly = s.y;
      for (const o of placed) if (o.side === side && Math.abs(o.y - ly) < 58) ly = o.y + 58;
      placed.push({ side, y: ly });
      return { key: s.p.name, side, ly };
    });
  const labelOf = (name: string) => label.find((l) => l.key === name)!;

  const coast = COAST.map((c) => project(c));
  const ocean = `M${coast.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" L")} L${W} ${H} L${W} 0 L${coast[0].x.toFixed(1)} 0 Z`;
  const shore = `M${coast.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" L")}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rm block h-auto w-full" role="img" aria-label={stops.map((s) => s.p.name).join(", ")}>
      <defs>
        <linearGradient id="rm-sea" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.35" stopColor="rgb(80 140 190)" stopOpacity="0.16" />
          <stop offset="1" stopColor="rgb(80 140 190)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* malha de meridianos e paralelos (de 2 em 2 graus) */}
      <g className="rm-grid">
        {[-51, -49, -47, -45].map((lon) => {
          const x = ((lon - LON0) / (LON1 - LON0)) * W;
          return <line key={lon} x1={x} x2={x} y1={0} y2={H} />;
        })}
        {[-29, -27, -25, -23].map((lat) => {
          const y = ((LAT1 - lat) / (LAT1 - LAT0)) * H;
          return <line key={lat} x1={0} x2={W} y1={y} y2={y} />;
        })}
      </g>
      <path d={ocean} className="rm-ocean" fill="url(#rm-sea)" />
      <path d={shore} className="rm-shore" />
      <text x={W - 40} y={H * 0.72} className="rm-ocean-label" textAnchor="end">
        {labels.ocean}
      </text>
      {STATES.map((s) => {
        const p = project(s.at);
        return (
          <text key={s.uf} x={p.x} y={p.y} className="rm-state" textAnchor="middle">
            {s.uf}
          </text>
        );
      })}

      {/* linhas de Joinville até cada parada (curvas, como um ramal) */}
      {stops.map((s, i) => {
        const mx = (home.x + s.x) / 2;
        const my = (home.y + s.y) / 2;
        const dx = s.x - home.x;
        const dy = s.y - home.y;
        const bend = 0.22;
        const d = `M${home.x.toFixed(1)} ${home.y.toFixed(1)} Q${(mx - dy * bend).toFixed(1)} ${(my + dx * bend).toFixed(1)} ${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
        return (
          <g key={s.p.name} style={{ "--i": i } as CSSProperties}>
            <path d={d} pathLength={1} className={`rm-route ${s.p.trip && s.p.slugs.length === 0 ? "is-trip" : ""}`} />
            <path d={d} pathLength={1} className="rm-flow" />
          </g>
        );
      })}

      {/* paradas */}
      {stops.map((s, i) => {
        const l = labelOf(s.p.name);
        const tx = l.side === "l" ? s.x - 22 : s.x + 22;
        const onlyTrip = s.p.trip && s.p.slugs.length === 0;
        return (
          <g key={s.p.name} className="rm-stop" style={{ "--i": i } as CSSProperties}>
            {l.ly !== s.y && <line x1={s.x} y1={s.y} x2={tx + (l.side === "l" ? 6 : -6)} y2={l.ly - 6} className="rm-leader" />}
            <circle cx={s.x} cy={s.y} r="13" className="rm-dot-halo" />
            <circle cx={s.x} cy={s.y} r="8" className={`rm-dot ${onlyTrip ? "is-trip" : ""}`} />
            <text x={tx} y={l.ly} textAnchor={l.side === "l" ? "end" : "start"} className="rm-name">
              {s.p.name}
            </text>
            {(s.p.orgs.length > 0 || onlyTrip) && (
              <text x={tx} y={l.ly + 24} textAnchor={l.side === "l" ? "end" : "start"} className="rm-orgs">
                {onlyTrip ? labels.trip : s.p.orgs.map((o) => o.name).join(" · ")}
              </text>
            )}
          </g>
        );
      })}

      {/* casa do curso */}
      <g className="rm-home">
        <circle cx={home.x} cy={home.y} r="30" className="rm-home-pulse" />
        <circle cx={home.x} cy={home.y} r="16" className="rm-home-dot" />
        <text x={home.x} y={home.y + 6} textAnchor="middle" className="rm-home-star">
          ★
        </text>
        <text x={home.x + 26} y={home.y + 44} className="rm-name rm-home-name">
          Joinville
        </text>
        <text x={home.x + 26} y={home.y + 68} className="rm-orgs">
          {labels.home}
        </text>
      </g>
    </svg>
  );
}

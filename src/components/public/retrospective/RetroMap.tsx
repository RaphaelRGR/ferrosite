import type { CSSProperties } from "react";
import { GAZETTEER, placeCoords, type RetroPlace } from "@/lib/content/places";
import "./retro-map.css";

/**
 * Recorte do mapa: o Sul e o Sudeste próximo por padrão, ampliado quando alguma parada fica fora (uma
 * viagem a Brasília, por exemplo). Margens maiores a oeste e a leste para os rótulos.
 */
const BASE = { lon0: -51.7, lon1: -44.9, lat0: -29.3, lat1: -22.8 };
const W = 1000;

/** Litoral aproximado (pontos reais da costa, de norte para sul), só para dar referência ao mapa. */
const COAST: Array<[number, number]> = [
  [-12.97, -38.5], [-15.8, -38.95], [-17.9, -39.3], [-19.6, -39.8], [-20.3, -40.3], [-21.0, -40.85], [-22.0, -41.0], [-22.9, -42.0],
  [-22.95, -43.2], [-23.0, -44.3], [-23.43, -45.07], [-23.8, -45.4], [-23.97, -46.33], [-24.32, -47.0], [-24.7, -47.55],
  [-25.02, -47.93], [-25.55, -48.35], [-25.88, -48.57], [-26.24, -48.55], [-26.91, -48.64], [-27.6, -48.45], [-28.03, -48.62],
  [-28.48, -48.77], [-28.95, -49.35], [-29.33, -49.72], [-29.98, -50.12], [-30.6, -50.4],
];
const STATES: Array<{ uf: string; at: [number, number] }> = [
  { uf: "SC", at: [-27.4, -50.4] },
  { uf: "PR", at: [-24.6, -50.8] },
  { uf: "SP", at: [-22.6, -48.6] },
  { uf: "RS", at: [-29.05, -51.0] },
  { uf: "MG", at: [-18.4, -45.2] },
  { uf: "GO", at: [-16.4, -50.0] },
  { uf: "RJ", at: [-22.1, -42.6] },
  { uf: "ES", at: [-19.3, -40.9] },
  { uf: "MS", at: [-20.8, -54.6] },
];

/**
 * Mapa da Retrospectiva (RETRO-003/004): Joinville no centro e uma linha até cada cidade do ano, com o
 * litoral e as divisas de referência. Posições reais (GAZETTEER); quem não tem coordenada fica fora.
 * As linhas se desenham quando o mapa aparece (slide ativo ou bloco revelado pela rolagem).
 */
export function RetroMap({ places, labels }: { places: RetroPlace[]; labels: { home: string; ocean: string; trip: string } }) {
  const points = places
    .filter((p) => !p.home)
    .map((p) => ({ p, c: placeCoords(p.name) }))
    .filter((s): s is { p: RetroPlace; c: readonly [number, number] } => s.c !== null);

  const lats = [GAZETTEER.joinville[0], ...points.map((s) => s.c[0])];
  const lons = [GAZETTEER.joinville[1], ...points.map((s) => s.c[1])];
  const LON0 = Math.min(BASE.lon0, Math.min(...lons) - 2.4);
  const LON1 = Math.max(BASE.lon1, Math.max(...lons) + 2.4);
  const LAT0 = Math.min(BASE.lat0, Math.min(...lats) - 0.9);
  const LAT1 = Math.max(BASE.lat1, Math.max(...lats) + 1.1);
  const KX = Math.cos((((LAT0 + LAT1) / 2) * Math.PI) / 180); // achatamento da longitude na latitude média
  const H = Math.round((W * (LAT1 - LAT0)) / ((LON1 - LON0) * KX));
  // num recorte maior o mapa encolhe na tela: os textos crescem na mesma proporção para continuar legíveis
  const k = Math.max(1, H / 800);
  const fs = (px: number) => ({ fontSize: `${(px * k).toFixed(1)}px` });

  const project = ([lat, lon]: readonly [number, number]) => ({ x: ((lon - LON0) / (LON1 - LON0)) * W, y: ((LAT1 - lat) / (LAT1 - LAT0)) * H });
  const home = project(GAZETTEER.joinville);
  const stops = points.map(({ p, c }) => ({ p, ...project(c) }));
  const gap = 58 * k;

  // rótulos: à esquerda de quem fica a oeste de Joinville; sem encavalar (empurra para baixo)
  const placed: Array<{ side: "l" | "r"; y: number }> = [];
  const label = stops
    .slice()
    .sort((a, b) => a.y - b.y)
    .map((s) => {
      const side: "l" | "r" = s.x < home.x - 20 ? "l" : "r";
      let ly = s.y;
      for (const o of placed) if (o.side === side && Math.abs(o.y - ly) < gap) ly = o.y + gap;
      placed.push({ side, y: ly });
      return { key: s.p.name, side, ly };
    });
  const labelOf = (name: string) => label.find((l) => l.key === name)!;
  const inside = (c: readonly [number, number]) => c[0] > LAT0 && c[0] < LAT1 && c[1] > LON0 && c[1] < LON1;
  const step = LAT1 - LAT0 > 9 ? 4 : 2;
  const grid = (from: number, to: number) => {
    const out: number[] = [];
    for (let v = Math.ceil(from / step) * step; v < to; v += step) out.push(v);
    return out;
  };

  const coast = COAST.map((c) => project(c));
  const ocean = `M${coast.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" L")} L${W} ${H} L${W} 0 L${coast[0].x.toFixed(1)} 0 Z`;
  const shore = `M${coast.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" L")}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="rm block h-auto w-full" style={{ "--k": k } as CSSProperties} role="img" aria-label={stops.map((s) => s.p.name).join(", ")}>
      <defs>
        <linearGradient id="rm-sea" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.35" stopColor="rgb(80 140 190)" stopOpacity="0.16" />
          <stop offset="1" stopColor="rgb(80 140 190)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* malha de meridianos e paralelos (de 2 em 2 graus) */}
      <g className="rm-grid">
        {grid(LON0, LON1).map((lon) => {
          const x = ((lon - LON0) / (LON1 - LON0)) * W;
          return <line key={lon} x1={x} x2={x} y1={0} y2={H} />;
        })}
        {grid(LAT0, LAT1).map((lat) => {
          const y = ((LAT1 - lat) / (LAT1 - LAT0)) * H;
          return <line key={lat} x1={0} x2={W} y1={y} y2={y} />;
        })}
      </g>
      <path d={ocean} className="rm-ocean" fill="url(#rm-sea)" />
      <path d={shore} className="rm-shore" />
      <text x={W - 40} y={H * 0.8} className="rm-ocean-label" textAnchor="end" style={fs(26)}>
        {labels.ocean}
      </text>
      {STATES.filter((s) => inside(s.at)).map((s) => {
        const p = project(s.at);
        return (
          <text key={s.uf} x={p.x} y={p.y} className="rm-state" textAnchor="middle" style={fs(64)}>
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
        const tx = l.side === "l" ? s.x - 22 * k : s.x + 22 * k;
        const onlyTrip = s.p.trip && s.p.slugs.length === 0;
        return (
          <g key={s.p.name} className="rm-stop" style={{ "--i": i } as CSSProperties}>
            {l.ly !== s.y && <line x1={s.x} y1={s.y} x2={tx + (l.side === "l" ? 6 : -6)} y2={l.ly - 6} className="rm-leader" />}
            <circle cx={s.x} cy={s.y} r={13 * k} className="rm-dot-halo" />
            <circle cx={s.x} cy={s.y} r={8 * k} className={`rm-dot ${onlyTrip ? "is-trip" : ""}`} />
            <text x={tx} y={l.ly} textAnchor={l.side === "l" ? "end" : "start"} className="rm-name" style={fs(28)}>
              {s.p.name}
            </text>
            {(s.p.orgs.length > 0 || onlyTrip) && (
              <text x={tx} y={l.ly + 24 * k} textAnchor={l.side === "l" ? "end" : "start"} className="rm-orgs" style={fs(20)}>
                {onlyTrip ? labels.trip : s.p.orgs.map((o) => o.name).join(" · ")}
              </text>
            )}
          </g>
        );
      })}

      {/* casa do curso */}
      <g className="rm-home">
        <circle cx={home.x} cy={home.y} r={30 * k} className="rm-home-pulse" />
        <circle cx={home.x} cy={home.y} r={16 * k} className="rm-home-dot" />
        <circle cx={home.x} cy={home.y} r={5 * k} className="rm-home-core" />
        <text x={home.x + 26 * k} y={home.y + 44 * k} className="rm-name rm-home-name" style={fs(34)}>
          Joinville
        </text>
        <text x={home.x + 26 * k} y={home.y + 68 * k} className="rm-orgs" style={fs(20)}>
          {labels.home}
        </text>
      </g>
    </svg>
  );
}

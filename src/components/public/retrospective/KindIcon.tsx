import type { HighlightKind } from "@/lib/portal/highlights";

/** Ícone simples por tipo de marco (24x24, traço). */
const KIND_ICON: Record<HighlightKind, string> = {
  conquista: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3",
  // dois elos encaixados: conexão com empresas e instituições
  parceria: "M10 13.5a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.2 1.2M14 10.5a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.2-1.2",
  // bandeira fincada: uma entrega do ano
  projeto: "M5 21V3.5M5 4h12.5l-2.5 4 2.5 4H5",
  evento: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  // pino de destino com a rota tracejada
  viagem: "M17 8.5c0 3.8-5 8.5-5 8.5S7 12.3 7 8.5a5 5 0 0 1 10 0ZM12 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M4 21h2.5M9.5 21H12M15 21h2.5M20 21h.5",
  ensino: "M3 8l9-4 9 4-9 4zM7 10v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5",
  outro: "m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z",
};

export function KindIcon({ kind, className = "size-5" }: { kind: HighlightKind; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={KIND_ICON[kind]} />
    </svg>
  );
}

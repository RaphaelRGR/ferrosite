import type { HighlightKind } from "@/lib/portal/highlights";

/** Ícone simples por tipo de marco (24x24, traço). */
const KIND_ICON: Record<HighlightKind, string> = {
  conquista: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3",
  parceria: "M3 12l4-4 5 3 5-3 4 4M7 8l5 6 5-6M8 15l2 2M11 15l2 2",
  projeto: "M12 3l2 3h3l1 3-2 2 1 3-3 1-2 3-2-3-3-1 1-3-2-2 1-3h3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  evento: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  viagem: "M3 15l18-8-6 14-3-6zM12 15l9-8",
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

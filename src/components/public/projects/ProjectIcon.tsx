import type { ReactNode } from "react";
import { categoryKey, Icon } from "./ProjectCover";

/**
 * Ícone próprio de cada projeto (24x24, traço de 1.8), desenhado para dizer o que o projeto faz sem
 * precisar ler o nome: o veículo da competição, o cubo da prototipagem, a inspeção do VIGIA... Projeto
 * novo, sem ícone aqui, usa o da categoria.
 */
const BY_SLUG: Record<string, ReactNode> = {
  // veículo ferroviário de frente, sobre os trilhos (competição de veículos)
  "cavalos-de-ferro": (
    <>
      <path d="M8 3h8a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3Z" />
      <path d="M5 10h14M8.5 13h.01M15.5 13h.01M8 16l-2.5 5M16 16l2.5 5M7 19h10" />
    </>
  ),
  // cubo em perspectiva (prototipagem, impressão 3D)
  ferrolab: <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5ZM4 7l8 4.5L20 7M12 11.5v10" />,
  // olho dentro da mira de leitura (inspeção e monitoramento)
  vigia: (
    <>
      <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
      <path d="M6.5 12s2-3.8 5.5-3.8 5.5 3.8 5.5 3.8-2 3.8-5.5 3.8S6.5 12 6.5 12Z" />
      <circle cx="12" cy="12" r="1.4" />
    </>
  ),
  // tela com a via em perspectiva (cabine de condução)
  "simulador-ferroviario": (
    <>
      <rect x="3" y="3.5" width="18" height="12.5" rx="1.5" />
      <path d="M8 20.5h8M12 16v4.5M10.6 6.5 8.5 13.5M13.4 6.5l2.1 7M9.8 9h4.4M9.2 11.3h5.6" />
    </>
  ),
  // cartas empilhadas (cards colecionáveis)
  ferrocards: (
    <>
      <rect x="8" y="3" width="12" height="16" rx="1.5" />
      <path d="M8 6.5 5 7.3a1.5 1.5 0 0 0-1 1.8l2.9 10.8a1.5 1.5 0 0 0 1.8 1l6.3-1.7M11 7.5h6M11 10.5h4" />
    </>
  ),
  // câmera de vídeo (comunicação, vídeos e cobertura)
  "comunica-ferro": (
    <>
      <rect x="2.5" y="6" width="13" height="12" rx="2" />
      <path d="m15.5 10.5 6-3.5v10l-6-3.5" />
      <circle cx="9" cy="12" r="2.5" />
    </>
  ),
  // pino de destino com o caminho tracejado (expedições técnicas)
  "missoes-ferroviarias": (
    <>
      <path d="M16 9.5c0 3.5-4 7-4 7s-4-3.5-4-7a4 4 0 0 1 8 0Z" />
      <circle cx="12" cy="9.5" r="1.4" />
      <path d="M12 16.5v.5M4 21h2M9 21h2M14 21h2M19 21h1" />
    </>
  ),
  // escola com bandeira (extensão nas escolas)
  "ferrovia-nas-escolas": (
    <>
      <path d="M3 21h18M5 21V11l7-4.5 7 4.5v10M10 21v-4.5h4V21" />
      <path d="M12 6.5V2.5l3.5 1.2L12 5" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  // pessoas (entidade estudantil)
  cafer: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M16 5.2a3 3 0 0 1 0 5.6M21 20v-1a4.5 4.5 0 0 0-3-4.2" />
    </>
  ),
};

export function ProjectIcon({ slug, category, className = "size-6" }: { slug: string; category: string; className?: string }) {
  const own = BY_SLUG[slug];
  if (!own) return <Icon k={categoryKey(category)} className={className} />;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {own}
    </svg>
  );
}

import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Cabeçalhos de segurança (OPS-001, 21) após inventário de origens: fontes via
 * next/font (self-hosted), imagens/vídeos locais (miniaturas do YouTube passam
 * pelo otimizador do Next, então img-src não precisa de i.ytimg.com), conexões
 * só com o Supabase.
 * Scripts: Next injeta scripts inline nas páginas estáticas; sem nonce (que
 * exigiria renderização dinâmica de todo o site público) mantemos
 * 'unsafe-inline' em script-src e compensamos com object-src/base-uri/
 * frame-ancestors/form-action estritos. 'unsafe-eval' só em desenvolvimento (HMR).
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

/**
 * Aulas (AULAS-001): HTMLs prontos de outro repositório, servidos como arquivo estático em /aulas/.
 * Cada aula traz o Three.js como módulos em data: (import map), decodificadores em WebAssembly,
 * workers em blob:, fotos, áudio e fontes embutidos: a CSP do site bloquearia tudo
 * isso, então /aulas/ tem a sua. Sandbox (origem opaca) isolaria melhor os cookies do Portal, mas
 * quebra o localStorage onde a aula guarda o progresso; fica como melhoria se as aulas mudarem.
 */
const LESSON_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' data: blob: 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const LESSON_HEADERS = [
  ...SECURITY_HEADERS.filter((h) => h.key !== "Content-Security-Policy" && h.key !== "X-Frame-Options"),
  { key: "Content-Security-Policy", value: LESSON_CSP },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Aula atualizada aparece em poucos minutos; o arquivo nunca é reprocessado pelo build.
  { key: "Cache-Control", value: "public, max-age=300, must-revalidate" },
];

/**
 * Modo editorial (BASE-002): em produção na Vercel o conteúdo não verificado some
 * (`strict`); em preview, local e CI ele aparece com selo (`review`), para revisão
 * e para os testes da quarentena. A variável explícita sempre vence.
 */
const CONTENT_MODE = process.env.NEXT_PUBLIC_CONTENT_MODE || (process.env.VERCEL_ENV === "production" ? "strict" : "review");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // TEST-001: o e2e usa um build próprio (.next-e2e) apontando para o Supabase de testes.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  env: { NEXT_PUBLIC_CONTENT_MODE: CONTENT_MODE },
  // Miniatura dos Shorts: o original vertical do YouTube (oar2.jpg, 1080x1920) passa
  // de 380 KB em alguns vídeos. O otimizador do Next (sharp, já incluso no next)
  // entrega WebP na largura exibida (384 ou 640 px). Só miniaturas /vi/<id>/*.jpg.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/*/*.jpg" }],
    maximumResponseBody: 5_000_000,
  },
  // As aulas são arquivos estáticos; a página /aulas só lê o aulas.json. Sem isto o rastreamento põe
  // todos os HTMLs dentro da função e o deploy falha ao passar de 250 MB (AULAS-006).
  outputFileTracingExcludes: { "/*": ["public/aulas/**/*.html"] },
  // Rotas renomeadas mantêm redirect permanente (28): /visitas -> /experiencias (guia §9).
  async redirects() {
    return [
      { source: "/:locale(pt|en)/visitas", destination: "/:locale/experiencias", permanent: true },
      // RETRO-002: a Retrospectiva saiu do menu e mora dentro do Curso (links antigos continuam valendo)
      { source: "/:locale(pt|en)/retrospectiva", destination: "/:locale/curso/retrospectiva", permanent: true },
      { source: "/:locale(pt|en)/retrospectiva/:ano(\\d{4})", destination: "/:locale/curso/retrospectiva/:ano", permanent: true },
    ];
  },
  async headers() {
    return [
      // Tudo menos as aulas recebe a CSP do site; /aulas/ tem a própria (LESSON_HEADERS).
      { source: "/((?!aulas/).*)", headers: SECURITY_HEADERS },
      { source: "/aulas/:path+", headers: LESSON_HEADERS },
      // Portal, login e APIs nunca entram em cache compartilhado (21: sessão/PII).
      { source: "/portal/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/login", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      // /api/midia decide o próprio cache (a regra daqui sobrescreveria a da rota): foto com cache
      // curto; falha do Drive sem cache, para a imagem voltar assim que a conexão voltar.
      { source: "/api/:path((?!midia/).*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};

export default nextConfig;

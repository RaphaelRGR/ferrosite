// npm run build → prebuild (AULAS-001): baixa as aulas prontas do repositório privado
// RaphaelRGR/aulas-ferroviaria para public/aulas/ (só aulas.json e <DISCIPLINA>/aulas/*.html).
// As aulas não são do repositório do site: public/aulas/ fica no .gitignore e o Next só copia os
// arquivos como estão (sem minificar nem otimizar).
//
// Usa a API do GitHub (árvore + blobs) em vez de git clone: não depende de git nem de shell, e os
// nomes de pasta com espaço e acento ("VIA PERMANENTE") nunca passam por linha de comando.
//
// Regras:
// - sem AULAS_TOKEN (prévia da Vercel, build local, CI): avisa e segue; a página mostra "Aulas em breve";
// - com AULAS_TOKEN e falha no download: o build FALHA de propósito. Na Vercel isso mantém no ar o
//   último deploy bom (com as aulas), em vez de publicar o site sem elas;
// - o token nunca aparece no log (só vai no cabeçalho Authorization).
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const REPO = "RaphaelRGR/aulas-ferroviaria";
const API = "https://api.github.com";

/** Só entram o índice e as aulas prontas: "aulas.json" e "<pasta>/aulas/<arquivo>.html" (um nível). */
export function isLessonPath(path) {
  if (path === "aulas.json") return true;
  const parts = path.split("/");
  return parts.length === 3 && parts[1] === "aulas" && /\.html$/i.test(parts[2]) && parts.every((p) => p !== "" && p !== "." && p !== "..");
}

/**
 * Tira do índice a aula cujo HTML não veio (sem link quebrado). É aqui, e não na página, porque os HTMLs
 * não vão para a função do servidor (outputFileTracingExcludes no next.config.ts).
 */
export function splitIndex(index, present) {
  const has = (a) => {
    try {
      return present.has(decodeURIComponent(a.url));
    } catch {
      return false;
    }
  };
  const aulas = index.aulas ?? [];
  return { index: { ...index, aulas: aulas.filter(has) }, missing: aulas.filter((a) => !has(a)).map((a) => a.arquivo ?? a.url) };
}

async function github(path, token, accept = "application/vnd.github+json") {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: accept, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "ferrosite-build" },
  });
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status} em ${path.split("?")[0]}`);
  return res;
}

export async function pullLessons({ token, dest, tmp }) {
  const tree = await (await github(`/repos/${REPO}/git/trees/HEAD?recursive=1`, token)).json();
  if (tree.truncated) throw new Error("árvore do repositório truncada pela API; listar por pasta");
  const files = tree.tree.filter((e) => e.type === "blob" && isLessonPath(e.path));
  if (!files.some((f) => f.path === "aulas.json")) throw new Error("aulas.json não encontrado no repositório");

  // Baixa numa pasta temporária FORA de public/ e só troca no fim: nunca serve metade das aulas.
  await rm(tmp, { recursive: true, force: true });
  let bytes = 0;
  for (const f of files) {
    const res = await github(`/repos/${REPO}/git/blobs/${f.sha}`, token, "application/vnd.github.raw+json");
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length !== f.size) throw new Error(`${f.path}: tamanho ${buf.length}, esperado ${f.size}`);
    const out = join(tmp, ...f.path.split("/"));
    if (!resolve(out).startsWith(resolve(tmp))) throw new Error(`caminho fora da pasta: ${f.path}`);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, buf);
    bytes += buf.length;
  }

  const indexFile = join(tmp, "aulas.json");
  const present = new Set(files.map((f) => f.path));
  const { index, missing } = splitIndex(JSON.parse(await readFile(indexFile, "utf8")), present);
  if (missing.length) {
    console.warn(`[aulas] aviso: o aulas.json cita arquivos que não existem (ficam fora da lista): ${missing.join(", ")}`);
    await writeFile(indexFile, JSON.stringify(index));
  }

  await rm(dest, { recursive: true, force: true });
  await rename(tmp, dest);
  return { files: files.length, mb: bytes / 1e6, lessons: index.aulas.length };
}

async function main() {
  const dest = resolve("public", "aulas");
  const tmp = resolve(".aulas-download");
  const token = process.env.AULAS_TOKEN?.trim();
  if (!token) {
    console.warn("[aulas] AULAS_TOKEN não definido: build segue sem as aulas (a página mostra \"Aulas em breve\").");
    return;
  }
  try {
    const r = await pullLessons({ token, dest, tmp });
    console.log(`[aulas] ${r.lessons} aula(s) no índice, ${r.files} arquivo(s), ${r.mb.toFixed(1)} MB em public/aulas.`);
  } catch (e) {
    // a mensagem nunca contém o token (só status e caminho)
    console.error(`[aulas] falha ao baixar as aulas: ${e instanceof Error ? e.message : String(e)}`);
    await rm(tmp, { recursive: true, force: true });
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();

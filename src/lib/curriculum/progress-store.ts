"use client";

import { useCallback, useSyncExternalStore } from "react";
import { CLASS_LOADS, DEFAULT_CLASS_LOAD } from "./progress";

/**
 * Progresso do aluno guardado só no navegador (localStorage), por matriz.
 * Nada vai para o servidor: o site público não coleta dados pessoais.
 * useSyncExternalStore: no servidor e na hidratação o progresso é vazio; depois
 * vale o que estiver salvo. Sem armazenamento disponível, fica em memória.
 */
export interface StoredProgress {
  done: string[];
  extraOptativeHours: number;
  maxClasses: number;
}

const EMPTY: StoredProgress = Object.freeze({ done: [], extraOptativeHours: 0, maxClasses: DEFAULT_CLASS_LOAD }) as StoredProgress;
const key = (year: number) => `ferrosite:fluxograma:v1:${year}`;

const memory = new Map<number, string>();
const cache = new Map<string, StoredProgress>();
const listeners = new Set<() => void>();

function readRaw(year: number): string | null {
  try {
    return window.localStorage.getItem(key(year)) ?? memory.get(year) ?? null;
  } catch {
    return memory.get(year) ?? null;
  }
}

export function parseProgress(raw: string | null): StoredProgress {
  if (!raw) return EMPTY;
  const hit = cache.get(raw);
  if (hit) return hit;
  let value = EMPTY;
  try {
    const data = JSON.parse(raw) as Partial<StoredProgress>;
    const done = Array.isArray(data.done) ? [...new Set(data.done.filter((d): d is string => typeof d === "string" && /^[A-Z]{3}\d{4}$/.test(d)))] : [];
    const extra = Number(data.extraOptativeHours);
    const load = Number(data.maxClasses);
    value = {
      done,
      extraOptativeHours: Number.isFinite(extra) ? Math.min(1000, Math.max(0, Math.round(extra))) : 0,
      maxClasses: (CLASS_LOADS as readonly number[]).includes(load) ? load : DEFAULT_CLASS_LOAD,
    };
  } catch {
    value = EMPTY;
  }
  cache.set(raw, value);
  return value;
}

function write(year: number, value: StoredProgress) {
  const raw = JSON.stringify(value);
  memory.set(year, raw);
  try {
    window.localStorage.setItem(key(year), raw);
  } catch {
    /* armazenamento indisponível: fica só em memória */
  }
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("ferrosite:fluxograma:")) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStoredProgress(year: number) {
  const progress = useSyncExternalStore(
    subscribe,
    () => parseProgress(readRaw(year)),
    () => EMPTY,
  );
  const update = useCallback((fn: (p: StoredProgress) => StoredProgress) => write(year, fn(parseProgress(readRaw(year)))), [year]);
  return [progress, update] as const;
}

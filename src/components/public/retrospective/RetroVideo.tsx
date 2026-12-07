"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Vídeo da retrospectiva (slide logo depois da capa): miniatura grande com play; o player do YouTube
 * (youtube-nocookie) só carrega no clique, como nos Shorts. Fundo escuro do palco.
 */
export function RetroVideo({ id, title, labels }: { id: string; title: string; labels: { play: string; watch: string; privacy: string } }) {
  const [playing, setPlaying] = useState(false);
  const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
  return (
    <div className="w-full">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} aria-label={`${labels.play}: ${title}`} className="group absolute inset-0 block h-full w-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#ffd43b]">
            <Image src={thumb} alt="" fill sizes="(min-width: 1024px) 64rem, 100vw" onError={() => setThumb(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#e84e1b] text-white shadow-xl transition-transform group-hover:scale-110 sm:size-24">
              <svg viewBox="0 0 24 24" fill="currentColor" className="ml-1 size-9 sm:size-11">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="retro-muted">{labels.privacy}</p>
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener" className="font-bold text-[#ffa37a] hover:underline">
          {labels.watch} ↗
        </a>
      </div>
    </div>
  );
}

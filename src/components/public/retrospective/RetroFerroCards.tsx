import Image from "next/image";
import type { CSSProperties } from "react";
import { FERROCARDS, FERROCARDS_BACK } from "@/content/ferrocards";
import type { Locale } from "@/i18n/config";
import "./retro-ferrocards.css";

/**
 * FerroCards na Retrospectiva: o verso por baixo e as cartas do lote abertas em leque (passar o mouse ou
 * focar com o teclado puxa a carta para frente). No celular, as cartas viram uma fileira que rola de lado.
 */
export function RetroFerroCards({ locale, points }: { locale: Locale; points: string[] }) {
  const cards = FERROCARDS;
  const mid = (cards.length - 1) / 2;
  return (
    <div className="fc">
      <ul className="fc-points">
        {points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <div className="fc-fan" role="list">
        <div className="fc-card fc-back" aria-hidden="true" style={{ "--r": "0deg", "--x": "0", "--i": 0 } as CSSProperties}>
          <Image src={FERROCARDS_BACK.src} alt="" width={600} height={1050} sizes="14rem" />
        </div>
        {cards.map((c, i) => (
          <div key={c.code} role="listitem" tabIndex={0} className="fc-card" style={{ "--r": `${(i - mid) * 6}deg`, "--x": `${(i - mid) * 46}%`, "--y": `${Math.abs(i - mid) * 5}%`, "--i": i + 1 } as CSSProperties}>
            <Image src={c.src} alt={c.alt[locale]} width={600} height={1050} sizes="(min-width: 1024px) 14rem, 9rem" />
          </div>
        ))}
      </div>
    </div>
  );
}

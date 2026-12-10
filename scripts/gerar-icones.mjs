// Gera os ícones do site (aba do navegador, resultado do Google, tela inicial do celular) a partir da
// logo oficial: recorta o quadrado vermelho de public/brand/efm-logo-lockup.png (sem o texto, que some em
// tamanho pequeno) e grava, no padrão de arquivos do App Router:
//   src/app/favicon.ico  (16, 32 e 48 px, PNG dentro do ICO)
//   src/app/icon.png     (256 px, fundo transparente)
//   src/app/apple-icon.png (180 px, fundo branco: o iOS não aceita transparência)
// Rodar de novo só se a logo mudar: node scripts/gerar-icones.mjs
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const SRC = "public/brand/efm-logo-lockup.png";

/** Caixa do quadrado vermelho da logo (pixels vermelhos opacos). */
async function markBox() {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (data[i + 3] > 200 && data[i] > 200 && data[i + 1] < 90 && data[i + 2] < 60) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/** O quadrado da logo centrado num quadrado `size` com `pad` de margem (proporção mantida). */
async function square(box, size, pad, background) {
  const inner = size - pad * 2;
  const mark = await sharp(SRC)
    .extract(box)
    .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: mark, left: pad, top: pad }])
    .png({ palette: true, compressionLevel: 9 })
    .toBuffer();
}

/** ICO com imagens PNG (aceito por todos os navegadores atuais e pelo Google). */
function ico(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach(({ size, buf }, k) => {
    const o = k * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt16LE(1, o + 4); // planos
    dir.writeUInt16LE(32, o + 6); // bits por pixel
    dir.writeUInt32LE(buf.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  return Buffer.concat([header, dir, ...pngs.map((p) => p.buf)]);
}

const box = await markBox();
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const icoSizes = await Promise.all([16, 32, 48].map(async (size) => ({ size, buf: await square(box, size, 0, clear) })));
writeFileSync("src/app/favicon.ico", ico(icoSizes));
writeFileSync("src/app/icon.png", await square(box, 256, 8, clear));
writeFileSync("src/app/apple-icon.png", await square(box, 180, 14, { r: 255, g: 255, b: 255, alpha: 1 }));
console.log("ícones gerados a partir de", SRC, box);

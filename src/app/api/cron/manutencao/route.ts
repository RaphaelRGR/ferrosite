import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runMaintenance } from "@/lib/files/maintenance";
import { dispatchMailOutbox } from "@/lib/mail/dispatch";
import { isMailConfigured } from "@/lib/mail/provider";
import { enqueueWorkItemReminders } from "@/lib/mail/reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Manutenção diária (MEDIA-002), agendada em `vercel.json` (06:00 em Brasília).
 * A Vercel manda `Authorization: Bearer $CRON_SECRET` quando a variável existe:
 * com ela, só o cron (ou quem tem o segredo) roda a manutenção completa. Sem a
 * variável, a rota roda uma versão curta (até 40 miniaturas), que não faz nada
 * além do que visitas a fotos públicas já fariam; assim o banco não pausa mesmo
 * antes de alguém configurar o segredo.
 *
 * Com o segredo e o e-mail configurados, também enfileira os lembretes de prazo das
 * ações e entrega a caixa de saída (o que `/api/mail/dispatch` faz sob demanda): um
 * cron só, porque o plano gratuito da Vercel roda cron uma vez por dia.
 */
function hasSecret(req: Request, secret: string): boolean {
  const given = Buffer.from((req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, ""));
  const want = Buffer.from(secret);
  return given.length === want.length && timingSafeEqual(given, want);
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret && !hasSecret(req, secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const mailOn = secret !== "" && isMailConfigured();
  const report = await runMaintenance(secret ? { budgetMs: mailOn ? 40_000 : 50_000 } : { budgetMs: 20_000, maxStores: 40 });
  const mail = mailOn && report.database === "ok" ? { reminders: await enqueueWorkItemReminders(), ...(await dispatchMailOutbox(50)) } : null;
  return NextResponse.json({ ...report, mail }, { status: report.database === "ok" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}

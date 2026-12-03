"use client";

import { useActionState, useEffect, useRef } from "react";
import { ActionFeedback, fieldError } from "@/components/portal/ActionFeedback";
import { Button } from "@/components/ui/Button";
import { Select, Textarea } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { LinkButton } from "@/components/ui/LinkButton";
import type { Dictionary } from "@/i18n/dictionaries";
import { IDLE } from "@/lib/portal/action-state";
import { createHighlight, deleteHighlight, setHighlightStatus, updateHighlight } from "@/lib/portal/actions/highlights";
import { HIGHLIGHT_KINDS } from "@/lib/portal/highlights";
import type { HighlightRow } from "@/lib/portal/queries/highlights";

type Dict = Dictionary["portal"];

/** Cadastro/edição de um marco do ano (RETRO-002). Nasce rascunho; publicar é um botão à parte. */
export function HighlightForm({ dict, year, item, photos, cancelHref }: {
  dict: Dict;
  year: number;
  item?: HighlightRow;
  photos: Array<{ id: string; label: string }>;
  cancelHref?: string;
}) {
  const c = dict.highlights;
  const [state, action, pending] = useActionState(item ? updateHighlight : createHighlight, IDLE);
  const form = useRef<HTMLFormElement>(null);
  const v = state.values;
  const err = (f: string) => fieldError(state, f, dict);
  useEffect(() => {
    if (state.ok && !item) form.current?.reset();
  }, [state, item]);

  return (
    <form ref={form} action={action} className="flex flex-col gap-4">
      {item && (
        <>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="version" value={item.version} />
        </>
      )}
      <input type="hidden" name="year" value={year} />
      <Input label={c.itemTitle} name="title" required minLength={3} maxLength={160} defaultValue={v?.title ?? item?.title ?? ""} help={c.titleHelp} error={err("title")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label={c.date} name="happened_on" type="date" min={`${year}-01-01`} max={`${year}-12-31`} defaultValue={v?.happened_on ?? item?.happened_on ?? ""} help={c.dateHelp} error={err("happened_on")} />
        <Select label={c.kind} name="kind" defaultValue={v?.kind ?? item?.kind ?? "conquista"} options={HIGHLIGHT_KINDS.map((k) => ({ value: k, label: c.kinds[k] }))} error={err("kind")} />
        <Input label={c.position} name="position" type="number" min={0} max={1000} defaultValue={v?.position ?? String(item?.position ?? 100)} help={c.positionHelp} error={err("position")} />
      </div>
      <Textarea label={c.summary} name="summary" maxLength={600} rows={3} defaultValue={v?.summary ?? item?.summary ?? ""} />
      <Select
        label={c.cover}
        name="cover_file_id"
        defaultValue={v?.cover_file_id ?? item?.cover_file_id ?? ""}
        options={[{ value: "", label: dict.common.none }, ...photos.map((p) => ({ value: p.id, label: p.label }))]}
        help={c.coverHelp}
        error={err("cover_file_id")}
      />
      <Input label={c.url} name="url" type="url" maxLength={500} defaultValue={v?.url ?? item?.url ?? ""} help={c.urlHelp} error={err("url")} />
      <details className="rounded-lg border border-line p-4">
        <summary className="cursor-pointer text-sm font-bold">{c.titleEn}</summary>
        <div className="mt-4 flex flex-col gap-4">
          <Input label={c.titleEn} name="title_en" maxLength={160} defaultValue={v?.title_en ?? item?.title_en ?? ""} help={c.titleEnHelp} />
          <Textarea label={c.summaryEn} name="summary_en" maxLength={600} rows={3} defaultValue={v?.summary_en ?? item?.summary_en ?? ""} />
        </div>
      </details>
      <Input label={c.sourceNote} name="source_note" maxLength={500} defaultValue={v?.source_note ?? item?.source_note ?? ""} help={c.sourceNoteHelp} />
      <ActionFeedback state={state} dict={dict} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={pending}>
          {item ? dict.common.save : c.add}
        </Button>
        {cancelHref && (
          <LinkButton href={cancelHref} variant="secondary">
            {dict.common.cancel}
          </LinkButton>
        )}
      </div>
    </form>
  );
}

function errorText(dict: Dict, error: string) {
  return error.startsWith("db:") ? error.slice(3) : (dict.errors as Record<string, string>)[error] ?? dict.errors.server;
}

/** Publicar / voltar a rascunho. */
export function HighlightStatusButton({ dict, id, published }: { dict: Dict; id: string; published: boolean }) {
  const c = dict.highlights;
  const [state, action, pending] = useActionState(setHighlightStatus, IDLE);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={published ? "draft" : "published"} />
      <Button type="submit" variant={published ? "secondary" : "primary"} size="sm" loading={pending}>
        {published ? c.unpublish : c.publish}
      </Button>
      {state.error && (
        <span role="alert" className="text-xs font-bold text-danger">
          {errorText(dict, state.error)}
        </span>
      )}
    </form>
  );
}

export function RemoveHighlight({ dict, id }: { dict: Dict; id: string }) {
  const c = dict.highlights;
  const [state, action, pending] = useActionState(deleteHighlight, IDLE);
  return (
    <form action={action} onSubmit={(ev) => { if (!window.confirm(c.confirmRemove)) ev.preventDefault(); }} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" loading={pending}>
        {c.remove}
      </Button>
      {state.error && (
        <span role="alert" className="text-xs font-bold text-danger">
          {errorText(dict, state.error)}
        </span>
      )}
    </form>
  );
}

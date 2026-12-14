import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Mail } from "lucide-react";
import { contactMessagesQuery, setContactHandled } from "@/lib/contact.functions";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Europe/London",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Admin box: messages sent through the Contact page, newest first. Replies are sent from the owner's own email. */
export function ContactPanel() {
  const qc = useQueryClient();
  const q = useQuery(contactMessagesQuery);
  const mark = useServerFn(setContactHandled);
  const m = useMutation({
    mutationFn: (v: { id: string; handled: boolean }) => mark({ data: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: contactMessagesQuery.queryKey }),
  });
  const rows = q.data;
  if (!rows) return null;
  const open = rows.filter((r) => !r.handled_at).length;
  return (
    <section className="mt-8 rounded-xl border border-night-line bg-night-panel p-5">
      <h2 className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-night-muted">
        <Mail className="h-4 w-4" aria-hidden /> Contact messages
      </h2>
      <p className="mt-2 text-sm text-night-muted">
        {rows.length
          ? `${open} waiting · ${rows.length} shown (latest 50). Reply from your own email.`
          : "No messages yet."}
      </p>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li
            key={r.id}
            className={`rounded-lg border border-night-line/60 p-3 text-sm ${r.handled_at ? "opacity-60" : ""}`}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <p className="min-w-0 break-words">
                <span className="font-medium">{r.topic}</span> · {r.name ? `${r.name} · ` : ""}
                <a className="underline" href={`mailto:${r.email}`}>
                  {r.email}
                </a>{" "}
                · <span className="text-night-muted">{when(r.created_at)}</span>
              </p>
              <button
                type="button"
                disabled={m.isPending}
                onClick={() => m.mutate({ id: r.id, handled: !r.handled_at })}
                className="min-h-9 shrink-0 rounded-lg border border-night-line px-3 text-[13px] hover:bg-night"
              >
                {r.handled_at ? "Open again" : "Mark handled"}
              </button>
            </div>
            <p className="mt-2 whitespace-pre-line break-words leading-relaxed">{r.message}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

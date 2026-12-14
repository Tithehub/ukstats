import { useId, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Mail } from "lucide-react";
import { signUpForFigureUpdates } from "@/lib/figure-alerts.functions";

/** Small "Email me when this figure updates" box shown under the main figure on explainer pages. */
export function FigureUpdateSignup({ page, className = "" }: { page: string; className?: string }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const save = useServerFn(signUpForFigureUpdates);
  const signup = useMutation({
    mutationFn: (value: string) => save({ data: { email: value, page } }),
  });
  const done = signup.data?.ok === true;
  const problem =
    signup.data?.ok === false
      ? signup.data.error
      : signup.isError
        ? "Please enter a valid email address."
        : null;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!signup.isPending) signup.mutate(email);
  }

  return (
    <section
      className={`rounded-lg border border-night-line bg-night-panel p-4 ${className}`}
      aria-labelledby={`${id}-h`}
    >
      <h2 id={`${id}-h`} className="flex items-center gap-2 text-sm font-semibold text-night-fg">
        <Mail className="h-4 w-4 shrink-0 text-electric" aria-hidden /> Email me when this figure
        updates
      </h2>
      {done ? (
        <p role="status" className="mt-2 text-sm text-fresh">
          Thanks, we'll email you when it updates
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor={`${id}-e`} className="sr-only">
            Email address
          </label>
          <input
            id={`${id}-e`}
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-md border border-night-line bg-night px-3 text-sm text-night-fg placeholder:text-night-muted focus-visible:outline-2 focus-visible:outline-electric"
          />
          <button
            type="submit"
            disabled={signup.isPending}
            className="min-h-11 shrink-0 rounded-md bg-electric px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {signup.isPending ? "Saving…" : "Email me"}
          </button>
        </form>
      )}
      {problem && !done ? (
        <p role="alert" className="mt-2 text-sm text-ageing">
          {problem}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-night-muted">You can unsubscribe any time.</p>
    </section>
  );
}

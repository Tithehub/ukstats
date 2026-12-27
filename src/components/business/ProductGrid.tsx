import { Link } from "@tanstack/react-router";
import { PRODUCTS, type Product } from "@/lib/products";

const GROUPS: Product["group"][] = ["Sponsorship", "Your own brand", "Reports"];

/** Every product UKStats sells, with its approved price and how it is bought. `only` narrows it to one group. */
export function ProductGrid({ only, from }: { only?: Product["group"]; from: string }) {
  return (
    <div className="grid gap-8">
      {GROUPS.filter((g) => !only || g === only).map((g) => (
        <section key={g} aria-label={g}>
          {only ? null : (
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {g}
            </h3>
          )}
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.filter((p) => p.group === g).map((p) => (
              <li key={p.id} className="flex flex-col rounded-xl border border-border bg-card p-4">
                <p className="font-semibold">{p.name}</p>
                <p className="mt-1 text-lg font-semibold">{p.price}</p>
                <p className="mt-2 text-sm text-muted-foreground">{p.what}</p>
                <p className="mt-2 text-xs text-muted-foreground">For: {p.for}</p>
                <Link
                  to={p.to}
                  onClick={() =>
                    window.__lovableEvents?.track?.("project.product_selected", {
                      product: p.id,
                      from,
                      buy: p.buy,
                    })
                  }
                  className="mt-3 inline-flex min-h-11 w-fit items-center rounded-md border border-foreground/30 px-4 text-sm font-medium hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {p.buy === "checkout" ? "See plans and buy online" : "Request a quote"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** A quiet, in-page pointer from a free page to the paid product that extends it. Never a pop-up. */
export function BusinessPrompt({
  text,
  label,
  to,
  product,
  from,
}: {
  text: string;
  label: string;
  to: Product["to"];
  product: string;
  from: string;
}) {
  return (
    <aside
      aria-label="For business"
      className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-4 py-3 text-sm"
    >
      <p className="min-w-0 text-muted-foreground">
        <span className="mr-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">
          For business
        </span>
        {text}
      </p>
      <Link
        to={to}
        onClick={() =>
          window.__lovableEvents?.track?.("project.product_selected", {
            product,
            from,
            buy: "prompt",
          })
        }
        className="inline-flex min-h-11 shrink-0 items-center font-medium underline"
      >
        {label}
      </Link>
    </aside>
  );
}

import { Link, useRouter } from "@tanstack/react-router";
import { LoaderCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PageLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex min-h-[50dvh] max-w-6xl items-center justify-center gap-3 px-4 text-muted-foreground"
    >
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
      <p role="status">Loading official figures…</p>
    </main>
  );
}

export function PageLoadError() {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-semibold">These figures couldn’t load</h1>
      <p role="alert" className="mt-3 text-muted-foreground">
        The source may be taking longer than usual. Please try again.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => void router.invalidate()}>
          <RefreshCw />
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft />
            Home
          </Link>
        </Button>
      </div>
    </main>
  );
}

export function InlineDataError({
  message,
  onRetry,
  pending = false,
  inverse = false,
}: {
  message: string;
  onRetry: () => void;
  pending?: boolean;
  inverse?: boolean;
}) {
  return (
    <div
      role="alert"
      className={`flex min-h-20 flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm ${inverse ? "border-night-line/60 bg-night/85 text-night-fg" : "border-border bg-card text-card-foreground"}`}
    >
      <p>{message}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={onRetry}
        className={
          inverse
            ? "border-night-line/60 bg-night text-night-fg hover:bg-night-line/40 hover:text-night-fg"
            : undefined
        }
      >
        <RefreshCw className={pending ? "animate-spin motion-reduce:animate-none" : undefined} />
        {pending ? "Checking…" : "Try again"}
      </Button>
    </div>
  );
}

export function PageNotFound() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-semibold">No figures found</h1>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/">Return home</Link>
      </Button>
    </main>
  );
}

import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep all authorization in the existing administration page and its server functions.
export const Route = createFileRoute("/admin")({
  beforeLoad: () => {
    throw redirect({ to: "/agents", replace: true });
  },
});

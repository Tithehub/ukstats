import { createFileRoute, redirect } from "@tanstack/react-router";

/** The approved broadcast preview now has its own address; keep the old preview URL on the broadcast. */
export const Route = createFileRoute("/v2")({
  beforeLoad: () => {
    throw redirect({ to: "/broadcast", search: {}, statusCode: 301 });
  },
  head: () => ({
    meta: [
      { title: "UKStats — live broadcast home page" },
      {
        name: "description",
        content: "The UKStats live broadcast preview is now at its dedicated broadcast address.",
      },
      { property: "og:title", content: "UKStats — live broadcast home page" },
      {
        property: "og:description",
        content: "The UKStats live broadcast preview is now at its dedicated broadcast address.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/broadcast" }],
  }),
});

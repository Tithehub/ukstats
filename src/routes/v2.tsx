import { createFileRoute, redirect } from "@tanstack/react-router";

/** The approved preview became the home page; the old preview address forwards there. */
export const Route = createFileRoute("/v2")({
  beforeLoad: () => {
    throw redirect({ to: "/", search: {}, statusCode: 301 });
  },
  head: () => ({
    meta: [
      { title: "UKStats — live broadcast home page" },
      {
        name: "description",
        content: "The UKStats live broadcast preview is now the home page at the main address.",
      },
      { property: "og:title", content: "UKStats — live broadcast home page" },
      {
        property: "og:description",
        content: "The UKStats live broadcast preview is now the home page at the main address.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/" }],
  }),
});

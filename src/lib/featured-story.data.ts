// Dated, credited story featured on the UK home page and in the UK stream hour.
// Headline and standfirst are the publisher's own words, verbatim — not UKStats figures.
export interface FeaturedStory {
  headline: string;
  standfirst: string;
  publisher: string;
  url: string;
  published: string; // ISO
  streamUk: boolean;
  /** What kind of item this is, shown beside the "Main story" badge. */
  kind: string;
  /** Label of the link to the story itself. */
  sourceLabel: string;
  /** Optional main button, e.g. a petition the story points to. */
  actionUrl?: string;
  actionLabel?: string;
  /** Official petition, separate from the post and statistical feeds. signatures/checkedAt are only the dated fallback shown before Parliament's feed is read (petition.server.ts). */
  petition?: { signatures: number; checkedAt: string; source: string; imageSource: string };
}

export const FEATURED_STORY: FeaturedStory | null = {
  // The petition's own title, as quoted in the post.
  headline: "Do not extend the BBC licence fee to streaming services",
  standfirst:
    "The BBC licence fee is being extended to streaming services - we ALL find it unacceptable. So let's show the Government - sign and share this petition. Make a point. Don't just moan, sign/share.",
  publisher: "Rupert Lowe MP on X",
  url: "https://x.com/RupertLowe10/status/2126937150310727912",
  published: "2026-11-29T07:11:47.000Z",
  streamUk: true,
  kind: "Post on X and a Parliament petition — not an official statistic",
  sourceLabel: "View the post on X",
  actionUrl: "https://petition.parliament.uk/petitions/769762",
  actionLabel: "Sign the petition",
  petition: {
    signatures: 807915,
    checkedAt: "2026-12-01T12:21:35Z",
    source: "https://petition.parliament.uk/petitions/769762",
    imageSource: "https://petition.parliament.uk/assets/os-social/opengraph-image-b0f8a20f.png",
  },
};

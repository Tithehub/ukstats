// Explainer addresses whose figure the publisher renamed or folded into another row. Each goes permanently to the
// figure that now carries it — never to the home page, and never to an unrelated figure.
export const EXPLAINER_MOVED: Record<string, string> = {
  // Home Office recorded-crime table: rape is now published by the victim's age band; the total is the nearest figure.
  "uk-crime-sexual-rape-of-a-female": "uk-crime-sexual-rape",
  "uk-crime-sexual-rape-of-a-male": "uk-crime-sexual-rape",
  // Same offence row, re-labelled by the publisher.
  "uk-crime-sexual-other-miscellaneous-sexual-offences":
    "uk-crime-sexual-other-miscellaneous-sexual-offences-2",
  // Historic offence codes no longer listed separately; they are counted within "other sexual offences".
  "uk-crime-sexual-trafficking-for-sexual-exploitation": "uk-crime-sexual-other",
  "uk-crime-sexual-unlawful-sexual-intercourse-with-a-girl-under-13": "uk-crime-sexual-other",
  "uk-crime-sexual-unlawful-sexual-intercourse-with-a-girl-under-16": "uk-crime-sexual-other",
};
export const movedExplainer = (id: string): string | null => EXPLAINER_MOVED[id] ?? null;

export const ARCHIVED_NOTE =
  "This figure is no longer in the publisher's current table. Shown here is the last figure UKStats recorded from the publisher, with its own period and the date it was recorded. It is not a current reading.";
export interface ArchivedFigure {
  id: string;
  title: string;
  category: string;
  value: string | null;
  period: string | null;
  asOf: string | null;
  source: string;
  sourceUrl: string;
  recordedAt: string;
}

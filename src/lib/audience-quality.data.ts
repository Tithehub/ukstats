// Written by scripts/build-audience.py from the site's own visit records. Do not edit by hand: re-run the script.
// Every number is a count from the records for the stated period; none is an estimate.
export const AUDIENCE_QUALITY = {
  "from": "2026-11-13",
  "to": "2026-12-12",
  "readOn": "2026-12-13",
  "visits": 10967,
  "pageViews": 11518,
  "knownAutomated": 5,
  "noActivity": 9404,
  "engaged": 759,
  "engagedBy": {
    "thirtySeconds": 559,
    "clicked": 601,
    "severalPages": 205
  },
  "foregroundHours": 40.9,
  "engagedMedianSeconds": 52,
  "uk": {
    "visits": 798,
    "pageViews": 1072,
    "engaged": 499,
    "fromSearch": 443,
    "foregroundHours": 21.0
  },
  "international": {
    "visits": 10164,
    "engaged": 260
  },
  "channels": [
    [
      "search",
      604,
      365
    ],
    [
      "social",
      28,
      9
    ],
    [
      "referral",
      91,
      46
    ],
    [
      "direct",
      10239,
      339
    ]
  ],
  "engagedCountries": [
    [
      "GB",
      499
    ],
    [
      "NO",
      44
    ],
    [
      "CH",
      27
    ],
    [
      "CA",
      26
    ],
    [
      "KE",
      18
    ],
    [
      "US",
      16
    ],
    [
      "AU",
      15
    ],
    [
      "NL",
      12
    ]
  ]
} as const;

/** Viewing of the live broadcast on the website (home page and the section watch pages), from the day it became the home page. */
export const BROADCAST_VIEWING = {
  "since": "2026-12-13T19:40:00Z",
  "readAt": "2026-12-13T21:38:33Z",
  "opened": 20,
  "watched": 20,
  "watchHours": 0.1,
  "averageSeconds": 22,
  "medianSeconds": 18,
  "peakTogether": 3,
  "ukWatched": 0,
  "channels": [
    [
      "Main UKStats LIVE",
      17
    ],
    [
      "Transport LIVE",
      2
    ],
    [
      "Energy LIVE",
      1
    ]
  ],
  "menuOpened": 16,
  "figuresOpened": 0,
  "sponsorShown": 6,
  "sponsorClicks": 0
} as const;

/** Visits to the sales pages and measured clicks on the way to buying. Events exist only from the version that introduced them. */
export const FUNNEL_READING = {
  "from": "2026-11-13",
  "readAt": "2026-12-13T21:38:33Z",
  "rows": [
    [
      "nav_destination_selected",
      14
    ],
    [
      "page:/advertise",
      29
    ],
    [
      "page:/embed",
      2
    ],
    [
      "page:/rent",
      14
    ],
    [
      "page:/reports",
      9
    ],
    [
      "page:/sponsors",
      25
    ]
  ]
} as const;

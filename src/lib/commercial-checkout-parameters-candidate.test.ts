import { describe, expect, it } from "vitest";
import {
  buildRentParameters,
  buildSponsorParameters,
} from "./commercial-checkout-parameters-candidate";

const account = {
  userId: "user-a",
  customerId: "cus_a",
  customerOwner: "user-a",
  environment: "sandbox" as const,
  customerEnvironment: "sandbox" as const,
  existingStatus: null as string | null,
};
const url = "https://ukstats.co.uk/advertise";
const sponsorPrice = {
  id: "price_sponsor",
  lookupKey: "sponsor_network_monthly",
  currency: "gbp",
  amount: 9900,
  active: true,
  interval: "month",
  intervalCount: 1,
};
const plan = { countries: 3, allCountries: false, ai: true, noSponsorBox: false };
const channel = { ownerId: account.userId, slug: "my-channel" };
const prices = [
  { ...sponsorPrice, id: "price_base", lookupKey: "rent_stream_base_monthly", amount: 900 },
  { ...sponsorPrice, id: "price_extra", lookupKey: "rent_extra_country_monthly", amount: 300 },
  { ...sponsorPrice, id: "price_ai", lookupKey: "rent_ai_presenter_monthly", amount: 1000 },
];

describe("isolated commercial purchase authorization", () => {
  it("preserves the network sponsorship price and trusted customer", () => {
    expect(
      buildSponsorParameters(sponsorPrice.lookupKey, url, account, sponsorPrice),
    ).toMatchObject({
      line_items: [{ price: sponsorPrice.id, quantity: 1 }],
      customer: account.customerId,
      mode: "subscription",
    });
  });

  it("rejects customer ownership, mode and existing-subscription conflicts", () => {
    for (const invalid of [
      { ...account, customerOwner: "other-user" },
      { ...account, customerEnvironment: "live" as const },
      { ...account, existingStatus: "past_due" },
    ]) {
      expect(() =>
        buildSponsorParameters(sponsorPrice.lookupKey, url, invalid, sponsorPrice),
      ).toThrow();
      expect(() => buildRentParameters(plan, url, invalid, channel, prices, false)).toThrow();
    }
  });

  it("rejects an incorrect sponsorship price and an unknown plan", () => {
    expect(() =>
      buildSponsorParameters(sponsorPrice.lookupKey, url, account, { ...sponsorPrice, amount: 1 }),
    ).toThrow("Unverified commercial price");
    expect(() => buildSponsorParameters("constructor", url, account, sponsorPrice)).toThrow(
      "Invalid sponsorship plan",
    );
  });

  it("preserves rented-stream quantities and requires a trusted founding allocation", () => {
    const regular = buildRentParameters(plan, url, account, channel, prices, false);
    expect(regular).toMatchObject({
      line_items: [
        { price: "price_base", quantity: 1 },
        { price: "price_extra", quantity: 2 },
        { price: "price_ai", quantity: 1 },
      ],
      subscription_data: {
        metadata: { userId: "user-a", kind: "rent", slug: "my-channel" },
      },
    });
    expect(regular).not.toHaveProperty("discounts");
    expect(buildRentParameters(plan, url, account, channel, prices, true)).toMatchObject({
      discounts: [{ coupon: "rent_founding_25" }],
    });
  });

  it("rejects an unowned channel, invalid quantities and duplicate price mappings", () => {
    expect(() =>
      buildRentParameters(plan, url, account, { ...channel, ownerId: "other" }, prices, false),
    ).toThrow("Saved channel ownership required");
    expect(() =>
      buildRentParameters({ ...plan, countries: 301 }, url, account, channel, prices, false),
    ).toThrow("Invalid rented stream plan");
    expect(() =>
      buildRentParameters(plan, url, account, channel, [...prices, prices[0]!], false),
    ).toThrow("Ambiguous rented stream price");
  });
});

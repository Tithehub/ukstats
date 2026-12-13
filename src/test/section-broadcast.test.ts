import { describe, expect, it } from 'vitest';
import { broadcastValue, sectionSlot } from '@/lib/live/section-broadcast';
import type { Metric } from '@/lib/uk-stats';
import { LIVE_SECTIONS } from '@/lib/live/sections';
import { V2_NAV } from '@/lib/v2-nav';

describe('section broadcasts', () => {
  it('keeps the exact published value, including zero', () => {
    expect(broadcastValue({ status: 'ok', value: '0' } as Metric)).toBe('0');
    expect(broadcastValue({ status: 'ok', value: '£2,345.67' } as Metric)).toBe('£2,345.67');
  });
  it('never shows a retained value from an unavailable feed', () => {
    expect(broadcastValue({ status: 'no-feed', value: '123' } as Metric)).toBe('No live feed');
    expect(broadcastValue({ status: 'unavailable', value: '123' } as Metric)).toBe('Not published');
    expect(broadcastValue({ status: 'ok', value: null, emptyLabel: 'Not collected' } as Metric)).toBe('Not collected');
  });
  it('advances every twelve seconds, wraps and handles an empty feed', () => {
    expect(sectionSlot(11_999, 3)).toBe(0);
    expect(sectionSlot(12_000, 3)).toBe(1);
    expect(sectionSlot(36_000, 3)).toBe(0);
    expect(sectionSlot(12_000, 0)).toBe(0);
  });
  it('offers a broadcast for each of the nine section pages', () => {
    const entries = V2_NAV.flatMap(g => g.items).filter(i => i.to === '/live/$section/broadcast');
    expect(entries.map(e => e.section)).toEqual(LIVE_SECTIONS.map(s => s.id));
  });
});

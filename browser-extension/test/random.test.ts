/**
 * Salli Ala El-Nabi
 *
 * This little piece of software was born from a simple hope:
 * that amidst the noise, responsibilities, and endless distractions
 * of our daily lives, we never become too busy to remember the
 * Messenger of Allah, Muhammad ﷺ.
 *
 * It is easy to lose ourselves in the pursuit of our daily affairs,
 * to let hours pass without remembering what truly matters.
 * Perhaps a gentle voice, at an unexpected moment, can bring our
 * hearts back to something far more valuable than whatever occupies
 * our minds at that moment.
 *
 * This application exists for that one purpose:
 * to remind us to send prayers upon the Prophet ﷺ.
 *
 * No accounts, no complicated features, no distractions.
 * Just a simple reminder, a voice, and an opportunity to send
 * a prayer upon the one who taught us so much.
 *
 * May every reminder be a reason for someone to send a prayer,
 * every prayer be a source of reward, and this humble effort
 * be accepted by Allah and placed among the good deeds of everyone
 * who contributes to it or benefits from it.
 *
 * اللهم صل وسلم وبارك على نبينا محمد.
 *
 */
import { pickRandom } from '../src/core/random';
import { DEFAULT_VOICES, buildCollection, defaultVoiceLabel, formatRecordingCount, selectEnabled } from '../src/core/voices';

/** Small deterministic PRNG (mulberry32) so the statistical test is reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('random voice selection', () => {
  it('returns undefined for an empty list', () => {
    expect(pickRandom([])).toBeUndefined();
  });

  it('maps equal slices of [0, 1) to each item', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    items.forEach((item, i) => {
      expect(pickRandom(items, () => i / items.length)).toBe(item);
      expect(pickRandom(items, () => (i + 0.999) / items.length)).toBe(item);
    });
    expect(pickRandom(items, () => 0.9999999999)).toBe('e');
  });

  it('selects every recording with equal probability (default + custom)', () => {
    const collection = buildCollection(['custom-a', 'custom-b']);
    expect(collection).toHaveLength(5);
    const rng = seeded(42);
    const counts = new Map<string, number>();
    const draws = 50_000;
    for (let i = 0; i < draws; i++) {
      const v = pickRandom(collection, rng)!;
      counts.set(v.id, (counts.get(v.id) ?? 0) + 1);
    }
    expect(counts.size).toBe(5);
    const expected = draws / 5;
    const chiSquare = [...counts.values()].reduce((sum, c) => sum + (c - expected) ** 2 / expected, 0);
    expect(chiSquare).toBeLessThan(18.47); // p = 0.001 critical value, 4 degrees of freedom
  });

  it('always includes the three default voices', () => {
    expect(DEFAULT_VOICES.map((v) => v.id)).toEqual(['default-1', 'default-2', 'default-3']);
    expect(buildCollection([]).length).toBe(3);
  });

  it('describes the collection size', () => {
    expect(formatRecordingCount(1)).toBe('1 recording available');
    expect(formatRecordingCount(3)).toBe('3 recordings available');
  });
});

describe('voice selection helpers', () => {
  it('filters out unchecked voices and keeps the order', () => {
    const collection = buildCollection(['custom-a', 'custom-b']);
    expect(selectEnabled(collection, ['default-2', 'custom-a']).map((v) => v.id)).toEqual(['default-1', 'default-3', 'custom-b']);
    expect(selectEnabled(collection, [])).toEqual(collection);
    expect(selectEnabled(collection, collection.map((v) => v.id))).toEqual([]);
  });

  it('keeps an equal probability among the checked voices', () => {
    const enabled = selectEnabled(buildCollection(['custom-a']), ['default-1']);
    const rng = seeded(7);
    const counts = new Map<string, number>();
    const draws = 30_000;
    for (let i = 0; i < draws; i++) {
      const v = pickRandom(enabled, rng)!;
      counts.set(v.id, (counts.get(v.id) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['custom-a', 'default-2', 'default-3']);
    const expected = draws / 3;
    const chiSquare = [...counts.values()].reduce((sum, c) => sum + (c - expected) ** 2 / expected, 0);
    expect(chiSquare).toBeLessThan(13.82); // p = 0.001 critical value, 2 degrees of freedom
  });

  it('labels the default voices for the list', () => {
    expect(DEFAULT_VOICES.map((_, i) => defaultVoiceLabel(i))).toEqual(['Voice 1', 'Voice 2', 'Voice 3']);
  });
});

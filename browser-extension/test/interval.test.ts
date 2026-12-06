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
import { DEFAULT_INTERVAL, MAX_INTERVAL, MIN_INTERVAL, formatInterval, isValidInterval, parseInterval, unitLabel } from '../src/core/interval';

describe('interval rules', () => {
  it('uses the documented bounds and default', () => {
    expect([MIN_INTERVAL, MAX_INTERVAL, DEFAULT_INTERVAL]).toEqual([1, 1440, 30]);
  });

  it.each([
    [1, 'Every 1 minute'],
    [5, 'Every 5 minutes'],
    [30, 'Every 30 minutes'],
    [60, 'Every 1 hour'],
    [120, 'Every 2 hours'],
    [1440, 'Every 24 hours'],
    [90, 'Every 1 hour 30 minutes'],
    [61, 'Every 1 hour 1 minute'],
  ])('formats %i as "%s"', (minutes, expected) => {
    expect(formatInterval(minutes)).toBe(expected);
  });

  it('accepts only whole numbers from 1 to 1440', () => {
    for (const ok of [1, 2, 30, 1439, 1440]) expect(isValidInterval(ok)).toBe(true);
    for (const bad of [0, -1, 1441, 2.5, NaN, Infinity, '30', null, undefined]) expect(isValidInterval(bad)).toBe(false);
  });

  it('parses user input and rejects invalid values', () => {
    expect(parseInterval('45')).toBe(45);
    expect(parseInterval(' 1440 ')).toBe(1440);
    expect(parseInterval(7)).toBe(7);
    for (const bad of ['', '0', '1441', '-5', '1.5', '1e2', 'abc', '30min', {}, null]) {
      expect(parseInterval(bad)).toBeNull();
    }
  });

  it('refuses to format an invalid interval', () => {
    expect(() => formatInterval(0)).toThrow(RangeError);
  });

  it('labels the unit in singular and plural', () => {
    expect(unitLabel(1)).toBe('Minute');
    expect(unitLabel(30)).toBe('Minutes');
  });
});

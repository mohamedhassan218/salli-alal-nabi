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

/** Reminder interval rules shared by every part of the extension (see DESIGN_DOCUMENT §2.1). */
export const MIN_INTERVAL = 1;
export const MAX_INTERVAL = 1440;
export const DEFAULT_INTERVAL = 30;

/** True when `value` is a whole number of minutes within [1, 1440]. */
export function isValidInterval(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_INTERVAL &&
    value <= MAX_INTERVAL
  );
}

/**
 * Parses user input (from a slider or numeric field) into a valid interval.
 * Returns `null` for anything that is not a whole number in range.
 */
export function parseInterval(input: unknown): number | null {
  if (typeof input === 'number') return isValidInterval(input) ? input : null;
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return isValidInterval(value) ? value : null;
}

/** Human-readable description, e.g. "Every 30 minutes", "Every 2 hours", "Every 1 hour 30 minutes". */
export function formatInterval(minutes: number): string {
  if (!isValidInterval(minutes)) throw new RangeError(`Invalid interval: ${minutes}`);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (hours === 0) return `Every ${unit(rest, 'minute')}`;
  if (rest === 0) return `Every ${unit(hours, 'hour')}`;
  return `Every ${unit(hours, 'hour')} ${unit(rest, 'minute')}`;
}

/** Unit label shown under the large number ("Minute" / "Minutes"). */
export function unitLabel(minutes: number): string {
  return minutes === 1 ? 'Minute' : 'Minutes';
}

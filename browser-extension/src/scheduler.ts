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
import { isValidInterval } from './core/interval';

/**
 * One named chrome.alarms alarm drives every reminder. Because alarms are keyed by name,
 * re-creating it replaces the old one, so duplicate jobs cannot accumulate.
 * The id keeps the original name so existing installs keep (and replace) the same alarm.
 */
export const ALARM_NAME = 'salli-alal-nabi-reminder';

export interface AlarmsApi {
  get(name: string): Promise<chrome.alarms.Alarm | undefined>;
  clear(name: string): Promise<boolean>;
  create(name: string, info: chrome.alarms.AlarmCreateInfo): Promise<void>;
}

/** Drops the current schedule and starts a fresh one: next reminder in `interval` minutes. */
export async function resetSchedule(alarms: AlarmsApi, interval: number): Promise<void> {
  if (!isValidInterval(interval)) throw new RangeError(`Invalid interval: ${interval}`);
  await alarms.clear(ALARM_NAME);
  await alarms.create(ALARM_NAME, { delayInMinutes: interval, periodInMinutes: interval });
}

/** Stops all reminders (the on/off switch is off). */
export async function stopSchedule(alarms: AlarmsApi): Promise<void> {
  await alarms.clear(ALARM_NAME);
}

/** Restores the schedule after a restart, keeping an existing alarm that already matches. */
export async function ensureSchedule(alarms: AlarmsApi, interval: number): Promise<'kept' | 'created'> {
  const existing = await alarms.get(ALARM_NAME);
  if (existing && existing.periodInMinutes === interval) return 'kept';
  await resetSchedule(alarms, interval);
  return 'created';
}

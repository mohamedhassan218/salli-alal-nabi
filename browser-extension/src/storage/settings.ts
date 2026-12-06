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
import { DEFAULT_INTERVAL, isValidInterval } from '../core/interval';

/** The subset of chrome.storage.local the extension relies on (injectable for tests). */
export interface KeyValueArea {
  get(keys: string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export const INTERVAL_KEY = 'reminder_interval';
/** On/off switch for reminders. Missing means on, so existing installs keep reminding. */
export const ENABLED_KEY = 'reminders_enabled';
/** Ids of voices the user unchecked. Stored as an exclusion list so new voices start included. */
export const DISABLED_VOICES_KEY = 'disabled_voice_ids';

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

export class SettingsStore {
  constructor(private readonly area: KeyValueArea) { }

  /** First launch: persist the default interval if nothing (or something invalid) is stored. */
  async initialize(): Promise<number> {
    const stored = (await this.area.get([INTERVAL_KEY]))[INTERVAL_KEY];
    if (isValidInterval(stored)) return stored;
    await this.area.set({ [INTERVAL_KEY]: DEFAULT_INTERVAL });
    return DEFAULT_INTERVAL;
  }

  async getInterval(): Promise<number> {
    const stored = (await this.area.get([INTERVAL_KEY]))[INTERVAL_KEY];
    return isValidInterval(stored) ? stored : DEFAULT_INTERVAL;
  }

  async setInterval(minutes: number): Promise<void> {
    if (!isValidInterval(minutes)) throw new RangeError(`Interval must be 1–1440, got ${minutes}`);
    await this.area.set({ [INTERVAL_KEY]: minutes });
  }

  /** Reminders are on unless the user explicitly switched them off. */
  async isEnabled(): Promise<boolean> {
    return (await this.area.get([ENABLED_KEY]))[ENABLED_KEY] !== false;
  }

  async setEnabled(enabled: boolean): Promise<void> {
    await this.area.set({ [ENABLED_KEY]: enabled });
  }

  async getDisabledVoices(): Promise<string[]> {
    const stored = (await this.area.get([DISABLED_VOICES_KEY]))[DISABLED_VOICES_KEY];
    return isStringArray(stored) ? stored : [];
  }

  /** Includes (`true`) or excludes (`false`) one voice from the random pick. */
  async setVoiceEnabled(id: string, enabled: boolean): Promise<string[]> {
    const current = new Set(await this.getDisabledVoices());
    if (enabled) current.delete(id);
    else current.add(id);
    const next = [...current];
    await this.area.set({ [DISABLED_VOICES_KEY]: next });
    return next;
  }
}

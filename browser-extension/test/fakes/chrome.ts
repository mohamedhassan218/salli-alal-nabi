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
import type { AlarmsApi } from '../../src/scheduler';
import type { KeyValueArea } from '../../src/storage/settings';

export class FakeStorageArea implements KeyValueArea {
  data: Record<string, unknown> = {};
  async get(keys: string[]) {
    return Object.fromEntries(keys.filter((k) => k in this.data).map((k) => [k, this.data[k]]));
  }
  async set(items: Record<string, unknown>) {
    Object.assign(this.data, structuredClone(items));
  }
}

/** Mirrors chrome.alarms semantics: alarms are unique by name; creating replaces. */
export class FakeAlarms implements AlarmsApi {
  alarms = new Map<string, chrome.alarms.Alarm>();
  createCalls = 0;
  constructor(private now: () => number = () => Date.now()) { }
  async get(name: string) {
    return this.alarms.get(name);
  }
  async clear(name: string) {
    return this.alarms.delete(name);
  }
  async create(name: string, info: chrome.alarms.AlarmCreateInfo) {
    this.createCalls++;
    this.alarms.set(name, {
      name,
      scheduledTime: this.now() + (info.delayInMinutes ?? 0) * 60_000,
      periodInMinutes: info.periodInMinutes,
    });
  }
}

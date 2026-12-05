/**
 * Salli Alal Nabi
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
import { INTERVAL_KEY, SettingsStore } from '../src/storage/settings';
import { FakeStorageArea } from './fakes/chrome';

describe('settings persistence', () => {
  it('stores the 30-minute default on first launch', async () => {
    const area = new FakeStorageArea();
    expect(await new SettingsStore(area).initialize()).toBe(30);
    expect(area.data[INTERVAL_KEY]).toBe(30);
  });

  it('keeps a saved interval across restarts', async () => {
    const area = new FakeStorageArea();
    await new SettingsStore(area).setInterval(15);
    const afterRestart = new SettingsStore(area);
    expect(await afterRestart.initialize()).toBe(15);
    expect(await afterRestart.getInterval()).toBe(15);
  });

  it('repairs corrupted stored values', async () => {
    const area = new FakeStorageArea();
    area.data[INTERVAL_KEY] = 99999;
    expect(await new SettingsStore(area).getInterval()).toBe(30);
    expect(await new SettingsStore(area).initialize()).toBe(30);
    expect(area.data[INTERVAL_KEY]).toBe(30);
  });

  it('rejects invalid intervals without changing the saved value', async () => {
    const area = new FakeStorageArea();
    const store = new SettingsStore(area);
    await store.setInterval(10);
    for (const bad of [0, 1441, 2.5, -3]) await expect(store.setInterval(bad)).rejects.toThrow(RangeError);
    expect(await store.getInterval()).toBe(10);
  });
});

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
import { ALARM_NAME, ensureSchedule, resetSchedule, stopSchedule } from '../src/scheduler';
import { FakeAlarms } from './fakes/chrome';

describe('reminder scheduler', () => {
  it('creates a single repeating alarm for the interval', async () => {
    const alarms = new FakeAlarms(() => 0);
    await resetSchedule(alarms, 15);
    expect([...alarms.alarms.keys()]).toEqual([ALARM_NAME]);
    expect(alarms.alarms.get(ALARM_NAME)).toMatchObject({ periodInMinutes: 15, scheduledTime: 15 * 60_000 });
  });

  it('replaces the schedule when the interval changes (no duplicates)', async () => {
    const alarms = new FakeAlarms();
    await resetSchedule(alarms, 30);
    await resetSchedule(alarms, 5);
    await resetSchedule(alarms, 60);
    expect(alarms.alarms.size).toBe(1);
    expect(alarms.alarms.get(ALARM_NAME)?.periodInMinutes).toBe(60);
  });

  it('keeps a matching alarm on restart instead of recreating it', async () => {
    const alarms = new FakeAlarms();
    await resetSchedule(alarms, 30);
    const before = alarms.alarms.get(ALARM_NAME);
    expect(await ensureSchedule(alarms, 30)).toBe('kept');
    expect(alarms.alarms.get(ALARM_NAME)).toBe(before);
    expect(alarms.createCalls).toBe(1);
  });

  it('restores a missing or stale alarm on restart', async () => {
    const alarms = new FakeAlarms();
    expect(await ensureSchedule(alarms, 20)).toBe('created');
    expect(await ensureSchedule(alarms, 45)).toBe('created');
    expect(alarms.alarms.size).toBe(1);
    expect(alarms.alarms.get(ALARM_NAME)?.periodInMinutes).toBe(45);
  });

  it('rejects invalid intervals', async () => {
    const alarms = new FakeAlarms();
    await expect(resetSchedule(alarms, 0)).rejects.toThrow(RangeError);
    expect(alarms.alarms.size).toBe(0);
  });
});

describe('switching reminders off', () => {
  it('removes the alarm', async () => {
    const alarms = new FakeAlarms();
    await resetSchedule(alarms, 30);
    await stopSchedule(alarms);
    expect(alarms.alarms.size).toBe(0);
  });

  it('is safe when no alarm exists', async () => {
    const alarms = new FakeAlarms();
    await expect(stopSchedule(alarms)).resolves.toBeUndefined();
    expect(alarms.alarms.size).toBe(0);
  });
});

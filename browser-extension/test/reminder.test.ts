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
import type { Voice } from '../src/core/voices';
import type { PlayResponse } from '../src/messages';
import { triggerReminder } from '../src/reminder';

describe('triggering a reminder', () => {
  it('plays a voice picked from defaults and custom recordings', async () => {
    const played: Voice[] = [];
    const ids = new Set<string>();
    const values = [0, 0.2, 0.4, 0.6, 0.8];
    for (const r of values) {
      const outcome = await triggerReminder({
        listCustomIds: async () => ['custom-x', 'custom-y'],
        play: async (v) => {
          played.push(v);
          return { status: 'started' };
        },
        rng: () => r,
      });
      expect(outcome.result).toBe('played');
      ids.add(outcome.voice.id);
    }
    expect([...ids]).toEqual(['default-1', 'default-2', 'default-3', 'custom-x', 'custom-y']);
    expect(played[4]).toEqual({ kind: 'custom', id: 'custom-y' });
  });

  it('reports a skip when a recording is still playing', async () => {
    const outcome = await triggerReminder({
      listCustomIds: async () => [],
      play: async (): Promise<PlayResponse> => ({ status: 'busy' }),
    });
    expect(outcome.result).toBe('skipped');
  });

  it('falls back to bundled voices if custom storage fails', async () => {
    const outcome = await triggerReminder({
      listCustomIds: async () => {
        throw new Error('IndexedDB unavailable');
      },
      play: async () => ({ status: 'started' }),
      rng: () => 0.99,
    });
    expect(outcome).toMatchObject({ result: 'played', voice: { id: 'default-3' } });
  });

  it('surfaces playback errors without throwing', async () => {
    const outcome = await triggerReminder({
      listCustomIds: async () => [],
      play: async () => ({ status: 'error', message: 'decode failed' }),
    });
    expect(outcome).toMatchObject({ result: 'error', message: 'decode failed' });
  });
});

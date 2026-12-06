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
import { IDBFactory } from 'fake-indexeddb';
import { VoiceStore } from '../src/storage/voiceStore';

const bytes = (...b: number[]) => new Uint8Array(b).buffer;

describe('custom voice storage (IndexedDB)', () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it('starts empty', async () => {
    const store = new VoiceStore(factory);
    expect(await store.count()).toBe(0);
    expect(await store.listIds()).toEqual([]);
  });

  it('stores imported recordings and their bytes', async () => {
    const store = new VoiceStore(factory);
    const id = await store.add('mine.mp3', bytes(0x49, 0x44, 0x33), 1000);
    expect(id).toMatch(/^custom-1000-/);
    expect(await store.count()).toBe(1);
    const saved = await store.get(id);
    expect(saved?.name).toBe('mine.mp3');
    expect(new Uint8Array(saved!.data)).toEqual(new Uint8Array([0x49, 0x44, 0x33]));
  });

  it('survives a restart (new store instance, same database)', async () => {
    const first = new VoiceStore(factory);
    const a = await first.add('a.mp3', bytes(1));
    const b = await first.add('b.mp3', bytes(2));
    first.close();
    const second = new VoiceStore(factory);
    expect((await second.listIds()).sort()).toEqual([a, b].sort());
  });

  it('gives each recording a unique id', async () => {
    const store = new VoiceStore(factory);
    const ids = await Promise.all([1, 2, 3, 4].map(() => store.add('same.mp3', bytes(0), 5)));
    expect(new Set(ids).size).toBe(4);
  });
});

describe('listing custom voices', () => {
  it('returns ids and names oldest first, without the audio bytes', async () => {
    const store = new VoiceStore(new IDBFactory());
    const b = await store.add('second.mp3', bytes(2), 200);
    const a = await store.add('first.mp3', bytes(1), 100);
    const list = await store.list();
    expect(list).toEqual([
      { id: a, name: 'first.mp3' },
      { id: b, name: 'second.mp3' },
    ]);
  });

  it('is empty when nothing was imported', async () => {
    expect(await new VoiceStore(new IDBFactory()).list()).toEqual([]);
  });
});

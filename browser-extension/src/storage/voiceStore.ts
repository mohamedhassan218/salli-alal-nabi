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
/** Imported MP3 recordings, stored in the extension's own IndexedDB (never leaves the device). */
export interface StoredVoice {
  id: string;
  name: string;
  data: ArrayBuffer;
  addedAt: number;
}

// Kept from the original name on purpose: renaming the database would orphan users' saved recordings.
const DB_NAME = 'salli-alal-nabi';
const STORE = 'voices';

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class VoiceStore {
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor(private readonly factory: IDBFactory = indexedDB) { }

  private db(): Promise<IDBDatabase> {
    this.dbPromise ??= new Promise((resolve, reject) => {
      const open = this.factory.open(DB_NAME, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' });
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    return this.dbPromise;
  }

  private async store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    return (await this.db()).transaction(STORE, mode).objectStore(STORE);
  }

  async add(name: string, data: ArrayBuffer, now = Date.now()): Promise<string> {
    const id = `custom-${now}-${Math.random().toString(36).slice(2, 10)}`;
    await request((await this.store('readwrite')).add({ id, name, data, addedAt: now }));
    return id;
  }

  async listIds(): Promise<string[]> {
    const keys = await request((await this.store('readonly')).getAllKeys());
    return keys.map(String);
  }

  /** Id and file name of every recording, oldest first (the audio bytes are left out). */
  async list(): Promise<{ id: string; name: string }[]> {
    const all = (await request((await this.store('readonly')).getAll())) as StoredVoice[];
    return all.sort((a, b) => a.addedAt - b.addedAt).map(({ id, name }) => ({ id, name }));
  }

  async count(): Promise<number> {
    return request((await this.store('readonly')).count());
  }

  async get(id: string): Promise<StoredVoice | undefined> {
    return request((await this.store('readonly')).get(id)) as Promise<StoredVoice | undefined>;
  }

  close(): void {
    void this.dbPromise?.then((db) => db.close());
    this.dbPromise = null;
  }
}

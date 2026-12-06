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
import { createSourceResolver, type SourceDeps } from '../src/audioSource';
import type { StoredVoice } from '../src/storage/voiceStore';

function deps(stored: Record<string, StoredVoice> = {}) {
  const revoked: string[] = [];
  const blobs: Blob[] = [];
  const d: SourceDeps = {
    getStored: async (id) => stored[id],
    getURL: (path) => `chrome-extension://id/${path}`,
    createObjectURL: (blob) => {
      blobs.push(blob);
      return `blob:${blobs.length}`;
    },
    revokeObjectURL: (url) => void revoked.push(url),
  };
  return { d, revoked, blobs };
}

describe('audio source resolution (shared by popup preview and reminders)', () => {
  it('serves bundled voices from the extension package', async () => {
    const { d, blobs } = deps();
    const source = await createSourceResolver(d)({ kind: 'default', id: 'default-2', path: 'voices/voice-2.mp3' });
    expect(source).toEqual({ src: 'chrome-extension://id/voices/voice-2.mp3' });
    expect(blobs).toHaveLength(0);
  });

  it('serves custom voices as an MP3 blob URL that can be freed', async () => {
    const { d, revoked, blobs } = deps({ 'custom-a': { id: 'custom-a', name: 'a.mp3', data: new Uint8Array([1, 2]).buffer, addedAt: 1 } });
    const source = await createSourceResolver(d)({ kind: 'custom', id: 'custom-a' });
    expect(source.src).toBe('blob:1');
    expect(blobs[0].type).toBe('audio/mpeg');
    expect(blobs[0].size).toBe(2);
    source.revoke?.();
    expect(revoked).toEqual(['blob:1']);
  });

  it('fails clearly when a custom recording is missing', async () => {
    const { d } = deps();
    await expect(createSourceResolver(d)({ kind: 'custom', id: 'gone' })).rejects.toThrow('Recording gone not found');
  });
});

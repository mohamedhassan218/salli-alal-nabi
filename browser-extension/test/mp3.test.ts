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
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MAX_MP3_BYTES, hasMp3Signature, validateMp3 } from '../src/core/mp3';

const bundled = (n: number) => new Uint8Array(readFileSync(join(__dirname, `../../mobile-app/assets/voices/voice-${n}.mp3`)));
const id3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0, 0, 0]);
const mpeg1Frame = new Uint8Array([0xff, 0xfb, 0x90, 0x64, 0, 0, 0, 0]);

describe('MP3 validation', () => {
  it('accepts the three bundled recordings', () => {
    for (const n of [1, 2, 3]) expect(validateMp3(`voice-${n}.mp3`, 'audio/mpeg', bundled(n))).toEqual({ ok: true });
  });

  it('accepts ID3-tagged files and raw MPEG Layer III frames', () => {
    expect(validateMp3('a.mp3', 'audio/mpeg', id3).ok).toBe(true);
    expect(validateMp3('B.MP3', '', mpeg1Frame).ok).toBe(true);
  });

  it('rejects files that are not .mp3', () => {
    expect(validateMp3('song.wav', 'audio/wav', id3)).toEqual({ ok: false, reason: 'Only .mp3 files are supported.' });
    expect(validateMp3('mp3', 'audio/mpeg', id3).ok).toBe(false);
  });

  it('rejects a renamed non-audio file', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateMp3('photo.mp3', 'audio/mpeg', png).ok).toBe(false);
    expect(validateMp3('doc.mp3', 'application/pdf', id3).ok).toBe(false);
  });

  it('rejects empty and oversized files', () => {
    expect(validateMp3('e.mp3', 'audio/mpeg', new Uint8Array()).ok).toBe(false);
    const huge = new Uint8Array(MAX_MP3_BYTES + 1);
    huge.set(id3);
    expect(validateMp3('h.mp3', 'audio/mpeg', huge).ok).toBe(false);
  });

  it('rejects other MPEG layers and reserved header values', () => {
    expect(hasMp3Signature(new Uint8Array([0xff, 0xfd, 0x90, 0x64]))).toBe(false); // Layer II
    expect(hasMp3Signature(new Uint8Array([0xff, 0xeb, 0x90, 0x64]))).toBe(false); // reserved version
    expect(hasMp3Signature(new Uint8Array([0xff, 0xfb, 0xf0, 0x64]))).toBe(false); // bad bitrate
    expect(hasMp3Signature(new Uint8Array([0xff, 0xfb, 0x9c, 0x64]))).toBe(false); // reserved sample rate
    expect(hasMp3Signature(new Uint8Array([0xff]))).toBe(false);
  });
});

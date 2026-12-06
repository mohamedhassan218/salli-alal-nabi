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

/** MP3 validation (DESIGN_DOCUMENT §2.2: accept MP3 only, reject invalid files gracefully). */
export const MAX_MP3_BYTES = 20 * 1024 * 1024; // 20 MB keeps local storage reasonable.

export type Mp3Check = { ok: true } | { ok: false; reason: string };

const ACCEPTED_MIME = new Set(['', 'audio/mpeg', 'audio/mp3', 'audio/mpeg3', 'audio/x-mpeg-3']);

/** Checks the first bytes of a file for an ID3v2 tag or an MPEG audio frame header (Layer III). */
export function hasMp3Signature(bytes: Uint8Array): boolean {
  if (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return true; // "ID3"
  }
  return isMpegLayer3FrameHeader(bytes, 0);
}

export function isMpegLayer3FrameHeader(bytes: Uint8Array, offset: number): boolean {
  if (bytes.length < offset + 4) return false;
  const b1 = bytes[offset + 1];
  const b2 = bytes[offset + 2];
  const sync = bytes[offset] === 0xff && (b1 & 0xe0) === 0xe0;
  const version = (b1 >> 3) & 0x03; // 01 is reserved
  const layer = (b1 >> 1) & 0x03; // 01 = Layer III
  const bitrate = (b2 >> 4) & 0x0f; // 1111 is invalid
  const sampleRate = (b2 >> 2) & 0x03; // 11 is reserved
  return sync && version !== 0x01 && layer === 0x01 && bitrate !== 0x0f && sampleRate !== 0x03;
}

export function validateMp3(name: string, mimeType: string, bytes: Uint8Array): Mp3Check {
  if (!/\.mp3$/i.test(name.trim())) return { ok: false, reason: 'Only .mp3 files are supported.' };
  if (!ACCEPTED_MIME.has(mimeType.toLowerCase())) {
    return { ok: false, reason: 'This file is not an MP3 recording.' };
  }
  if (bytes.length === 0) return { ok: false, reason: 'The selected file is empty.' };
  if (bytes.length > MAX_MP3_BYTES) return { ok: false, reason: 'The file is larger than 20 MB.' };
  if (!hasMp3Signature(bytes)) return { ok: false, reason: 'The file is not a valid MP3 recording.' };
  return { ok: true };
}

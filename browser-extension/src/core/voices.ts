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

/** A voice is either bundled with the extension or imported by the user into IndexedDB. */
export type Voice =
  | { kind: 'default'; id: string; path: string }
  | { kind: 'custom'; id: string };

export const DEFAULT_VOICES: readonly Voice[] = [1, 2, 3].map((n) => ({
  kind: 'default' as const,
  id: `default-${n}`,
  path: `voices/voice-${n}.mp3`,
}));

export function buildCollection(customIds: readonly string[]): Voice[] {
  return [...DEFAULT_VOICES, ...customIds.map((id) => ({ kind: 'custom' as const, id }))];
}

/** Removes the voices the user unchecked; the result may be empty. */
export function selectEnabled(voices: readonly Voice[], disabledIds: readonly string[]): Voice[] {
  const disabled = new Set(disabledIds);
  return voices.filter((v) => !disabled.has(v.id));
}

/** Label shown for a bundled voice in the voice list, e.g. "Voice 1". */
export function defaultVoiceLabel(index: number): string {
  return `Voice ${index + 1}`;
}

export function formatRecordingCount(count: number): string {
  return `${count} recording${count === 1 ? '' : 's'} available`;
}

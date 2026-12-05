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
import { pickRandom, type Rng } from './core/random';
import { buildCollection, type Voice } from './core/voices';
import type { PlayResponse } from './messages';

export interface ReminderDeps {
  listCustomIds(): Promise<string[]>;
  play(voice: Voice): Promise<PlayResponse>;
  rng?: Rng;
}

export type ReminderOutcome =
  | { result: 'played'; voice: Voice }
  | { result: 'skipped'; voice: Voice } // previous recording still playing
  | { result: 'error'; voice: Voice; message: string };

/** DESIGN_DOCUMENT §4.4: collect voices, pick one uniformly at random, play it, never overlap. */
export async function triggerReminder(deps: ReminderDeps): Promise<ReminderOutcome> {
  let customIds: string[] = [];
  try {
    customIds = await deps.listCustomIds();
  } catch {
    // Custom storage unavailable: still remind with the bundled voices.
  }
  const voice = pickRandom(buildCollection(customIds), deps.rng)!; // never empty: 3 defaults
  const response = await deps.play(voice);
  if (response.status === 'started') return { result: 'played', voice };
  if (response.status === 'busy') return { result: 'skipped', voice };
  return { result: 'error', voice, message: response.message };
}

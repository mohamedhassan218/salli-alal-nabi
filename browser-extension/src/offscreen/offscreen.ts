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

import { createSourceResolver } from '../audioSource';
import type { Voice } from '../core/voices';
import { isPlayMessage, type PlayResponse } from '../messages';
import { VoiceStore } from '../storage/voiceStore';
import { ReminderPlayer } from './player';

const player = new ReminderPlayer(() => new Audio());
const voices = new VoiceStore();

const resolveSource = createSourceResolver({
  getStored: (id) => voices.get(id),
  getURL: (path) => chrome.runtime.getURL(path),
  createObjectURL: (blob) => URL.createObjectURL(blob),
  revokeObjectURL: (url) => URL.revokeObjectURL(url),
});

async function handlePlay(voice: Voice): Promise<PlayResponse> {
  if (player.isPlaying) return { status: 'busy' };
  try {
    const { src, revoke } = await resolveSource(voice);
    const started = await player.play(src, revoke);
    if (!started) revoke?.();
    return started ? { status: 'started' } : { status: 'busy' };
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : String(error) };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!isPlayMessage(message)) return false;
  void handlePlay(message.voice).then(sendResponse);
  return true; // keep the channel open for the async response
});

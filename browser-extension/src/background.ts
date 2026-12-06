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

import type { Voice } from './core/voices';
import type { PlayMessage, PlayResponse } from './messages';
import { triggerReminder } from './reminder';
import { ALARM_NAME, ensureSchedule, stopSchedule } from './scheduler';
import { SettingsStore } from './storage/settings';
import { VoiceStore } from './storage/voiceStore';

const settings = new SettingsStore(chrome.storage.local);
const voices = new VoiceStore();

let creatingOffscreen: Promise<void> | null = null;

/** Service workers cannot play audio, so playback happens in a single offscreen document. */
async function ensureOffscreenDocument(): Promise<void> {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
  });
  if (contexts.length > 0) return;
  creatingOffscreen ??= chrome.offscreen
    .createDocument({
      url: 'offscreen.html',
      reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
      justification: 'Plays the periodic salawat reminder recording.',
    })
    .finally(() => {
      creatingOffscreen = null;
    });
  await creatingOffscreen;
}

async function playInOffscreen(voice: Voice): Promise<PlayResponse> {
  await ensureOffscreenDocument();
  const message: PlayMessage = { target: 'offscreen', type: 'play', voice };
  return chrome.runtime.sendMessage(message);
}

async function restore(): Promise<void> {
  const interval = await settings.initialize();
  if (await settings.isEnabled()) await ensureSchedule(chrome.alarms, interval);
  else await stopSchedule(chrome.alarms);
}

chrome.runtime.onInstalled.addListener(() => void restore());
chrome.runtime.onStartup.addListener(() => void restore());

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  void triggerReminder({
    listCustomIds: () => voices.listIds(),
    listDisabledIds: () => settings.getDisabledVoices(),
    isEnabled: () => settings.isEnabled(),
    play: playInOffscreen,
  });
});

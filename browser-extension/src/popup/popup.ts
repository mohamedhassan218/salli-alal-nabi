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

import { HADITH, shouldShowHadith } from '../core/hadith';
import { MAX_INTERVAL, MIN_INTERVAL, formatInterval, parseInterval, unitLabel } from '../core/interval';
import { validateMp3 } from '../core/mp3';
import { DEFAULT_VOICES, formatRecordingCount } from '../core/voices';
import { ALARM_NAME, resetSchedule, type AlarmsApi } from '../scheduler';
import type { SettingsStore } from '../storage/settings';

export interface PopupDeps {
  settings: Pick<SettingsStore, 'initialize' | 'setInterval'>;
  alarms: AlarmsApi;
  voices: { add(name: string, data: ArrayBuffer): Promise<string>; count(): Promise<number> };
  toastMs?: number;
}

function readFile(file: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

const $ = <T extends HTMLElement>(doc: Document, id: string) => {
  const el = doc.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

export async function initPopup(doc: Document, deps: PopupDeps): Promise<void> {
  const slider = $<HTMLInputElement>(doc, 'interval-slider');
  const input = $<HTMLInputElement>(doc, 'interval-input');
  const value = $(doc, 'interval-value');
  const unit = $(doc, 'interval-unit');
  const text = $(doc, 'interval-text');
  const error = $(doc, 'interval-error');
  const count = $(doc, 'voice-count');
  const addButton = $<HTMLButtonElement>(doc, 'add-mp3');
  const fileInput = $<HTMLInputElement>(doc, 'file-input');
  const voiceMessage = $(doc, 'voice-message');
  const status = $(doc, 'status-text');
  const next = $(doc, 'next-text');
  const toast = $(doc, 'toast');

  for (const el of [slider, input]) {
    el.min = String(MIN_INTERVAL);
    el.max = String(MAX_INTERVAL);
  }
  $(doc, 'hadith-text').textContent = HADITH.text;
  $(doc, 'hadith-grading').textContent = HADITH.grading;
  $(doc, 'hadith-attribution').textContent = HADITH.attribution;
  $<HTMLAnchorElement>(doc, 'hadith-link').href = HADITH.sourceUrl;

  let saved = await deps.settings.initialize();

  const render = (minutes: number) => {
    value.textContent = String(minutes);
    unit.textContent = unitLabel(minutes);
    text.textContent = formatInterval(minutes);
    slider.value = String(minutes);
    if (doc.activeElement !== input) input.value = String(minutes);
  };

  const renderStatus = async () => {
    const alarm = await deps.alarms.get(ALARM_NAME);
    status.textContent = alarm ? 'Active' : 'Inactive';
    status.parentElement?.classList.toggle('inactive', !alarm);
    next.textContent = alarm
      ? `Next reminder at ${new Date(alarm.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : '';
  };

  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  const hideToast = () => {
    toast.hidden = true;
    clearTimeout(toastTimer);
  };
  const showToast = () => {
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, deps.toastMs ?? 9000);
  };
  $(doc, 'toast-close').addEventListener('click', hideToast);

  const commit = async (raw: string) => {
    const minutes = parseInterval(raw);
    if (minutes === null) {
      error.textContent = `Enter a whole number between ${MIN_INTERVAL} and ${MAX_INTERVAL}.`;
      error.hidden = false;
      render(saved);
      return;
    }
    error.hidden = true;
    if (minutes === saved) return;
    const previous = saved;
    saved = minutes;
    render(minutes);
    await deps.settings.setInterval(minutes);
    await resetSchedule(deps.alarms, minutes);
    await renderStatus();
    if (shouldShowHadith(previous, minutes)) showToast();
  };

  // Live preview while dragging; save once the user lets go.
  slider.addEventListener('input', () => {
    const minutes = parseInterval(slider.value);
    if (minutes !== null) {
      value.textContent = String(minutes);
      unit.textContent = unitLabel(minutes);
      text.textContent = formatInterval(minutes);
      input.value = String(minutes);
    }
  });
  slider.addEventListener('change', () => void commit(slider.value));
  input.addEventListener('change', () => void commit(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') void commit(input.value);
  });

  const renderCount = async () => {
    count.textContent = formatRecordingCount(DEFAULT_VOICES.length + (await deps.voices.count()));
  };

  addButton.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    voiceMessage.classList.remove('error');
    try {
      const data = await readFile(file);
      const check = validateMp3(file.name, file.type, new Uint8Array(data));
      if (!check.ok) {
        voiceMessage.textContent = check.reason;
        voiceMessage.classList.add('error');
        return;
      }
      await deps.voices.add(file.name, data);
      await renderCount();
      voiceMessage.textContent = `Added “${file.name}”.`;
    } catch {
      voiceMessage.textContent = 'The recording could not be added. Please try another file.';
      voiceMessage.classList.add('error');
    }
  });

  render(saved);
  await Promise.all([renderCount(), renderStatus()]);
}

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

import type { AudioSource } from '../audioSource';
import { HADITH, shouldShowHadith } from '../core/hadith';
import { MAX_INTERVAL, MIN_INTERVAL, formatInterval, parseInterval, unitLabel } from '../core/interval';
import { validateMp3 } from '../core/mp3';
import { DEFAULT_VOICES, defaultVoiceLabel, formatRecordingCount, type Voice } from '../core/voices';
import { ALARM_NAME, resetSchedule, stopSchedule, type AlarmsApi } from '../scheduler';
import type { SettingsStore } from '../storage/settings';

/** Minimal audio element surface used for previews, so the popup can be tested without a browser. */
export interface PreviewAudio {
  src: string;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: 'ended' | 'error', listener: () => void, options?: { once?: boolean }): void;
}

export interface PopupDeps {
  settings: Pick<
    SettingsStore,
    'initialize' | 'setInterval' | 'isEnabled' | 'setEnabled' | 'getDisabledVoices' | 'setVoiceEnabled'
  >;
  alarms: AlarmsApi;
  voices: { add(name: string, data: ArrayBuffer): Promise<string>; list(): Promise<{ id: string; name: string }[]> };
  preview: { createAudio(): PreviewAudio; resolveSource(voice: Voice): Promise<AudioSource> };
  toastMs?: number;
}

interface VoiceEntry {
  voice: Voice;
  label: string;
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
  const app = doc.querySelector<HTMLElement>('.app');
  const enabledToggle = $<HTMLInputElement>(doc, 'enabled-toggle');
  const enabledState = $(doc, 'enabled-state');
  const slider = $<HTMLInputElement>(doc, 'interval-slider');
  const input = $<HTMLInputElement>(doc, 'interval-input');
  const value = $(doc, 'interval-value');
  const unit = $(doc, 'interval-unit');
  const text = $(doc, 'interval-text');
  const error = $(doc, 'interval-error');
  const count = $(doc, 'voice-count');
  const voiceList = $<HTMLUListElement>(doc, 'voice-list');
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
  let enabled = await deps.settings.isEnabled();
  let disabledVoices = new Set(await deps.settings.getDisabledVoices());

  const render = (minutes: number) => {
    value.textContent = String(minutes);
    unit.textContent = unitLabel(minutes);
    text.textContent = formatInterval(minutes);
    slider.value = String(minutes);
    if (doc.activeElement !== input) input.value = String(minutes);
  };

  const renderEnabled = () => {
    enabledToggle.checked = enabled;
    enabledToggle.setAttribute('aria-checked', String(enabled));
    enabledState.textContent = enabled ? 'On' : 'Off';
    app?.classList.toggle('off', !enabled);
  };

  const renderStatus = async () => {
    const footer = status.parentElement;
    if (!enabled) {
      status.textContent = 'Off';
      footer?.classList.remove('inactive');
      footer?.classList.add('off');
      next.textContent = '';
      return;
    }
    footer?.classList.remove('off');
    const alarm = await deps.alarms.get(ALARM_NAME);
    status.textContent = alarm ? 'Active' : 'Inactive';
    footer?.classList.toggle('inactive', !alarm);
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

  enabledToggle.addEventListener('change', async () => {
    enabled = enabledToggle.checked;
    renderEnabled();
    await deps.settings.setEnabled(enabled);
    if (enabled) await resetSchedule(deps.alarms, saved);
    else await stopSchedule(deps.alarms);
    await renderStatus();
  });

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
    // While switched off, only remember the interval; it is applied when reminders are turned on.
    if (enabled) await resetSchedule(deps.alarms, minutes);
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

  // --- Voice previews: one at a time; pressing the playing voice again stops it. ---
  let previewing: { id: string; audio: PreviewAudio; button: HTMLButtonElement; revoke?: () => void } | null = null;

  const setPlayButton = (button: HTMLButtonElement, playing: boolean, label: string) => {
    button.textContent = playing ? '■' : '▶';
    button.classList.toggle('playing', playing);
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', `${playing ? 'Stop' : 'Play'} ${label}`);
    button.title = playing ? 'Stop' : 'Play';
  };

  const stopPreview = () => {
    if (!previewing) return;
    const { audio, button, revoke } = previewing;
    previewing = null;
    audio.pause();
    revoke?.();
    setPlayButton(button, false, button.dataset.label ?? '');
  };

  const togglePreview = async (entry: VoiceEntry, button: HTMLButtonElement) => {
    const wasThis = previewing?.id === entry.voice.id;
    stopPreview();
    if (wasThis) return;
    voiceMessage.classList.remove('error');
    try {
      const { src, revoke } = await deps.preview.resolveSource(entry.voice);
      const audio = deps.preview.createAudio();
      const current = { id: entry.voice.id, audio, button, revoke };
      previewing = current;
      setPlayButton(button, true, entry.label);
      const finish = () => {
        if (previewing === current) stopPreview();
      };
      audio.addEventListener('ended', finish, { once: true });
      audio.addEventListener('error', finish, { once: true });
      audio.src = src;
      await audio.play();
    } catch {
      stopPreview();
      voiceMessage.textContent = `“${entry.label}” could not be played.`;
      voiceMessage.classList.add('error');
    }
  };

  const toggleVoice = async (entry: VoiceEntry, checkbox: HTMLInputElement, row: HTMLElement, total: number) => {
    voiceMessage.classList.remove('error');
    const include = checkbox.checked;
    if (!include && total - disabledVoices.size <= 1) {
      // The random pick needs at least one voice; refuse to uncheck the last one.
      checkbox.checked = true;
      voiceMessage.textContent = 'Keep at least one voice selected.';
      voiceMessage.classList.add('error');
      return;
    }
    voiceMessage.textContent = '';
    if (include) disabledVoices.delete(entry.voice.id);
    else disabledVoices.add(entry.voice.id);
    row.classList.toggle('excluded', !include);
    disabledVoices = new Set(await deps.settings.setVoiceEnabled(entry.voice.id, include));
  };

  const renderVoices = async () => {
    stopPreview();
    const custom = await deps.voices.list();
    const entries: VoiceEntry[] = [
      ...DEFAULT_VOICES.map((voice, i) => ({ voice, label: defaultVoiceLabel(i) })),
      ...custom.map(({ id, name }) => ({ voice: { kind: 'custom' as const, id }, label: name })),
    ];
    count.textContent = formatRecordingCount(entries.length);
    voiceList.replaceChildren(
      ...entries.map((entry) => {
        const row = doc.createElement('li');
        row.className = 'voice-row';
        row.dataset.voiceId = entry.voice.id;
        const included = !disabledVoices.has(entry.voice.id);
        row.classList.toggle('excluded', !included);

        const label = doc.createElement('label');
        label.className = 'voice-toggle';
        const checkbox = doc.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = included;
        checkbox.setAttribute('aria-label', `Include ${entry.label} in reminders`);
        checkbox.addEventListener('change', () => void toggleVoice(entry, checkbox, row, entries.length));
        const name = doc.createElement('span');
        name.className = 'voice-name';
        name.textContent = entry.label; // textContent: file names are never parsed as HTML
        name.title = entry.label;
        label.append(checkbox, name);

        const play = doc.createElement('button');
        play.type = 'button';
        play.className = 'play-button';
        play.dataset.label = entry.label;
        setPlayButton(play, false, entry.label);
        play.addEventListener('click', () => void togglePreview(entry, play));

        row.append(label, play);
        return row;
      }),
    );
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
      await renderVoices();
      voiceMessage.textContent = `Added “${file.name}”.`;
    } catch {
      voiceMessage.textContent = 'The recording could not be added. Please try another file.';
      voiceMessage.classList.add('error');
    }
  });

  render(saved);
  renderEnabled();
  await Promise.all([renderVoices(), renderStatus()]);
}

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
// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initPopup, type PopupDeps, type PreviewAudio } from '../src/popup/popup';
import { ALARM_NAME } from '../src/scheduler';
import { SettingsStore } from '../src/storage/settings';
import { FakeAlarms, FakeStorageArea } from './fakes/chrome';

const html = readFileSync(join(__dirname, '../static/popup.html'), 'utf8');
const mp3Bytes = readFileSync(join(__dirname, '../../mobile-app/assets/voices/voice-1.mp3'));

const flush = () => new Promise((r) => setTimeout(r, 0));
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

class FakePreviewAudio implements PreviewAudio {
  src = '';
  paused = true;
  listeners: Record<string, (() => void)[]> = {};
  constructor(private failPlay = false) { }
  async play() {
    if (this.failPlay) throw new Error('NotAllowedError');
    this.paused = false;
  }
  pause() {
    this.paused = true;
  }
  addEventListener(type: 'ended' | 'error', l: () => void) {
    (this.listeners[type] ??= []).push(l);
  }
  emit(type: 'ended' | 'error') {
    this.listeners[type]?.forEach((l) => l());
  }
}

interface SetupOptions {
  storedInterval?: number;
  enabled?: boolean;
  disabledVoices?: string[];
  customVoices?: string[];
  failPlay?: boolean;
}

async function setup(storedIntervalOrOptions?: number | SetupOptions) {
  const options: SetupOptions =
    typeof storedIntervalOrOptions === 'number' ? { storedInterval: storedIntervalOrOptions } : (storedIntervalOrOptions ?? {});
  document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
  const area = new FakeStorageArea();
  if (options.storedInterval !== undefined) area.data.reminder_interval = options.storedInterval;
  if (options.enabled !== undefined) area.data.reminders_enabled = options.enabled;
  if (options.disabledVoices) area.data.disabled_voice_ids = options.disabledVoices;
  const alarms = new FakeAlarms();
  const added: string[] = [];
  const custom = (options.customVoices ?? []).map((name, i) => ({ id: `custom-pre-${i}`, name }));
  const audios: FakePreviewAudio[] = [];
  const revoked: string[] = [];
  const deps: PopupDeps = {
    settings: new SettingsStore(area),
    alarms,
    voices: {
      add: async (name) => {
        added.push(name);
        custom.push({ id: `custom-${added.length}`, name });
        return `custom-${added.length}`;
      },
      list: async () => [...custom],
    },
    preview: {
      createAudio: () => (audios[audios.length] = new FakePreviewAudio(options.failPlay)),
      resolveSource: async (voice) =>
        voice.kind === 'default'
          ? { src: `ext://${voice.path}` }
          : { src: `blob:${voice.id}`, revoke: () => void revoked.push(voice.id) },
    },
  };
  await initPopup(document, deps);
  return { area, alarms, added, audios, revoked };
}

function commit(id: 'interval-slider' | 'interval-input', value: string) {
  const input = el<HTMLInputElement>(id);
  input.value = value;
  input.dispatchEvent(new Event('change'));
  return flush();
}

async function chooseFile(file: File) {
  const input = el<HTMLInputElement>('file-input');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  for (let i = 0; i < 5; i++) await flush();
}

describe('popup main screen', () => {
  it('shows identity, the default interval, voice count, and status on first launch', async () => {
    const { area } = await setup();
    expect(document.querySelector('h1')?.textContent).toBe('Salli Ala El-Nabi');
    expect(el('interval-value').textContent).toBe('30');
    expect(el('interval-unit').textContent).toBe('Minutes');
    expect(el('interval-text').textContent).toBe('Every 30 minutes');
    expect(el<HTMLInputElement>('interval-slider').min).toBe('1');
    expect(el<HTMLInputElement>('interval-slider').max).toBe('1440');
    expect(el('voice-count').textContent).toBe('3 recordings available');
    expect(area.data.reminder_interval).toBe(30);
    expect(el('status-text').textContent).toBe('Inactive'); // background worker creates the alarm
  });

  it('restores the saved interval', async () => {
    await setup(120);
    expect(el('interval-value').textContent).toBe('120');
    expect(el('interval-text').textContent).toBe('Every 2 hours');
  });

  it('saves a new interval and reschedules immediately', async () => {
    const { area, alarms } = await setup();
    await commit('interval-slider', '15');
    expect(area.data.reminder_interval).toBe(15);
    expect(alarms.alarms.get(ALARM_NAME)?.periodInMinutes).toBe(15);
    expect(el('interval-text').textContent).toBe('Every 15 minutes');
    expect(el('status-text').textContent).toBe('Active');
    expect(el('next-text').textContent).toMatch(/^Next reminder at /);
  });

  it('rejects invalid typed values and keeps the saved interval', async () => {
    const { area, alarms } = await setup();
    await commit('interval-input', '5000');
    expect(el('interval-error').hidden).toBe(false);
    expect(area.data.reminder_interval).toBe(30);
    expect(alarms.createCalls).toBe(0);
    expect(el<HTMLInputElement>('interval-input').value).toBe('30');
    await commit('interval-input', '45');
    expect(el('interval-error').hidden).toBe(true);
    expect(area.data.reminder_interval).toBe(45);
  });

  it('shows the hadith toast only when the interval is increased, without blocking', async () => {
    await setup();
    const toast = el('toast');
    expect(toast.hidden).toBe(true);
    await commit('interval-slider', '10'); // decrease
    expect(toast.hidden).toBe(true);
    await commit('interval-slider', '60'); // increase
    expect(toast.hidden).toBe(false);
    expect(el('hadith-text').textContent).toContain('البخيلُ الذي من ذُكِرْتُ عندَه فلم يُصَلِّ عليَّ');
    expect(el('hadith-grading').textContent).toContain('حسن صحيح غريب');
    expect(el('hadith-attribution').textContent).toContain('الترمذي');
    expect(el<HTMLAnchorElement>('hadith-link').href).toBe('https://dorar.net/hadith/sharh/36303');
    // Non-blocking: controls stay usable while the toast is visible.
    expect(el<HTMLInputElement>('interval-slider').disabled).toBe(false);
    expect(toast.getAttribute('role')).toBe('status');
    el('toast-close').click();
    expect(toast.hidden).toBe(true);
  });

  it('hides the toast automatically', async () => {
    vi.useFakeTimers();
    try {
      document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
      const area = new FakeStorageArea();
      const p = initPopup(document, {
        settings: new SettingsStore(area),
        alarms: new FakeAlarms(),
        voices: { add: async () => 'x', list: async () => [] },
        preview: { createAudio: () => new FakePreviewAudio(), resolveSource: async () => ({ src: 'x' }) },
        toastMs: 1000,
      });
      await vi.runAllTimersAsync();
      await p;
      const slider = el<HTMLInputElement>('interval-slider');
      slider.value = '90';
      slider.dispatchEvent(new Event('change'));
      await vi.advanceTimersByTimeAsync(10);
      expect(el('toast').hidden).toBe(false);
      await vi.advanceTimersByTimeAsync(1000);
      expect(el('toast').hidden).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('imports a valid MP3 and updates the count', async () => {
    const { added } = await setup();
    await chooseFile(new File([mp3Bytes], 'my-voice.mp3', { type: 'audio/mpeg' }));
    expect(added).toEqual(['my-voice.mp3']);
    expect(el('voice-count').textContent).toBe('4 recordings available');
    expect(el('voice-message').classList.contains('error')).toBe(false);
  });

  it('rejects unsupported files gracefully', async () => {
    const { added } = await setup();
    await chooseFile(new File(['hello'], 'notes.txt', { type: 'text/plain' }));
    await chooseFile(new File(['not really audio'], 'fake.mp3', { type: 'audio/mpeg' }));
    expect(added).toEqual([]);
    expect(el('voice-count').textContent).toBe('3 recordings available');
    expect(el('voice-message').classList.contains('error')).toBe(true);
    expect(el('voice-message').textContent).toBe('The file is not a valid MP3 recording.');
  });
});

const row = (id: string) => document.querySelector<HTMLLIElement>(`.voice-row[data-voice-id="${id}"]`)!;
const checkbox = (id: string) => row(id).querySelector<HTMLInputElement>('input[type="checkbox"]')!;
const playButton = (id: string) => row(id).querySelector<HTMLButtonElement>('.play-button')!;

async function toggle(input: HTMLInputElement, checked: boolean) {
  input.checked = checked;
  input.dispatchEvent(new Event('change'));
  for (let i = 0; i < 3; i++) await flush();
}

async function click(button: HTMLButtonElement) {
  button.click();
  for (let i = 0; i < 3; i++) await flush();
}

describe('popup on/off switch', () => {
  it('is on by default and labelled as a switch', async () => {
    await setup();
    const toggleEl = el<HTMLInputElement>('enabled-toggle');
    expect(toggleEl.checked).toBe(true);
    expect(toggleEl.getAttribute('role')).toBe('switch');
    expect(toggleEl.getAttribute('aria-checked')).toBe('true');
    expect(el('enabled-state').textContent).toBe('On');
  });

  it('turning off stops reminders and persists the choice', async () => {
    const { area, alarms } = await setup();
    await commit('interval-slider', '20'); // creates the alarm
    expect(alarms.alarms.has(ALARM_NAME)).toBe(true);
    await toggle(el<HTMLInputElement>('enabled-toggle'), false);
    expect(area.data.reminders_enabled).toBe(false);
    expect(alarms.alarms.has(ALARM_NAME)).toBe(false);
    expect(el('enabled-state').textContent).toBe('Off');
    expect(el('status-text').textContent).toBe('Off');
    expect(el('next-text').textContent).toBe('');
    expect(document.querySelector('.app')!.classList.contains('off')).toBe(true);
  });

  it('turning back on reschedules with the saved interval', async () => {
    const { area, alarms } = await setup({ storedInterval: 45, enabled: false });
    expect(el<HTMLInputElement>('enabled-toggle').checked).toBe(false);
    expect(el('status-text').textContent).toBe('Off');
    await toggle(el<HTMLInputElement>('enabled-toggle'), true);
    expect(area.data.reminders_enabled).toBe(true);
    expect(alarms.alarms.get(ALARM_NAME)?.periodInMinutes).toBe(45);
    expect(el('status-text').textContent).toBe('Active');
    expect(document.querySelector('.app')!.classList.contains('off')).toBe(false);
  });

  it('saves interval changes while off without scheduling a reminder', async () => {
    const { area, alarms } = await setup({ enabled: false });
    await commit('interval-input', '90');
    expect(area.data.reminder_interval).toBe(90);
    expect(alarms.createCalls).toBe(0);
    expect(el('status-text').textContent).toBe('Off');
    await toggle(el<HTMLInputElement>('enabled-toggle'), true);
    expect(alarms.alarms.get(ALARM_NAME)?.periodInMinutes).toBe(90);
  });
});

describe('popup voice list', () => {
  it('lists the default voices, each with a checkbox and a play button', async () => {
    await setup();
    const rows = document.querySelectorAll('.voice-row');
    expect(rows).toHaveLength(3);
    expect([...rows].map((r) => r.querySelector('.voice-name')?.textContent)).toEqual(['Voice 1', 'Voice 2', 'Voice 3']);
    for (const id of ['default-1', 'default-2', 'default-3']) {
      expect(checkbox(id).checked).toBe(true);
      expect(playButton(id).getAttribute('aria-label')).toMatch(/^Play Voice \d$/);
    }
  });

  it('lists custom recordings by file name, including newly imported ones', async () => {
    await setup({ customVoices: ['grandpa.mp3'] });
    expect(row('custom-pre-0').textContent).toContain('grandpa.mp3');
    await chooseFile(new File([mp3Bytes], 'new-voice.mp3', { type: 'audio/mpeg' }));
    expect(document.querySelectorAll('.voice-row')).toHaveLength(5);
    expect(row('custom-1').textContent).toContain('new-voice.mp3');
    expect(checkbox('custom-1').checked).toBe(true); // new voices start included
    expect(el('voice-count').textContent).toBe('5 recordings available');
  });

  it('renders file names as text, never as HTML', async () => {
    await setup({ customVoices: ['<img src=x onerror=alert(1)>.mp3'] });
    expect(row('custom-pre-0').querySelector('img')).toBeNull();
    expect(row('custom-pre-0').querySelector('.voice-name')?.textContent).toBe('<img src=x onerror=alert(1)>.mp3');
  });

  it('unchecking a voice excludes it from reminders; re-checking includes it again', async () => {
    const { area } = await setup();
    await toggle(checkbox('default-2'), false);
    expect(area.data.disabled_voice_ids).toEqual(['default-2']);
    expect(row('default-2').classList.contains('excluded')).toBe(true);
    await toggle(checkbox('default-2'), true);
    expect(area.data.disabled_voice_ids).toEqual([]);
    expect(row('default-2').classList.contains('excluded')).toBe(false);
  });

  it('restores unchecked voices when reopened', async () => {
    await setup({ disabledVoices: ['default-1', 'default-3'] });
    expect(checkbox('default-1').checked).toBe(false);
    expect(checkbox('default-2').checked).toBe(true);
    expect(checkbox('default-3').checked).toBe(false);
  });

  it('keeps at least one voice checked', async () => {
    const { area } = await setup({ disabledVoices: ['default-1', 'default-2'] });
    await toggle(checkbox('default-3'), false);
    expect(checkbox('default-3').checked).toBe(true);
    expect(area.data.disabled_voice_ids).toEqual(['default-1', 'default-2']);
    expect(el('voice-message').textContent).toBe('Keep at least one voice selected.');
    expect(el('voice-message').classList.contains('error')).toBe(true);
  });

  it('plays a voice preview and stops it when pressed again', async () => {
    const { audios } = await setup();
    await click(playButton('default-2'));
    expect(audios).toHaveLength(1);
    expect(audios[0].src).toBe('ext://voices/voice-2.mp3');
    expect(audios[0].paused).toBe(false);
    expect(playButton('default-2').getAttribute('aria-pressed')).toBe('true');
    expect(playButton('default-2').getAttribute('aria-label')).toBe('Stop Voice 2');
    await click(playButton('default-2'));
    expect(audios[0].paused).toBe(true);
    expect(audios).toHaveLength(1);
    expect(playButton('default-2').getAttribute('aria-pressed')).toBe('false');
  });

  it('plays only one preview at a time', async () => {
    const { audios } = await setup();
    await click(playButton('default-1'));
    await click(playButton('default-3'));
    expect(audios).toHaveLength(2);
    expect(audios[0].paused).toBe(true);
    expect(audios[1].paused).toBe(false);
    expect(playButton('default-1').classList.contains('playing')).toBe(false);
    expect(playButton('default-3').classList.contains('playing')).toBe(true);
  });

  it('resets the button when the preview ends and frees custom recordings', async () => {
    const { audios, revoked } = await setup({ customVoices: ['mine.mp3'] });
    await click(playButton('custom-pre-0'));
    expect(audios[0].src).toBe('blob:custom-pre-0');
    audios[0].emit('ended');
    expect(playButton('custom-pre-0').classList.contains('playing')).toBe(false);
    expect(revoked).toEqual(['custom-pre-0']);
  });

  it('previews voices even when they are unchecked or reminders are off', async () => {
    const { audios } = await setup({ enabled: false, disabledVoices: ['default-1'] });
    await click(playButton('default-1'));
    expect(audios[0]?.paused).toBe(false);
  });

  it('reports a preview that cannot be played', async () => {
    await setup({ failPlay: true });
    await click(playButton('default-1'));
    expect(playButton('default-1').classList.contains('playing')).toBe(false);
    expect(el('voice-message').textContent).toBe('“Voice 1” could not be played.');
    expect(el('voice-message').classList.contains('error')).toBe(true);
  });
});

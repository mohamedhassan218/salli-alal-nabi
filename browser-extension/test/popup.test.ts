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
// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initPopup, type PopupDeps } from '../src/popup/popup';
import { ALARM_NAME } from '../src/scheduler';
import { SettingsStore } from '../src/storage/settings';
import { FakeAlarms, FakeStorageArea } from './fakes/chrome';

const html = readFileSync(join(__dirname, '../static/popup.html'), 'utf8');
const mp3Bytes = readFileSync(join(__dirname, '../../mobile-app/assets/voices/voice-1.mp3'));

const flush = () => new Promise((r) => setTimeout(r, 0));
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

async function setup(storedInterval?: number) {
  document.documentElement.innerHTML = new DOMParser().parseFromString(html, 'text/html').documentElement.innerHTML;
  const area = new FakeStorageArea();
  if (storedInterval !== undefined) area.data.reminder_interval = storedInterval;
  const alarms = new FakeAlarms();
  const added: string[] = [];
  const deps: PopupDeps = {
    settings: new SettingsStore(area),
    alarms,
    voices: {
      add: async (name) => {
        added.push(name);
        return `custom-${added.length}`;
      },
      count: async () => added.length,
    },
  };
  await initPopup(document, deps);
  return { area, alarms, added };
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
    expect(document.querySelector('h1')?.textContent).toBe('Salli Alal Nabi');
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
        voices: { add: async () => 'x', count: async () => 0 },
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

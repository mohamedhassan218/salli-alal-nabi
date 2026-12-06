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
import { isPlayMessage } from '../src/messages';
import { ReminderPlayer, type AudioLike } from '../src/offscreen/player';

class FakeAudio implements AudioLike {
  src = '';
  listeners: Record<string, (() => void)[]> = {};
  constructor(private failPlay = false) { }
  async play() {
    if (this.failPlay) throw new Error('NotAllowedError');
  }
  addEventListener(type: 'ended' | 'error', l: () => void) {
    (this.listeners[type] ??= []).push(l);
  }
  emit(type: 'ended' | 'error') {
    this.listeners[type]?.forEach((l) => l());
  }
}

describe('reminder audio player', () => {
  it('plays a recording and frees itself when it ends', async () => {
    const audios: FakeAudio[] = [];
    const player = new ReminderPlayer(() => (audios[audios.length] = new FakeAudio()));
    const finished = vi.fn();
    expect(await player.play('voices/voice-1.mp3', finished)).toBe(true);
    expect(audios[0].src).toBe('voices/voice-1.mp3');
    expect(player.isPlaying).toBe(true);
    audios[0].emit('ended');
    expect(player.isPlaying).toBe(false);
    expect(finished).toHaveBeenCalledOnce();
  });

  it('skips a reminder that arrives while one is playing (no overlap, no interruption)', async () => {
    const audios: FakeAudio[] = [];
    const player = new ReminderPlayer(() => (audios[audios.length] = new FakeAudio()));
    await player.play('first');
    expect(await player.play('second')).toBe(false);
    expect(audios).toHaveLength(1);
    expect(audios[0].src).toBe('first');
    audios[0].emit('ended');
    expect(await player.play('third')).toBe(true);
  });

  it('recovers after a playback error', async () => {
    const audio = new FakeAudio();
    const player = new ReminderPlayer(() => audio);
    await player.play('broken');
    audio.emit('error');
    expect(player.isPlaying).toBe(false);
  });

  it('recovers when the browser refuses to start playback', async () => {
    const player = new ReminderPlayer(() => new FakeAudio(true));
    await expect(player.play('x')).rejects.toThrow('NotAllowedError');
    expect(player.isPlaying).toBe(false);
  });

  it('recognises only well-formed play messages', () => {
    expect(isPlayMessage({ target: 'offscreen', type: 'play', voice: { kind: 'custom', id: 'c' } })).toBe(true);
    for (const bad of [null, {}, { target: 'popup', type: 'play', voice: { id: 'x' } }, { target: 'offscreen', type: 'play' }]) {
      expect(isPlayMessage(bad)).toBe(false);
    }
  });
});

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

/** Minimal audio element surface, so the player can be tested without a browser. */
export interface AudioLike {
  src: string;
  play(): Promise<void>;
  addEventListener(type: 'ended' | 'error', listener: () => void, options?: { once?: boolean }): void;
}

/**
 * Plays one recording at a time. A request that arrives while a recording is playing is
 * skipped (DESIGN_DOCUMENT §4.4) instead of interrupting or stacking audio.
 */
export class ReminderPlayer {
  private playing = false;

  constructor(private readonly createAudio: () => AudioLike) { }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** Resolves `false` when skipped because something is already playing. */
  async play(src: string, onFinished?: () => void): Promise<boolean> {
    if (this.playing) return false;
    this.playing = true;
    const audio = this.createAudio();
    const finish = () => {
      if (!this.playing) return;
      this.playing = false;
      onFinished?.();
    };
    audio.addEventListener('ended', finish, { once: true });
    audio.addEventListener('error', finish, { once: true });
    audio.src = src;
    try {
      await audio.play();
    } catch (error) {
      finish();
      throw error;
    }
    return true;
  }
}

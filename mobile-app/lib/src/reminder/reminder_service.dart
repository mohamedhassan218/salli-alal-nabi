import 'dart:math';

import '../audio/voice_player.dart';
import '../core/random_voice_selector.dart';
import '../core/voice.dart';
import '../data/voice_repository.dart';
import 'playback_lock.dart';

enum ReminderResult { played, skipped, error }

class ReminderOutcome {
  const ReminderOutcome(this.result, [this.voice]);
  final ReminderResult result;
  final Voice? voice;
}

/// DESIGN_DOCUMENT §4.4: collect voices, pick one uniformly at random, play it, never overlap.
class ReminderService {
  ReminderService({
    required this.voices,
    required this.player,
    required this.lock,
    Random? random,
  }) : _random = random ?? Random();

  final VoiceRepository voices;
  final VoicePlayer player;
  final PlaybackLock lock;
  final Random _random;
  bool _busy = false;

  Future<ReminderOutcome> trigger() async {
    if (_busy) return const ReminderOutcome(ReminderResult.skipped);
    _busy = true;
    try {
      if (!await lock.tryAcquire()) return const ReminderOutcome(ReminderResult.skipped);
      Voice? voice;
      try {
        voice = pickRandom(await voices.collection(), _random)!;
        await player.playToCompletion(voice);
        return ReminderOutcome(ReminderResult.played, voice);
      } catch (_) {
        return ReminderOutcome(ReminderResult.error, voice);
      } finally {
        await lock.release();
      }
    } finally {
      _busy = false;
    }
  }
}

import '../data/key_value_store.dart';

/// Cross-isolate guard against overlapping playback. The lock expires on its own, so a
/// crash mid-playback can never block reminders permanently.
class PlaybackLock {
  PlaybackLock(this._store, {DateTime Function()? clock, this.maxHold = const Duration(minutes: 10)})
      : _clock = clock ?? DateTime.now;

  static const key = 'playback_lock_until';
  final KeyValueStore _store;
  final DateTime Function() _clock;
  final Duration maxHold;

  Future<bool> tryAcquire() async {
    await _store.reload();
    final now = _clock().millisecondsSinceEpoch;
    final until = await _store.getInt(key);
    if (until != null && until > now) return false;
    await _store.setInt(key, now + maxHold.inMilliseconds);
    return true;
  }

  Future<void> release() => _store.remove(key);
}

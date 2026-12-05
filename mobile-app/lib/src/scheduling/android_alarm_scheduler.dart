import '../core/interval.dart';
import '../data/key_value_store.dart';
import 'reminder_scheduler.dart';

/// Wraps the alarm plugin so the scheduling rules can be tested offline.
abstract interface class AlarmBackend {
  Future<bool> periodic(Duration every, int id, {required DateTime startAt, required bool exact});
  Future<bool> cancel(int id);
}

/// One periodic AlarmManager alarm with a fixed id. Re-registering the same id replaces
/// the previous alarm, so duplicate jobs cannot accumulate.
class AndroidAlarmScheduler implements ReminderScheduler {
  AndroidAlarmScheduler(this._backend, this._store, {DateTime Function()? clock})
      : _clock = clock ?? DateTime.now;

  static const alarmId = 7001;
  static const intervalKey = 'scheduled_interval';
  static const anchorKey = 'schedule_anchor_ms';

  final AlarmBackend _backend;
  final KeyValueStore _store;
  final DateTime Function() _clock;

  @override
  String? get platformNote => null;

  @override
  Future<void> reset(int minutes) async {
    _check(minutes);
    await _backend.cancel(alarmId);
    final now = _clock();
    await _register(minutes, now.add(Duration(minutes: minutes)));
    await _store.setInt(anchorKey, now.millisecondsSinceEpoch);
  }

  /// Re-registers the alarm on the original cadence (no drift), which also repairs it if the
  /// system dropped it (e.g. after a force-stop).
  @override
  Future<void> ensure(int minutes) async {
    _check(minutes);
    final scheduled = await _store.getInt(intervalKey);
    final anchor = await _store.getInt(anchorKey);
    if (scheduled != minutes || anchor == null) return reset(minutes);
    await _register(minutes, nextFireAfter(anchor, minutes, _clock()));
  }

  @override
  Future<bool> isActive() async => (await _store.getInt(intervalKey)) != null;

  Future<void> _register(int minutes, DateTime startAt) async {
    final every = Duration(minutes: minutes);
    var ok = false;
    try {
      ok = await _backend.periodic(every, alarmId, startAt: startAt, exact: true);
    } catch (_) {
      ok = false; // exact alarms may be denied (Android 14+): fall back to inexact.
    }
    if (!ok) ok = await _backend.periodic(every, alarmId, startAt: startAt, exact: false);
    if (ok) {
      await _store.setInt(intervalKey, minutes);
    } else {
      await _store.remove(intervalKey);
    }
  }

  static void _check(int minutes) {
    if (!isValidInterval(minutes)) {
      throw RangeError.range(minutes, minInterval, maxInterval, 'minutes');
    }
  }
}

/// First tick strictly after [now] on the grid anchor + k × interval.
DateTime nextFireAfter(int anchorMs, int minutes, DateTime now) {
  final period = minutes * 60000;
  final elapsed = now.millisecondsSinceEpoch - anchorMs;
  final ticks = elapsed < 0 ? 1 : elapsed ~/ period + 1;
  return DateTime.fromMillisecondsSinceEpoch(anchorMs + ticks * period);
}

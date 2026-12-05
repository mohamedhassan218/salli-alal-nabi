import 'dart:async';

import '../core/interval.dart';
import '../data/key_value_store.dart';
import 'reminder_scheduler.dart';

/// Wraps local notifications so the scheduling rules can be tested offline.
abstract interface class NotificationBackend {
  Future<void> schedulePeriodic(Duration every);
  Future<void> cancel();
}

/// iOS cannot run arbitrary periodic background audio, so this is best-effort:
/// * while the app is open, a timer plays a random recording every interval;
/// * while it is closed, a repeating local notification reminds with the system sound.
class IosReminderScheduler implements ReminderScheduler {
  IosReminderScheduler({
    required NotificationBackend notifications,
    required KeyValueStore store,
    required Future<void> Function() onForegroundTick,
  })  : _notifications = notifications,
        _store = store,
        _onTick = onForegroundTick;

  static const intervalKey = 'scheduled_interval';

  final NotificationBackend _notifications;
  final KeyValueStore _store;
  final Future<void> Function() _onTick;
  Timer? _timer;
  int? _timerMinutes;

  @override
  String? get platformNote =>
      'iOS may delay reminders. While the app is closed, a notification reminds you instead of a voice.';

  @override
  Future<void> reset(int minutes) async {
    if (!isValidInterval(minutes)) {
      throw RangeError.range(minutes, minInterval, maxInterval, 'minutes');
    }
    _startTimer(minutes);
    await _notifications.cancel();
    await _notifications.schedulePeriodic(Duration(minutes: minutes));
    await _store.setInt(intervalKey, minutes);
  }

  @override
  Future<void> ensure(int minutes) async {
    final scheduled = await _store.getInt(intervalKey);
    if (scheduled != minutes) return reset(minutes);
    if (_timerMinutes != minutes) _startTimer(minutes);
  }

  @override
  Future<bool> isActive() async => (await _store.getInt(intervalKey)) != null;

  void _startTimer(int minutes) {
    _timer?.cancel();
    _timerMinutes = minutes;
    _timer = Timer.periodic(Duration(minutes: minutes), (_) => _onTick());
  }

  void dispose() {
    _timer?.cancel();
    _timer = null;
    _timerMinutes = null;
  }
}

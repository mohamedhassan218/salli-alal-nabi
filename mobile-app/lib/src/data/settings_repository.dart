import '../core/interval.dart';
import 'key_value_store.dart';

class SettingsRepository {
  SettingsRepository(this._store);

  static const intervalKey = 'reminder_interval';
  final KeyValueStore _store;

  /// First launch: persists the 30-minute default when nothing valid is stored.
  Future<int> initialize() async {
    final stored = await _store.getInt(intervalKey);
    if (isValidInterval(stored)) return stored!;
    await _store.setInt(intervalKey, defaultInterval);
    return defaultInterval;
  }

  Future<int> getInterval() async {
    final stored = await _store.getInt(intervalKey);
    return isValidInterval(stored) ? stored! : defaultInterval;
  }

  Future<void> setInterval(int minutes) async {
    if (!isValidInterval(minutes)) {
      throw RangeError.range(minutes, minInterval, maxInterval, 'minutes');
    }
    await _store.setInt(intervalKey, minutes);
  }
}

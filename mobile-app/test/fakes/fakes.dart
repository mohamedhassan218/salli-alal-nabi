import 'package:salli_alal_nabi/src/audio/voice_player.dart';
import 'package:salli_alal_nabi/src/core/voice.dart';
import 'package:salli_alal_nabi/src/data/key_value_store.dart';
import 'package:salli_alal_nabi/src/scheduling/android_alarm_scheduler.dart';
import 'package:salli_alal_nabi/src/scheduling/ios_reminder_scheduler.dart';
import 'package:salli_alal_nabi/src/scheduling/reminder_scheduler.dart';
import 'package:salli_alal_nabi/src/ui/home_controller.dart';

class InMemoryKeyValueStore implements KeyValueStore {
  final Map<String, int> data = {};
  int reloads = 0;

  @override
  Future<int?> getInt(String key) async => data[key];
  @override
  Future<void> setInt(String key, int value) async => data[key] = value;
  @override
  Future<void> remove(String key) async => data.remove(key);
  @override
  Future<void> reload() async => reloads++;
}

class AlarmCall {
  AlarmCall(this.every, this.id, this.startAt, this.exact);
  final Duration every;
  final int id;
  final DateTime startAt;
  final bool exact;
}

/// Mirrors AlarmManager: one alarm per id; registering an id replaces it.
class FakeAlarmBackend implements AlarmBackend {
  final Map<int, AlarmCall> alarms = {};
  final List<AlarmCall> calls = [];
  bool denyExact = false;
  bool throwOnExact = false;

  @override
  Future<bool> periodic(Duration every, int id, {required DateTime startAt, required bool exact}) async {
    if (exact && throwOnExact) throw Exception('SecurityException: exact alarms not allowed');
    if (exact && denyExact) return false;
    final call = AlarmCall(every, id, startAt, exact);
    calls.add(call);
    alarms[id] = call;
    return true;
  }

  @override
  Future<bool> cancel(int id) async => alarms.remove(id) != null;
}

class FakeNotificationBackend implements NotificationBackend {
  Duration? scheduled;
  int scheduleCalls = 0;
  int cancelCalls = 0;

  @override
  Future<void> schedulePeriodic(Duration every) async {
    scheduled = every;
    scheduleCalls++;
  }

  @override
  Future<void> cancel() async {
    scheduled = null;
    cancelCalls++;
  }
}

class FakeVoicePlayer implements VoicePlayer {
  final List<Voice> played = [];
  Future<void> Function()? onPlay;

  @override
  Future<void> playToCompletion(Voice voice) async {
    played.add(voice);
    await onPlay?.call();
  }
}

class FakeScheduler implements ReminderScheduler {
  int? interval;
  int resets = 0;
  int ensures = 0;

  @override
  String? platformNote;

  @override
  Future<void> reset(int minutes) async {
    interval = minutes;
    resets++;
  }

  @override
  Future<void> ensure(int minutes) async {
    ensures++;
    if (interval != minutes) {
      interval = minutes;
    }
  }

  @override
  Future<bool> isActive() async => interval != null;
}

class FakePicker implements Mp3Picker {
  String? next;
  int calls = 0;
  @override
  Future<String?> pick() async {
    calls++;
    return next;
  }
}

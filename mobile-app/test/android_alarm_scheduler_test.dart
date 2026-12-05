import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/scheduling/android_alarm_scheduler.dart';

import 'fakes/fakes.dart';

void main() {
  late FakeAlarmBackend backend;
  late InMemoryKeyValueStore store;
  var now = DateTime(2026, 1, 1, 8);

  AndroidAlarmScheduler scheduler() => AndroidAlarmScheduler(backend, store, clock: () => now);

  setUp(() {
    backend = FakeAlarmBackend();
    store = InMemoryKeyValueStore();
    now = DateTime(2026, 1, 1, 8);
  });

  test('schedules one exact, periodic alarm; first reminder after one interval', () async {
    await scheduler().reset(15);
    expect(backend.alarms.keys, [AndroidAlarmScheduler.alarmId]);
    final alarm = backend.alarms.values.single;
    expect(alarm.every, const Duration(minutes: 15));
    expect(alarm.startAt, now.add(const Duration(minutes: 15)));
    expect(alarm.exact, isTrue);
    expect(await scheduler().isActive(), isTrue);
  });

  test('changing the interval replaces the schedule (never duplicates)', () async {
    final s = scheduler();
    await s.reset(30);
    await s.reset(5);
    await s.reset(60);
    expect(backend.alarms, hasLength(1));
    expect(backend.alarms.values.single.every, const Duration(minutes: 60));
  });

  test('restart restores the alarm on the original cadence without drift', () async {
    await scheduler().reset(30); // anchored at 08:00 → 08:30, 09:00, ...
    now = DateTime(2026, 1, 1, 8, 47);
    await scheduler().ensure(30);
    expect(backend.alarms, hasLength(1));
    expect(backend.alarms.values.single.startAt, DateTime(2026, 1, 1, 9));
  });

  test('restart with a different stored interval starts a fresh schedule', () async {
    await scheduler().reset(30);
    now = now.add(const Duration(minutes: 7));
    await scheduler().ensure(10);
    expect(backend.alarms.values.single.every, const Duration(minutes: 10));
    expect(backend.alarms.values.single.startAt, now.add(const Duration(minutes: 10)));
  });

  test('falls back to inexact alarms when exact alarms are not permitted', () async {
    backend.throwOnExact = true;
    await scheduler().reset(20);
    expect(backend.alarms.values.single.exact, isFalse);
    backend
      ..throwOnExact = false
      ..denyExact = true;
    await scheduler().reset(25);
    expect(backend.alarms.values.single.exact, isFalse);
    expect(await scheduler().isActive(), isTrue);
  });

  test('rejects invalid intervals', () async {
    await expectLater(scheduler().reset(0), throwsRangeError);
    expect(backend.alarms, isEmpty);
  });

  test('nextFireAfter computes the next tick on the grid', () {
    final anchor = DateTime(2026, 1, 1, 8).millisecondsSinceEpoch;
    expect(nextFireAfter(anchor, 30, DateTime(2026, 1, 1, 8)), DateTime(2026, 1, 1, 8, 30));
    expect(nextFireAfter(anchor, 30, DateTime(2026, 1, 1, 8, 30)), DateTime(2026, 1, 1, 9));
    expect(nextFireAfter(anchor, 30, DateTime(2026, 1, 1, 7)), DateTime(2026, 1, 1, 8, 30));
  });
}

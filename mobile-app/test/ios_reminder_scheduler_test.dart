import 'package:fake_async/fake_async.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/scheduling/ios_reminder_scheduler.dart';

import 'fakes/fakes.dart';

void main() {
  test('plays in the foreground every interval and schedules a background notification', () {
    fakeAsync((async) {
      final notifications = FakeNotificationBackend();
      var ticks = 0;
      final scheduler = IosReminderScheduler(
        notifications: notifications,
        store: InMemoryKeyValueStore(),
        onForegroundTick: () async => ticks++,
      );
      scheduler.reset(10);
      async.flushMicrotasks();
      expect(notifications.scheduled, const Duration(minutes: 10));
      async.elapse(const Duration(minutes: 35));
      expect(ticks, 3);

      scheduler.reset(30); // the old timer is replaced, not stacked
      async.flushMicrotasks();
      async.elapse(const Duration(minutes: 60));
      expect(ticks, 5);
      expect(notifications.scheduled, const Duration(minutes: 30));
      scheduler.dispose();
    });
  });

  test('restart restores the timer without rescheduling an unchanged notification', () {
    fakeAsync((async) {
      final store = InMemoryKeyValueStore();
      final notifications = FakeNotificationBackend();
      var ticks = 0;
      IosReminderScheduler make() => IosReminderScheduler(
            notifications: notifications,
            store: store,
            onForegroundTick: () async => ticks++,
          );
      make()
        ..reset(15)
        ..dispose();
      async.flushMicrotasks();
      final restarted = make()..ensure(15);
      async.flushMicrotasks();
      expect(notifications.scheduleCalls, 1);
      async.elapse(const Duration(minutes: 15));
      expect(ticks, 1);
      restarted.ensure(15); // calling again must not add a second timer
      async.flushMicrotasks();
      async.elapse(const Duration(minutes: 15));
      expect(ticks, 2);
      restarted.dispose();
    });
  });

  test('is honest about iOS limits', () {
    final scheduler = IosReminderScheduler(
      notifications: FakeNotificationBackend(),
      store: InMemoryKeyValueStore(),
      onForegroundTick: () async {},
    );
    expect(scheduler.platformNote, contains('iOS may delay reminders'));
  });
}

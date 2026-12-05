import 'package:android_alarm_manager_plus/android_alarm_manager_plus.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import '../background/alarm_callback.dart';
import 'android_alarm_scheduler.dart';
import 'ios_reminder_scheduler.dart';

class AndroidAlarmManagerBackend implements AlarmBackend {
  @override
  Future<bool> periodic(Duration every, int id, {required DateTime startAt, required bool exact}) {
    return AndroidAlarmManager.periodic(
      every,
      id,
      reminderAlarmCallback,
      startAt: startAt,
      exact: exact,
      wakeup: true,
      allowWhileIdle: true,
      rescheduleOnReboot: true,
    );
  }

  @override
  Future<bool> cancel(int id) => AndroidAlarmManager.cancel(id);
}

class LocalNotificationBackend implements NotificationBackend {
  static const _id = 7001;
  final _plugin = FlutterLocalNotificationsPlugin();
  bool _initialized = false;

  Future<void> _init() async {
    if (_initialized) return;
    await _plugin.initialize(const InitializationSettings(
      iOS: DarwinInitializationSettings(
        requestAlertPermission: true,
        requestSoundPermission: true,
        requestBadgePermission: false,
      ),
    ));
    _initialized = true;
  }

  @override
  Future<void> schedulePeriodic(Duration every) async {
    await _init();
    await _plugin.periodicallyShowWithDuration(
      _id,
      'Salli Alal Nabi',
      'اللهم صلِّ وسلم على نبينا محمد ﷺ',
      every,
      const NotificationDetails(
        // In the foreground the app plays a voice itself, so stay silent there.
        iOS: DarwinNotificationDetails(
          presentAlert: false,
          presentBanner: false,
          presentList: false,
          presentSound: false,
          presentBadge: false,
        ),
      ),
    );
  }

  @override
  Future<void> cancel() async {
    await _init();
    await _plugin.cancel(_id);
  }
}

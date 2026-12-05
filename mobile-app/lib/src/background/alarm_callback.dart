import 'dart:ui';

import 'package:flutter/widgets.dart';

import '../app_services.dart';

/// Runs in a background isolate each time the Android alarm fires.
@pragma('vm:entry-point')
Future<void> reminderAlarmCallback() async {
  WidgetsFlutterBinding.ensureInitialized();
  DartPluginRegistrant.ensureInitialized();
  final reminders = await AppServices.createReminderService();
  await reminders.trigger();
}

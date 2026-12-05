import 'dart:io';

import 'package:android_alarm_manager_plus/android_alarm_manager_plus.dart';
import 'package:file_picker/file_picker.dart';
import 'package:path_provider/path_provider.dart';

import 'audio/voice_player.dart';
import 'data/key_value_store.dart';
import 'data/settings_repository.dart';
import 'data/voice_repository.dart';
import 'reminder/playback_lock.dart';
import 'reminder/reminder_service.dart';
import 'scheduling/android_alarm_scheduler.dart';
import 'scheduling/ios_reminder_scheduler.dart';
import 'scheduling/plugin_backends.dart';
import 'scheduling/reminder_scheduler.dart';
import 'ui/home_controller.dart';

/// Composition root: wires the platform plugins into the plain, testable classes.
class AppServices {
  static Future<VoiceRepository> _voices() async {
    final support = await getApplicationSupportDirectory();
    return VoiceRepository(Directory('${support.path}${Platform.pathSeparator}voices'));
  }

  static Future<ReminderService> createReminderService({KeyValueStore? store}) async {
    return ReminderService(
      voices: await _voices(),
      player: AudioplayersVoicePlayer(),
      lock: PlaybackLock(store ?? await SharedPreferencesStore.create()),
    );
  }

  static Future<HomeController> createHomeController() async {
    final store = await SharedPreferencesStore.create();
    final voices = await _voices();
    final ReminderScheduler scheduler;
    if (Platform.isAndroid) {
      await AndroidAlarmManager.initialize();
      scheduler = AndroidAlarmScheduler(AndroidAlarmManagerBackend(), store);
    } else {
      final reminders = await createReminderService(store: store);
      scheduler = IosReminderScheduler(
        notifications: LocalNotificationBackend(),
        store: store,
        onForegroundTick: () => reminders.trigger(),
      );
    }
    return HomeController(
      settings: SettingsRepository(store),
      voices: voices,
      scheduler: scheduler,
      picker: FilePickerMp3Picker(),
    );
  }
}

class FilePickerMp3Picker implements Mp3Picker {
  @override
  Future<String?> pick() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['mp3'],
    );
    return result?.files.single.path;
  }
}

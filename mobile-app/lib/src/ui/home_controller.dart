import 'package:flutter/foundation.dart';

import '../core/hadith.dart';
import '../core/interval.dart';
import '../core/voice.dart';
import '../data/settings_repository.dart';
import '../data/voice_repository.dart';
import '../scheduling/reminder_scheduler.dart';

/// Opens the native file picker; returns the chosen file's path, or null if cancelled.
abstract interface class Mp3Picker {
  Future<String?> pick();
}

/// State and actions of the single main screen.
class HomeController extends ChangeNotifier {
  HomeController({
    required this.settings,
    required this.voices,
    required this.scheduler,
    required this.picker,
  });

  final SettingsRepository settings;
  final VoiceRepository voices;
  final ReminderScheduler scheduler;
  final Mp3Picker picker;

  bool loading = true;
  int interval = defaultInterval;
  int recordingCount = defaultVoices.length;
  bool active = false;
  String? intervalError;
  String? voiceMessage;
  bool voiceMessageIsError = false;

  String? get platformNote => scheduler.platformNote;

  /// DESIGN_DOCUMENT §4.1: restore (or create) settings, then start/restore the scheduler.
  Future<void> load() async {
    interval = await settings.initialize();
    try {
      await scheduler.ensure(interval);
    } catch (_) {
      // Leave the status as inactive; the UI still works.
    }
    recordingCount = await voices.count();
    active = await scheduler.isActive();
    loading = false;
    notifyListeners();
  }

  /// DESIGN_DOCUMENT §4.2. Returns true when the hadith toast should be shown.
  Future<bool> commitInterval(int? minutes) async {
    if (minutes == null || !isValidInterval(minutes)) {
      intervalError = 'Enter a whole number between $minInterval and $maxInterval.';
      notifyListeners();
      return false;
    }
    intervalError = null;
    if (minutes == interval) {
      notifyListeners();
      return false;
    }
    final previous = interval;
    interval = minutes;
    notifyListeners();
    await settings.setInterval(minutes);
    try {
      await scheduler.reset(minutes);
    } catch (_) {}
    active = await scheduler.isActive();
    notifyListeners();
    return shouldShowHadith(previous, minutes);
  }

  /// DESIGN_DOCUMENT §4.3.
  Future<void> addMp3() async {
    String? path;
    try {
      path = await picker.pick();
    } catch (_) {
      _voiceMessage('The file picker could not be opened.', error: true);
      return;
    }
    if (path == null) return;
    switch (await voices.importMp3(path)) {
      case ImportSuccess(:final fileName):
        recordingCount = await voices.count();
        _voiceMessage('Added “$fileName”.', error: false);
      case ImportFailure(:final reason):
        _voiceMessage(reason, error: true);
    }
  }

  void _voiceMessage(String message, {required bool error}) {
    voiceMessage = message;
    voiceMessageIsError = error;
    notifyListeners();
  }
}

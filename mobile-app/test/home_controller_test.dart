import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/data/settings_repository.dart';
import 'package:salli_alal_nabi/src/data/voice_repository.dart';
import 'package:salli_alal_nabi/src/ui/home_controller.dart';

import 'fakes/fakes.dart';

void main() {
  late Directory temp;
  late InMemoryKeyValueStore store;
  late FakeScheduler scheduler;
  late FakePicker picker;
  late HomeController controller;

  setUp(() async {
    temp = await Directory.systemTemp.createTemp('salli_home_');
    store = InMemoryKeyValueStore();
    scheduler = FakeScheduler();
    picker = FakePicker();
    controller = HomeController(
      settings: SettingsRepository(store),
      voices: VoiceRepository(Directory('${temp.path}/voices')),
      scheduler: scheduler,
      picker: picker,
    );
  });

  tearDown(() => temp.delete(recursive: true));

  test('first launch: default interval saved, scheduler started, 3 voices', () async {
    await controller.load();
    expect(controller.loading, isFalse);
    expect(controller.interval, 30);
    expect(store.data[SettingsRepository.intervalKey], 30);
    expect(scheduler.interval, 30);
    expect(controller.active, isTrue);
    expect(controller.recordingCount, 3);
  });

  test('restart restores the saved interval and resumes reminders', () async {
    store.data[SettingsRepository.intervalKey] = 45;
    await controller.load();
    expect(controller.interval, 45);
    expect(scheduler.interval, 45);
    expect(scheduler.ensures, 1);
  });

  test('changing the interval saves it and reschedules immediately', () async {
    await controller.load();
    expect(await controller.commitInterval(10), isFalse, reason: 'decrease: no hadith');
    expect(store.data[SettingsRepository.intervalKey], 10);
    expect(scheduler.interval, 10);
    expect(await controller.commitInterval(120), isTrue, reason: 'increase: show hadith');
    expect(scheduler.resets, 2);
    expect(await controller.commitInterval(120), isFalse, reason: 'unchanged: nothing to do');
    expect(scheduler.resets, 2);
  });

  test('invalid intervals are rejected', () async {
    await controller.load();
    for (final bad in [null, 0, 1441]) {
      expect(await controller.commitInterval(bad), isFalse);
      expect(controller.intervalError, isNotNull);
    }
    expect(controller.interval, 30);
    expect(scheduler.resets, 0);
    await controller.commitInterval(20);
    expect(controller.intervalError, isNull);
  });

  test('adding an MP3 updates the count; invalid files show an error', () async {
    await controller.load();
    picker.next = (await File('assets/voices/voice-3.mp3').copy('${temp.path}/x.mp3')).path;
    await controller.addMp3();
    expect(controller.recordingCount, 4);
    expect(controller.voiceMessageIsError, isFalse);

    picker.next = (await File('${temp.path}/bad.mp3').writeAsString('nope')).path;
    await controller.addMp3();
    expect(controller.recordingCount, 4);
    expect(controller.voiceMessageIsError, isTrue);
  });

  test('cancelling the picker changes nothing', () async {
    await controller.load();
    picker.next = null;
    await controller.addMp3();
    expect(controller.voiceMessage, isNull);
    expect(controller.recordingCount, 3);
  });
}

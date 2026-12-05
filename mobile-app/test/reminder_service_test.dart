import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/core/voice.dart';
import 'package:salli_alal_nabi/src/data/voice_repository.dart';
import 'package:salli_alal_nabi/src/reminder/playback_lock.dart';
import 'package:salli_alal_nabi/src/reminder/reminder_service.dart';

import 'fakes/fakes.dart';

void main() {
  late Directory temp;
  late VoiceRepository voices;
  late InMemoryKeyValueStore store;
  late FakeVoicePlayer player;
  var now = DateTime(2026, 1, 1, 12);

  ReminderService service({Random? random}) => ReminderService(
        voices: voices,
        player: player,
        lock: PlaybackLock(store, clock: () => now),
        random: random,
      );

  setUp(() async {
    temp = await Directory.systemTemp.createTemp('salli_reminder_');
    voices = VoiceRepository(Directory('${temp.path}/voices'));
    store = InMemoryKeyValueStore();
    player = FakeVoicePlayer();
    now = DateTime(2026, 1, 1, 12);
  });

  tearDown(() => temp.delete(recursive: true));

  test('plays a random recording from defaults and imported voices', () async {
    await voices.importMp3((await File('assets/voices/voice-2.mp3').copy('${temp.path}/mine.mp3')).path);
    final reminders = service(random: Random(7));
    final seen = <Voice>{};
    for (var i = 0; i < 200; i++) {
      final outcome = await reminders.trigger();
      expect(outcome.result, ReminderResult.played);
      seen.add(outcome.voice!);
    }
    expect(seen, hasLength(4));
    expect(seen.whereType<CustomVoice>(), hasLength(1));
  });

  test('skips a reminder while the previous one is still playing (no overlap)', () async {
    final release = Completer<void>();
    player.onPlay = () => release.future;
    final reminders = service();
    final first = reminders.trigger();
    await pumpEventQueue();
    expect((await reminders.trigger()).result, ReminderResult.skipped);
    // A second isolate (another service, same storage) must also skip.
    expect((await service().trigger()).result, ReminderResult.skipped);
    expect(player.played, hasLength(1));
    release.complete();
    expect((await first).result, ReminderResult.played);
    player.onPlay = null;
    expect((await reminders.trigger()).result, ReminderResult.played);
  });

  test('a stale lock (e.g. after a crash) expires on its own', () async {
    store.data[PlaybackLock.key] = now.add(const Duration(minutes: 5)).millisecondsSinceEpoch;
    expect((await service().trigger()).result, ReminderResult.skipped);
    now = now.add(const Duration(minutes: 6));
    expect((await service().trigger()).result, ReminderResult.played);
  });

  test('playback errors are reported, never thrown, and release the lock', () async {
    player.onPlay = () async => throw Exception('decoder error');
    expect((await service().trigger()).result, ReminderResult.error);
    expect(store.data.containsKey(PlaybackLock.key), isFalse);
  });

  test('re-reads shared storage written by other isolates', () async {
    await service().trigger();
    expect(store.reloads, greaterThan(0));
  });
}

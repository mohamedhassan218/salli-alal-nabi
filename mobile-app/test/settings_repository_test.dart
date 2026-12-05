import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/data/settings_repository.dart';

import 'fakes/fakes.dart';

void main() {
  test('first launch persists the 30-minute default', () async {
    final store = InMemoryKeyValueStore();
    expect(await SettingsRepository(store).initialize(), 30);
    expect(store.data[SettingsRepository.intervalKey], 30);
  });

  test('saved interval survives a restart', () async {
    final store = InMemoryKeyValueStore();
    await SettingsRepository(store).setInterval(15);
    final restarted = SettingsRepository(store);
    expect(await restarted.initialize(), 15);
    expect(await restarted.getInterval(), 15);
  });

  test('corrupted values are repaired', () async {
    final store = InMemoryKeyValueStore()..data[SettingsRepository.intervalKey] = 99999;
    expect(await SettingsRepository(store).getInterval(), 30);
    expect(await SettingsRepository(store).initialize(), 30);
    expect(store.data[SettingsRepository.intervalKey], 30);
  });

  test('invalid intervals are rejected and nothing changes', () async {
    final store = InMemoryKeyValueStore();
    final repo = SettingsRepository(store);
    await repo.setInterval(10);
    for (final bad in [0, 1441, -3]) {
      await expectLater(repo.setInterval(bad), throwsRangeError);
    }
    expect(await repo.getInterval(), 10);
  });
}

import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/core/voice.dart';
import 'package:salli_alal_nabi/src/data/voice_repository.dart';

void main() {
  late Directory temp;
  late Directory voicesDir;
  late File validMp3;

  setUp(() async {
    temp = await Directory.systemTemp.createTemp('salli_test_');
    voicesDir = Directory('${temp.path}/voices');
    validMp3 = await File('assets/voices/voice-1.mp3').copy('${temp.path}/my voice.mp3');
  });

  tearDown(() => temp.delete(recursive: true));

  test('starts with the three bundled voices', () async {
    final repo = VoiceRepository(voicesDir);
    expect(await repo.collection(), defaultVoices);
    expect(await repo.count(), 3);
  });

  test('imports a valid MP3 as a local copy and includes it in the collection', () async {
    final repo = VoiceRepository(voicesDir);
    final original = await validMp3.readAsBytes();
    final result = await repo.importMp3(validMp3.path);
    expect(result, isA<ImportSuccess>());
    expect((result as ImportSuccess).fileName, 'my voice.mp3');

    final custom = await repo.customVoices();
    expect(custom, hasLength(1));
    expect(custom.single.filePath, startsWith(voicesDir.path));
    expect(await File(custom.single.filePath).readAsBytes(), original);
    expect(await validMp3.readAsBytes(), original, reason: 'original must be untouched');
    expect(await validMp3.exists(), isTrue);
    expect(await repo.count(), 4);
  });

  test('imported recordings survive a restart', () async {
    await VoiceRepository(voicesDir).importMp3(validMp3.path);
    await VoiceRepository(voicesDir).importMp3(validMp3.path);
    expect(await VoiceRepository(voicesDir).count(), 5);
  });

  test('rejects unsupported and invalid files gracefully', () async {
    final repo = VoiceRepository(voicesDir);
    final wav = await File('${temp.path}/a.wav').writeAsBytes([1, 2, 3]);
    final fake = await File('${temp.path}/fake.mp3').writeAsString('definitely not audio');
    final empty = await File('${temp.path}/empty.mp3').writeAsBytes([]);

    expect(await repo.importMp3(wav.path), isA<ImportFailure>());
    expect(((await repo.importMp3(fake.path)) as ImportFailure).reason, 'The file is not a valid MP3 recording.');
    expect(await repo.importMp3(empty.path), isA<ImportFailure>());
    expect(await repo.importMp3('${temp.path}/missing.mp3'), isA<ImportFailure>());
    expect(await repo.count(), 3);
  });
}

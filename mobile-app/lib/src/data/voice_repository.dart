import 'dart:io';
import 'dart:math';

import '../core/mp3_validator.dart';
import '../core/voice.dart';

sealed class ImportResult {
  const ImportResult();
}

class ImportSuccess extends ImportResult {
  const ImportSuccess(this.fileName);
  final String fileName;
}

class ImportFailure extends ImportResult {
  const ImportFailure(this.reason);
  final String reason;
}

/// Imported recordings live as copies in the app's private `voices/` directory.
class VoiceRepository {
  VoiceRepository(this.directory, {Random? random, DateTime Function()? clock})
      : _random = random ?? Random(),
        _clock = clock ?? DateTime.now;

  final Directory directory;
  final Random _random;
  final DateTime Function() _clock;

  Future<List<CustomVoice>> customVoices() async {
    if (!await directory.exists()) return const [];
    final files = await directory
        .list()
        .where((e) => e is File && e.path.toLowerCase().endsWith('.mp3'))
        .map((e) => e.path)
        .toList();
    files.sort();
    return files.map(CustomVoice.new).toList();
  }

  /// Bundled voices plus every imported one. Falls back to bundled voices on storage errors.
  Future<List<Voice>> collection() async {
    try {
      return [...defaultVoices, ...await customVoices()];
    } on FileSystemException {
      return [...defaultVoices];
    }
  }

  Future<int> count() async => (await collection()).length;

  /// Validates and copies [sourcePath]; the original file is never modified.
  Future<ImportResult> importMp3(String sourcePath) async {
    final source = File(sourcePath);
    final fileName = sourcePath.split(RegExp(r'[\\/]')).last;
    try {
      if (!await source.exists()) {
        return const ImportFailure('The selected file could not be read.');
      }
      final size = await source.length();
      final header = await source
          .openRead(0, 10)
          .fold<List<int>>(<int>[], (acc, chunk) => acc..addAll(chunk));
      final check = validateMp3(fileName: fileName, header: header, sizeInBytes: size);
      if (check is Mp3Invalid) return ImportFailure(check.reason);

      await directory.create(recursive: true);
      final stamp = _clock().millisecondsSinceEpoch;
      final suffix = _random.nextInt(1 << 32).toRadixString(36);
      await source.copy('${directory.path}${Platform.pathSeparator}custom_${stamp}_$suffix.mp3');
      return ImportSuccess(fileName);
    } on FileSystemException {
      return const ImportFailure('The recording could not be added. Please try another file.');
    }
  }
}

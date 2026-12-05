import 'package:audioplayers/audioplayers.dart';

import '../core/voice.dart';

abstract interface class VoicePlayer {
  /// Plays [voice] and completes when playback finishes (or fails / times out).
  Future<void> playToCompletion(Voice voice);
}

class AudioplayersVoicePlayer implements VoicePlayer {
  AudioplayersVoicePlayer({this.timeout = const Duration(minutes: 10)});

  final Duration timeout;

  @override
  Future<void> playToCompletion(Voice voice) async {
    final player = AudioPlayer();
    try {
      await player.setReleaseMode(ReleaseMode.stop);
      final finished = player.onPlayerComplete.first;
      final source = switch (voice) {
        DefaultVoice(:final assetPath) => AssetSource(assetPath),
        CustomVoice(:final filePath) => DeviceFileSource(filePath),
      };
      await player.play(source);
      await finished.timeout(timeout, onTimeout: () {});
    } finally {
      await player.dispose();
    }
  }
}

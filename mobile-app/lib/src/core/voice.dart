/// A recording is either bundled with the app or imported by the user.
sealed class Voice {
  const Voice();
  String get id;
}

class DefaultVoice extends Voice {
  const DefaultVoice(this.assetPath);

  /// Path relative to `assets/`, as used by audioplayers' AssetSource.
  final String assetPath;

  @override
  String get id => assetPath;

  @override
  bool operator ==(Object other) => other is DefaultVoice && other.assetPath == assetPath;

  @override
  int get hashCode => assetPath.hashCode;
}

class CustomVoice extends Voice {
  const CustomVoice(this.filePath);
  final String filePath;

  @override
  String get id => filePath;

  @override
  bool operator ==(Object other) => other is CustomVoice && other.filePath == filePath;

  @override
  int get hashCode => filePath.hashCode;
}

const List<DefaultVoice> defaultVoices = [
  DefaultVoice('voices/voice-1.mp3'),
  DefaultVoice('voices/voice-2.mp3'),
  DefaultVoice('voices/voice-3.mp3'),
];

String formatRecordingCount(int count) =>
    '$count recording${count == 1 ? '' : 's'} available';

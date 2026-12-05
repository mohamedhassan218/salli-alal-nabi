import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/core/random_voice_selector.dart';
import 'package:salli_alal_nabi/src/core/voice.dart';

void main() {
  test('empty list yields null', () {
    expect(pickRandom<int>([]), isNull);
  });

  test('every recording (default + custom) has equal probability', () {
    final collection = <Voice>[...defaultVoices, const CustomVoice('/a.mp3'), const CustomVoice('/b.mp3')];
    final random = Random(42);
    final counts = <Voice, int>{};
    const draws = 50000;
    for (var i = 0; i < draws; i++) {
      final v = pickRandom(collection, random)!;
      counts[v] = (counts[v] ?? 0) + 1;
    }
    expect(counts.length, 5);
    const expected = draws / 5;
    final chiSquare = counts.values.fold<double>(0, (s, c) => s + (c - expected) * (c - expected) / expected);
    expect(chiSquare, lessThan(18.47)); // p = 0.001, 4 degrees of freedom
  });

  test('three default voices; count label', () {
    expect(defaultVoices.map((v) => v.assetPath),
        ['voices/voice-1.mp3', 'voices/voice-2.mp3', 'voices/voice-3.mp3']);
    expect(formatRecordingCount(1), '1 recording available');
    expect(formatRecordingCount(3), '3 recordings available');
  });
}

import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/core/mp3_validator.dart';

void main() {
  const id3 = [0x49, 0x44, 0x33, 0x04, 0, 0];
  Mp3Check check(String name, List<int> header, [int? size]) =>
      validateMp3(fileName: name, header: header, sizeInBytes: size ?? header.length);

  test('accepts the three bundled recordings', () {
    for (final n in [1, 2, 3]) {
      final bytes = File('assets/voices/voice-$n.mp3').readAsBytesSync();
      expect(check('voice-$n.mp3', bytes.sublist(0, 10), bytes.length), isA<Mp3Valid>());
    }
  });

  test('accepts ID3 tags and MPEG Layer III frames, any extension case', () {
    expect(check('a.mp3', id3), isA<Mp3Valid>());
    expect(check('B.MP3', [0xFF, 0xFB, 0x90, 0x64]), isA<Mp3Valid>());
  });

  test('rejects non-mp3 names, renamed files, empty and oversized files', () {
    expect((check('song.wav', id3) as Mp3Invalid).reason, 'Only .mp3 files are supported.');
    expect(check('photo.mp3', [0x89, 0x50, 0x4E, 0x47]), isA<Mp3Invalid>());
    expect(check('empty.mp3', const [], 0), isA<Mp3Invalid>());
    expect(check('huge.mp3', id3, maxMp3Bytes + 1), isA<Mp3Invalid>());
  });

  test('rejects other layers and reserved header values', () {
    expect(hasMp3Signature([0xFF, 0xFD, 0x90, 0x64]), isFalse); // Layer II
    expect(hasMp3Signature([0xFF, 0xEB, 0x90, 0x64]), isFalse); // reserved version
    expect(hasMp3Signature([0xFF, 0xFB, 0xF0, 0x64]), isFalse); // bad bitrate
    expect(hasMp3Signature([0xFF, 0xFB, 0x9C, 0x64]), isFalse); // reserved sample rate
    expect(hasMp3Signature([0xFF]), isFalse);
  });
}

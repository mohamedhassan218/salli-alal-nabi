import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// Guards the "offline-first / privacy" principles (DESIGN_DOCUMENT §1.3, §7).
void main() {
  final dartFiles = Directory('lib')
      .listSync(recursive: true)
      .whereType<File>()
      .where((f) => f.path.endsWith('.dart'))
      .toList();

  test('no networking code in the app', () {
    const allowedUrls = ['https://dorar.net/hadith/sharh/36303']; // shown as text only
    final forbidden = RegExp(r'HttpClient|Socket\b|WebSocket|package:http/|package:dio/|firebase');
    for (final file in dartFiles) {
      final source = file.readAsStringSync();
      expect(forbidden.hasMatch(source), isFalse, reason: file.path);
      final urls = RegExp(r'https?://[^\s' "'" r'")]+').allMatches(source).map((m) => m.group(0));
      expect(urls.where((u) => !allowedUrls.contains(u)), isEmpty, reason: file.path);
    }
  });

  test('no network, analytics or telemetry dependencies', () {
    final pubspec = File('pubspec.yaml').readAsStringSync();
    for (final pkg in ['http:', 'dio:', 'firebase', 'sentry', 'analytics', 'connectivity']) {
      expect(pubspec.contains(pkg), isFalse, reason: pkg);
    }
  });

  test('release manifest does not request INTERNET', () {
    final manifest = File('android/app/src/main/AndroidManifest.xml').readAsStringSync();
    expect(manifest.contains('android.permission.INTERNET'), isFalse);
  });

  test('the three default voices are bundled', () {
    for (final n in [1, 2, 3]) {
      expect(File('assets/voices/voice-$n.mp3').existsSync(), isTrue);
    }
    expect(File('pubspec.yaml').readAsStringSync(), contains('assets/voices/'));
  });
}

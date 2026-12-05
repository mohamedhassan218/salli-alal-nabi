import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/main.dart';
import 'package:salli_alal_nabi/src/core/hadith.dart';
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

  setUp(() {
    picker = FakePicker();
    temp = Directory.systemTemp.createTempSync('salli_ui_');
    store = InMemoryKeyValueStore();
    scheduler = FakeScheduler();
    controller = HomeController(
      settings: SettingsRepository(store),
      voices: VoiceRepository(Directory('${temp.path}/voices')),
      scheduler: scheduler,
      picker: picker,
    );
  });

  tearDown(() => temp.deleteSync(recursive: true));

  Future<void> pumpApp(WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.75;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(SalliAlalNabiApp(controller: controller));
    await tester.runAsync(controller.load);
    await tester.pumpAndSettle();
  }

  Future<void> submit(WidgetTester tester, String value) async {
    await tester.enterText(find.byKey(const Key('interval-input')), value);
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pumpAndSettle();
  }

  testWidgets('main screen shows identity, interval, voices and status', (tester) async {
    await pumpApp(tester);
    expect(find.text('Salli Alal Nabi'), findsOneWidget);
    expect(find.textContaining('A gentle reminder to send prayers upon the Prophet'), findsOneWidget);
    expect(find.text('REMINDER INTERVAL'), findsOneWidget);
    expect(text(const Key('interval-value')), '30');
    expect(find.text('Minutes'), findsWidgets);
    expect(text(const Key('interval-text')), 'Every 30 minutes');
    expect(find.text('VOICE COLLECTION'), findsOneWidget);
    expect(text(const Key('voice-count')), '3 recordings available');
    expect(find.text('+ Add MP3'), findsOneWidget);
    expect(find.textContaining('stay on this device'), findsOneWidget);
    expect(text(const Key('status-text')), 'Active');
  });

  testWidgets('typing a new interval saves it; increasing shows the hadith toast', (tester) async {
    await pumpApp(tester);
    await submit(tester, '90');

    expect(store.data[SettingsRepository.intervalKey], 90);
    expect(scheduler.interval, 90);
    expect(text(const Key('interval-text')), 'Every 1 hour 30 minutes');
    expect(find.byKey(const Key('hadith-toast')), findsOneWidget);
    expect(find.text(Hadith.text), findsOneWidget);
    expect(find.text(Hadith.grading), findsOneWidget);
    // Non-blocking: the controls above the toast keep working while it is visible.
    await submit(tester, '45');
    expect(store.data[SettingsRepository.intervalKey], 45);
    expect(find.byKey(const Key('hadith-toast')), findsOneWidget);

    await tester.pump(const Duration(seconds: 10)); // toast auto-dismisses
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('hadith-toast')), findsNothing);
  });

  testWidgets('Add MP3 opens the file picker', (tester) async {
    await pumpApp(tester);
    await tester.tap(find.byKey(const Key('add-mp3')));
    await tester.pump();
    expect(picker.calls, 1);
  });

  testWidgets('decreasing the interval does not show the toast', (tester) async {
    await pumpApp(tester);
    await submit(tester, '5');
    expect(store.data[SettingsRepository.intervalKey], 5);
    expect(find.byKey(const Key('hadith-toast')), findsNothing);
  });

  testWidgets('dragging the slider updates the value and saves on release', (tester) async {
    await pumpApp(tester);
    final slider = find.byKey(const Key('interval-slider'));
    await tester.drag(slider, const Offset(-2000, 0)); // all the way to the minimum
    await tester.pumpAndSettle();
    expect(store.data[SettingsRepository.intervalKey], 1);
    expect(text(const Key('interval-text')), 'Every 1 minute');
    expect(find.byKey(const Key('hadith-toast')), findsNothing);
  });

  testWidgets('out-of-range input shows an error and keeps the saved value', (tester) async {
    await pumpApp(tester);
    await submit(tester, '5000');
    expect(find.byKey(const Key('interval-error')), findsOneWidget);
    expect(store.data[SettingsRepository.intervalKey], 30);
  });
}

/// The string of the Text widget with [key].
String text(Key key) => (find.byKey(key).evaluate().single.widget as Text).data!;

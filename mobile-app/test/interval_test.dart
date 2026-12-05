import 'package:flutter_test/flutter_test.dart';
import 'package:salli_alal_nabi/src/core/interval.dart';

void main() {
  test('documented bounds and default', () {
    expect([minInterval, maxInterval, defaultInterval], [1, 1440, 30]);
  });

  test('human-readable format matches the design document', () {
    const cases = {
      1: 'Every 1 minute',
      5: 'Every 5 minutes',
      30: 'Every 30 minutes',
      60: 'Every 1 hour',
      120: 'Every 2 hours',
      1440: 'Every 24 hours',
      90: 'Every 1 hour 30 minutes',
      61: 'Every 1 hour 1 minute',
    };
    cases.forEach((minutes, text) => expect(formatInterval(minutes), text));
  });

  test('validation accepts only 1..1440', () {
    for (final ok in [1, 2, 30, 1439, 1440]) {
      expect(isValidInterval(ok), isTrue);
    }
    for (final bad in [null, 0, -1, 1441, 99999]) {
      expect(isValidInterval(bad), isFalse);
    }
  });

  test('parses input and rejects invalid values', () {
    expect(parseInterval('45'), 45);
    expect(parseInterval(' 1440 '), 1440);
    for (final bad in ['', '0', '1441', '-5', '1.5', '1e2', 'abc', '30min']) {
      expect(parseInterval(bad), isNull, reason: bad);
    }
  });

  test('refuses to format invalid intervals; unit label', () {
    expect(() => formatInterval(0), throwsRangeError);
    expect(unitLabel(1), 'Minute');
    expect(unitLabel(2), 'Minutes');
  });
}

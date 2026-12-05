/// Reminder interval rules (DESIGN_DOCUMENT §2.1). Mirrors browser-extension/src/core/interval.ts.
const int minInterval = 1;
const int maxInterval = 1440;
const int defaultInterval = 30;

bool isValidInterval(int? value) =>
    value != null && value >= minInterval && value <= maxInterval;

/// Parses user input into a valid interval, or returns `null`.
int? parseInterval(String input) {
  final trimmed = input.trim();
  if (!RegExp(r'^\d+$').hasMatch(trimmed)) return null;
  final value = int.tryParse(trimmed);
  return isValidInterval(value) ? value : null;
}

/// "Every 30 minutes", "Every 2 hours", "Every 1 hour 30 minutes".
String formatInterval(int minutes) {
  if (!isValidInterval(minutes)) {
    throw RangeError.range(minutes, minInterval, maxInterval, 'minutes');
  }
  String unit(int n, String word) => '$n $word${n == 1 ? '' : 's'}';
  final hours = minutes ~/ 60;
  final rest = minutes % 60;
  if (hours == 0) return 'Every ${unit(rest, 'minute')}';
  if (rest == 0) return 'Every ${unit(hours, 'hour')}';
  return 'Every ${unit(hours, 'hour')} ${unit(rest, 'minute')}';
}

String unitLabel(int minutes) => minutes == 1 ? 'Minute' : 'Minutes';

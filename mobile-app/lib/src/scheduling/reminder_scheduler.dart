/// Platform-native scheduling behind one interface (DESIGN_DOCUMENT §2.3).
abstract interface class ReminderScheduler {
  /// Drops the current schedule; the next reminder is due [minutes] from now.
  Future<void> reset(int minutes);

  /// Restores the schedule after an app restart without creating duplicates.
  Future<void> ensure(int minutes);

  Future<bool> isActive();

  /// A short, honest note about platform limits, shown under the status (or null).
  String? get platformNote;
}

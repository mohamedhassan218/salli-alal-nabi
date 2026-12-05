import 'package:shared_preferences/shared_preferences.dart';

/// The small slice of local key/value storage the app needs (injectable for tests).
abstract interface class KeyValueStore {
  Future<int?> getInt(String key);
  Future<void> setInt(String key, int value);
  Future<void> remove(String key);

  /// Re-reads values written by another isolate (the Android alarm callback).
  Future<void> reload();
}

class SharedPreferencesStore implements KeyValueStore {
  SharedPreferencesStore(this._prefs);

  static Future<SharedPreferencesStore> create() async =>
      SharedPreferencesStore(await SharedPreferences.getInstance());

  final SharedPreferences _prefs;

  @override
  Future<int?> getInt(String key) async => _prefs.getInt(key);

  @override
  Future<void> setInt(String key, int value) => _prefs.setInt(key, value);

  @override
  Future<void> remove(String key) => _prefs.remove(key);

  @override
  Future<void> reload() => _prefs.reload();
}

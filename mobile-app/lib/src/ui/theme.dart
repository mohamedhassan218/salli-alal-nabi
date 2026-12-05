import 'package:flutter/material.dart';

/// Shared design tokens — keep in sync with browser-extension/static/popup.css.
class AppColors {
  static const background = Color(0xFFF7F5F0);
  static const surface = Color(0xFFFFFFFF);
  static const primary = Color(0xFF1F6F5C);
  static const primarySoft = Color(0xFFE3EFEA);
  static const text = Color(0xFF1E2A27);
  static const muted = Color(0xFF6B7672);
  static const divider = Color(0xFFE6E2D9);
  static const error = Color(0xFFB3261E);
  static const toast = Color(0xFF4A4F4D);
  static const toastLink = Color(0xFFCFE6DD);
}

ThemeData buildTheme() {
  final base = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.primary,
      primary: AppColors.primary,
      surface: AppColors.surface,
      error: AppColors.error,
    ),
    scaffoldBackgroundColor: AppColors.background,
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(bodyColor: AppColors.text, displayColor: AppColors.text),
    sliderTheme: const SliderThemeData(
      activeTrackColor: AppColors.primary,
      thumbColor: AppColors.primary,
      inactiveTrackColor: AppColors.divider,
    ),
  );
}

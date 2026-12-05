import 'dart:math';

/// Uniform pick: every item has probability 1 / items.length (DESIGN_DOCUMENT §2.2).
T? pickRandom<T>(List<T> items, [Random? random]) {
  if (items.isEmpty) return null;
  return items[(random ?? Random()).nextInt(items.length)];
}

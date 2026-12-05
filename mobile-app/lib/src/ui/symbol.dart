import 'dart:math';

import 'package:flutter/material.dart';

import 'theme.dart';

/// The app's small symbol: an eight-pointed star outline with a dot (same as the extension).
class AppSymbol extends StatelessWidget {
  const AppSymbol({super.key, this.size = 44});
  final double size;

  @override
  Widget build(BuildContext context) =>
      CustomPaint(size: Size.square(size), painter: _SymbolPainter());
}

class _SymbolPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 48;
    final center = Offset(size.width / 2, size.height / 2);
    final stroke = Paint()
      ..color = AppColors.primary
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.2 * s
      ..strokeJoin = StrokeJoin.round;
    final square = RRect.fromRectAndRadius(
      Rect.fromCenter(center: center, width: 26 * s, height: 26 * s),
      Radius.circular(2 * s),
    );
    canvas.drawRRect(square, stroke);
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(pi / 4);
    canvas.translate(-center.dx, -center.dy);
    canvas.drawRRect(square, stroke);
    canvas.restore();
    canvas.drawCircle(center, 4 * s, Paint()..color = AppColors.primary);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

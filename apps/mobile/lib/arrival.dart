import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'design.dart';

double phase(double t, double start, double end) =>
    ((t - start) / (end - start)).clamp(0.0, 1.0);
double smooth(double t, double start, double end) =>
    Curves.easeInOut.transform(phase(t, start, end));

class Arrival extends CustomPainter {
  const Arrival(this.t);
  final double t;
  @override
  bool shouldRepaint(Arrival old) => t != old.t;
  @override
  void paint(Canvas c, Size size) {
    final k = math.min(size.width / 390, size.height / 650);
    final w = size.width / k, h = size.height / k;
    c.scale(k);
    final base = h * .68;
    final brush = Paint();
    const ink = Color(0xff0a1c30),
        glass = Color(0xff36567a),
        light = Color(0xffffedbd);
    void box(
      double x,
      double y,
      double width,
      double height,
      Color color, [
      double radius = 0,
    ]) {
      c.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x, y, width, height),
          Radius.circular(radius),
        ),
        brush..color = color,
      );
    }

    void dot(double x, double y, double r, Color color) =>
        c.drawCircle(Offset(x, y), r, brush..color = color);
    void shape(List<double> coords, Color color) {
      final p = Path()..moveTo(coords[0], coords[1]);
      for (int i = 2; i < coords.length; i += 2) {
        p.lineTo(coords[i], coords[i + 1]);
      }
      c.drawPath(p..close(), brush..color = color);
    }

    final sky = Rect.fromLTWH(0, base - 320, w, 320);
    c.drawRect(
      sky,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Style.navy,
            Color(0xff30557a),
            Color(0xffd98768),
            Color(0xffffcb84),
          ],
          stops: [0, .48, .84, 1],
        ).createShader(sky),
    );
    dot(w * .74, base - 64, 42, const Color(0xffffd49a));
    for (int i = 0; i < 8; i++) {
      box(
        (i * 113.0 + t * 7) % (w + 80) - 80,
        base - 155 + (i % 4) * 23,
        30 + i * 5,
        2,
        const Color(0x38ffe4bd),
        2,
      );
    }
    for (int i = 0; i < w / 21; i++) {
      final height = 16.0 + (i * 23 % 42);
      box(i * 21.0, base - height, 22, height, glass);
    }
    // Control tower and terminal.
    c.save();
    c.translate(w * .19, base);
    box(-7, -104, 14, 104, Style.navy);
    box(-1, -146, 2, 32, ink);
    dot(0, -146, 2, const Color(0xffff7045));
    shape([-26, -115, 26, -115, 17, -93, -17, -93], ink);
    shape([-21, -111, 21, -111, 16, -101, -16, -101], const Color(0xff8da5b9));
    for (int i = -1; i <= 1; i++) {
      box(i * 10.0, -111, 2, 10, ink);
    }
    box(-29, -118, 58, 4, Style.navy, 2);
    c.restore();
    box(0, base - 30, w, 34, ink);
    for (int i = 0; i < w / 90; i++) {
      final x = i * 90.0;
      shape([x, base - 48, x + 88, base - 30, x, base - 26], Style.navy);
      for (int j = 0; j < 8; j++) {
        box(x + 4 + j * 11, base - 24, 8, 16, j % 3 == 1 ? light : glass);
      }
    }
    box(0, base, w, h - base, ink);
    for (int i = 0; i < w / 18; i++) {
      dot(i * 18.0, base + 7, 1.5, Style.gold);
    }
    // Approach and flare.
    final flight = phase(t, 2.72, 4.72);
    c.save();
    c.translate(
      -90 + (w + 180) * flight,
      base + 17 - 222 * math.pow(1 - flight, 2).toDouble(),
    );
    c.rotate(.37 * (1 - flight) - .07 * smooth(t, 3.85, 4.34));
    for (final x in [-12.0, 37.0]) {
      box(x, 3, 2, 10, ink);
      dot(x, 13, 3, ink);
    }
    shape([-52, -2, -70, -35, -57, -35, -28, -5], Style.gold);
    shape([-7, -3, -35, -31, -24, -31, 20, -3], glass);
    c.drawPath(
      Path()
        ..moveTo(-69, -9)
        ..lineTo(36, -9)
        ..quadraticBezierTo(50, -9, 56, -3)
        ..quadraticBezierTo(79, 7, 42, 8)
        ..lineTo(-37, 8)
        ..lineTo(-69, -5)
        ..close(),
      brush..color = Colors.white,
    );
    shape([39, -7, 48, -7, 54, -3, 40, -3], ink);
    for (int i = 0; i < 13; i++) {
      dot(-31 + i * 5, -2, 1.35, Style.navy);
    }
    shape([14, 1, -29, 25, -43, 25, -8, 1], const Color(0xffbccddb));
    box(-9, 7, 19, 8, Style.gold, 4);
    dot(8, 11, 3, ink);
    dot(-42, 24, 2, Colors.redAccent);
    c.restore();
    // Taxi sweeps along the foreground road.
    box(0, base + 38, w, 83, Style.navy);
    for (int i = 0; i < w / 58 + 2; i++) {
      box(i * 58 - (t * 110) % 58, base + 91, 29, 3, glass, 1);
    }
    final x = -89 + (w + 178) * phase(t, 3.78, 5.43);
    c.save();
    c.translate(x, base + 76);
    c.drawOval(const Rect.fromLTWH(-65, 9, 137, 10), brush..color = ink);
    shape([55, -6, 158, -12, 158, 8, 55, 1], const Color(0x33ffefaf));
    box(-12, -47, 25, 9, light, 3);
    shape([-57, -14, -32, -41, 20, -41, 46, -16], Style.gold);
    shape([-45, -17, -29, -36, -9, -36, -9, -17], glass);
    shape([-4, -36, 17, -36, 36, -17, -4, -17], ink);
    box(-67, -18, 134, 26, Style.gold, 8);
    box(53, -13, 13, 6, Colors.white, 3);
    box(-67, -12, 8, 6, Colors.redAccent, 2);
    for (int i = 0; i < 8; i++) {
      box(-20 + i * 5, -10 + (i % 2) * 5, 5, 5, ink);
    }
    for (final axle in [-42.0, 41.0]) {
      dot(axle, 7, 13, ink);
      dot(axle, 7, 7, Colors.white);
      dot(axle, 7, 3, glass);
    }
    c.restore();
  }
}

class RoadReveal extends CustomClipper<Path> {
  const RoadReveal(this.progress);
  final double progress;
  @override
  Path getClip(Size s) {
    final x = (s.width + 160) * progress - 80;
    return Path()
      ..moveTo(0, 0)
      ..lineTo(x - 72, 0)
      ..quadraticBezierTo(x + 90, s.height * .55, x, s.height)
      ..lineTo(0, s.height)
      ..close();
  }

  @override
  bool shouldReclip(RoadReveal old) => old.progress != progress;
}

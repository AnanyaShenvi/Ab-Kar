import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'arrival.dart';
import 'design.dart';

// Four connected stretches of the same scene, measured in completed actions.
class Runway extends CustomPainter {
  const Runway(this.progress);
  final double progress;
  @override
  bool shouldRepaint(Runway old) => old.progress != progress;
  @override
  void paint(Canvas c, Size size) {
    final t = progress;
    final touchdown = smooth(t, 0, .95),
        cab = smooth(t, 1.12, 1.86),
        city = smooth(t, 2, 3),
        depart = smooth(t, 3.14, 3.87);
    final dusk = city * .75 + depart * .25;
    final distance =
        75 * math.sin(t * math.pi / 2).abs() +
        t * 98 +
        city * 166 +
        depart * 255;
    final road = 170.0;
    const ink = Color(0xff08192c),
        blue = Color(0xff243f60),
        glow = Color(0xffffe3a0);
    final pen = Paint();
    c.save();
    c.scale(size.width / 360);
    void box(
      double x,
      double y,
      double w,
      double h,
      Color color, [
      double radius = 0,
    ]) {
      c.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x, y, w, h),
          Radius.circular(radius),
        ),
        pen..color = color,
      );
    }

    void dot(double x, double y, double radius, Color color) =>
        c.drawCircle(Offset(x, y), radius, pen..color = color);
    void poly(List<double> v, Color color) {
      final p = Path()..moveTo(v[0], v[1]);
      for (int i = 2; i < v.length; i += 2) {
        p.lineTo(v[i], v[i + 1]);
      }
      c.drawPath(p..close(), pen..color = color);
    }

    double blend(double a, double b) => a + (b - a) * cab;
    const sky = Rect.fromLTWH(0, 0, 360, 171);
    c.drawRect(
      sky,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Color.lerp(Style.navy, ink, dusk)!,
            Color.lerp(const Color(0xff596989), const Color(0xff284578), dusk)!,
            Color.lerp(const Color(0xfffb9972), const Color(0xff946591), dusk)!,
            Color.lerp(glow, const Color(0xfffa9564), dusk)!,
          ],
          stops: const [0, .45, .86, 1],
        ).createShader(sky),
    );
    for (int i = 0; i < 32; i++) {
      dot(
        (i * 83.7 - distance * .055) % 360,
        9.0 + (i * 37) % 93,
        .45 + i % 3 * .22,
        Colors.white.withValues(alpha: .23 + .65 * dusk),
      );
    }
    dot(286 - distance * .04, 86 + 88 * dusk, 29, glow);
    for (int i = 0; i < 6; i++) {
      box(
        (i * 135 - distance * .15) % 440 - 64,
        53.0 + (i * 37) % 66,
        37.0 + 4 * i,
        2,
        Colors.white.withValues(alpha: .23),
        2,
      );
    }
    // Distant city and lit windows scroll more slowly than the tarmac.
    for (int i = 0; i < 24; i++) {
      final x = (i * 18.0 - distance * .28) % 432 - 36;
      final height = 16 + (i * 29 % 30) + city * (i * 17 % 58);
      box(
        x,
        road - height,
        18,
        height,
        Color.lerp(const Color(0xff905f68), blue, .55 + city * .45)!,
      );
      for (int j = 0; j < height / 10 - 1; j++) {
        box(
          x + 4,
          road - height + 5 + j * 9,
          3,
          3,
          (j + i) % 3 == 0 ? glow : Style.navy,
        );
      }
    }
    c.save();
    c.translate(63 - 46 * touchdown - 146 * cab, road);
    box(-6, -80, 12, 80, Style.navy);
    box(-1, -121, 2, 28, ink);
    dot(0, -121, 2, const Color(0xffff6d4b));
    poly([-21, -98, 21, -98, 14, -78, -14, -78], ink);
    poly([-16, -95, 16, -95, 12, -86, -12, -86], const Color(0xff80bdd7));
    for (int i = -1; i <= 1; i++) {
      box(i * 8.0, -95, 2, 10, ink);
    }
    box(-24, -100, 48, 4, Style.navy, 2);
    c.restore();
    for (int i = 0; i < 7; i++) {
      final x = (i * 76 - distance * .61) % 532 - 83;
      box(x, road - 22, 77, 22, ink);
      if (city < 1) {
        poly([
          x,
          road - 22 - 15 * (1 - city),
          x + 76,
          road - 22,
          x,
          road - 21,
        ], Style.navy);
      }
      for (int j = 0; j < 8; j++) {
        box(x + 4 + 9 * j, road - 15, 6, 9, j % 3 == 0 ? glow : blue);
      }
    }
    box(0, road, 360, 60, ink);
    box(0, road + 7, 360, 30, Style.navy);
    for (int i = 0; i < 21; i++) {
      dot((i * 18 - distance) % 378, road + 3, 1.5, Style.gold);
    }
    for (int i = 0; i < 10; i++) {
      box(
        (i * 46 - distance) % 460 - 48,
        road + 25,
        25,
        3,
        Colors.white.withValues(alpha: .55),
        2,
      );
    }
    final x = 119 + 60 * touchdown + 24 * math.sin(t * math.pi) + depart * 291;
    final y = 82 + 90 * touchdown + 3 * cab;
    c.save();
    c.translate(x, y);
    c.rotate(.25 * (1 - touchdown));
    c.drawOval(
      Rect.fromCenter(center: Offset(0, 186 - y), width: 125, height: 8),
      pen..color = ink.withValues(alpha: touchdown * .8),
    );
    // Nose and fuselage shorten, tail and wing retract, wheels spread apart.
    final shell = Color.lerp(Colors.white, Style.gold, cab)!;
    poly([
      -61,
      -6,
      -80 + 31 * cab,
      -42 + 36 * cab,
      -65 + 24 * cab,
      -42 + 36 * cab,
      -32,
      -6,
    ], Style.gold);
    poly([
      -17,
      -7,
      -50 + 38 * cab,
      -35 + 28 * cab,
      -37 + 38 * cab,
      -35 + 28 * cab,
      19,
      -7,
    ], blue);
    final roof = Path()
      ..moveTo(-58, -6)
      ..lineTo(-33, blend(-7, -38))
      ..lineTo(15, blend(-7, -38))
      ..lineTo(48, -9)
      ..close();
    c.drawPath(roof, pen..color = shell);
    if (cab > .17) {
      poly([
        -42,
        -11,
        -29,
        blend(-10, -33),
        -8,
        blend(-10, -33),
        -8,
        -11,
      ], blue);
      poly([-4, blend(-10, -33), 13, blend(-10, -33), 35, -11, -4, -11], ink);
    }
    box(-14, blend(-10, -45), 23, 7 * cab, glow, 2);
    final length = blend(77, 62);
    final hull = Path()
      ..moveTo(-length, -9)
      ..lineTo(length - 22, -9)
      ..quadraticBezierTo(length + 2, -8, length, 5)
      ..quadraticBezierTo(length, 10, length - 12, 10)
      ..lineTo(-length + 16, 10)
      ..quadraticBezierTo(-length, 8, -length, -9);
    c.drawPath(hull, pen..color = shell);
    for (int i = 0; i < 12; i++) {
      box(
        blend(-43.0 + i * 7, -18.0 + (i % 6) * 6),
        blend(-4, i < 6 ? -5.0 : 0.0),
        blend(3, 5),
        blend(4, 5),
        ink,
        1.4 * (1 - cab),
      );
    }
    box(length - 18, -5, 10, 4, Color.lerp(Style.navy, Colors.white, cab)!, 2);
    for (final axle in [blend(-23, -39), blend(39, 38)]) {
      box(axle - 1, 7, 2, 8, ink);
      dot(axle, blend(14, 8), blend(4, 12), ink);
      dot(axle, blend(14, 8), blend(1, 6), Colors.white);
      dot(axle, blend(14, 8), 3 * cab, blue);
    }
    c.save();
    c.scale(1 - cab);
    poly([13, 1, -36, 26, -53, 26, -10, 1], const Color(0xffc3d5e7));
    box(-14, 9, 23, 10, Style.gold, 5);
    dot(7, 14, 4, ink);
    c.restore();
    if (cab > .9) {
      poly([59, -5, 143, -15, 143, 11, 59, 0], glow.withValues(alpha: .22));
    }
    for (final start in [3.06, 3.17]) {
      final p = phase(t, start, start + .25);
      if (p > 0 && p < 1) {
        c.drawArc(
          Rect.fromCircle(center: const Offset(62, -5), radius: 10 + 28 * p),
          -.85,
          1.25,
          false,
          Paint()
            ..color = glow.withValues(alpha: 1 - p)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 3
            ..strokeCap = StrokeCap.round,
        );
      }
    }
    c.restore();
    if (depart > .52) {
      final a = smooth(depart, .52, 1);
      c.save();
      c.translate(180, 117);
      c.scale(a);
      dot(0, 0, 28, Style.gold);
      c.drawPath(
        Path()
          ..moveTo(-12, 0)
          ..lineTo(-3, 9)
          ..lineTo(13, -9),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 4
          ..strokeCap = StrokeCap.round
          ..color = ink,
      );
      c.restore();
    }
    c.restore();
  }
}

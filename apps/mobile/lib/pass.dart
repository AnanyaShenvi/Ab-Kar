import 'dart:math' as math;
import 'dart:ui' show lerpDouble;
import 'package:flutter/material.dart';
import 'design.dart';

const teal = Color(0xff08745d);
const printLabel = TextStyle(
  fontSize: 11,
  fontWeight: FontWeight.w800,
  letterSpacing: 1.6,
);
const printBold = TextStyle(
  fontSize: 19,
  fontWeight: FontWeight.w800,
  letterSpacing: -.45,
);

class TicketEdge extends CustomClipper<Path> {
  const TicketEdge(this.tear);
  final bool tear;
  @override
  Path getClip(Size s) {
    final shape = Path()
      ..addRRect(
        RRect.fromRectAndRadius(Offset.zero & s, const Radius.circular(20)),
      );
    final cuts = Path();
    for (final x in [0.0, s.width]) {
      cuts.addOval(
        Rect.fromCircle(center: Offset(x, s.height - 51), radius: 10),
      );
    }
    if (tear) {
      for (int i = 0; i < 28; i++) {
        final x = i * s.width / 28;
        cuts.moveTo(x, s.height);
        cuts.lineTo(x + s.width / 56, s.height - 6);
        cuts.lineTo(x + s.width / 28, s.height);
        cuts.close();
      }
    }
    return Path.combine(PathOperation.difference, shape, cuts);
  }

  @override
  bool shouldReclip(TicketEdge old) => tear != old.tear;
}

class Ticket extends StatelessWidget {
  const Ticket({
    super.key,
    required this.child,
    this.gold = 0,
    this.tear = false,
    this.footer,
  });
  final Widget child;
  final double gold;
  final bool tear;
  final Widget? footer;
  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final dark = scheme.brightness == Brightness.dark;
    final paper = Color.lerp(
      dark ? const Color(0xff203851) : Colors.white,
      Style.gold,
      gold,
    )!;
    final ink = dark && gold < .48 ? Colors.white : Style.navy;
    return PhysicalShape(
      clipper: TicketEdge(tear),
      clipBehavior: Clip.antiAlias,
      elevation: 6,
      shadowColor: const Color(0x45101e37),
      color: paper,
      child: DefaultTextStyle(
        style: TextStyle(color: ink, fontFamily: 'Roboto', fontSize: 15),
        child: IconTheme(
          data: IconThemeData(color: ink),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(padding: const EdgeInsets.all(19), child: child),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: LayoutBuilder(
                  builder: (_, bounds) => Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: List.generate(
                      (bounds.maxWidth / 9).floor(),
                      (_) => Container(
                        width: 5,
                        height: 1,
                        color: ink.withValues(alpha: .32),
                      ),
                    ),
                  ),
                ),
              ),
              SizedBox(
                height: 50,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: footer ?? CustomPaint(painter: Bars(ink)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class Bars extends CustomPainter {
  const Bars(this.color);
  final Color color;
  @override
  void paint(Canvas c, Size s) {
    final p = Paint()..color = color;
    double x = 0;
    for (int i = 0; x < s.width - 4; i++) {
      final w = [
        1.0,
        3.0,
        1.5,
        1.0,
        4.0,
        2.0,
        2.5,
      ][(i * 7 + i ~/ 4 + i * i) % 7];
      c.drawRect(Rect.fromLTWH(x, 13, w, 23), p);
      x += w + (i % 3 == 0 ? 3 : 1.8);
    }
  }

  @override
  bool shouldRepaint(Bars old) => old.color != color;
}

// As consent arrives the flight path straightens into a road in the same pass.
class RouteLine extends CustomPainter {
  const RouteLine(this.road, this.location, this.ink);
  final double road, location;
  final Color ink;
  @override
  bool shouldRepaint(RouteLine old) =>
      road != old.road || location != old.location || ink != old.ink;
  @override
  void paint(Canvas c, Size s) {
    final w = s.width, y = s.height * .65;
    final path = Path()
      ..moveTo(9, y)
      ..cubicTo(
        w * .32,
        y - 47 * (1 - road),
        w * .68,
        y - 47 * (1 - road),
        w - 9,
        y,
      );
    final metric = path.computeMetrics().first;
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    if (road > 0) {
      c.drawPath(
        path,
        paint
          ..strokeWidth = 13 * road
          ..color = ink.withValues(alpha: road * .95),
      );
    }
    for (double d = 0; d < metric.length; d += 10) {
      c.drawPath(
        metric.extractPath(d, d + lerpDouble(2, 5, road)!),
        paint
          ..strokeWidth = 2
          ..color = Color.lerp(ink.withValues(alpha: .55), Style.gold, road)!,
      );
    }
    final fill = Paint()..color = ink;
    for (final x in [9.0, w - 9]) {
      c.drawCircle(Offset(x, y), 8, fill..color = ink);
      c.drawCircle(Offset(x, y), 4, fill..color = Style.gold);
    }
    final at = metric.getTangentForOffset(metric.length * location)!;
    c.save();
    c.translate(at.position.dx, at.position.dy);
    void symbol(IconData icon, double opacity, double angle, Color color) {
      if (opacity <= 0) return;
      final text = TextPainter(
        text: TextSpan(
          text: String.fromCharCode(icon.codePoint),
          style: TextStyle(
            fontFamily: icon.fontFamily,
            fontSize: 27,
            color: color.withValues(alpha: opacity),
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      c.save();
      c.rotate(angle);
      text.paint(c, Offset(-text.width / 2, -text.height / 2));
      c.restore();
    }

    c.drawCircle(
      Offset.zero,
      20,
      fill..color = Color.lerp(Style.gold, Style.navy, road)!,
    );
    symbol(Icons.flight_rounded, 1 - road, at.angle + math.pi / 2, Style.navy);
    symbol(Icons.local_taxi_rounded, road, 0, Style.gold);
    c.restore();
  }
}

class PassRoute extends StatelessWidget {
  const PassRoute({
    super.key,
    required this.destination,
    required this.road,
    required this.location,
  });
  final String destination;
  final double road, location;
  @override
  Widget build(BuildContext context) {
    final ink = DefaultTextStyle.of(context).style.color!;
    return Column(
      children: [
        SizedBox(
          height: 71,
          width: double.infinity,
          child: CustomPaint(painter: RouteLine(road, location, ink)),
        ),
        Row(
          children: [
            const Text('HYD', style: printBold),
            const SizedBox(width: 12),
            Expanded(
              flex: 4,
              child: Text(
                destination,
                style: printBold,
                textAlign: TextAlign.right,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

import 'package:flutter/material.dart';

abstract final class Style {
  static const navy = Color(0xff142b43),
      gold = Color(0xffffca42),
      night = Color(0xff091521),
      paper = Color(0xfff2f5f8);
  static const gap = SizedBox(height: 16), small = SizedBox(height: 8);
  static const title = TextStyle(
    fontSize: 34,
    height: 1.1,
    letterSpacing: -1.2,
    fontWeight: FontWeight.w800,
  );
  static const label = TextStyle(
    fontSize: 12,
    fontWeight: FontWeight.w700,
    letterSpacing: 1.6,
  );
  static ThemeData theme(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    final ink = dark ? paper : navy;
    final scheme = ColorScheme.fromSeed(seedColor: navy, brightness: brightness)
        .copyWith(
          primary: dark ? gold : navy,
          onPrimary: dark ? navy : Colors.white,
          surface: dark ? navy : Colors.white,
          onSurface: ink,
          onSurfaceVariant: dark
              ? const Color(0xffb2c3d5)
              : const Color(0xff526478),
          outlineVariant: dark
              ? const Color(0xff30465f)
              : const Color(0xffdce4ec),
        );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: dark ? night : paper,
      textTheme: Typography.material2021().black.apply(
        bodyColor: ink,
        displayColor: ink,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: gold,
          foregroundColor: navy,
          minimumSize: const Size(48, 56),
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: scheme.surface,
        contentPadding: const EdgeInsets.all(18),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: scheme.outlineVariant),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(color: scheme.primary, width: 2),
        ),
      ),
    );
  }
}

class Mark extends StatelessWidget {
  const Mark(this.size, {super.key});
  final double size;
  @override
  Widget build(BuildContext context) => Image.asset(
    'assets/branding/mark.png',
    width: size,
    height: size,
    excludeFromSemantics: true,
    filterQuality: FilterQuality.high,
  );
}

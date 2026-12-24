import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'design.dart';
import 'pass.dart';
import 'arrival.dart';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:url_launcher/url_launcher.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'startup_stub.dart' if (dart.library.js_interop) 'startup_web.dart';
import 'package:video_player/video_player.dart';
part 'rider.dart';
part 'api.dart';
part 'video.dart';
part 'journey.dart';

void main() {
  runApp(const AbKar());
}

class AbKar extends StatefulWidget {
  const AbKar({super.key, this.enableAudio = true, this.demoOnly = false});
  final bool enableAudio;
  final bool demoOnly;
  @override
  State<AbKar> createState() => _App();
}

class _App extends State<AbKar> {
  ThemeMode mode = ThemeMode.system;
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'ab-kar',
    theme: Style.theme(Brightness.light),
    darkTheme: Style.theme(Brightness.dark),
    themeMode: mode,
    themeAnimationDuration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 200),
    home: Opening(
      enableAudio: widget.enableAudio,
      demoOnly: widget.demoOnly,
      onTheme: (dark) =>
          setState(() => mode = dark ? ThemeMode.light : ThemeMode.dark),
    ),
  );
}

class Opening extends StatefulWidget {
  const Opening({
    required this.onTheme,
    required this.enableAudio,
    this.demoOnly = false,
    super.key,
  });
  final bool enableAudio;
  final bool demoOnly;
  final ValueChanged<bool> onTheme;
  @override
  State<Opening> createState() => _Opening();
}

class _Opening extends State<Opening> with SingleTickerProviderStateMixin {
  late final AnimationController intro = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 5540),
  );
  bool ready = false;
  AudioPlayer? player;
  bool waiting = false;
  Future<void> start() async {
    if (widget.enableAudio && kIsWeb) {
      final ok = await startWebAudio();
      if (!mounted || intro.isCompleted) return;
      if (!ok && !waiting) {
        setState(() => waiting = true);
        return;
      }
      if (waiting) setState(() => waiting = false);
    } else {
      playSound();
    }
    intro.forward();
  }

  Future<void> playSound([String asset = 'arrival.wav']) async {
    if (!widget.enableAudio) return;
    try {
      final sound = player ??= AudioPlayer();
      await sound.stop();
      if (mounted) await sound.play(AssetSource(asset), volume: .72);
    } catch (e) {
      debugPrint('Audio unavailable: $e');
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      intro.value = 1;
      ready = true;
    }
    if (!ready) {
      ready = true;
      start();
    }
  }

  @override
  void dispose() {
    stopWebAudio();
    player?.dispose();
    intro.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (waiting && !intro.isCompleted) {
      return Material(
        color: Style.navy,
        child: InkWell(
          onTap: start,
          child: const Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Mark(112),
                Style.gap,
                Text(
                  'Tap to start',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }
    return AnimatedBuilder(
      animation: intro,
      child: Builder(
        builder: (context) {
          final preview = Preview(onTheme: widget.onTheme, play: playSound);
          return widget.demoOnly ? preview : Rider(preview);
        },
      ),
      builder: (context, child) {
        final t = intro.value * 5.54;
        if (intro.isCompleted) return child!;
        final reveal = smooth(t, .38, .98);
        final sky = smooth(t, 2.67, 3.27);
        final shift = smooth(t, 3.18, 3.81);
        final move = Curves.easeInOutCubic.transform(phase(t, 4.62, 5.54));
        return ColoredBox(
          color: Style.navy,
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (sky > 0)
                Opacity(
                  opacity: sky,
                  child: CustomPaint(painter: Arrival(t)),
                ),
              Align(
                alignment: Alignment(0, -.54 * shift),
                child: Semantics(
                  label: 'ab-kar',
                  child: ExcludeSemantics(
                    child: Transform.scale(
                      scale: (1 + .07 * smooth(t, 0, .68)) * (1 - .21 * shift),
                      child: SizedBox(
                        height: 154,
                        child: Stack(
                          alignment: Alignment.center,
                          children: [
                            Transform.translate(
                              offset: Offset(0, -29 * reveal),
                              child: const Mark(88),
                            ),
                            Transform.translate(
                              offset: Offset(0, 55 - 11 * reveal),
                              child: Opacity(
                                opacity: reveal,
                                child: const Text(
                                  'ab-kar',
                                  textScaler: TextScaler.noScaling,
                                  style: TextStyle(
                                    inherit: false,
                                    color: Colors.white,
                                    fontSize: 40,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: -1.6,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              if (move > 0)
                ClipPath(
                  clipper: RoadReveal(move),
                  child: IgnorePointer(child: ExcludeSemantics(child: child!)),
                ),
            ],
          ),
        );
      },
    );
  }
}

class Preview extends StatefulWidget {
  const Preview({super.key, required this.onTheme, required this.play});
  final ValueChanged<bool> onTheme;
  final ValueChanged<String> play;
  @override
  State<Preview> createState() => _Journey();
}

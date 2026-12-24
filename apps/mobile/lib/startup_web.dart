import 'dart:js_interop';
import 'package:flutter/widgets.dart';
import 'package:web/web.dart' as web;

final audio = web.HTMLAudioElement()
  ..src = 'assets/assets/arrival.wav'
  ..volume = .72;
Future<bool> startWebAudio() async {
  try {
    await audio.play().toDart.timeout(const Duration(seconds: 4));
    return true;
  } catch (e) {
    audio.pause();
    return !(e.toString().contains('NotAllowedError') ||
        e.toString().contains('interact'));
  }
}

void stopWebAudio() => audio.pause();

Widget browserVideo() => HtmlElementView.fromTagName(
  tagName: 'video',
  onElementCreated: (element) {
    final movie = element as web.HTMLVideoElement;
    movie.controls = true;
    movie.playsInline = true;
    movie.style.width = '100%';
    movie.style.height = '100%';
    movie.preload = 'metadata';
    movie.src = 'assets/assets/demo.mp4';
    movie.play().toDart.catchError((Object _) => null);
  },
);


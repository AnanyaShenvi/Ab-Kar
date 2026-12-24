part of 'main.dart';

class DemoVideo extends StatefulWidget {
  const DemoVideo({super.key});
  @override
  State<DemoVideo> createState() => _DemoVideo();
}

class _DemoVideo extends State<DemoVideo> {
  final movie = VideoPlayerController.asset('assets/demo.mp4');
  late final Future<void> ready;
  @override
  void initState() {
    super.initState();
    if (kIsWeb) return;
    ready = movie.initialize().then((_) {
      if (mounted) {
        movie.play();
      }
    });
  }

  @override
  void dispose() {
    if (!kIsWeb) {
      movie.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Demo video')),
    body: kIsWeb
        ? SafeArea(
            child: Center(
              child: AspectRatio(aspectRatio: 16 / 9, child: browserVideo()),
            ),
          )
        : SafeArea(
            child: Center(
              child: SingleChildScrollView(
                child: FutureBuilder<void>(
                  future: ready,
                  builder: (context, snapshot) {
                    if (snapshot.hasError) {
                      return const Text(
                        'Could not load the video. Go back and try again.',
                      );
                    }
                    if (snapshot.connectionState != ConnectionState.done) {
                      return const CircularProgressIndicator();
                    }
                    return ValueListenableBuilder<VideoPlayerValue>(
                      valueListenable: movie,
                      builder: (context, state, child) => Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          AspectRatio(
                            aspectRatio: state.aspectRatio,
                            child: VideoPlayer(movie),
                          ),
                          VideoProgressIndicator(
                            movie,
                            allowScrubbing: true,
                            colors: const VideoProgressColors(
                              playedColor: Style.gold,
                            ),
                          ),
                          IconButton(
                            iconSize: 36,
                            tooltip: state.isPlaying ? 'Pause' : 'Play',
                            onPressed: state.isPlaying
                                ? movie.pause
                                : movie.play,
                            icon: Icon(
                              state.isPlaying
                                  ? Icons.pause_circle
                                  : Icons.play_circle,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
  );
}

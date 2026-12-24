part of 'main.dart';

class _Journey extends State<Preview> with SingleTickerProviderStateMixin {
  late final track = AnimationController(vsync: this, upperBound: 5);
  final scroll = ScrollController();
  final fare = TextEditingController(text: '660');
  final solo = TextEditingController();
  final formKey = GlobalKey<FormState>();
  int step = 0, bags = 1, minutes = 580;
  String destination = 'Gachibowli';
  int amount = 66000, alone = 0;
  bool get near => destination == 'Gachibowli';
  int get km => near ? 32 : 34;
  String get other => near ? 'HITEC City' : 'Gachibowli';
  int get share => (amount * km / 66).round();
  String money(int n) => '₹${(n / 100).toStringAsFixed(2)}';
  String clock(int n) =>
      '${((n ~/ 60) % 24).toString().padLeft(2, "0")}:${(n % 60).toString().padLeft(2, "0")}';
  int paise(String text) {
    if (!RegExp(r'^\d{1,6}(\.\d{1,2})?$').hasMatch(text.trim())) return 0;
    return (double.parse(text.trim()) * 100).round();
  }

  static const actions = [
    'Find co-riders',
    'Accept match',
    'Confirm pickup',
    'Split sample fare',
    'I reached home',
    'Restart journey',
  ];
  static const titles = [
    'Where to?',
    'Going your way',
    'You’re matched',
    'Enter the fare',
    'Your fare split',
    'Welcome home',
  ];
  static const description = [
    'From Hyderabad airport',
    'Two seats, one shared ride',
    'Meet at arrivals and compare PINs.',
    'Use a sample cab total.',
    'Each share follows the direct distance.',
    'Your sample journey is complete.',
  ];
  static const sounds = ['land', 'taxi', 'drive', 'split', 'home'];
  static const durations = [1120, 1060, 820, 1340, 740];
  @override
  void dispose() {
    track.dispose();
    scroll.dispose();
    fare.dispose();
    solo.dispose();
    super.dispose();
  }

  void next() {
    if (track.isAnimating) return;
    FocusScope.of(context).unfocus();
    if (step == 3) {
      if (!(formKey.currentState?.validate() ?? false)) return;
      amount = paise(fare.text);
      alone = paise(solo.text);
    }
    if (scroll.hasClients) scroll.jumpTo(0);
    if (step == 5) {
      setState(() {
        step = 0;
        minutes = 580;
        bags = 1;
        destination = 'Gachibowli';
        solo.clear();
        fare.text = '660';
      });
      track.value = 0;
      return;
    }
    final old = step;
    widget.play('sounds/${sounds[old]}.wav');
    setState(() => step++);
    if (MediaQuery.disableAnimationsOf(context)) {
      track.value = step.toDouble();
      return;
    }
    if (old == 1 || old == 3) {
      HapticFeedback.lightImpact();
    } else {
      HapticFeedback.selectionClick();
    }
    track.animateTo(
      step.toDouble(),
      duration: Duration(milliseconds: durations[old]),
    );
  }

  Widget row(String label, String value, {bool bold = false}) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 7),
    child: Row(
      children: [
        Expanded(child: Text(label)),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: bold
                ? printBold
                : const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      ],
    ),
  );
  Widget details() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Style.gap,
        DropdownButtonFormField<String>(
          initialValue: destination,
          isExpanded: true,
          decoration: const InputDecoration(
            labelText: 'Drop-off area',
            prefixIcon: Icon(Icons.place_outlined),
          ),
          items: const [
            DropdownMenuItem(value: 'Gachibowli', child: Text('Gachibowli')),
            DropdownMenuItem(value: 'HITEC City', child: Text('HITEC City')),
          ],
          onChanged: (v) => setState(() => destination = v!),
        ),
        Style.small,
        Row(
          children: [
            Expanded(
              child: TextButton.icon(
                onPressed: () async {
                  final picked = await showTimePicker(
                    context: context,
                    initialTime: TimeOfDay(
                      hour: minutes ~/ 60,
                      minute: minutes % 60,
                    ),
                  );
                  if (mounted && picked != null) {
                    setState(() => minutes = picked.hour * 60 + picked.minute);
                  }
                },
                icon: const Icon(Icons.schedule, size: 19),
                label: Text('${clock(minutes)} IST'),
              ),
            ),
            Expanded(
              child: DropdownButtonHideUnderline(
                child: DropdownButton<int>(
                  value: bags,
                  isExpanded: true,
                  items: List.generate(
                    3,
                    (i) => DropdownMenuItem(
                      value: i,
                      child: Text('$i ${i == 1 ? "bag" : "bags"}'),
                    ),
                  ),
                  onChanged: (v) => setState(() => bags = v!),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget seats(double slide) {
    Widget seat(bool me) {
      final colors = Theme.of(context).colorScheme;
      return Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: colors.surface,
          border: Border.all(
            width: 1.5,
            color: me ? colors.outlineVariant : Style.gold,
          ),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.event_seat_outlined,
                  size: 21,
                  color: colors.primary,
                ),
                const SizedBox(width: 6),
                Text(me ? '01' : '02', style: printLabel),
              ],
            ),
            Style.small,
            Text(me ? 'You' : 'Asha', style: printBold),
            Text(
              me ? destination : other,
              style: const TextStyle(fontSize: 13),
            ),
            Style.small,
            Text(
              clock(minutes + (me ? 0 : 10)),
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ],
        ),
      );
    }

    return Column(
      children: [
        Style.gap,
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: seat(true)),
            const SizedBox(width: 10),
            Expanded(
              child: Transform.translate(
                offset: Offset((1 - slide) * 96, 0),
                child: Opacity(opacity: slide, child: seat(false)),
              ),
            ),
          ],
        ),
        Style.small,
        Text(
          slide == 0
              ? 'Checking arrivals…'
              : '10 minutes apart · ${bags + 1} bags total',
          style: const TextStyle(fontSize: 13),
        ),
      ],
    );
  }

  Widget form() {
    Widget field(
      String label,
      TextEditingController edit, {
      bool optional = false,
    }) => TextFormField(
      controller: edit,
      keyboardType: const TextInputType.numberWithOptions(decimal: true),
      decoration: InputDecoration(labelText: label, prefixText: '₹ '),
      validator: (s) {
        if (optional && edit.text.isEmpty) return null;
        final n = paise(edit.text);
        return n < 1 || n > 10000000 ? 'Enter ₹0.01 to ₹100,000' : null;
      },
    );
    return Form(
      key: formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          row('You → $destination', '$km km'),
          row('Asha → $other', '${66 - km} km'),
          Style.gap,
          field('Cab total', fare),
          Style.gap,
          field('Your solo quote (optional)', solo, optional: true),
          Style.gap,
          const Text(
            'Add a solo quote to compare costs. No money will move.',
            style: TextStyle(fontSize: 13, height: 1.4),
          ),
        ],
      ),
    );
  }

  Widget receipt(double t) {
    final tear = smooth(t, 3.27, 3.94);
    final stamp = phase(t, 4.18, 4.92);
    Widget slip(bool mine) => Expanded(
      child: Transform.translate(
        offset: Offset((mine ? -5 : 5) * tear, 0),
        child: Transform.rotate(
          angle: (mine ? -.019 : .019) * tear,
          child: Container(
            decoration: BoxDecoration(
              color: mine ? Style.gold : Theme.of(context).colorScheme.surface,
              borderRadius: BorderRadius.circular(15),
            ),
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 14),
            child: DefaultTextStyle(
              style: TextStyle(
                color: mine
                    ? Style.navy
                    : Theme.of(context).colorScheme.onSurface,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(mine ? 'YOUR SHARE' : 'ASHA’S SHARE', style: printLabel),
                  Style.small,
                  FittedBox(
                    alignment: Alignment.centerLeft,
                    fit: BoxFit.scaleDown,
                    child: Text(
                      money(mine ? share : amount - share),
                      style: Style.title.copyWith(fontSize: 25),
                    ),
                  ),
                  Style.small,
                  Text('${mine ? km : 66 - km} km'),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    return Column(
      children: [
        Ticket(
          tear: true,
          child: Column(
            children: [
              row('Cab total', money(amount), bold: true),
              row('Shared by', 'You + Asha'),
              if (alone > 0)
                row(
                  alone >= share ? 'Sample savings' : 'Above solo quote',
                  money((alone - share).abs()),
                  bold: true,
                ),
            ],
          ),
        ),
        SizedBox(height: 2 + 15 * tear),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 5),
          child: Row(children: [slip(true), slip(false)]),
        ),
        if (t > 4)
          Padding(
            padding: const EdgeInsets.only(top: 25, bottom: 14),
            child: Transform.rotate(
              angle: -.06,
              child: Transform.scale(
                scale: 1.5 - .5 * Curves.easeOutBack.transform(stamp),
                child: Opacity(
                  opacity: stamp,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      vertical: 10,
                      horizontal: 18,
                    ),
                    decoration: BoxDecoration(
                      border: Border.all(
                        color: Theme.of(context).brightness == Brightness.dark
                            ? Style.gold
                            : teal,
                        width: 2.5,
                      ),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '✓  REACHED HOME SAFELY',
                      textAlign: TextAlign.center,
                      style: printLabel.copyWith(
                        color: Theme.of(context).brightness == Brightness.dark
                            ? Style.gold
                            : teal,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget content(double t) {
    final road = smooth(t, 1.06, 1.92);
    final color = Color.lerp(
      Theme.of(context).colorScheme.surface,
      Style.gold,
      road,
    )!;
    final ink = color.computeLuminance() > .28 ? Style.navy : Colors.white;
    final location =
        .19 + .38 * smooth(t, 0, 1) + .18 * road + .1 * smooth(t, 2, 3);
    Widget fold(Widget child, double factor, {bool reverse = false}) {
      if (factor == 0) return const SizedBox.shrink();
      return ClipRect(
        clipBehavior: factor >= 1 ? Clip.none : Clip.hardEdge,
        child: Align(
          alignment: Alignment.topCenter,
          heightFactor: factor,
          child: Transform(
            alignment: Alignment.topCenter,
            transform: Matrix4.identity()
              ..setEntry(3, 2, .001)
              ..rotateX((reverse ? -1 : 1) * (1 - factor) * 1.36),
            child: Opacity(opacity: factor, child: child),
          ),
        ),
      );
    }

    final open = 1 - smooth(t, 0, .57);
    final matched = smooth(t, .53, 1) * (1 - smooth(t, 1, 1.46));
    final taxi = smooth(t, 1.41, 2) * (1 - smooth(t, 2, 2.48));
    final summary = 1 - smooth(t, 2, 2.63);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (t < 2.63)
          fold(
            Ticket(
              gold: road,
              footer: road > .55
                  ? Row(
                      children: [
                        const Icon(Icons.person_outline),
                        const SizedBox(width: 6),
                        const Expanded(
                          child: Text(
                            'You + Asha',
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                        Text(clock(minutes + 10), style: printLabel),
                      ],
                    )
                  : null,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Icon(
                        road > .5
                            ? Icons.local_taxi_rounded
                            : Icons.flight_takeoff_rounded,
                        color: ink,
                        size: 20,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          road > .5
                              ? 'TAXI PASS'
                              : t < .25
                              ? 'BOARDING PASS'
                              : 'ARRIVALS',
                          style: printLabel.copyWith(color: ink),
                        ),
                      ),
                      Text(
                        clock(minutes),
                        style: printLabel.copyWith(color: ink),
                      ),
                    ],
                  ),
                  PassRoute(
                    destination: destination,
                    road: road,
                    location: location,
                  ),
                  if (open > 0) fold(details(), open),
                  if (taxi > 0)
                    fold(
                      Column(
                        children: [
                          const Divider(color: Color(0x55142b43), height: 30),
                          row('Meeting point', 'Arrivals 01', bold: true),
                          row('Co-rider PIN', '4826', bold: true),
                          Style.small,
                          const Text(
                            'Check the PIN together before leaving.',
                            style: TextStyle(fontSize: 13),
                          ),
                        ],
                      ),
                      taxi,
                    ),
                ],
              ),
            ),
            summary,
          ),
        if (matched > 0) fold(seats(smooth(t, .58, 1)), matched),
        if (t > 2.4 && t < 3.45)
          fold(
            Ticket(tear: true, child: form()),
            smooth(t, 2.4, 3) * (1 - smooth(t, 3, 3.45)),
            reverse: true,
          ),
        if (t > 3.32) fold(receipt(t), smooth(t, 3.32, 3.85), reverse: true),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dark = colors.brightness == Brightness.dark;
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Scaffold(
      body: SafeArea(
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 470),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 10, 10, 8),
                  child: Row(
                    children: [
                      const Mark(31),
                      const SizedBox(width: 5),
                      const Expanded(
                        child: Text(
                          'ab-kar',
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -1,
                          ),
                        ),
                      ),

                      IconButton(
                        tooltip: dark ? 'Light mode' : 'Dark mode',
                        onPressed: () => widget.onTheme(dark),
                        icon: Icon(
                          dark
                              ? Icons.light_mode_outlined
                              : Icons.dark_mode_outlined,
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    controller: scroll,
                    padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 5,
                              ),
                              decoration: BoxDecoration(
                                color: Style.gold,
                                borderRadius: BorderRadius.circular(7),
                              ),
                              child: const Text(
                                'DEMO',
                                style: TextStyle(
                                  color: Style.navy,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 1.2,
                                ),
                              ),
                            ),
                            const SizedBox(width: 9),
                            Expanded(
                              child: Text(
                                'Sample riders only',
                                style: TextStyle(
                                  fontSize: 13,
                                  color: colors.onSurfaceVariant,
                                ),
                              ),
                            ),
                          ],
                        ),
                        Style.gap,
                        AnimatedSwitcher(
                          duration: Duration(milliseconds: reduce ? 0 : 240),
                          child: Column(
                            key: ValueKey(step),
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text(titles[step], style: Style.title),
                              Style.small,
                              Text(
                                description[step],
                                style: TextStyle(
                                  fontSize: 15,
                                  color: colors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 22),
                        AnimatedBuilder(
                          animation: track,
                          builder: (_, _) => IgnorePointer(
                            ignoring: track.isAnimating,
                            child: content(track.value),
                          ),
                        ),
                        Style.gap,
                        Text(
                          [
                            'No sign-up needed. Try a sample trip.',
                            'Both passengers must agree to share.',
                            'Book your own cab together.',
                            '',
                            'You pay each other directly.',
                            'No booking or payment was made.',
                          ][step],
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      AnimatedBuilder(
                        animation: track,
                        builder: (_, _) => FilledButton.icon(
                          onPressed: track.isAnimating ? null : next,
                          icon: Icon(
                            [
                              Icons.search_rounded,
                              Icons.people_alt_outlined,
                              Icons.local_taxi,
                              Icons.receipt_long,
                              Icons.home_outlined,
                              Icons.replay,
                            ][step],
                          ),
                          label: Text(actions[step]),
                        ),
                      ),
                      if (reduce) const Text('Reduced motion enabled'),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

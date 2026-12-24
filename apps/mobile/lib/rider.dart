part of 'main.dart';

class Rider extends StatefulWidget {
  const Rider(this.preview, {super.key});
  final Preview preview;
  @override
  State<Rider> createState() => _Rider();
}

class _Rider extends State<Rider> {
  final api = RiderApi();
  final fields = <String, TextEditingController>{};
  TextEditingController field(String key) =>
      fields.putIfAbsent(key, () => TextEditingController());
  final scroll = ScrollController();
  Timer? timer;
  Map data = {};
  Map? get ride => data['current'];
  Map? get trip => data['trip'];
  Map? get me => data['me'];
  bool busy = false,
      loading = true,
      demo = false,
      registration = false,
      women = false,
      driver = false,
      woman = false;
  String? destination, error, photo, ticket;
  int bags = 1, tab = 0;
  DateTime arrival = DateTime.now().toUtc().add(
    const Duration(hours: 6, minutes: 30),
  );
  int get step => ride == null
      ? (trip == null ? 0 : 1)
      : ride!['home'].contains(me!['id'])
      ? 5
      : ride!['fare'] != null
      ? 4
      : ride!['started'] == true
      ? 3
      : 2;
  @override
  void initState() {
    super.initState();
    if (const bool.fromEnvironment('REVIEW_ONLY')) {
      loading = false;
    } else {
      run('restore');
    }
    timer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (me != null && !demo && !busy) {
        run('read', quiet: true);
      }
    });
  }

  @override
  void dispose() {
    timer?.cancel();
    for (final f in fields.values) {
      f.dispose();
    }
    scroll.dispose();
    super.dispose();
  }

  void go(int index) {
    FocusScope.of(context).unfocus();
    setState(() {
      tab = index;
      error = null;
    });
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  void notify(String text) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> run(
    String action, {
    Map values = const {},
    bool quiet = false,
  }) async {
    if (busy) return;
    busy = true;
    if (!quiet) setState(() => error = null);
    try {
      final old = step;
      final result = action == 'restore'
          ? await api.restore()
          : await api.call(action, values);
      final next = ['read', 'restore', 'delete'].contains(action)
          ? result
          : await api.call('read');
      if (!mounted) return;
      data = action == 'delete' ? {} : next;
      if (action == 'delete' || action == 'cancel') {
        for (final f in fields.values) {
          f.clear();
        }
        destination = null;
        photo = ticket = null;
        women = driver = woman = false;
        bags = 1;
        registration = false;
        go(0);
      }
      if (action == 'submit') {
        photo = ticket = null;
      }
      if (action == 'report') notify('Report sent to the admin.');
      if (action == 'share') notify('Family link ready to copy.');
      if (action == 'restore' && trip != null) {
        destination = trip!['area'];
        bags = trip!['bags'];
        women = trip!['women'];
        driver = trip!['driver'];
        field('Flight number').text = trip!['flight'];
        arrival = DateTime.fromMillisecondsSinceEpoch(
          trip!['time'],
          isUtc: true,
        ).add(const Duration(minutes: 330));
        go(ride == null ? 1 : 2);
      }
      if (action == 'register') {
        registration = false;
        go(0);
      }
      if (action == 'post') go(ride == null ? 1 : 2);
      if (step > old && action != 'restore') {
        HapticFeedback.selectionClick();
        widget.preview.play('sounds/${_Journey.sounds[step - 1]}.wav');
        if (step >= 2) go(2);
      }
      if (old >= 2 && step == 1) go(1);
      error = null;
    } catch (e) {
      if (mounted) {
        if (api.tokens.isEmpty && !loading) data = {};
        error = e is String
            ? e
            : 'Connection interrupted. Check your network and retry.';
        if (!quiet) notify(error!);
      }
    } finally {
      busy = false;
      if (mounted) setState(() => loading = false);
    }
  }

  Widget input(String key, {TextInputType? type, String? hint}) => TextField(
    controller: field(key),
    keyboardType: type,
    decoration: InputDecoration(
      labelText: key,
      hintText: hint,
      border: const OutlineInputBorder(),
    ),
  );
  Widget button(String text, VoidCallback? onTap) =>
      FilledButton(onPressed: busy ? null : onTap, child: Text(text));
  Widget switcher(String title, bool value, ValueChanged<bool> change) =>
      SwitchListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(title),
        value: value,
        onChanged: (v) => setState(() => change(v)),
      );
  String clock(DateTime d) =>
      '${d.day}/${d.month}/${d.year}   ${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')} IST';
  Future<void> choose() async {
    final now = DateTime.now().toUtc().add(const Duration(minutes: 330));
    final date = await showDatePicker(
      context: context,
      firstDate: now.subtract(const Duration(days: 1)),
      lastDate: now.add(const Duration(days: 365)),
      initialDate: arrival.isBefore(now.subtract(const Duration(days: 1)))
          ? now
          : arrival,
    );
    if (date == null || !mounted) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(arrival),
    );
    if (time != null && mounted) {
      setState(
        () => arrival = DateTime.utc(
          date.year,
          date.month,
          date.day,
          time.hour,
          time.minute,
        ),
      );
    }
  }

  Future<void> upload(bool id) async {
    final f = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['jpg', 'jpeg', 'png'],
      withData: true,
    );
    if (f == null || !mounted) return;
    final bytes = f.files.single.bytes;
    if (bytes == null || bytes.length > 1300000) {
      notify('Choose a JPG or PNG under 1.3 MB.');
      return;
    }
    final value =
        'data:image/${bytes.first == 137 ? 'png' : 'jpeg'};base64,${base64Encode(bytes)}';
    setState(() {
      if (id) {
        photo = value;
      } else {
        ticket = value;
      }
    });
  }

  Future<void> confirm(String action) async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(
          action == 'delete'
              ? 'Delete account and trip data?'
              : 'Cancel this trip?',
        ),
        content: const Text('This cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c),
            child: const Text('Back'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Confirm'),
          ),
        ],
      ),
    );
    if (yes == true && mounted) run(action);
  }

  List<Widget> get post => [
    input('Flight number', hint: 'AI 542'),
    OutlinedButton.icon(
      onPressed: choose,
      icon: const Icon(Icons.event),
      label: Text(clock(arrival)),
    ),
    DropdownButtonFormField<String>(
      initialValue: destination,
      decoration: const InputDecoration(labelText: 'Destination'),
      items: [
        for (final a in data['areas'])
          DropdownMenuItem<String>(value: a['id'], child: Text(a['id'])),
      ],
      onChanged: (v) => setState(() => destination = v),
    ),
    Row(
      children: [
        const Expanded(child: Text('Bags', style: printBold)),
        IconButton(
          onPressed: bags > 0 ? () => setState(() => bags--) : null,
          icon: const Icon(Icons.remove),
        ),
        Text('$bags'),
        IconButton(
          onPressed: bags < 4 ? () => setState(() => bags++) : null,
          icon: const Icon(Icons.add),
        ),
      ],
    ),
    switcher('Women only', women, (v) => women = v),
    if (me!['woman'] != true)
      const Text(
        'Women-only rides require admin approval. Request it in Matches after posting.',
      ),
    switcher('Prefer a female driver', driver, (v) => driver = v),
    button(
      trip == null ? 'Find co-riders' : 'Update trip',
      () => run(
        'post',
        values: {
          'flight': field('Flight number').text.trim().toUpperCase(),
          'time': arrival
              .subtract(const Duration(minutes: 330))
              .millisecondsSinceEpoch,
          'bags': bags,
          'area': destination,
          'women': women,
          'driver': driver,
        },
      ),
    ),
    if (trip != null)
      TextButton(
        onPressed: () => confirm('cancel'),
        child: const Text('Cancel trip'),
      ),
  ];
  List<Widget> get matches => trip == null
      ? [button('Post your trip', () => go(0))]
      : [
          if (data['matches'].isEmpty)
            Text(
              trip!['time'] - DateTime.now().millisecondsSinceEpoch <= 900000
                  ? 'No match yet. Consider booking a solo cab.'
                  : 'No matches yet. We’ll keep checking while you’re here.',
            ),
          for (final m in data['matches'])
            Ticket(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final p in m['people'])
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const CircleAvatar(
                        child: Icon(Icons.person_outline),
                      ),
                      title: Text("${p['name']} · ${p['area']}"),
                      subtitle: Text(
                        "${clock(DateTime.fromMillisecondsSinceEpoch(p['time'], isUtc: true).add(const Duration(minutes: 330)))}\n${p['bags']} bags${p['driver'] ? ' · Female driver preferred' : ''}",
                      ),
                    ),
                  button(
                    m['state'] == 'Waiting'
                        ? 'Waiting for acceptance'
                        : m['state'],
                    m['state'] == 'Waiting'
                        ? null
                        : () => run('agree', values: {'id': m['id']}),
                  ),
                ],
              ),
            ),
          const Text(
            'Your unverified email is shared only after everyone accepts. Book your own cab together.',
          ),
          if (!me!['verified']) ...[
            const Text('ID & ticket review', style: printBold),
            if (data['pending'])
              const Text('Waiting for admin review.')
            else ...[
              const Text(
                'Local testing only. Use sample images, never Aadhaar. JPG or PNG under 1.3 MB each.',
              ),
              OutlinedButton(
                onPressed: () => upload(true),
                child: Text(photo == null ? 'Choose ID' : 'ID selected'),
              ),
              OutlinedButton(
                onPressed: () => upload(false),
                child: Text(
                  ticket == null ? 'Choose ticket' : 'Ticket selected',
                ),
              ),
              switcher(
                'Verify me for women-only rides',
                woman,
                (v) => woman = v,
              ),
              button(
                'Submit for review',
                photo != null && ticket != null
                    ? () => run(
                        'submit',
                        values: {
                          'photo': photo,
                          'ticket': ticket,
                          'woman': woman,
                        },
                      )
                    : null,
              ),
            ],
          ],
        ];
  String money(num n) => '₹${(n / 100).toStringAsFixed(2)}';
  Future<void> open(String address) async {
    try {
      if (await launchUrl(Uri.parse(address))) return;
    } catch (_) {}
    if (mounted) notify('No compatible app found.');
  }

  List<Widget> get pickup {
    if (ride == null) return [button('See matches', () => go(1))];
    final r = ride!, id = me!['id'], fare = r['fare'];
    return [
      if (step == 2) ...[
        const Text(
          'Compare PINs in person. Only confirm once everyone is here.',
        ),
        if (!r['confirmed'].contains(id)) ...[
          input('Co-rider PIN', type: TextInputType.number),
          button(
            'Confirm pickup',
            () =>
                run('pin', values: {'pin': field('Co-rider PIN').text.trim()}),
          ),
        ] else
          const Text('Waiting for your co-riders to confirm.'),
      ],
      if (step == 3) ...[
        const Text('Only the rider who paid should enter the actual cab fare.'),
        input(
          'Cab fare (₹)',
          type: const TextInputType.numberWithOptions(decimal: true),
        ),
        input('Your UPI ID'),
        button('Split fare', () {
          final total = field('Cab fare (₹)').text.trim();
          if (!RegExp(r'^\d{1,6}(\.\d{1,2})?$').hasMatch(total)) {
            notify('Enter the fare with up to two decimals.');
            return;
          }
          run(
            'fare',
            values: {
              'amount': (double.parse(total) * 100).round(),
              'upi': field('Your UPI ID').text.trim(),
            },
          );
        }),
      ],
      if (fare != null)
        Ticket(
          tear: true,
          child: Column(
            children: [
              const Text('FARE RECEIPT', style: printLabel),
              Style.gap,
              for (final p in r['people'])
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(p['id'] == id ? 'You' : p['name']),
                  subtitle: Text("${p['km']} km"),
                  trailing: Text(money(p['amount']), style: printBold),
                ),
              const Divider(),
              Text('Total  ${money(fare['amount'])}', style: printBold),
              if (fare['payer'] != id)
                TextButton(
                  onPressed: () => open(
                    Uri(
                      scheme: 'upi',
                      host: 'pay',
                      queryParameters: {
                        'pa': fare['upi'],
                        'am':
                            (r['people'].firstWhere(
                                      (p) => p['id'] == id,
                                    )['amount'] /
                                    100)
                                .toStringAsFixed(2),
                        'cu': 'INR',
                      },
                    ).toString(),
                  ),
                  child: Text("Pay ${fare['upi']} by UPI"),
                ),
            ],
          ),
        ),
      if (step == 4) button('I reached home', () => run('home')),
      if (step == 5) const Text('Your co-riders have been notified.'),
      for (final p in r['people'])
        if (p['id'] != id) ...[
          Text(p['name'], style: printBold),
          SelectableText(
            p['email'] != null
                ? "${p['email']} (unverified)"
                : "+91 ${p['phone']}",
          ),
          Wrap(
            children: [
              TextButton(
                onPressed: () =>
                    run('report', values: {'id': p['id'], 'reason': 'No-show'}),
                child: const Text('Report no-show'),
              ),
              TextButton(
                onPressed: () => run('block', values: {'id': p['id']}),
                child: const Text('Block'),
              ),
            ],
          ),
          input("Report ${p['name']}"),
          OutlinedButton(
            onPressed: () => run(
              'report',
              values: {
                'id': p['id'],
                'reason': field("Report ${p['name']}").text,
              },
            ),
            child: const Text('Send report'),
          ),
        ],
      if (r['link'] != null)
        SelectableText("${RiderApi.origin}/?family=${r['link']}"),
      OutlinedButton(
        onPressed: () => run('share'),
        child: Text(
          r['link'] == null ? 'Create family link' : 'Replace family link',
        ),
      ),
      TextButton(
        onPressed: () => open('tel:112'),
        child: const Text(
          'Emergency · Call 112',
          style: TextStyle(color: Colors.red),
        ),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final p = widget.preview;
    if (demo) {
      return Scaffold(
        body: SafeArea(
          child: Column(
            children: [
              Row(
                children: [
                  TextButton.icon(
                    onPressed: () => setState(() => demo = false),
                    icon: const Icon(Icons.close),
                    label: const Text('Exit demo'),
                  ),
                  const Expanded(child: Text('Sample riders only')),
                ],
              ),
              Expanded(child: p),
            ],
          ),
        ),
      );
    }
    final title = me == null
        ? (registration ? 'Your details' : 'Share a cab')
        : tab == 3
        ? 'Profile'
        : tab == 0
        ? 'Where to?'
        : tab == 1
        ? 'Going your way'
        : step < 2
        ? 'My ride'
        : _Journey.titles[step];
    final list = <Widget>[
      if (error != null)
        Text(
          error!,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
      if (loading)
        const LinearProgressIndicator()
      else if (me == null) ...[
        if (registration) ...[
          input('Name'),
          input('Email', type: TextInputType.emailAddress),
          const Text(
            'No OTP. Your account stays on this device. Email alone cannot restore it. After everyone accepts, co-riders can see your email.',
          ),
          button(
            'Continue',
            () => run(
              'register',
              values: {
                'name': field('Name').text.trim(),
                'email': field('Email').text.trim(),
              },
            ),
          ),
          TextButton(
            onPressed: () => setState(() => registration = false),
            child: const Text('Back'),
          ),
        ] else ...[
          const Text(
            'Meet passengers landing around the same time. Book a cab together and split the actual fare.',
            style: TextStyle(fontSize: 17, height: 1.45),
          ),
          if (const bool.fromEnvironment('REVIEW_ONLY'))
            const Text('Preview only · Sample riders and fares')
          else
            button('Find a ride', () => setState(() => registration = true)),
          OutlinedButton(
            onPressed: () => setState(() => demo = true),
            child: const Text('Take a test ride'),
          ),
          OutlinedButton.icon(
            onPressed: () => Navigator.of(
              context,
            ).push(MaterialPageRoute<void>(builder: (_) => const DemoVideo())),
            icon: const Icon(Icons.play_circle_outline),
            label: const Text('What’s ab-kar? · 30 sec'),
          ),
        ],
      ] else if (tab == 0)
        ...post
      else if (tab == 1)
        ...matches
      else if (tab == 2)
        ...pickup
      else ...[
        Text(me!['name'], style: printBold),
        SelectableText(me!['email'] ?? ''),
        Text(me!['verified'] ? 'Ticket approved' : 'Ticket not yet approved'),
        const Text('Privacy', style: printBold),
        const Text(
          'ab-kar matches passengers. You arrange the cab and payment. Review photos are deleted after review. Family links reveal destination and status for up to 12 hours. Deleting your profile also ends your ride.',
        ),
        OutlinedButton(
          onPressed: () => confirm('delete'),
          child: const Text('Delete account and data'),
        ),
      ],
      if (me?['notice'] != null) Text(me!['notice']),
    ];
    return Scaffold(
      bottomNavigationBar: me == null
          ? null
          : NavigationBar(
              selectedIndex: tab,
              onDestinationSelected: go,
              destinations: const [
                NavigationDestination(
                  icon: Icon(Icons.flight_land),
                  label: 'Trip',
                ),
                NavigationDestination(
                  icon: Icon(Icons.group_outlined),
                  label: 'Matches',
                ),
                NavigationDestination(
                  icon: Icon(Icons.local_taxi_outlined),
                  label: 'My ride',
                ),
                NavigationDestination(
                  icon: Icon(Icons.person_outline),
                  label: 'Profile',
                ),
              ],
            ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 510),
            child: ListView(
              controller: scroll,
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 32),
              children: [
                Row(
                  children: [
                    const Mark(40),
                    const SizedBox(width: 10),
                    const Expanded(child: Text('ab-kar', style: printBold)),
                    if (me != null)
                      IconButton(
                        onPressed: () => run('read'),
                        icon: const Icon(Icons.refresh),
                      ),

                    IconButton(
                      onPressed: () => p.onTheme(dark),
                      icon: Icon(
                        dark
                            ? Icons.light_mode_outlined
                            : Icons.dark_mode_outlined,
                      ),
                    ),
                  ],
                ),
                Style.gap,
                Text(title, style: Style.title),
                Style.gap,
                if (tab != 3)
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: step.toDouble()),
                    duration: MediaQuery.disableAnimationsOf(context)
                        ? Duration.zero
                        : const Duration(milliseconds: 850),
                    curve: Curves.easeInOutCubic,
                    builder: (context, t, _) {
                      final road = (t - 1).clamp(0.0, 1.0);
                      final ink = dark && road < .48
                          ? Colors.white
                          : Style.navy;
                      return Ticket(
                        gold: road,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  road > .5
                                      ? Icons.local_taxi
                                      : Icons.flight_takeoff,
                                  color: ink,
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    road > .5
                                        ? 'TAXI PASS'
                                        : t > .5
                                        ? 'ARRIVALS'
                                        : 'BOARDING PASS',
                                    style: printLabel.copyWith(color: ink),
                                  ),
                                ),
                                Text(
                                  trip?['flight'] ?? 'HYD',
                                  style: printLabel.copyWith(color: ink),
                                ),
                              ],
                            ),
                            PassRoute(
                              destination: tab == 0
                                  ? destination ?? 'Hyderabad'
                                  : trip?['area'] ?? 'Hyderabad',
                              road: road,
                              location: .17 + t * .15,
                            ),
                            if (ride != null)
                              Text(
                                "Arrivals ${ride!['point']}    ·    PIN ${ride!['pin']}",
                                style: printBold.copyWith(color: ink),
                              ),
                          ],
                        ),
                      );
                    },
                  ),
                Style.gap,
                AnimatedSwitcher(
                  duration: MediaQuery.disableAnimationsOf(context)
                      ? Duration.zero
                      : const Duration(milliseconds: 260),
                  child: Column(
                    key: ValueKey('$tab-$step-$registration'),
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (final w in list) ...[w, Style.gap],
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



part of 'main.dart';

class RiderApi {
  static const storage = FlutterSecureStorage();
  static const origin = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'http://127.0.0.1:3107',
  );
  Map tokens = {};
  Future<void> save(Map value) async {
    tokens = value;
    if (value.isEmpty) {
      await storage.delete(key: 'rider');
    } else {
      await storage.write(key: 'rider', value: jsonEncode(value));
    }
  }

  Future<Map> restore() async {
    tokens = jsonDecode(await storage.read(key: 'rider') ?? '{}');
    return tokens.isEmpty ? {} : call('read');
  }

  Future<Map> call(String action, [Map fields = const {}]) async {
    final key = tokens[action == 'refresh' ? 'refresh' : 'access'];
    final response = await http
        .post(
          kIsWeb ? Uri.base.resolve('/api/v1') : Uri.parse('$origin/api/v1'),
          headers: {
            'content-type': 'application/json',
            'x-abkar': '1',
            if (key != null) 'authorization': 'Bearer $key',
          },
          body: jsonEncode({'action': action, ...fields}),
        )
        .timeout(const Duration(seconds: 20));
    if (response.statusCode >= 500) throw 'Service unavailable. Please retry.';
    final Map data = jsonDecode(utf8.decode(response.bodyBytes));
    if (data['error'] != null) throw data['error'].toString();
    if (data['guest'] == true && action != 'delete') {
      if (action != 'refresh' && tokens['refresh'] != null) {
        await call('refresh');
        return call(action, fields);
      }
      await save({});
      throw 'Session expired. Start a new profile.';
    }
    if (data['access'] != null) {
      await save(data);
    }
    if (action == 'delete') {
      await save({});
    }
    return data;
  }
}

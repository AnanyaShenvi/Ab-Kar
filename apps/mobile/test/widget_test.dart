import 'package:ab_kar/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('opens in 5.54 seconds, switches themes without sound controls', (
    t,
  ) async {
    await t.pumpWidget(const AbKar(demoOnly: true, enableAudio: false));
    expect(find.byType(Preview), findsNothing);
    await t.pump(const Duration(milliseconds: 5540));
    await t.pumpAndSettle();
    expect(find.byType(Preview), findsOneWidget);
    await t.tap(find.byTooltip('Dark mode'));
    await t.pumpAndSettle();
    expect(find.byTooltip('Light mode'), findsOneWidget);
    expect(find.text('Replay with sound'), findsNothing);
  });
  testWidgets('320px reduced motion goes straight to components', (t) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    t.binding.platformDispatcher.accessibilityFeaturesTestValue =
        const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(
      t.binding.platformDispatcher.clearAccessibilityFeaturesTestValue,
    );
    await t.pumpWidget(const AbKar(demoOnly: true, enableAudio: false));
    expect(find.byType(Preview), findsOneWidget);
    await t.scrollUntilVisible(find.text('Reduced motion enabled'), 120);
    await t.pumpAndSettle();
    expect(find.text('Reduced motion enabled'), findsOneWidget);
    expect(t.takeException(), isNull);
  });
  testWidgets('one tap per stage and a restart resets the sample ride', (
    t,
  ) async {
    t.view.physicalSize = const Size(390, 844);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    await t.pumpWidget(const AbKar(demoOnly: true, enableAudio: false));
    await t.pumpAndSettle();
    await t.pumpAndSettle();
    for (final action in [
      'Find co-riders',
      'Accept match',
      'Confirm pickup',
      'Split sample fare',
      'I reached home',
      'Restart journey',
    ]) {
      await t.tap(find.text(action));
      await t.pumpAndSettle();
      if (action == 'I reached home') {
        expect(find.textContaining('REACHED HOME SAFELY'), findsOneWidget);
      }
      if (action == 'Split sample fare') {
        expect(find.text('₹320.00'), findsOneWidget);
        expect(find.text('₹340.00'), findsOneWidget);
      }
    }
    expect(find.text('Find co-riders'), findsOneWidget);
  });
  testWidgets(
    'narrow screen fare validation, savings and exact rounded shares',
    (t) async {
      t.view.physicalSize = const Size(320, 640);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.resetPhysicalSize);
      addTearDown(t.view.resetDevicePixelRatio);
      await t.pumpWidget(const AbKar(demoOnly: true, enableAudio: false));
      await t.pumpAndSettle();
      Future<void> tap(String text) async {
        await t.tap(find.text(text));
        await t.pumpAndSettle();
      }

      await tap('Find co-riders');
      await tap('Accept match');
      await tap('Confirm pickup');
      await t.enterText(find.byType(TextFormField).first, '-200');
      await tap('Split sample fare');
      expect(find.textContaining('Enter ₹'), findsOneWidget);
      await t.enterText(find.byType(TextFormField).first, '660.01');
      await t.enterText(find.byType(TextFormField).last, '500');
      await tap('Split sample fare');
      expect(find.text('₹320.00'), findsOneWidget);
      expect(find.text('₹340.01'), findsOneWidget);
      expect(find.text('₹180.00'), findsOneWidget);
      await tap('I reached home');
      expect(find.textContaining('REACHED HOME SAFELY'), findsOneWidget);
    },
  );
}

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:krishna_events_admin/main.dart';

void main() {
  testWidgets('Shows friendly setup notice on narrow screen without overflow',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    await tester.pumpWidget(const KrishnaEventsAdminApp(appConnected: false));
    expect(find.text('App Setup Needed'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Sign-in screen fits cleanly on narrow 320px screen',
      (WidgetTester tester) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);

    await tester.pumpWidget(
      const MaterialApp(home: HostSignInScreen()),
    );
    expect(find.text('Krishna Events Host'), findsOneWidget);
    expect(find.text('Continue with Google'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}

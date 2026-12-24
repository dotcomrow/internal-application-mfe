import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_internal/android_push_enrollment.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

class _Services implements ModuleServices {
  final requests = <Map<String, dynamic>>[];
  final receipts = <String, Map<String, dynamic>>{};

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    final request = variables['input'] as Map<String, dynamic>;
    requests.add(request);
    final id = request['request_id'] as String;
    receipts[id] = request['operation'] == 'configure'
        ? {
            'available': true,
            'options': {'packageId': 'systems.suncoast.internal.preview'},
          }
        : {'enrolled': true};
    return {
      'publish_async_request': {'request_id': id},
    };
  }

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) async* {
    final id = variables['operationId'];
    yield {
      'graphql_client_async_messages': [
        {
          'request_id': id,
          'status': 'succeeded',
          'response_payload': receipts[id],
        },
      ],
    };
  }
}

void main() {
  testWidgets('confirms Android enrollment only after native acceptance', (
    tester,
  ) async {
    final services = _Services();
    const channel = MethodChannel('systems.suncoast.internal/android-push');
    final calls = <String>[];
    var nativeAccepted = false;
    const install = '12345678-1234-4234-9234-123456789012';
    const fid = 'c234567890123456789012';
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    messenger.setMockMethodCallHandler(channel, (call) async {
      calls.add(call.method);
      return switch (call.method) {
        'alreadyEnrolled' => false,
        'requestPermission' => true,
        'register' => {'installationId': install, 'firebaseId': fid},
        'accept' => nativeAccepted,
        _ => null,
      };
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: AndroidPushEnrollment(
            services: services,
            releaseChannel: 'preview',
            child: const Text('Internal'),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(calls, ['alreadyEnrolled']);
    await tester.tap(find.text('Enable'));
    await tester.pumpAndSettle();
    expect(calls, [
      'alreadyEnrolled',
      'requestPermission',
      'register',
      'accept',
    ]);
    expect(
      find.text('Could not enroll this device. Try again.'),
      findsOneWidget,
    );

    nativeAccepted = true;
    await tester.tap(find.text('Enable'));
    await tester.pumpAndSettle();
    expect(calls.skip(4), ['requestPermission', 'register', 'accept']);
    expect(services.requests.map((request) => request['handler']).toSet(), {
      'native-notification-devices-preview',
    });
    expect(services.requests.last['payload'], {
      'installationId': install,
      'firebaseId': fid,
    });
    expect(find.text('Enable'), findsNothing);
  });
}

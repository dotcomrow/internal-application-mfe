import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_flutter_shell/suncoast_flutter_shell.dart';
import 'package:suncoast_internal/compiled_modules.dart';
import 'package:suncoast_internal/main.dart';

class _OperationShell implements ShellServices {
  final events = StreamController<Map<String, dynamic>>();
  final requests = <Map<String, dynamic>>[];
  final cancels = <String>[];
  String? lastId;

  @override
  bool get supportsSignIn => true;
  @override
  Future<void> signIn() async {}
  @override
  void signOut() {}

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    switch (operationName) {
      case 'InternalOperationHistory':
        expect(document, contains('graphql_client_async_messages'));
        expect(variables['limit'], 26);
        return {'graphql_client_async_messages': []};
      case 'SubmitInternalProbe':
        expect(document, contains('publish_async_request'));
        final input = variables['input'] as Map<String, dynamic>;
        lastId = input['request_id'] as String;
        requests.add(input);
        return {
          'publish_async_request': {'request_id': lastId, 'status': 'accepted'},
        };
      case 'InternalOperationResult':
        return {
          'graphql_client_async_messages': [
            {
              'request_id': variables['id'],
              'response_payload': {
                'echo': {'message': 'Internal operation probe'},
              },
            },
          ],
        };
      case 'CancelInternalProbe':
        expect(document, contains('cancel_async_operation'));
        final id = variables['input']['operation_id'] as String;
        cancels.add(id);
        return {
          'cancel_async_operation': {'operation_id': id, 'status': 'cancelled'},
        };
    }
    throw StateError('Unexpected request: $operationName');
  }

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) {
    expect(operationName, 'InternalOperationActivity');
    expect(document, contains('subscription'));
    return events.stream;
  }

  void publish(String type, String status) {
    events.add({
      'graphql_client_async_messages': [
        {
          'request_id': lastId,
          'operation_type': type,
          'status': status,
          'created_at': '2026-12-23T19:00:00Z',
          'updated_at': '2026-12-23T19:00:01Z',
          'attempt_count': 0,
          'max_attempts': 3,
        },
      ],
    });
  }
}

void main() {
  testWidgets('runs Echo and cancels a delayed probe over the shared runtime', (
    tester,
  ) async {
    final shell = _OperationShell();
    await tester.binding.setSurfaceSize(const Size(320, 820));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    addTearDown(shell.events.close);
    await tester.pumpWidget(
      SuncoastApp(
        profile: internalProfile,
        registeredModules: internalModules,
        shell: shell,
        initiallySignedIn: true,
        configuration: {
          'version': 1,
          'modules': [
            {'id': 'internal.operations', 'label': 'Operations'},
          ],
        },
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Echo success'));
    await tester.pumpAndSettle();
    expect(shell.requests.single['handler'], 'platform-test-worker');
    expect(shell.requests.single['operation'], 'echo');
    expect(
      shell.requests.single['metadata']['operation_type'],
      'internal.operation.probe.echo',
    );
    shell.publish('internal.operation.probe.echo', 'succeeded');
    await tester.pumpAndSettle();
    await tester.tap(find.text('View result'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Internal operation probe'), findsOneWidget);
    await tester.tap(find.text('Close'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Delayed operation'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['payload']['delay_seconds'], 15);
    shell.publish('internal.operation.probe.delay', 'running');
    await tester.pumpAndSettle();
    final cancel = find.widgetWithText(TextButton, 'Cancel probe');
    await tester.ensureVisible(cancel);
    await tester.pumpAndSettle();
    expect(tester.widget<TextButton>(cancel).onPressed, isNotNull);
    await tester.tap(cancel);
    await tester.pumpAndSettle();
    expect(shell.cancels.single, shell.lastId);
    shell.publish('internal.operation.probe.delay', 'cancelled');
    await tester.pumpAndSettle();
    expect(find.text('Cancel probe'), findsNothing);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
  });
}

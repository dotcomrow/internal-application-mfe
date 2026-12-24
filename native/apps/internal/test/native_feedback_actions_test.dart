import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_internal/native_feedback_actions.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

const _id = '12345678-1234-4234-9234-123456789012';

Map<String, String> _sample(String channel) => {
  'releaseChannel': channel,
  'topicId': '63',
  'requestId': _id,
  'message': ' Thanks for the report. ',
};

class _Shell implements ModuleServices {
  Map<String, dynamic>? input;

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    expect(operationName, 'SubmitPlatformOperation');
    input = variables['input'] as Map<String, dynamic>;
    return {
      'publish_async_request': {'request_id': _id, 'status': 'accepted'},
    };
  }

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) async* {
    expect(operationName, 'StreamPlatformOperation');
    expect(variables['operationId'], _id);
    yield {
      'graphql_client_async_messages': [
        {
          'request_id': _id,
          'status': 'succeeded',
          'response_payload': {'reference': '63', 'postId': '100'},
        },
      ],
    };
  }
}

void main() {
  test(
    'native replies preserve the request ID through GraphQL and Kafka',
    () async {
      for (final channel in ['preview', 'production']) {
        final reply = NativeFeedbackReply.read(_sample(channel), channel)!;
        final shell = _Shell();
        final tracking = OperationTracking();
        try {
          await reply.send(shell, tracking);
        } finally {
          tracking.close();
        }
        expect(shell.input?['request_id'], _id);
        expect(shell.input?['handler'], 'signal-$channel-feedback-staff');
        expect(shell.input?['operation'], 'reply');
        expect(shell.input?['payload'], {
          'topicId': '63',
          'message': 'Thanks for the report.',
        });
      }
    },
  );

  test('native replies reject another release channel and oversized text', () {
    expect(NativeFeedbackReply.read(_sample('production'), 'preview'), isNull);
    expect(
      NativeFeedbackReply.read({
        ..._sample('preview'),
        'message': '😀' * 241,
      }, 'preview'),
      isNull,
    );
    expect(
      NativeFeedbackReply.read({
        ..._sample('preview'),
        'topicId': '63\n',
      }, 'preview'),
      isNull,
    );
  });

  testWidgets('rechecks the inbox when Reply arrives during an empty read', (
    tester,
  ) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);
    const channel = MethodChannel('systems.suncoast.internal/feedback-replies');
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    final shell = _Shell();
    final staleRead = Completer<Object?>();
    final acknowledged = <Object?>[];
    var reads = 0;
    messenger.setMockMethodCallHandler(channel, (call) async {
      switch (call.method) {
        case 'nextReply':
          reads++;
          if (reads == 1) return staleRead.future;
          if (reads == 2) return _sample('production');
          return null;
        case 'acknowledgeReply':
          acknowledged.add(call.arguments);
          return null;
        default:
          fail('Unexpected native reply call: ${call.method}');
      }
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: NativeFeedbackActions(
            services: shell,
            releaseChannel: 'production',
            child: const Text('Internal'),
          ),
        ),
      ),
    );
    expect(reads, 1);
    await messenger.handlePlatformMessage(
      channel.name,
      channel.codec.encodeMethodCall(const MethodCall('replyReady')),
      (_) {},
    );
    staleRead.complete(null);
    await tester.pumpAndSettle();

    expect(shell.input?['handler'], 'signal-production-feedback-staff');
    expect(acknowledged, [_id]);
    expect(find.text('Reply sent to Signal.'), findsOneWidget);
  });
}

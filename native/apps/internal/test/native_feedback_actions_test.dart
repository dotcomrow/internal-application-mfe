import 'package:flutter_test/flutter_test.dart';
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
}

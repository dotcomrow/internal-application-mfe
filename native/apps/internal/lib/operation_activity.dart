import 'package:suncoast_module_contract/suncoast_module_contract.dart';

enum OperationProbe {
  echo('Echo success', 'echo', 'echo', 3),
  delay('Delayed operation', 'delay', 'delay', 3),
  failure('Expected failure', 'fail', 'failure', 2);

  const OperationProbe(this.label, this.operation, this.suffix, this.attempts);

  final String label;
  final String operation;
  final String suffix;
  final int attempts;

  String get type => 'internal.operation.probe.$suffix';

  Map<String, Object> get payload => switch (this) {
    echo => {'message': 'Internal operation probe'},
    delay => {
      'delay_seconds': 15,
      'value': 'Cancelable delayed operation probe',
    },
    failure => {'message': 'Expected operation failure for retry validation'},
  };
}

const _recordFields = '''
    request_id operation_type status created_at updated_at expires_at
    attempt_count max_attempts error_payload metadata
''';
const _historyDocument =
    '''
query InternalOperationHistory(\$where: graphql_client_async_messages_bool_exp!, \$limit: Int!) {
  graphql_client_async_messages(where: \$where, order_by: [{created_at: desc}, {request_id: desc}], limit: \$limit) {
    $_recordFields
  }
}''';
const _liveDocument =
    '''
subscription InternalOperationActivity(\$types: [String!]!) {
  graphql_client_async_messages(where: {operation_type: {_in: \$types}}, order_by: [{updated_at: desc}, {request_id: desc}], limit: 25) {
    $_recordFields
  }
}''';
const _resultDocument = r'''
query InternalOperationResult($id: String!) {
  graphql_client_async_messages(where: {request_id: {_eq: $id}}, limit: 1) {
    request_id response_payload
  }
}''';
const _submitDocument = r'''
mutation SubmitInternalProbe($input: json!) {
  publish_async_request(input: $input)
}''';
const _cancelDocument = r'''
mutation CancelInternalProbe($input: json!) { cancel_async_operation(input: $input) }
''';
const _retryDocument = r'''
mutation RetryInternalProbe($input: json!) { retry_async_operation(input: $input) }
''';

final class OperationActivity {
  const OperationActivity(this.services);

  final ModuleServices services;
  static const pageSize = 25;
  static final _types = [
    ...OperationProbe.values.map((probe) => probe.type),
    'internal.platform.app-deployment.queue',
    'internal.platform.app-destroy.queue',
    'internal.platform.notification.queue',
    'internal.platform.runtime-canary.run',
  ];

  Stream<List<OperationEntry>> watch() => services
      .subscribe(_liveDocument, {
        'types': _types,
      }, operationName: 'InternalOperationActivity')
      .map(_entries);

  Future<List<OperationEntry>> history({OperationEntry? before}) async =>
      _entries(
        await services.execute(_historyDocument, {
          'limit': pageSize + 1,
          'where': {
            'operation_type': {'_in': _types},
            if (before != null)
              '_or': [
                {
                  'created_at': {'_lt': before.created},
                },
                {
                  'created_at': {'_eq': before.created},
                  'request_id': {'_lt': before.id},
                },
              ],
          },
        }, operationName: 'InternalOperationHistory'),
      );

  Future<void> submit(OperationProbe probe, String id) async {
    final response = await services.execute(_submitDocument, {
      'input': {
        'request_id': id,
        'handler': 'platform-test-worker',
        'operation': probe.operation,
        'payload': probe.payload,
        'priority': 'normal',
        'expires_at': DateTime.now()
            .toUtc()
            .add(const Duration(minutes: 5))
            .toIso8601String(),
        'metadata': {
          'operation_type': probe.type,
          'operation_version': '1.0.0',
          'module_key': 'internal.operations',
          'max_attempts': probe.attempts,
          'cancelable': probe == OperationProbe.delay,
          'correlation_id': id,
          'result_retention_seconds': 604800,
          'resource': {
            'kind': 'internal.operation-probe',
            'id': id,
            'displayName': probe.label,
          },
        },
      },
    }, operationName: 'SubmitInternalProbe');
    final receipt = response['publish_async_request'];
    if (receipt is! Map ||
        receipt['request_id'] != id ||
        !const {'accepted', 'duplicate'}.contains(receipt['status'])) {
      throw OperationPending(id);
    }
  }

  Future<Object?> result(String id) async {
    final response = await services.execute(_resultDocument, {
      'id': id,
    }, operationName: 'InternalOperationResult');
    final rows = response['graphql_client_async_messages'];
    if (rows is! List ||
        rows.isEmpty ||
        rows.first is! Map ||
        rows.first['request_id'] != id) {
      throw const GraphqlFailure();
    }
    return rows.first['response_payload'];
  }

  Future<void> lifecycle(OperationEntry entry, {required bool retry}) async {
    if (retry ? !entry.canRetry : !entry.canCancel) {
      throw const GraphqlFailure();
    }
    final response = await services.execute(
      retry ? _retryDocument : _cancelDocument,
      {
        'input': {'operation_id': entry.id},
      },
      operationName: retry ? 'RetryInternalProbe' : 'CancelInternalProbe',
    );
    final receipt =
        response[retry ? 'retry_async_operation' : 'cancel_async_operation'];
    if (receipt is! Map || receipt['operation_id'] != entry.id) {
      throw const GraphqlFailure();
    }
  }

  List<OperationEntry> _entries(Map<String, dynamic> response) {
    final rows = response['graphql_client_async_messages'];
    if (rows is! List) throw const GraphqlFailure();
    return [
      for (final row in rows.whereType<Map<String, dynamic>>())
        if (row['request_id'] is String &&
            row['created_at'] is String &&
            _types.contains(row['operation_type']))
          OperationEntry(row),
    ];
  }
}

final class OperationEntry {
  const OperationEntry(this.row);

  final Map<String, dynamic> row;
  String get id => row['request_id'] as String;
  String get type => row['operation_type'] as String;
  String get created => row['created_at'] as String;
  DateTime get updated =>
      DateTime.tryParse(row['updated_at']?.toString() ?? '') ??
      DateTime.parse(created);
  String get status => row['status']?.toString() ?? 'unknown';
  OperationProbe? get probe =>
      OperationProbe.values.where((value) => value.type == type).firstOrNull;
  String get label =>
      probe?.label ??
      switch (type) {
        'internal.platform.app-deployment.queue' => 'App deployment',
        'internal.platform.app-destroy.queue' => 'App retirement',
        'internal.platform.notification.queue' => 'Notification',
        'internal.platform.runtime-canary.run' => 'Runtime check',
        _ => type,
      };
  int get attempt => row['attempt_count'] as int? ?? 0;
  int get attempts => row['max_attempts'] as int? ?? 1;
  bool get succeeded => status == 'succeeded' || status == 'completed';
  bool get failed =>
      const {'failed', 'error', 'dead-lettered'}.contains(status);
  bool get canCancel =>
      probe == OperationProbe.delay &&
      const {
        'accepted',
        'pending',
        'queued',
        'running',
        'scheduled',
        'retry-scheduled',
      }.contains(status);
  bool get canRetry {
    final expiry = DateTime.tryParse(row['expires_at']?.toString() ?? '');
    return probe != null &&
        (failed || status == 'cancelled') &&
        attempt + 1 < attempts &&
        (expiry == null || expiry.isAfter(DateTime.now()));
  }

  Map get _metadata =>
      row['metadata'] is Map ? row['metadata'] as Map : const {};
  Map get _progress =>
      _metadata['progress'] is Map ? _metadata['progress'] as Map : const {};
  String? get progress => _progress['message'] as String?;
  String? get error => row['error_payload'] is Map
      ? row['error_payload']['message'] as String?
      : null;
}

import 'dart:convert';

import 'package:suncoast_internal_operations/suncoast_internal_operations.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

import 'app_configuration.dart';

part 'billing_configuration_api.dart';
part 'communications_api.dart';
part 'communications_configuration_api.dart';

const deploymentSecretFields = <String, ({String label, bool sensitive})>{
  'tfe_token': (label: 'Terraform Cloud token', sensitive: true),
  'tfe_agent_pool_id': (
    label: 'Terraform Cloud agent pool ID',
    sensitive: false,
  ),
  'tfe_organization': (label: 'Terraform Cloud organization', sensitive: false),
  'cloudflare_token': (label: 'Cloudflare API token', sensitive: true),
  'cloudflare_account_id': (label: 'Cloudflare account ID', sensitive: false),
  'cloudflare_zone_id': (label: 'Cloudflare zone ID', sensitive: false),
  'github_token': (label: 'GitHub token', sensitive: true),
  'github_app_id': (label: 'GitHub App ID', sensitive: false),
  'github_app_installation_id': (
    label: 'GitHub App installation ID',
    sensitive: false,
  ),
  'github_app_private_key': (label: 'GitHub App private key', sensitive: true),
};

const commonDeploymentSecretKeys = [
  'tfe_token',
  'tfe_agent_pool_id',
  'tfe_organization',
  'cloudflare_token',
  'cloudflare_account_id',
  'cloudflare_zone_id',
];

typedef DeploymentSecretsInfo = ({
  String mode,
  Set<String> configured,
  Map<String, String> identifiers,
});

String _secretField(Object? value) => value is String ? value.trim() : '';

String _secretMode(Map values) =>
    values['github_auth_mode'] == 'github_app' ? 'github_app' : 'token';

Set<String> _configuredSecrets(Map values) => {
  for (final key in (values['configured_keys'] as List? ?? const []))
    if (key is String && deploymentSecretFields.containsKey(key)) key,
};

final class InternalPlatform {
  const InternalPlatform(this.services);

  final ModuleServices services;

  static const _appFields =
      'id,app_key,display_name,deployment_status,keycloak_realm,'
      'deployed_source_version,last_deployed_at,preview_hostname';

  Future<List<AppRecord>> loadApps() async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformapps',
      {'fields': _appFields, 'sort': 'keycloak_realm,app_key', 'limit': 500},
    );
    return AppRecord.parseList(rows);
  }

  Future<AppRecord> loadApp(String appId) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformapps',
      {'fields': _appFields, 'filter[id][_eq]': appId, 'limit': 1},
    );
    final app = AppRecord.parseList(rows)
        .where((app) => app.id == appId)
        .firstOrNull;
    if (app == null) throw const GraphqlFailure();
    return app;
  }

  Future<List<AppOrganization>> loadAppOrganizations() async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformorganizations',
      {
        'fields': AppOrganization.fields,
        'sort': 'organization_key',
        'limit': 100,
      },
    );
    return [
      for (final row in rows)
        if (AppOrganization(row).id.isNotEmpty) AppOrganization(row),
    ];
  }

  Future<Map> _readDeploymentSecrets() async {
    final result = _unwrapResult(
      await _action(
        'gravitee_platform_deploy_api_getplatformdeploysecrets',
        {},
      ),
    );
    if (result?['ok'] != true) throw const GraphqlFailure();
    return result!;
  }

  Future<DeploymentSecretsInfo> loadDeploymentSecrets() async {
    final values = await _readDeploymentSecrets();
    return (
      mode: _secretMode(values),
      configured: _configuredSecrets(values),
      identifiers: {
        for (final field in deploymentSecretFields.entries)
          if (!field.value.sensitive)
            field.key: _secretField(values[field.key]),
      },
    );
  }

  Future<void> saveDeploymentSecrets({
    required String originalMode,
    required String mode,
    required Map<String, String> changes,
  }) async {
    final current = await _readDeploymentSecrets();
    if (_secretMode(current) != originalMode) {
      throw const AppEditorFailure(
        'GitHub authentication changed. Reopen Deployment secrets before saving.',
      );
    }
    final requiredKeys = {
      ...commonDeploymentSecretKeys,
      if (mode == 'github_app') ...[
        'github_app_id',
        'github_app_installation_id',
        'github_app_private_key',
      ] else
        'github_token',
    };
    final configured = _configuredSecrets(current);
    final body = <String, String>{
      'github_auth_mode': mode,
      for (final key in deploymentSecretFields.keys)
        key: requiredKeys.contains(key)
            ? _secretField(changes[key] ?? current[key])
            : '',
    };
    final missing = [
      for (final key in requiredKeys)
        if (body[key]!.isEmpty &&
            !(key == 'github_app_private_key' && configured.contains(key)))
          deploymentSecretFields[key]!.label,
    ];
    if (missing.isNotEmpty) {
      throw AppEditorFailure('Enter ${missing.join(', ')} before saving.');
    }
    if (!body['tfe_agent_pool_id']!.startsWith('apool-')) {
      throw const AppEditorFailure(
        'Terraform Cloud agent pool ID must start with apool-.',
      );
    }
    final saved = _unwrapResult(
      await _action('gravitee_platform_deploy_api_saveplatformdeploysecrets', {
        'body': body,
      }),
    );
    if (saved?['ok'] != true) throw const GraphqlFailure();
    final verified = await _readDeploymentSecrets();
    if (_secretMode(verified) != mode ||
        !_configuredSecrets(verified).containsAll(requiredKeys)) {
      throw const AppEditorFailure(
        'Could not verify the saved configuration. Reload before retrying.',
      );
    }
  }

  Future<AppOrganization?> findOrganization(String id) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformorganizations',
      {'fields': AppOrganization.fields, 'filter[id][_eq]': id, 'limit': 1},
    );
    final row = rows.where((row) => row['id'] == id).firstOrNull;
    return row == null ? null : AppOrganization(row);
  }

  Future<void> saveOrganization({
    required String id,
    required AppOrganization? existing,
    required Map<String, dynamic> changes,
  }) async {
    final latest = await findOrganization(id);
    if (latest != null &&
        changes.entries.every(
          (entry) => latest.matches(entry.key, entry.value),
        )) {
      return;
    }
    if (existing == null && latest != null ||
        existing != null &&
            (latest == null ||
                changes.keys.any(
                  (field) =>
                      !existing.matches(field, latest.row[field]) &&
                      !latest.matches(field, changes[field]),
                ))) {
      throw const AppEditorFailure(
        'These settings changed. Reopen the organization before saving.',
      );
    }

    final result = await _action(
      existing == null
          ? 'gravitee_directus_api_createitemsplatformorganizations'
          : 'gravitee_directus_api_updatesingleitemsplatformorganizations',
      {
        if (existing != null) 'path': {'id': id},
        'body': {if (existing == null) 'id': id, ...changes},
      },
    );
    if (_recordItem(result)?['id'] != id) throw const GraphqlFailure();
  }

  Future<AppConfiguration> loadAppConfiguration(String id) async =>
      await _findAppConfiguration(id) ?? (throw const GraphqlFailure());

  Future<AppConfiguration?> _findAppConfiguration(String id) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformapps',
      {
        'fields':
            '${AppConfiguration.fields},deployed_source_version,last_deployed_at',
        'filter[id][_eq]': id,
        'limit': 1,
      },
    );
    final row = rows.where((row) => row['id'] == id).firstOrNull;
    return row == null ? null : AppConfiguration(row);
  }

  Future<AppRecord> saveApp({
    required String id,
    required AppConfiguration? existing,
    required Map<String, dynamic> changes,
  }) async {
    AppConfiguration? latest;
    Object? cmsLink;

    if (existing == null) {
      // The editor keeps its ID across retries. Confirm an earlier write if
      // its response was lost instead of creating a duplicate application.
      latest = await _findAppConfiguration(id);
      if (latest != null) {
        if (changes.entries.every(
          (entry) => latest!.matches(entry.key, entry.value),
        )) {
          return AppRecord.parseList([latest.row]).single;
        }
        throw const AppEditorFailure(
          'This app was already saved. Reopen it in Apps to make more changes.',
        );
      }

      final cmsApps = await _readInventory(
        'gravitee_directus_api_readitemscmsapps',
        {
          'fields': 'id,app_key',
          'filter[app_key][_eq]': changes['app_key'],
          'limit': 1,
        },
      );
      // A nested Directus create commits the logical CMS and deployment
      // records together. An existing CMS record is linked by ID.
      cmsLink = cmsApps.isEmpty
          ? {
              'app_key': changes['app_key'],
              'display_name': changes['display_name'],
              'status': 'active',
            }
          : cmsApps.single['id'];
    } else {
      latest = await loadAppConfiguration(existing.id);
      final app = AppRecord.parseList([latest.row]).single;
      if (app.busy ||
          (await loadDeployments(id)).any((operation) => operation.active)) {
        throw const AppEditorFailure(
          'Wait for the current deployment to finish before editing this app.',
        );
      }
      if (latest.provisioned &&
          !existing.provisioned &&
          changes.keys.any(appRoutingFields.contains)) {
        throw const AppEditorFailure(
          'This app was deployed while you were editing. Reopen it before changing routing.',
        );
      }
      if (changes.keys.any(
        (key) =>
            !existing.matches(key, latest!.row[key]) &&
            !latest.matches(key, changes[key]),
      )) {
        throw const AppEditorFailure(
          'These settings changed while you were editing. Reopen the app before saving.',
        );
      }
      if (changes.isEmpty) return app;
    }

    final result = await _action(
      existing == null
          ? 'gravitee_directus_api_createitemsplatformapps'
          : 'gravitee_directus_api_updatesingleitemsplatformapps',
      {
        if (existing != null) 'path': {'id': id},
        'body': {
          if (existing == null) ...{'id': id, 'cms_app_id': cmsLink},
          ...changes,
        },
      },
    );
    final saved = _recordItem(result);
    if (saved?['id'] != id) throw const GraphqlFailure();
    return AppRecord.parseList([
      {...?latest?.row, ...changes, ...saved!},
    ]).single;
  }

  Future<Map<String, dynamic>> deploy(
    AppRecord app,
    OperationTracking tracking,
  ) => PlatformOperations(services).submit(
    command: InternalCommands.deploy,
    tracking: tracking,
    resourceId: app.id,
    resourceName: app.name,
    payload: {
      'app_id': app.id,
      'app_key': app.key,
      'realm': app.realm,
      'operation_type': app.needsInitialDeployment ? 'create' : 'update',
    },
  );

  Future<void> cancelDeployment(
    AppRecord app,
    DeploymentRecord operation,
  ) async {
    if (operation.id.isEmpty || !operation.active || !operation.isDeployment) {
      throw const GraphqlFailure();
    }
    final result = await _action(
      'gravitee_platform_deploy_api_canceloperation',
      {
        'path': {'id': operation.id},
        'body': {
          'reason': 'Canceled from Internal Apps for ${app.realm}/${app.key}.',
        },
      },
    );
    if (_unwrapResult(result)?['ok'] != true) throw const GraphqlFailure();
  }

  Future<StoreReleaseState> storeReleases(
    AppRecord app,
    StoreMode mode,
    OperationTracking tracking, {
    required StoreChannel channel,
    StoreTarget? store,
  }) async {
    return StoreReleaseState.parse(
      await PlatformOperations(services).submit(
        command: InternalCommands.nativeRelease,
        tracking: tracking,
        resourceId: app.id,
        resourceName: app.name,
        payload: {
          'app_id': app.id,
          'mode': mode.value,
          'channel': channel.name,
          if (store != null) 'store': store.name,
        },
      ),
    );
  }

  static const _deploymentFields =
      'id,app_id.id,operation_type,status,requested_at,started_at,finished_at,date_created';

  Future<List<DeploymentRecord>> loadDeployments(String appId) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformappoperations',
      {
        'fields': _deploymentFields,
        'filter[app_id][_eq]': appId,
        'sort': '-date_created',
        'limit': 30,
      },
    );
    return [
      for (final row in rows)
        if (_appId(row['app_id']) == appId) DeploymentRecord.fromRow(row),
    ];
  }

  Future<DeploymentRecord> loadDeployment(String appId, String id) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformappoperations',
      {
        'fields':
            '$_deploymentFields,execution_provider,terraform_workspace,'
            'terraform_run_id,error_message',
        'filter[app_id][_eq]': appId,
        'filter[id][_eq]': id,
        'limit': 1,
      },
    );
    final row = rows
        .where((row) => _appId(row['app_id']) == appId && row['id'] == id)
        .firstOrNull;
    if (row == null) throw const GraphqlFailure();
    return DeploymentRecord.fromRow(row);
  }

  Future<List<DeploymentStep>> loadDeploymentSteps(
    String appId,
    String operationId,
  ) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemsplatformappoperationsteps',
      {
        'fields':
            'app_id.id,operation_id.id,step_key,step_label,status,sequence,'
            'message,error_message,started_at,finished_at,duration_ms',
        'filter[app_id][_eq]': appId,
        'filter[operation_id][_eq]': operationId,
        'sort': 'sequence,date_created',
        'limit': 100,
      },
    );
    return [
      for (final row in rows)
        if (_appId(row['app_id']) == appId &&
            _appId(row['operation_id']) == operationId &&
            _text(row['step_key']).isNotEmpty)
          DeploymentStep(row),
    ];
  }

  Future<List<Map<String, dynamic>>> _readInventory(
    String action,
    Map<String, Object> query,
  ) async {
    for (final retry in [false, true]) {
      try {
        return _recordRows(await _action(action, {'query': query}));
      } on GraphqlFailure catch (error) {
        // These actions only read data. Never use this retry for writes.
        if (retry || error.kind != GraphqlError.connection) rethrow;
        await Future<void>.delayed(const Duration(milliseconds: 750));
      }
    }
    throw const GraphqlFailure();
  }

  Future<Object?> _action(String action, Map<String, dynamic> input) async {
    final response = await services.execute(
      '''
      mutation PlatformManagementAction(\$input: json!) {
        platformManagementAction: $action(input: \$input)
      }
      ''',
      {'input': input},
      operationName: 'PlatformManagementAction',
      operationTimeout: const Duration(minutes: 2),
    );
    return response['platformManagementAction'];
  }
}

final class AppRecord {
  const AppRecord(
    this.name,
    this.key,
    this.status, {
    this.id = '',
    this.realm = '',
    this.version = '',
    this.lastDeployedAt,
    this.previewHostname = '',
  });

  final String id;
  final String name;
  final String key;
  final String status;
  final String realm;
  final String version;
  final DateTime? lastDeployedAt;
  final String previewHostname;

  bool get busy => const {'queued', 'deploying', 'destroying'}.contains(status);
  bool get needsInitialDeployment =>
      status == 'not_deployed' || status == 'destroyed';

  static List<AppRecord> parseList(Object? value) => [
    for (final row in _recordRows(value))
      if (_text(row['app_key']) case final key when key.isNotEmpty)
        AppRecord(
          _text(row['display_name'], key),
          key,
          _text(row['deployment_status'], 'Unknown'),
          id: _text(row['id']),
          realm: _text(row['keycloak_realm']),
          version: _text(row['deployed_source_version']),
          lastDeployedAt: _date(row['last_deployed_at']),
          previewHostname: _text(row['preview_hostname']),
        ),
  ];
}

final class DeploymentRecord {
  const DeploymentRecord(
    this.type,
    this.status,
    this.date, {
    required this.id,
    this.finished = false,
    this.startedAt,
    this.finishedAt,
    this.provider = '',
    this.workspace = '',
    this.runId = '',
    this.error = '',
  });

  factory DeploymentRecord.fromRow(Map<String, dynamic> row) =>
      DeploymentRecord(
        _text(row['operation_type'], 'Deployment'),
        _text(row['status'], 'Unknown'),
        _date(row['finished_at']) ??
            _date(row['started_at']) ??
            _date(row['requested_at']) ??
            _date(row['date_created']),
        id: _text(row['id']),
        finished: _date(row['finished_at']) != null,
        startedAt: _date(row['started_at']),
        finishedAt: _date(row['finished_at']),
        provider: _text(row['execution_provider']),
        workspace: _text(row['terraform_workspace']),
        runId: _text(row['terraform_run_id']),
        error: _text(row['error_message']),
      );

  final String type;
  final String status;
  final DateTime? date;
  final String id;
  final bool finished;
  final DateTime? startedAt;
  final DateTime? finishedAt;
  final String provider;
  final String workspace;
  final String runId;
  final String error;

  bool get active => !finished && const {'queued', 'running'}.contains(status);
  bool get isDeployment =>
      const {'create', 'update', 'redeploy'}.contains(type);
}

final class DeploymentStep {
  const DeploymentStep(this.row);

  final Map<String, dynamic> row;

  String get label => _text(row['step_label'], _text(row['step_key']));
  String get status => _text(row['status'], 'unknown');
  String get message => _text(row['message']);
  String get error => _text(row['error_message']);
  DateTime? get startedAt => _date(row['started_at']);
  DateTime? get finishedAt => _date(row['finished_at']);
  num? get durationMs =>
      row['duration_ms'] is num ? row['duration_ms'] as num : null;
}

enum StoreTarget {
  android('Android'),
  ios('iOS'),
  macos('macOS'),
  windows('Windows');

  const StoreTarget(this.label);
  final String label;

  static StoreTarget? parse(Object? value) =>
      values.where((target) => target.name == value).firstOrNull;
}

enum StoreChannel {
  preview('Preview'),
  production('Production');

  const StoreChannel(this.label);
  final String label;
}

enum StoreMode {
  list('list'),
  build('build'),
  sign('sign'),
  upload('upload'),
  testflight('testflight'),
  publishProduction('publish-production'),
  batch('batch'),
  productionBatch('production-batch');

  const StoreMode(this.value);
  final String value;

  static StoreMode? parse(Object? value) =>
      values.where((mode) => mode.value == value).firstOrNull;
}

final class StoreOption {
  const StoreOption(this.target, this.modes, this.track, this.artifact);

  final StoreTarget target;
  final Set<StoreMode> modes;
  final String track;
  final String artifact;
}

final class StoreBatchResult {
  const StoreBatchResult(this.target, this.run, this.error);

  final StoreTarget target;
  final StoreRun? run;
  final String? error;
}

final class StoreReleaseState {
  const StoreReleaseState(this.store, this.options, this.runs, this.batch);

  final StoreTarget? store;
  final List<StoreOption> options;
  final List<StoreRun> runs;
  final List<StoreBatchResult> batch;

  static StoreReleaseState parse(Map<String, dynamic> response) {
    final options = response['options'];
    final runs = response['runs'];
    final batch = response['batch'];
    if (options is! List || runs is! List) throw const GraphqlFailure();
    return StoreReleaseState(
      StoreTarget.parse(response['store']),
      [
        for (final row in options.whereType<Map<String, dynamic>>())
          if (StoreTarget.parse(row['store']) case final target?)
            StoreOption(
              target,
              {
                if (row['modes'] case final List modes)
                  for (final mode in modes) ?StoreMode.parse(mode),
              },
              _text(row['track']),
              _text(row['artifact']),
            ),
      ],
      [for (final row in runs) ?StoreRun.parse(row)],
      [
        if (batch is List)
          for (final row in batch.whereType<Map<String, dynamic>>())
            if (StoreTarget.parse(row['store']) case final target?)
              StoreBatchResult(
                target,
                StoreRun.parse(row['run']),
                row['error'] is String ? row['error'] as String : null,
              ),
      ],
    );
  }
}

final class StoreRun {
  const StoreRun(
    this.id,
    this.mode,
    this.status,
    this.conclusion,
    this.createdAt,
  );

  final int id;
  final StoreMode mode;
  final String status;
  final String? conclusion;
  final DateTime? createdAt;

  bool get active => status != 'completed';
  bool get canDownload =>
      !active &&
      conclusion == 'success' &&
      (mode == StoreMode.sign || mode == StoreMode.build);

  Uri get url => Uri.https(
    'github.com',
    '/dotcomrow/cloudflare-shell-template-app/actions/runs/$id',
  );

  static StoreRun? parse(Object? row) {
    if (row is! Map<String, dynamic> ||
        row['id'] is! int ||
        row['status'] is! String) {
      return null;
    }
    final id = row['id'] as int;
    final mode = StoreMode.parse(row['mode']);
    if (id <= 0 || id > 9007199254740991 || mode == null) return null;
    return StoreRun(
      id,
      mode,
      row['status'] as String,
      row['conclusion'] is String ? row['conclusion'] as String : null,
      _date(row['created_at']),
    );
  }
}

Map? _unwrapResult(Object? value) {
  for (var depth = 0; depth < 6; depth++) {
    if (value is String) {
      try {
        value = jsonDecode(value);
      } on FormatException {
        return null;
      }
    }
    if (value is! Map) continue;
    if (value.containsKey('ok')) return value;
    value =
        value['body'] ?? value['response'] ?? value['result'] ?? value['data'];
  }
  return null;
}

Map<String, dynamic>? _recordItem(Object? value) {
  for (var depth = 0; depth < 6; depth++) {
    if (value is String) {
      try {
        value = jsonDecode(value);
      } on FormatException {
        return null;
      }
      continue;
    }
    if (value is List && value.length == 1) {
      value = value.single;
      continue;
    }
    if (value is! Map<String, dynamic>) return null;
    if (value['id'] is String) return value;
    value =
        value['data'] ??
        value['item'] ??
        value['body'] ??
        value['result'] ??
        value['payload'] ??
        value['response'];
  }
  return null;
}

List<Map<String, dynamic>> _recordRows(Object? value) {
  for (var depth = 0; depth < 6; depth++) {
    if (value is List) {
      return value.whereType<Map<String, dynamic>>().toList(growable: false);
    }
    if (value is String) {
      try {
        value = jsonDecode(value);
      } on FormatException {
        break;
      }
      continue;
    }
    if (value is! Map) break;
    for (final key in ['data', 'items', 'records', 'rows']) {
      if (value[key] case final List rows) {
        return rows.whereType<Map<String, dynamic>>().toList(growable: false);
      }
    }
    value =
        value['body'] ??
        value['response'] ??
        value['result'] ??
        value['payload'] ??
        value['data'] ??
        value['items'];
  }
  throw const GraphqlFailure();
}

String _text(Object? value, [String fallback = '']) =>
    value is String && value.trim().isNotEmpty ? value.trim() : fallback;

DateTime? _date(Object? value) =>
    value is String ? DateTime.tryParse(value) : null;

String _appId(Object? value) =>
    value is Map ? _text(value['id']) : _text(value);

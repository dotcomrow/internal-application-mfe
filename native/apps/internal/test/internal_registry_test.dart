import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_flutter_shell/suncoast_flutter_shell.dart';
import 'package:suncoast_internal/compiled_modules.dart';
import 'package:suncoast_internal/main.dart';
import 'package:suncoast_internal_registry/suncoast_internal_registry.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

class _RegistryShell implements ShellServices {
  final requests = <Map<String, dynamic>>[];
  final operations = <String>[];
  final _receipts = <String, Map<String, dynamic>>{};
  final _unavailableRequests = <String>{};
  bool accessDenied = false;
  bool writeAllowed = false;
  bool productionPromotionAllowed = false;
  bool previewUnavailable = false;
  bool publishStarted = false;
  bool registryPromoted = false;
  final writes = <Map<String, dynamic>>[];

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
    expect(operationName, 'SubmitPlatformOperation');
    expect(document, contains('publish_async_request'));
    final input = variables['input'] as Map<String, dynamic>;
    expect(input['handler'], 'platform-operation-worker');
    if (accessDenied) throw const GraphqlFailure(GraphqlError.denied);
    final payload = input['payload'] as Map<String, dynamic>;
    requests.add(payload);
    final operation = input['operation'] as String;
    operations.add(operation);
    final requestId = input['request_id'] as String;
    if (previewUnavailable &&
        operation == 'platform.registry.preview.inventory.read') {
      _unavailableRequests.add(requestId);
      return {
        'publish_async_request': {'request_id': requestId},
      };
    }
    final modules = payload['collection'] == 'modules';
    if (payload['collection'] == 'keycloak-app-accounts') {
      final realm = payload['filter'];
      _receipts[requestId] = {
        'items': [
          {
            'client_id': '$realm-fixture-${payload['offset']}',
            'display_name': '',
            'enabled': realm == 'internal',
            'service_account_enabled': true,
          },
        ],
        'has_more': payload['offset'] == 0,
      };
      return {
        'publish_async_request': {'request_id': requestId},
      };
    }
    if (operation == 'platform.registry.auth-app.update' ||
        operation == 'platform.registry.mfe.promote' ||
        operation == 'platform.registry.mfe.promote-production') {
      expect(
        operation == 'platform.registry.mfe.promote-production'
            ? productionPromotionAllowed
            : writeAllowed,
        isTrue,
      );
      writes.add(payload);
      if (operation == 'platform.registry.mfe.promote-production') {
        registryPromoted = true;
      }
      _receipts[requestId] = {'ok': true};
      return {
        'publish_async_request': {'request_id': requestId},
      };
    }
    if (operation == 'platform.registry.mfe.release') {
      final mode = payload['mode'];
      if (mode == 'publish') publishStarted = true;
      _receipts[requestId] = {
        'managed': true,
        if (publishStarted)
          'run': {'id': 91, 'status': 'completed', 'conclusion': 'success'},
        if (publishStarted)
          'release': {
            'version': 'sha-aabbccddeeff',
            'preview_published': true,
            'production_published': registryPromoted,
          },
        if (mode == 'rollout') ...{
          'module_version': 'sha-aabbccddeeff',
          'changed': 4,
          'channels': [
            {'channel': 'preview', 'bindings': 3},
            {'channel': 'prod', 'bindings': 1},
          ],
        },
      };
      return {
        'publish_async_request': {'request_id': requestId},
      };
    }
    if (operation == 'platform.registry.detail.read' ||
        operation == 'platform.registry.preview.detail.read') {
      _receipts[requestId] = modules
          ? {
              'allowed_actions': [
                if (writeAllowed) 'mfe.promote',
                if (productionPromotionAllowed) 'mfe.promote-production',
              ],
              'versions': [
                {
                  'module_version': 'older-release',
                  'channel': 'prod',
                  'published_at': '2026-12-20T14:00:00Z',
                },
                if (writeAllowed || productionPromotionAllowed)
                  {
                    'module_version': 'preview-only-release',
                    'channel': 'preview',
                  },
              ],
              'total': 11,
              'has_more': payload['offset'] == 0,
            }
          : {
              if (writeAllowed) 'allowed_actions': ['auth-app.update'],
              'item': {
                'slug': 'example',
                'display_name': 'Example app',
                'enabled': true,
                'updated_at': '2026-12-20T09:11:00.001Z',
                'base_url': 'https://example.test',
                'base_urls': [
                  'https://example.test',
                  'https://preview.example.test',
                ],
              },
            };
      return {
        'publish_async_request': {'request_id': requestId},
      };
    }
    expect(
      operation,
      isIn([
        'platform.registry.inventory.read',
        'platform.registry.preview.inventory.read',
      ]),
    );
    _receipts[requestId] = {
      'items': [
        if (modules)
          {
            'module_key': 'signal.research',
            'latest_version_preview': '1.2.3',
            'latest_version_prod': '1.2.0',
          }
        else if (payload['filter'] != 'disabled')
          {'slug': 'example', 'display_name': 'Example app', 'enabled': true},
      ],
      'total': modules ? 21 : (payload['filter'] == 'disabled' ? 0 : 1),
      'has_more': modules && payload['offset'] == 0,
    };
    return {
      'publish_async_request': {'request_id': requestId},
    };
  }

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) async* {
    expect(operationName, 'StreamPlatformOperation');
    final id = variables['operationId'] as String;
    if (_unavailableRequests.contains(id)) {
      await Future<void>.delayed(const Duration(milliseconds: 10));
    }
    yield {
      'graphql_client_async_messages': [
        {
          'request_id': id,
          'status': _unavailableRequests.contains(id) ? 'failed' : 'succeeded',
          'response_payload': _receipts[id],
        },
      ],
    };
  }
}

Future<void> _open(
  WidgetTester tester,
  _RegistryShell shell,
  String id, {
  bool production = false,
}) async {
  await tester.binding.setSurfaceSize(const Size(320, 800));
  addTearDown(() => tester.binding.setSurfaceSize(null));
  await tester.pumpWidget(
    SuncoastApp(
      shell: shell,
      initiallySignedIn: true,
      profile: internalProfile,
      registeredModules: {
        ...internalModules,
        if (production)
          'internal.mfes': (
            label: 'MFEs',
            build: (services) => InternalRegistry(
              services: services,
              collection: RegistryCollection.modules,
              allowProductionPromotion: true,
            ),
          ),
      },
      configuration: {
        'version': 1,
        'modules': [
          {'id': 'internal.$id', 'label': id},
        ],
      },
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('MFEs shows both channels and sends search and page requests', (
    tester,
  ) async {
    final shell = _RegistryShell();
    await _open(tester, shell, 'mfes');
    expect(find.text('signal.research'), findsOneWidget);
    expect(find.text('Preview 1.2.3'), findsOneWidget);
    expect(find.text('Production 1.2.0'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'signal');
    await tester.tap(find.byTooltip('Search'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Preview'));
    await tester.pumpAndSettle();
    expect(shell.requests.last, {
      'collection': 'modules',
      'filter': 'preview',
      'query': 'signal',
      'limit': 20,
      'offset': 0,
    });
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['offset'], 20);
  });

  testWidgets('Auth shows registry apps and filters enabled state', (
    tester,
  ) async {
    final shell = _RegistryShell();
    await _open(tester, shell, 'auth');
    expect(find.text('Example app'), findsOneWidget);
    await tester.tap(find.text('Disabled'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['collection'], 'auth-apps');
    expect(shell.requests.last['filter'], 'disabled');
    expect(find.text('No Auth apps found.'), findsOneWidget);
  });

  testWidgets('Auth lists live Keycloak clients by realm and page', (
    tester,
  ) async {
    final shell = _RegistryShell();
    await _open(tester, shell, 'auth');
    await tester.tap(find.text('Keycloak app accounts'));
    await tester.pumpAndSettle();
    expect(find.text('internal-fixture-0'), findsOneWidget);
    expect(find.text('Service account enabled'), findsOneWidget);
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['offset'], 20);
    expect(find.text('internal-fixture-20'), findsOneWidget);
    await tester.tap(find.text('External'));
    await tester.pumpAndSettle();
    expect(shell.requests.last, {
      'collection': 'keycloak-app-accounts',
      'filter': 'external',
      'query': '',
      'limit': 20,
      'offset': 0,
    });
    expect(find.text('external-fixture-0'), findsOneWidget);
    expect(find.text('Disabled'), findsOneWidget);
    expect(find.text('internal-fixture-20'), findsNothing);
    expect(shell.writes, isEmpty);
    await tester.tap(find.text('Auth apps'));
    await tester.pumpAndSettle();
    expect(find.text('Example app'), findsOneWidget);
  });

  testWidgets('Auth opens the saved registration and its URLs', (tester) async {
    final shell = _RegistryShell();
    await _open(tester, shell, 'auth');
    await tester.tap(find.text('Example app'));
    await tester.pumpAndSettle();
    expect(shell.requests.last, {'collection': 'auth-apps', 'key': 'example'});
    expect(find.text('https://example.test'), findsOneWidget);
    expect(find.text('https://preview.example.test'), findsOneWidget);
    expect(find.text('Edit registration'), findsNothing);
  });

  testWidgets(
    'managed MFE release promotes the exact version before updating CMS',
    (tester) async {
      final shell = _RegistryShell()..productionPromotionAllowed = true;
      await _open(tester, shell, 'mfes', production: true);
      await tester.tap(find.text('signal.research'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Build and roll out'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Build and publish'));
      await tester.pumpAndSettle();
      expect(shell.publishStarted, isFalse);
      await tester.tap(
        find.widgetWithText(FilledButton, 'Build and publish').last,
      );
      await tester.pumpAndSettle();
      expect(shell.publishStarted, isTrue);
      await tester.tap(find.text('Refresh release'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Include Production'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Roll out'));
      await tester.pumpAndSettle();
      expect(shell.registryPromoted, isFalse);
      await tester.tap(find.widgetWithText(FilledButton, 'Roll out'));
      await tester.pumpAndSettle();
      expect(shell.operations.sublist(shell.operations.length - 3), [
        'platform.registry.mfe.promote-production',
        'platform.registry.mfe.release',
        'platform.registry.mfe.release',
      ]);
      expect(shell.requests[shell.requests.length - 2], {
        'module_key': 'signal.research',
        'mode': 'rollout',
        'run_id': 91,
        'destination': 'both',
      });
      expect(shell.writes.single['module_version'], 'sha-aabbccddeeff');
      expect(find.textContaining('4 references updated'), findsOneWidget);
    },
  );

  testWidgets('MFEs opens release history and paginates independently', (
    tester,
  ) async {
    final shell = _RegistryShell();
    await _open(tester, shell, 'mfes');
    await tester.tap(find.text('signal.research'));
    await tester.pumpAndSettle();
    expect(find.text('older-release'), findsOneWidget);
    expect(find.byTooltip('Promote older-release'), findsNothing);
    expect(find.textContaining('Production'), findsOneWidget);
    await tester.tap(find.text('More releases'));
    await tester.pumpAndSettle();
    expect(shell.requests.last, {
      'collection': 'modules',
      'key': 'signal.research',
      'offset': 10,
    });
  });

  testWidgets('Internal Preview Auth uses only operational registry reads', (
    tester,
  ) async {
    final shell = _RegistryShell()..writeAllowed = true;
    await _open(tester, shell, 'auth');
    expect(find.text('Preview registry'), findsNothing);
    await tester.tap(find.text('Example app'));
    await tester.pumpAndSettle();
    expect(shell.operations, [
      'platform.registry.inventory.read',
      'platform.registry.detail.read',
    ]);
    expect(find.text('Edit registration'), findsNothing);
    expect(shell.writes, isEmpty);
  });

  testWidgets('Registry access denial is distinct from an empty inventory', (
    tester,
  ) async {
    await _open(tester, _RegistryShell()..accessDenied = true, 'auth');
    expect(
      find.text('You do not have access to the registry.'),
      findsOneWidget,
    );
    expect(find.text('No Auth apps found.'), findsNothing);
  });

  testWidgets('Production promotion requires authorization and confirmation', (
    tester,
  ) async {
    final shell = _RegistryShell()..writeAllowed = true;
    await _open(tester, shell, 'mfes', production: true);
    await tester.tap(find.text('signal.research'));
    await tester.pumpAndSettle();
    final promote = find.text('Promote to Production');
    expect(promote, findsNothing);
    shell.productionPromotionAllowed = true;
    await tester.tap(find.text('Refresh'));
    await tester.pumpAndSettle();
    expect(promote, findsOneWidget);
    await tester.ensureVisible(promote);
    await tester.tap(promote);
    await tester.pumpAndSettle();
    expect(find.text('Promote to Production?'), findsOneWidget);
    expect(shell.writes, isEmpty);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(shell.writes, isEmpty);
    await tester.tap(promote);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Promote'));
    await tester.pumpAndSettle();
    expect(
      shell.operations,
      contains('platform.registry.mfe.promote-production'),
    );
    expect(shell.writes.single, {
      'module_key': 'signal.research',
      'module_version': 'preview-only-release',
      'source_channel': 'preview',
      'target_channel': 'prod',
    });
  });

  testWidgets('Internal Preview cannot show the production promotion action', (
    tester,
  ) async {
    final shell = _RegistryShell()..productionPromotionAllowed = true;
    await _open(tester, shell, 'mfes');
    await tester.tap(find.text('signal.research'));
    await tester.pumpAndSettle();
    expect(find.text('preview-only-release'), findsOneWidget);
    expect(find.text('Promote to Production'), findsNothing);
  });

  testWidgets('Internal Preview MFE inventory uses both operational channels', (
    tester,
  ) async {
    final shell = _RegistryShell();
    await _open(tester, shell, 'mfes');
    expect(find.text('Preview registry'), findsNothing);
    await tester.tap(find.text('Production'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['filter'], 'prod');
    await tester.tap(find.text('Preview'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['filter'], 'preview');
    await tester.tap(find.text('signal.research'));
    await tester.pumpAndSettle();
    expect(shell.operations, [
      'platform.registry.inventory.read',
      'platform.registry.inventory.read',
      'platform.registry.inventory.read',
      'platform.registry.detail.read',
    ]);
    expect(find.text('Promote to Production'), findsNothing);
    expect(shell.writes, isEmpty);
  });
}

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_internal_apps/src/app_configuration.dart';
import 'package:suncoast_internal_apps/src/billing_draft.dart';
import 'package:suncoast_internal_apps/src/billing_pages.dart';
import 'package:suncoast_internal_apps/src/platform.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

final _previewPage = <String, dynamic>{
  'id': 'preview-offer',
  'slug': 'signal',
  'name': 'Signal preview',
  'release_channel': 'preview',
  'status': 'draft',
};
final _prodPage = <String, dynamic>{
  ..._previewPage,
  'id': 'prod-offer',
  'release_channel': 'prod',
  'name': 'Signal production',
};

class _BillingServices implements ModuleServices {
  final pages = [
    {..._previewPage},
    {..._prodPage},
  ];
  final reads = <Map<String, dynamic>>[];
  final writes = <Map<String, dynamic>>[];

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    expect(operationName, 'PlatformManagementAction');
    final input = variables['input'] as Map<String, dynamic>;
    if (input case {'query': final Map<String, dynamic> query}) {
      reads.add(query);
      final result = document.contains('readitemscmsbillingsettings')
          ? [
              {
                'id': query['filter[id][_eq]'],
                'billing_origin': 'https://billing-preview.suncoast.systems',
              },
            ]
          : pages;
      return {
        'platformManagementAction': {'data': result},
      };
    }
    writes.add(input);
    final body = input['body'] as Map<String, dynamic>;
    if (document.contains('createitemscmsbillingpages')) pages.add(body);
    return {
      'platformManagementAction': {
        'data': {'id': body['id'] ?? (input['path'] as Map)['id']},
      },
    };
  }

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) => const Stream.empty();
}

void main() {
  test(
    'filters preview and production offers and Stripe settings independently',
    () async {
      final services = _BillingServices();
      final api = InternalPlatform(services);
      expect(
        (await api.billingPages(BillingChannel.preview)).single,
        _previewPage,
      );
      expect(
        (await api.billingPages(BillingChannel.production)).single,
        _prodPage,
      );
      expect(
        (await api.billingSettings(BillingChannel.production))?['id'],
        'prod',
      );
      expect(services.reads[0]['filter[release_channel][_eq]'], 'preview');
      expect(services.reads[1]['filter[release_channel][_eq]'], 'prod');
      expect(services.reads[2]['filter[id][_eq]'], 'prod');

      await expectLater(
        api.saveBillingPage(
          BillingChannel.preview,
          id: _prodPage['id'] as String,
          slug: 'signal',
          original: _prodPage,
          fields: {'name': 'Change production'},
        ),
        throwsA(isA<AppEditorFailure>()),
      );
      expect(services.writes, isEmpty);
    },
  );

  test(
    'edit preserves existing provider entries and additional plan fields',
    () {
      final draft =
          BillingPlanDraft({
              'key': 'one-gb',
              'name': '1 GB',
              'minorAmount': 1000,
              'providerOffers': {
                'stripe': 'price_old',
                'square': 'square_offer',
              },
              'existingField': {'value': true},
            })
            ..stripePrice = 'price_new'
            ..trialDays = '30'
            ..configured = true
            ..rules.add(
              BillingRuleDraft({
                'event': 'subscription_canceled',
                'action': 'run_app_handler',
                'target': 'signal.remove_workspace',
                'inputs': {'retentionDays': 0},
              }),
            );
      final result = draft.values(false, []);
      expect(result['providerOffers'], {
        'stripe': 'price_new',
        'square': 'square_offer',
      });
      expect(result['stripePrice'], 'price_new');
      expect(result['existingField'], {'value': true});
      expect(result['trialDays'], 30);
      expect(result['fulfillmentRules'], [
        {
          'event': 'subscription_canceled',
          'action': 'run_app_handler',
          'target': 'signal.remove_workspace',
          'inputs': {'retentionDays': 0},
        },
      ]);
    },
  );

  testWidgets('creates a Preview draft on a phone layout', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final services = _BillingServices();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: InternalBillingPages(
            services: services,
            channel: BillingChannel.preview,
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Signal preview'), findsOneWidget);
    expect(find.text('Signal production'), findsNothing);
    await tester.tap(find.text('New billing page'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Signup slug'),
      'test-app',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Application name'),
      'New test offer',
    );
    final save = find.text('Save billing page');
    await tester.ensureVisible(save);
    await tester.tap(save);
    await tester.pumpAndSettle();
    expect(find.text('New test offer'), findsOneWidget);
    final body = services.writes.single['body'] as Map;
    expect(body['release_channel'], 'preview');
    expect(body['slug'], 'test-app');
    expect(body['status'], 'draft');
    expect(tester.takeException(), isNull);
  });
}

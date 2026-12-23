import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_flutter_shell/suncoast_flutter_shell.dart';
import 'package:suncoast_internal/compiled_modules.dart';
import 'package:suncoast_internal/main.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

class _BillingShell implements ShellServices {
  final requests = <Map<String, dynamic>>[];
  GraphqlFailure? failure;
  bool invalidResponse = false;

  @override
  bool get supportsSignIn => true;

  @override
  Future<void> signIn() async {}

  @override
  void signOut() {}

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) => throw StateError('Billing uses the existing summary operation.');

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    expect(operationName, 'CloudBillingAction');
    expect(
      document,
      contains('gravitee_cloud_billing_api_hasurafetchcloudbilling'),
    );
    final input =
        (variables['input'] as Map)['body']['input'] as Map<String, dynamic>;
    requests.add(input);
    if (failure case final error?) throw error;
    if (invalidResponse) return {'cloudBillingAction': {}};
    final summary = {
      'currency': input['currency'],
      'periodStart': '2026-12-01',
      'periodEnd': '2026-12-23',
      'totals': {
        'monthToDateCost': 91,
        'forecastCost': 120,
        'budgetMonthly': 100,
      },
      'warnings': ['Another provider did not return a report.'],
      'providerTotals': [
        {
          'providerLabel': 'Example Cloud',
          'monthToDateCost': 91,
          'forecastCost': 120,
        },
      ],
      'services': [
        {
          'serviceId': 'compute',
          'name': 'Example compute',
          'providerLabel': 'Example Cloud',
          'status': 'over-budget',
          'monthToDateCost': 91,
          'forecastCost': 120,
          'budgetMonthly': 100,
          'breakdown': [
            {'label': 'Processing', 'amount': 64},
          ],
        },
      ],
    };
    return {
      'cloudBillingAction': requests.length == 1
          ? summary
          : {'body': jsonEncode(summary)},
    };
  }
}

Widget _app(_BillingShell shell) => SuncoastApp(
  profile: internalProfile,
  registeredModules: internalModules,
  shell: shell,
  initiallySignedIn: true,
  configuration: const {
    'version': 1,
    'modules': [
      {'id': 'internal.billing', 'label': 'Billing'},
    ],
  },
);

void main() {
  for (final width in [320.0, 1100.0]) {
    testWidgets(
      'Cloud Billing reports live and partial values at $width pixels',
      (tester) async {
        await tester.binding.setSurfaceSize(Size(width, 720));
        addTearDown(() => tester.binding.setSurfaceSize(null));
        final shell = _BillingShell();
        await tester.pumpWidget(_app(shell));
        await tester.pumpAndSettle();

        final input = shell.requests.single;
        expect(input['action'], 'summary');
        expect(input['currency'], 'USD');
        expect(input['lookbackDays'], 31);
        expect(input['serviceIds'], '');
        expect(input['from'], matches(r'^\d{4}-\d{2}-01$'));
        expect(
          find.text('Another provider did not return a report.'),
          findsOneWidget,
        );
        expect(find.text('USD 91.00'), findsOneWidget);
        expect(find.text('Unavailable'), findsOneWidget);
        expect(find.text('USD 0.00'), findsNothing);

        await tester.scrollUntilVisible(
          find.text('Example compute').hitTestable(),
          200,
        );
        await tester.tap(find.text('Example compute'));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.text('Processing').hitTestable(),
          140,
        );
        expect(find.text('USD 64.00'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets('applies validated filters and retains them on refresh', (
    tester,
  ) async {
    final shell = _BillingShell();
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Report filters'));
    await tester.pumpAndSettle();
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'eur');
    await tester.enterText(fields.at(1), '400');
    await tester.enterText(fields.at(2), 'compute, edge, compute');
    await tester.ensureVisible(find.text('Apply filters'));
    await tester.tap(find.text('Apply filters'));
    await tester.pumpAndSettle();
    expect(find.text('Enter 1 to 366 days.'), findsOneWidget);
    expect(shell.requests, hasLength(1));

    await tester.enterText(fields.at(1), '45');
    await tester.ensureVisible(find.text('Apply filters'));
    await tester.tap(find.text('Apply filters'));
    await tester.pumpAndSettle();
    expect(shell.requests.last['currency'], 'EUR');
    expect(shell.requests.last['lookbackDays'], 45);
    expect(shell.requests.last['serviceIds'], 'compute,edge');
    expect(shell.requests.last['service_ids'], ['compute', 'edge']);

    FocusManager.instance.primaryFocus?.unfocus();
    await tester.scrollUntilVisible(
      find.text('Refresh').hitTestable(),
      -160,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.text('Refresh'));
    await tester.pumpAndSettle();
    expect(shell.requests, hasLength(3));
    expect(shell.requests[2], shell.requests[1]);
  });

  testWidgets('keeps failures and invalid data distinct from zero cost', (
    tester,
  ) async {
    final shell = _BillingShell()
      ..failure = const GraphqlFailure(GraphqlError.denied);
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    expect(
      find.text('Your account does not have access to cloud billing.'),
      findsOneWidget,
    );
    expect(find.text('Month to date'), findsNothing);

    shell.failure = null;
    shell.invalidResponse = true;
    await tester.tap(find.text('Refresh'));
    await tester.pumpAndSettle();
    expect(
      find.text('Could not load cloud billing. Refresh to try again.'),
      findsOneWidget,
    );
    expect(find.text('USD 0.00'), findsNothing);

    shell.invalidResponse = false;
    await tester.tap(find.text('Refresh'));
    await tester.pumpAndSettle();
    expect(find.text('Month to date'), findsOneWidget);
  });
}

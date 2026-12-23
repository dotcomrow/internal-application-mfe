import 'dart:convert';

import 'package:suncoast_module_contract/suncoast_module_contract.dart';

import 'monitoring_data.dart';

typedef BillingFilters = ({
  String currency,
  int lookbackDays,
  List<String> serviceIds,
});

final class CloudBillingService {
  const CloudBillingService(this.services);

  final ModuleServices services;

  static const _action = r'''
    mutation CloudBillingAction($input: json!) {
      cloudBillingAction: gravitee_cloud_billing_api_hasurafetchcloudbilling(input: $input)
    }
  ''';

  Future<CloudBillingReport> summary(BillingFilters filters) async {
    final end = DateTime.now().toUtc();
    final start = DateTime.utc(end.year, end.month);
    final data = await services.execute(
      _action,
      {
        'input': {
          'body': {
            'input': {
              'action': 'summary',
              'from': start.toIso8601String().substring(0, 10),
              'to': end.toIso8601String().substring(0, 10),
              'currency': filters.currency,
              'lookbackDays': filters.lookbackDays,
              'serviceIds': filters.serviceIds.join(','),
              'service_ids': filters.serviceIds,
            },
          },
        },
      },
      operationName: 'CloudBillingAction',
      operationTimeout: const Duration(seconds: 45),
    );

    final row = _reportBody(data['cloudBillingAction']);
    final totals = record(row?['totals']);
    final serviceRows = row?['services'] ?? row?['items'];
    if (row == null || totals == null || serviceRows is! List) {
      throw const GraphqlFailure();
    }
    return CloudBillingReport(
      currency: billingCurrency(row['currency'], filters.currency),
      reportedAt: DateTime.tryParse(
        text(row['generatedAt'] ?? row['generated_at']),
      ),
      periodStart: text(row['periodStart'] ?? row['period_start']),
      periodEnd: text(row['periodEnd'] ?? row['period_end']),
      totals: totals,
      providers: records(row['providerTotals'] ?? row['provider_totals']),
      services: records(serviceRows),
      warnings: switch (row['warnings']) {
        List values =>
          values
              .map((value) => text(value))
              .where((value) => value.isNotEmpty)
              .toList(),
        _ => const [],
      },
      partial: row['ok'] == false,
    );
  }

  Map<String, dynamic>? _reportBody(Object? value) {
    final envelope = record(value);
    if (envelope == null || !envelope.containsKey('body')) return envelope;
    final payload = envelope['body'];
    if (payload is! String) return record(payload);
    try {
      return record(jsonDecode(payload));
    } on FormatException {
      return null;
    }
  }
}

final class CloudBillingReport {
  const CloudBillingReport({
    required this.currency,
    required this.reportedAt,
    required this.periodStart,
    required this.periodEnd,
    required this.totals,
    required this.providers,
    required this.services,
    required this.warnings,
    required this.partial,
  });

  final String currency;
  final DateTime? reportedAt;
  final String periodStart;
  final String periodEnd;
  final Map<String, dynamic> totals;
  final List<Map<String, dynamic>> providers;
  final List<Map<String, dynamic>> services;
  final List<String> warnings;
  final bool partial;
}

num? billingNumber(Object? value) {
  final number = value is num ? value : num.tryParse(text(value));
  return number?.isFinite == true ? number : null;
}

final _currencyCode = RegExp(r'^[A-Z]{3}$');

String billingCurrency(Object? value, String fallback) {
  final currency = text(value).toUpperCase();
  return _currencyCode.hasMatch(currency) ? currency : fallback;
}

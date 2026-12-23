import 'dart:async';

import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'cloud_billing_service.dart';
import 'monitoring_data.dart';

class InternalCloudBilling extends StatefulWidget {
  const InternalCloudBilling({super.key, required this.services});

  final ModuleServices services;

  @override
  State<InternalCloudBilling> createState() => _InternalCloudBillingState();
}

class _InternalCloudBillingState extends State<InternalCloudBilling> {
  final _form = GlobalKey<FormState>();
  final _currency = TextEditingController(text: 'USD');
  final _lookback = TextEditingController(text: '31');
  final _serviceIds = TextEditingController();
  late final _service = CloudBillingService(widget.services);
  BillingFilters _filters = (currency: 'USD', lookbackDays: 31, serviceIds: []);
  CloudBillingReport? _report;
  GraphqlFailure? _error;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    unawaited(_load(_filters));
  }

  @override
  void dispose() {
    _currency.dispose();
    _lookback.dispose();
    _serviceIds.dispose();
    super.dispose();
  }

  void _applyFilters() {
    if (_form.currentState?.validate() != true) return;
    final filters = (
      currency: billingCurrency(_currency.text, 'USD'),
      lookbackDays: int.parse(_lookback.text.trim()),
      serviceIds: _serviceIds.text
          .split(',')
          .map((id) => id.trim())
          .where((id) => id.isNotEmpty)
          .toSet()
          .toList(),
    );
    unawaited(_load(filters));
  }

  Future<void> _load(BillingFilters filters) async {
    if (_loading) return;
    setState(() {
      _filters = filters;
      _loading = true;
      _report = null;
      _error = null;
    });
    try {
      final report = await _service.summary(filters);
      if (mounted) setState(() => _report = report);
    } on GraphqlFailure catch (error) {
      if (mounted) setState(() => _error = error);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final layout = SuncoastLayout.of(context);
    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: layout.contentWidth),
        child: ListView(
          padding: EdgeInsets.all(layout.pagePadding),
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Cloud Billing',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                ),
                TextButton.icon(
                  onPressed: _loading ? null : () => unawaited(_load(_filters)),
                  icon: const Icon(Icons.refresh),
                  label: const Text('Refresh'),
                ),
              ],
            ),
            _filterPanel(),
            if (_loading)
              const LinearProgressIndicator(
                semanticsLabel: 'Loading cloud billing',
              ),
            if (_error case final error?)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Text(_billingError(error)),
              ),
            if (_report case final report?) _BillingReportView(report: report),
          ],
        ),
      ),
    );
  }

  Widget _filterPanel() => Card(
    child: ExpansionTile(
      title: const Text('Report filters'),
      subtitle: Text(
        '${_filters.currency} · ${_filters.lookbackDays} days · '
        '${_filters.serviceIds.isEmpty ? 'All services' : '${_filters.serviceIds.length} selected'}',
      ),
      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      children: [
        Form(
          key: _form,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextFormField(
                controller: _currency,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(labelText: 'Currency'),
                validator: (value) => billingCurrency(value, '').isEmpty
                    ? 'Enter a three-letter currency code.'
                    : null,
              ),
              TextFormField(
                controller: _lookback,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Lookback days'),
                validator: (value) {
                  final days = int.tryParse(value?.trim() ?? '');
                  return days == null || days < 1 || days > 366
                      ? 'Enter 1 to 366 days.'
                      : null;
                },
              ),
              TextFormField(
                controller: _serviceIds,
                decoration: const InputDecoration(
                  labelText: 'Service IDs',
                  hintText: 'Separate IDs with commas',
                ),
              ),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: FilledButton(
                  onPressed: _loading ? null : _applyFilters,
                  child: const Text('Apply filters'),
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

String _billingError(GraphqlFailure error) => switch (error) {
  GraphqlFailure(kind: GraphqlError.denied) =>
    'Your account does not have access to cloud billing.',
  GraphqlFailure(kind: GraphqlError.session) =>
    'Your session expired. Sign in again to load cloud billing.',
  GraphqlFailure(kind: GraphqlError.timeout) =>
    'The cloud billing service timed out. Refresh to try again.',
  _ => 'Could not load cloud billing. Refresh to try again.',
};

class _BillingReportView extends StatelessWidget {
  const _BillingReportView({required this.report});

  final CloudBillingReport report;

  @override
  Widget build(BuildContext context) {
    final period = [
      report.periodStart,
      report.periodEnd,
    ].where((value) => value.isNotEmpty).join(' to ');
    final reportedAt = report.reportedAt?.toLocal();
    final dates = MaterialLocalizations.of(context);
    final total = report.totals;
    final forecast = _forecast(total);
    final budget = _budget(total);
    final remaining = forecast != null && budget != null
        ? budget - forecast
        : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (period.isNotEmpty || reportedAt != null)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: Text(
              [
                if (period.isNotEmpty) period,
                if (reportedAt != null)
                  'Updated ${dates.formatMediumDate(reportedAt)} at '
                      '${dates.formatTimeOfDay(TimeOfDay.fromDateTime(reportedAt))}',
              ].join(' · '),
            ),
          ),
        if (report.partial || report.warnings.isNotEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Some billing data is unavailable.'),
                  for (final warning in report.warnings)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text(warning),
                    ),
                ],
              ),
            ),
          ),
        LayoutBuilder(
          builder: (context, constraints) {
            const gap = 8.0;
            final columns = constraints.maxWidth >= 760 ? 4 : 2;
            final width =
                (constraints.maxWidth - gap * (columns - 1)) / columns;
            return Wrap(
              spacing: gap,
              runSpacing: gap,
              children: [
                for (final (label, value, detail) in [
                  (
                    'Month to date',
                    _money(context, _current(total), report.currency),
                    null,
                  ),
                  (
                    'Forecast',
                    _money(context, forecast, report.currency),
                    null,
                  ),
                  (
                    'Budget remaining',
                    _money(context, remaining, report.currency),
                    budget == null ? 'No budget set' : null,
                  ),
                  (
                    'Previous month',
                    _money(
                      context,
                      billingNumber(
                        total['previousMonthCost'] ??
                            total['previous_month_cost'],
                      ),
                      report.currency,
                    ),
                    null,
                  ),
                ])
                  SizedBox(
                    width: width,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(label),
                            Text(
                              value,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            if (detail != null) Text(detail),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
        if (billingNumber(
              total['dailyAverageCost'] ?? total['daily_average_cost'],
            )
            case final daily?)
          Padding(
            padding: const EdgeInsets.all(8),
            child: Text(
              'Daily average ${_money(context, daily, report.currency)}',
            ),
          ),
        if (report.providers.isNotEmpty) ...[
          const _SectionTitle('Providers'),
          for (final provider in report.providers)
            _CostCard(row: provider, currency: report.currency),
        ],
        const _SectionTitle('Tracked services'),
        if (report.services.isEmpty)
          const Padding(
            padding: EdgeInsets.all(8),
            child: Text('No tracked services match this report.'),
          ),
        for (final service in report.services)
          _CostCard(row: service, currency: report.currency, isService: true),
      ],
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.label);

  final String label;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(4, 16, 4, 8),
    child: Text(label, style: Theme.of(context).textTheme.titleMedium),
  );
}

class _CostCard extends StatelessWidget {
  const _CostCard({
    required this.row,
    required this.currency,
    this.isService = false,
  });

  final Map<String, dynamic> row;
  final String currency;
  final bool isService;

  @override
  Widget build(BuildContext context) {
    final rowCurrency = billingCurrency(row['currency'], currency);
    final provider = text(
      row['providerLabel'] ?? row['provider_label'],
      text(row['provider'], 'Unknown provider'),
    );
    final service = text(
      row['name'] ?? row['displayName'] ?? row['display_name'],
      text(row['serviceId'] ?? row['service_id'], 'Unnamed service'),
    );
    final status = switch (text(row['status'])) {
      'healthy' => 'Within budget',
      'watch' => 'Watch',
      'over-budget' => 'Over budget',
      _ => 'Unknown status',
    };
    final changes = billingNumber(
      row['costChangePercent'] ?? row['cost_change_percent'],
    );
    final budget = _budget(row);
    final count = billingNumber(row['serviceCount'] ?? row['service_count']);
    final cost = _money(context, _current(row), rowCurrency);
    return Card(
      child: ExpansionTile(
        title: Text(isService ? service : provider),
        subtitle: Text(
          isService
              ? '$provider · $cost month to date · $status'
              : '$cost month to date',
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          _CostDetail(
            label: 'Forecast',
            value: _money(context, _forecast(row), rowCurrency),
          ),
          _CostDetail(
            label: 'Monthly budget',
            value: budget == null
                ? 'Unset'
                : _money(context, budget, rowCurrency),
          ),
          if (!isService && count != null)
            _CostDetail(label: 'Tracked services', value: '$count'),
          if (isService) ...[
            if (changes != null)
              _CostDetail(
                label: 'Cost change',
                value: '${changes.toStringAsFixed(1)}%',
              ),
            for (final (label, value) in [
              ('Environment', row['environment']),
              ('Owner', row['owner']),
              ('Account', row['accountRef'] ?? row['account_ref']),
              ('Region', row['region']),
            ])
              if (text(value).isNotEmpty)
                _CostDetail(label: label, value: text(value)),
            for (final entry in records(row['breakdown'] ?? row['components']))
              _CostDetail(
                label: text(entry['label'] ?? entry['name'], 'Uncategorized'),
                value: _money(
                  context,
                  billingNumber(entry['amount'] ?? entry['cost']),
                  billingCurrency(entry['currency'], rowCurrency),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _CostDetail extends StatelessWidget {
  const _CostDetail({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 4),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(child: Text(label)),
        const SizedBox(width: 8),
        Expanded(child: Text(value, textAlign: TextAlign.end)),
      ],
    ),
  );
}

num? _current(Map<String, dynamic> row) => billingNumber(
  row['monthToDateCost'] ?? row['month_to_date_cost'] ?? row['cost'],
);

num? _forecast(Map<String, dynamic> row) =>
    billingNumber(row['forecastCost'] ?? row['forecast_cost']);

num? _budget(Map<String, dynamic> row) {
  final amount = billingNumber(
    row['budgetMonthly'] ?? row['budget_monthly'] ?? row['budget'],
  );
  return amount != null && amount > 0 ? amount : null;
}

String _money(BuildContext context, num? amount, String currency) =>
    amount == null
    ? 'Unavailable'
    : NumberFormat.currency(
        locale: Localizations.localeOf(context).toString(),
        name: currency,
        symbol: '$currency ',
      ).format(amount);

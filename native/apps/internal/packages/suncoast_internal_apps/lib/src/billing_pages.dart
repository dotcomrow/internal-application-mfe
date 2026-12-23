import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

import 'app_configuration.dart';
import 'billing_draft.dart';
import 'platform.dart';
import 'presentation.dart';
import 'record_id.dart';

class InternalBillingPages extends StatefulWidget {
  const InternalBillingPages({
    super.key,
    required this.services,
    required this.channel,
  });

  final ModuleServices services;
  final BillingChannel channel;

  @override
  State<InternalBillingPages> createState() => _InternalBillingPagesState();
}

class _InternalBillingPagesState extends State<InternalBillingPages> {
  late final _platform = InternalPlatform(widget.services);
  late var _offers = _platform.billingPages(widget.channel);

  void _refresh() => setState(() {
    _offers = _platform.billingPages(widget.channel);
  });

  Future<void> _openOffer(Map<String, dynamic>? original) async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => _BillingOfferEditor(
          platform: _platform,
          channel: widget.channel,
          original: original,
        ),
      ),
    );
    if (mounted && saved == true) _refresh();
  }

  @override
  Widget build(
    BuildContext context,
  ) => FutureBuilder<List<Map<String, dynamic>>>(
    future: _offers,
    builder: (context, snapshot) => _BillingPanel(
      children: [
        Text('Billing pages', style: Theme.of(context).textTheme.headlineSmall),
        Text('${widget.channel.label} signup offers and Stripe setup'),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            FilledButton.icon(
              onPressed: snapshot.hasData ? () => _openOffer(null) : null,
              icon: const Icon(Icons.add),
              label: const Text('New billing page'),
            ),
            OutlinedButton(
              onPressed: () => Navigator.of(context).push<void>(
                MaterialPageRoute(
                  builder: (_) => _StripeSetup(
                    platform: _platform,
                    channel: widget.channel,
                  ),
                ),
              ),
              child: Text('Stripe ${widget.channel.stripeMode} setup'),
            ),
          ],
        ),
        if (snapshot.connectionState != ConnectionState.done)
          const LinearProgressIndicator()
        else if (snapshot.hasError) ...[
          Text(
            appActionError(snapshot.error!, 'Could not load billing pages.'),
          ),
          OutlinedButton(onPressed: _refresh, child: const Text('Retry')),
        ] else if (snapshot.data!.isEmpty)
          const Text('No billing pages in this environment.')
        else
          for (final page in snapshot.data!)
            Card(
              child: ListTile(
                title: Text(billingText(page['name'])),
                subtitle: Text('/signup/${billingText(page['slug'])}'),
                trailing: operationStatus(billingText(page['status'])),
                onTap: () => _openOffer(page),
              ),
            ),
      ],
    ),
  );
}

class _BillingOfferEditor extends StatefulWidget {
  const _BillingOfferEditor({
    required this.platform,
    required this.channel,
    required this.original,
  });

  final InternalPlatform platform;
  final BillingChannel channel;
  final Map<String, dynamic>? original;

  @override
  State<_BillingOfferEditor> createState() => _BillingOfferEditorState();
}

class _BillingOfferEditorState extends State<_BillingOfferEditor> {
  late final _draft = BillingPageDraft(widget.original);
  late final _settings = widget.platform.billingSettings(widget.channel);
  var _saving = false;
  String? _error;

  Future<void> _save() async {
    if (_saving) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final settings = _draft.status == 'published'
          ? await widget.platform.billingSettings(widget.channel)
          : null;
      if (!mounted) return;
      final fields = _draft.values(stripeConfigured: settings != null);
      if (_draft.id.isEmpty) _draft.id = newRecordId();
      await widget.platform.saveBillingPage(
        widget.channel,
        id: _draft.id,
        slug: _draft.slug.trim(),
        original: _draft.original,
        fields: fields,
      );
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = error is AppEditorFailure
            ? error.message
            : appActionError(error, 'Could not save the billing page.');
      });
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(
        widget.original == null ? 'New billing page' : 'Edit billing page',
      ),
    ),
    body: _BillingPanel(
      enabled: !_saving,
      children: [
        Text(widget.channel.label),
        _field(
          'Signup slug',
          _draft.slug,
          (value) => setState(() => _draft.slug = value),
          readOnly: widget.original != null,
        ),
        FutureBuilder<Map<String, dynamic>?>(
          future: _settings,
          builder: (context, snapshot) {
            final origin = billingOrigin(
              billingText(snapshot.data?['billing_origin']),
            );
            final slug = _draft.slug.trim();
            if (origin == null ||
                !RegExp(r'^[a-z][a-z0-9-]{0,62}$').hasMatch(slug)) {
              return const SizedBox.shrink();
            }
            return _CopyDestination(
              label: 'Product button destination',
              destination: '$origin/signup/$slug',
            );
          },
        ),
        _field('Application name', _draft.name, (value) => _draft.name = value),
        _choice(
          'Page status',
          _draft.status,
          billingStatuses,
          (value) => setState(() => _draft.status = value),
        ),
        _field(
          'Signup page description',
          _draft.description,
          (value) => _draft.description = value,
          lines: 3,
        ),
        _field(
          'Directus image file ID',
          _draft.imageId,
          (value) => _draft.imageId = value,
        ),
        _field(
          'Image alternative text',
          _draft.imageAlt,
          (value) => _draft.imageAlt = value,
        ),
        _field(
          'Application URL',
          _draft.appUrl,
          (value) => _draft.appUrl = value,
          keyboard: TextInputType.url,
        ),
        _field(
          'Google Group keys for all plans',
          _draft.groups,
          (value) => _draft.groups = value,
        ),
        Text(
          'Subscription plans',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        for (final plan in _draft.plans)
          _PlanEditor(
            key: ObjectKey(plan),
            plan: plan,
            channel: widget.channel,
            appGroups: () => billingGroups(_draft.groups),
            remove: () => setState(() => _draft.plans.remove(plan)),
          ),
        OutlinedButton.icon(
          onPressed: () =>
              setState(() => _draft.plans.add(BillingPlanDraft(null))),
          icon: const Icon(Icons.add),
          label: const Text('Add plan'),
        ),
        if (_error != null) _BillingError(_error!),
        FilledButton(
          onPressed: _saving ? null : _save,
          child: Text(_saving ? 'Saving…' : 'Save billing page'),
        ),
      ],
    ),
  );
}

class _PlanEditor extends StatefulWidget {
  const _PlanEditor({
    super.key,
    required this.plan,
    required this.channel,
    required this.appGroups,
    required this.remove,
  });

  final BillingPlanDraft plan;
  final BillingChannel channel;
  final List<String> Function() appGroups;
  final VoidCallback remove;

  @override
  State<_PlanEditor> createState() => _PlanEditorState();
}

class _PlanEditorState extends State<_PlanEditor> {
  BillingPlanDraft get _plan => widget.plan;
  List<String>? _preview;
  String? _error;

  void _previewRules() {
    try {
      final groups = {
        ...widget.appGroups(),
        ...billingGroups(_plan.groups),
      }.toList();
      final rules = _plan.fulfillment(groups);
      final grantsAccess =
          groups.isNotEmpty &&
          (rules == null ||
              rules.any((rule) => rule['action'] == 'grant_plan_groups'));
      setState(() {
        _error = null;
        _preview = [
          for (final event in fulfillmentEvents.entries) ...[
            event.value,
            if (rules == null && event.key == 'access_started') ...[
              if (groups.isNotEmpty) 'Grant ${groups.join(', ')}',
              'Record the default onboarding and payment receipt previews',
            ],
            if (grantsAccess && event.key == 'subscription_canceled')
              'Release group grants from this subscription',
            for (final rule in rules ?? const <Map<String, dynamic>>[])
              if (rule['event'] == event.key)
                if (rule['action'] == 'grant_plan_groups')
                  'Grant ${groups.join(', ')}'
                else
                  '${fulfillmentActions[rule['action']]}: ${rule['target']}',
          ],
        ];
      });
    } on AppEditorFailure catch (error) {
      setState(() {
        _error = error.message;
        _preview = null;
      });
    }
  }

  @override
  Widget build(BuildContext context) => Card(
    child: ExpansionTile(
      initiallyExpanded: true,
      maintainState: true,
      title: Text(_plan.name.isEmpty ? 'Subscription plan' : _plan.name),
      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _field('Plan key', _plan.key, (value) => _plan.key = value),
        _field(
          'Plan name',
          _plan.name,
          (value) => setState(() => _plan.name = value),
        ),
        _field(
          'Plan description',
          _plan.description,
          (value) => _plan.description = value,
          lines: 3,
        ),
        _field(
          'Plan allowance',
          _plan.storage,
          (value) => _plan.storage = value,
        ),
        _field(
          'Price (USD)',
          _plan.amount,
          (value) => _plan.amount = value,
          keyboard: const TextInputType.numberWithOptions(decimal: true),
        ),
        _choice(
          'Billing interval',
          _plan.interval,
          billingIntervals,
          (value) => setState(() => _plan.interval = value),
        ),
        _field(
          'Free trial (days)',
          _plan.trialDays,
          (value) => _plan.trialDays = value,
          keyboard: TextInputType.number,
        ),
        const Text('Stripe collects a card when the free trial starts.'),
        _field(
          'Stripe ${widget.channel.stripeMode} Price ID',
          _plan.stripePrice,
          (value) => _plan.stripePrice = value,
        ),
        _field(
          'Plan Google Group keys',
          _plan.groups,
          (value) => _plan.groups = value,
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Use configured fulfillment rules'),
          value: _plan.configured,
          onChanged: (value) => setState(() {
            _plan.configured = value;
            _preview = null;
            _error = null;
          }),
        ),
        if (_plan.configured) ...[
          for (final rule in _plan.rules)
            _RuleEditor(
              key: ObjectKey(rule),
              draft: rule,
              remove: () => setState(() {
                _plan.rules.remove(rule);
                _preview = null;
              }),
            ),
          TextButton.icon(
            onPressed: _plan.rules.length >= 24
                ? null
                : () => setState(() {
                    _plan.rules.add(BillingRuleDraft(null));
                    _preview = null;
                  }),
            icon: const Icon(Icons.add),
            label: const Text('Add rule'),
          ),
        ],
        OutlinedButton(
          onPressed: _previewRules,
          child: const Text('Preview fulfillment'),
        ),
        if (_error != null) _BillingError(_error!),
        if (_preview != null) ...[
          const Text('Fulfillment preview'),
          for (final item in _preview!) Text(item),
        ],
        TextButton(onPressed: widget.remove, child: const Text('Remove plan')),
      ],
    ),
  );
}

class _RuleEditor extends StatefulWidget {
  const _RuleEditor({super.key, required this.draft, required this.remove});

  final BillingRuleDraft draft;
  final VoidCallback remove;

  @override
  State<_RuleEditor> createState() => _RuleEditorState();
}

class _RuleEditorState extends State<_RuleEditor> {
  @override
  Widget build(BuildContext context) {
    final rule = widget.draft;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _choice(
          'When',
          rule.event,
          fulfillmentEvents,
          (value) => setState(() => rule.event = value),
        ),
        _choice(
          'Result',
          rule.action,
          fulfillmentActions,
          (value) => setState(() => rule.action = value),
        ),
        if (rule.action != 'grant_plan_groups') ...[
          _field(
            'Template or handler key',
            rule.target,
            (value) => rule.target = value,
          ),
          _field(
            'Action inputs (JSON object)',
            rule.inputs,
            (value) => rule.inputs = value,
            lines: 3,
          ),
        ],
        TextButton(onPressed: widget.remove, child: const Text('Remove rule')),
      ],
    );
  }
}

class _StripeSetup extends StatefulWidget {
  const _StripeSetup({required this.platform, required this.channel});

  final InternalPlatform platform;
  final BillingChannel channel;

  @override
  State<_StripeSetup> createState() => _StripeSetupState();
}

class _StripeSetupState extends State<_StripeSetup> {
  late Future<Map<String, dynamic>?> _loaded = _load();
  String _origin = '';
  String _portal = '';
  String? _error;
  var _saving = false;

  Future<Map<String, dynamic>?> _load() async {
    final settings = await widget.platform.billingSettings(widget.channel);
    _origin = billingText(settings?['billing_origin']);
    _portal = billingText(settings?['stripe_portal_configuration_id']);
    return settings;
  }

  Future<void> _save(Map<String, dynamic>? original) async {
    if (_saving) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final origin = billingOrigin(_origin);
      if (origin == null) {
        throw const AppEditorFailure(
          'Enter an HTTPS billing origin on a Suncoast Systems subdomain.',
        );
      }
      await widget.platform.saveBillingSettings(
        widget.channel,
        original: original,
        origin: origin,
        portalConfiguration: billingPortalConfiguration(_portal),
      );
      if (mounted) Navigator.of(context).pop();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = error is AppEditorFailure
            ? error.message
            : appActionError(error, 'Could not save Stripe setup.');
      });
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('Stripe ${widget.channel.stripeMode} setup')),
    body: FutureBuilder<Map<String, dynamic>?>(
      future: _loaded,
      builder: (context, snapshot) => _BillingPanel(
        enabled: !_saving,
        children: [
          Text(widget.channel.label),
          if (snapshot.connectionState != ConnectionState.done)
            const LinearProgressIndicator()
          else if (snapshot.hasError) ...[
            Text(
              appActionError(snapshot.error!, 'Could not load Stripe setup.'),
            ),
            OutlinedButton(
              onPressed: () => setState(() => _loaded = _load()),
              child: const Text('Retry'),
            ),
          ] else ...[
            _field(
              'Billing origin',
              _origin,
              (value) => setState(() => _origin = value),
              keyboard: TextInputType.url,
            ),
            _field(
              'Stripe Customer Portal configuration ID',
              _portal,
              (value) => _portal = value,
            ),
            if (billingOrigin(_origin) case final origin?)
              _CopyDestination(
                label: 'Webhook endpoint',
                destination: '$origin/webhooks/stripe',
              ),
            const ExpansionTile(
              title: Text('Stripe webhook events'),
              expandedCrossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('checkout.session.completed'),
                Text('checkout.session.async_payment_succeeded'),
                Text('checkout.session.async_payment_failed'),
                Text('checkout.session.expired'),
                Text('customer.subscription.updated'),
                Text('customer.subscription.deleted'),
                Text('customer.subscription.paused'),
              ],
            ),
            const Text(
              'Enable invoice history and end-of-period cancellation in Stripe Customer Portal.',
            ),
            if (_error != null) _BillingError(_error!),
            FilledButton(
              onPressed: _saving ? null : () => _save(snapshot.data),
              child: Text(_saving ? 'Saving…' : 'Save Stripe setup'),
            ),
          ],
        ],
      ),
    ),
  );
}

class _BillingPanel extends StatelessWidget {
  const _BillingPanel({this.enabled = true, required this.children});

  final bool enabled;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => SafeArea(
    child: SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 720),
          child: IgnorePointer(
            ignoring: !enabled,
            child: Column(
              spacing: 12,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: children,
            ),
          ),
        ),
      ),
    ),
  );
}

class _CopyDestination extends StatelessWidget {
  const _CopyDestination({required this.label, required this.destination});

  final String label;
  final String destination;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 8,
    crossAxisAlignment: WrapCrossAlignment.center,
    children: [
      Text(label),
      SelectableText(destination),
      IconButton(
        tooltip: 'Copy $label',
        onPressed: () async {
          await Clipboard.setData(ClipboardData(text: destination));
          if (context.mounted) {
            ScaffoldMessenger.of(context)
                .showSnackBar(const SnackBar(content: Text('Link copied.')));
          }
        },
        icon: const Icon(Icons.copy),
      ),
    ],
  );
}

class _BillingError extends StatelessWidget {
  const _BillingError(this.message);

  final String message;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Text(
      message,
      style: TextStyle(color: Theme.of(context).colorScheme.error),
    ),
  );
}

Widget _field(
  String label,
  String value,
  ValueChanged<String> change, {
  bool readOnly = false,
  TextInputType? keyboard,
  int lines = 1,
}) => Padding(
  padding: const EdgeInsets.only(bottom: 8),
  child: TextFormField(
    initialValue: value,
    decoration: InputDecoration(
      labelText: label,
      alignLabelWithHint: lines > 1,
    ),
    readOnly: readOnly,
    keyboardType: keyboard,
    maxLines: lines,
    onChanged: change,
  ),
);

Widget _choice(
  String label,
  String value,
  Map<String, String> options,
  ValueChanged<String> change,
) => Padding(
  padding: const EdgeInsets.only(bottom: 8),
  child: DropdownButtonFormField<String>(
    initialValue: options.containsKey(value) ? value : null,
    isExpanded: true,
    decoration: InputDecoration(labelText: label),
    items: [
      for (final option in options.entries)
        DropdownMenuItem(value: option.key, child: Text(option.value)),
    ],
    onChanged: (selected) {
      if (selected != null) change(selected);
    },
  ),
);

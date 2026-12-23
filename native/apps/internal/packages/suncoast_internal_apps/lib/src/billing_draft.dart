import 'dart:convert';
import 'dart:math';

import 'app_configuration.dart';

const billingStatuses = {
  'draft': 'Draft',
  'published': 'Published',
  'archived': 'Archived',
};
const billingIntervals = {'month': 'Monthly', 'year': 'Yearly'};
const fulfillmentEvents = {
  'access_started': 'Access starts',
  'subscription_canceled': 'Cancellation takes effect',
};
const fulfillmentActions = {
  'grant_plan_groups': 'Grant configured Google groups',
  'queue_notification': 'Queue a notification',
  'run_app_handler': 'Queue an application handler',
};

final _slug = RegExp(r'^[a-z][a-z0-9-]{0,62}$');
final _group = RegExp(r'^[a-z0-9][a-z0-9_.@-]{0,253}$', caseSensitive: false);
final _target = RegExp(r'^[a-z][a-z0-9._-]{0,127}$');
final _uuid = RegExp(
  r'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$',
  caseSensitive: false,
);
final _priceId = RegExp(r'^price_[A-Za-z0-9]+$');
final _portalId = RegExp(r'^bpc_[A-Za-z0-9]+$');

String billingText(Object? value) => value is String ? value : '';

String billingUuid() {
  final random = Random.secure();
  final bytes = List.generate(16, (_) => random.nextInt(256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  final hex = bytes
      .map((byte) => byte.toRadixString(16).padLeft(2, '0'))
      .join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-'
      '${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

List<String> billingGroups(String text) {
  final groups = text
      .split(RegExp(r'[\s,]+'))
      .where((key) => key.isNotEmpty)
      .toSet();
  if (groups.any((key) => !_group.hasMatch(key))) {
    throw const AppEditorFailure('Enter valid Google Group keys.');
  }
  return groups.toList();
}

String _groupText(Object? value) =>
    value is List ? value.whereType<String>().join(', ') : '';

String? billingOrigin(String value) {
  final uri = Uri.tryParse(value.trim());
  if (uri == null ||
      uri.scheme != 'https' ||
      !uri.host.endsWith('.suncoast.systems') ||
      uri.hasPort ||
      uri.userInfo.isNotEmpty ||
      uri.hasQuery ||
      uri.hasFragment ||
      (uri.path.isNotEmpty && uri.path != '/')) {
    return null;
  }
  return uri.origin;
}

String billingPortalConfiguration(String value) {
  final portal = value.trim();
  if (!_portalId.hasMatch(portal)) {
    throw const AppEditorFailure(
      'Enter a Stripe portal configuration ID beginning with bpc_.',
    );
  }
  return portal;
}

int _priceInCents(String text) {
  final match = RegExp(r'^(\d{1,6})(?:\.(\d{1,2}))?$').firstMatch(text.trim());
  if (match == null) {
    throw const AppEditorFailure(
      'Enter the USD price with up to two decimal places.',
    );
  }
  final cents =
      int.parse(match.group(1)!) * 100 +
      int.parse((match.group(2) ?? '').padRight(2, '0'));
  if (cents < 50) {
    throw const AppEditorFailure('Use a price of at least \$0.50.');
  }
  return cents;
}

List<Map<String, dynamic>> _rows(Object? value) =>
    value is List ? value.whereType<Map<String, dynamic>>().toList() : [];

class BillingPageDraft {
  BillingPageDraft(this.original)
    : id = billingText(original?['id']),
      slug = billingText(original?['slug']),
      name = billingText(original?['name']),
      status = billingText(original?['status']).isEmpty
          ? 'draft'
          : billingText(original?['status']),
      description = billingText(original?['description']),
      imageId = billingText(original?['image_id']),
      imageAlt = billingText(original?['image_alt']),
      appUrl = billingText(original?['app_url']),
      groups = _groupText(original?['required_groups']),
      plans = _rows(original?['plans']).map(BillingPlanDraft.new).toList();

  final Map<String, dynamic>? original;
  String id;
  String slug;
  String name;
  String status;
  String description;
  String imageId;
  String imageAlt;
  String appUrl;
  String groups;
  final List<BillingPlanDraft> plans;

  Map<String, dynamic> values({required bool stripeConfigured}) {
    final image = imageId.trim();
    final targetUrl = appUrl.trim();
    final appGroups = billingGroups(groups);
    final publishing = status == 'published';
    if (!_slug.hasMatch(slug.trim()) || name.trim().isEmpty) {
      throw const AppEditorFailure(
        'Enter a valid signup slug and application name.',
      );
    }
    if (!billingStatuses.containsKey(status)) {
      throw const AppEditorFailure('Select a supported billing page status.');
    }
    if (image.isNotEmpty && !_uuid.hasMatch(image)) {
      throw const AppEditorFailure('Enter the UUID of an image in Directus.');
    }
    if (targetUrl.isNotEmpty) {
      final url = Uri.tryParse(targetUrl);
      if (url == null ||
          url.scheme != 'https' ||
          url.host.isEmpty ||
          url.userInfo.isNotEmpty) {
        throw const AppEditorFailure('Use an HTTPS application URL.');
      }
    }
    final offers = [
      for (final plan in plans) plan.values(publishing, appGroups),
    ];
    if (offers.map((plan) => plan['key']).toSet().length != offers.length) {
      throw const AppEditorFailure('Plan keys must be unique.');
    }
    if (publishing &&
        (!stripeConfigured ||
            description.trim().isEmpty ||
            image.isEmpty ||
            imageAlt.trim().isEmpty ||
            targetUrl.isEmpty ||
            offers.isEmpty ||
            offers.any(
              (offer) =>
                  offer['fulfillmentRules'] == null &&
                  appGroups.isEmpty &&
                  (offer['groups'] as List).isEmpty,
            ))) {
      throw const AppEditorFailure(
        'Complete Stripe setup, page details, and every plan’s access rules before publishing.',
      );
    }
    return {
      'name': name.trim(),
      'status': status,
      'description': description.trim(),
      'image_id': image.isEmpty ? null : image,
      'image_alt': imageAlt.trim(),
      'app_url': targetUrl,
      'required_groups': appGroups,
      'plans': offers,
    };
  }
}

class BillingPlanDraft {
  BillingPlanDraft(Map<String, dynamic>? existing)
    : original = existing ?? {},
      key = billingText(existing?['key']),
      name = billingText(existing?['name']),
      description = billingText(existing?['description']),
      storage = billingText(existing?['storage']),
      amount = switch (existing?['minorAmount']) {
        final num cents => (cents / 100).toStringAsFixed(2),
        _ => '',
      },
      interval = billingText(existing?['interval']).isEmpty
          ? 'month'
          : billingText(existing?['interval']),
      trialDays = existing?['trialDays']?.toString() ?? '',
      groups = _groupText(existing?['groups']),
      stripePrice = _stripePrice(existing),
      configured = existing?['fulfillmentRules'] is List,
      rules = _rows(existing?['fulfillmentRules'])
          .map(BillingRuleDraft.new)
          .toList();

  final Map<String, dynamic> original;
  String key;
  String name;
  String description;
  String storage;
  String amount;
  String interval;
  String trialDays;
  String groups;
  String stripePrice;
  bool configured;
  final List<BillingRuleDraft> rules;

  static String _stripePrice(Map<String, dynamic>? original) {
    final offers = original?['providerOffers'];
    if (offers is Map && offers['stripe'] is String) {
      return offers['stripe'] as String;
    }
    return billingText(original?['stripePrice']);
  }

  List<Map<String, dynamic>>? fulfillment(List<String> planGroups) {
    if (!configured) return null;
    if (rules.isEmpty || rules.length > 24) {
      throw const AppEditorFailure(
        'Configure between 1 and 24 fulfillment rules.',
      );
    }
    final values = rules.map((rule) => rule.values(planGroups)).toList();
    final unique = values
        .map((rule) => (rule['event'], rule['action'], rule['target']))
        .toSet();
    if (unique.length != values.length) {
      throw const AppEditorFailure('Remove duplicate fulfillment rules.');
    }
    return values;
  }

  Map<String, dynamic> values(bool publishing, List<String> appGroups) {
    final stripe = stripePrice.trim();
    final trial = int.tryParse(trialDays.trim());
    if (!_slug.hasMatch(key.trim()) || name.trim().isEmpty) {
      throw const AppEditorFailure('Each plan needs a valid key and name.');
    }
    if (!billingIntervals.containsKey(interval)) {
      throw const AppEditorFailure('Select a supported billing interval.');
    }
    if (trialDays.trim().isNotEmpty &&
        (trial == null || trial < 1 || trial > 9007199254740991)) {
      throw const AppEditorFailure(
        'Enter the free trial length in whole days.',
      );
    }
    if ((publishing || stripe.isNotEmpty) && !_priceId.hasMatch(stripe)) {
      throw const AppEditorFailure(
        'Enter a Stripe Price ID beginning with price_.',
      );
    }
    if (publishing && (description.trim().isEmpty || storage.trim().isEmpty)) {
      throw const AppEditorFailure(
        'Add a plan description and allowance before publishing.',
      );
    }
    final planGroups = billingGroups(groups);
    final result = {...original}
      ..remove('trialDays')
      ..remove('fulfillmentRules');
    final providerOffers = original['providerOffers'];
    final configuredRules = fulfillment({...appGroups, ...planGroups}.toList());
    return {
      ...result,
      'key': key.trim(),
      'name': name.trim(),
      'description': description.trim(),
      'storage': storage.trim(),
      'minorAmount': _priceInCents(amount),
      'currency': 'usd',
      'interval': interval,
      'trialDays': ?trial,
      'stripePrice': stripe,
      if (providerOffers is Map && providerOffers.containsKey('stripe'))
        'providerOffers': {...providerOffers, 'stripe': stripe},
      'groups': planGroups,
      'fulfillmentRules': ?configuredRules,
    };
  }
}

class BillingRuleDraft {
  BillingRuleDraft(Map<String, dynamic>? original)
    : event = billingText(original?['event']).isEmpty
          ? 'access_started'
          : billingText(original?['event']),
      action = billingText(original?['action']).isEmpty
          ? 'grant_plan_groups'
          : billingText(original?['action']),
      target = billingText(original?['target']),
      inputs = original?['inputs'] == null
          ? ''
          : const JsonEncoder.withIndent('  ').convert(original!['inputs']);

  String event;
  String action;
  String target;
  String inputs;

  Map<String, dynamic> values(List<String> groups) {
    if (!fulfillmentEvents.containsKey(event) ||
        !fulfillmentActions.containsKey(action)) {
      throw const AppEditorFailure('Select a supported event and action.');
    }
    if (action == 'grant_plan_groups') {
      if (event != 'access_started' || groups.isEmpty) {
        throw const AppEditorFailure(
          'Group grants require configured groups and the Access starts event.',
        );
      }
      return {'event': event, 'action': action};
    }
    if (!_target.hasMatch(target.trim())) {
      throw const AppEditorFailure(
        'Enter a valid notification template or handler key.',
      );
    }
    Object? payload;
    if (inputs.trim().isNotEmpty) {
      try {
        payload = jsonDecode(inputs);
      } on FormatException {
        throw const AppEditorFailure('Enter valid JSON for action inputs.');
      }
      if (payload is! Map || utf8.encode(jsonEncode(payload)).length > 4096) {
        throw const AppEditorFailure(
          'Fulfillment inputs must be a JSON object of at most 4 KB.',
        );
      }
    }
    return {
      'event': event,
      'action': action,
      'target': target.trim(),
      'inputs': ?payload,
    };
  }
}

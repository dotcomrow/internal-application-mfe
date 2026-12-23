part of 'platform.dart';

enum BillingChannel {
  preview('preview', 'Preview', 'sandbox'),
  production('prod', 'Production', 'live');

  const BillingChannel(this.key, this.label, this.stripeMode);

  final String key;
  final String label;
  final String stripeMode;
}

extension InternalBilling on InternalPlatform {
  static const _pageFields =
      'id,slug,name,status,release_channel,description,image_id,image_alt,'
      'app_url,required_groups,plans';
  static const _settingsFields =
      'id,billing_origin,stripe_portal_configuration_id';

  Future<List<Map<String, dynamic>>> billingPages(
    BillingChannel channel,
  ) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemscmsbillingpages',
      {
        'fields': _pageFields,
        'filter[release_channel][_eq]': channel.key,
        'sort': 'name',
        'limit': -1,
      },
    );
    return [
      for (final row in rows)
        if (row['release_channel'] == channel.key && row['id'] is String) row,
    ];
  }

  Future<Map<String, dynamic>?> billingSettings(BillingChannel channel) async {
    final rows = await _readInventory(
      'gravitee_directus_api_readitemscmsbillingsettings',
      {'fields': _settingsFields, 'filter[id][_eq]': channel.key, 'limit': 1},
    );
    return rows.where((row) => row['id'] == channel.key).firstOrNull;
  }

  Future<void> saveBillingPage(
    BillingChannel channel, {
    required String id,
    required String slug,
    required Map<String, dynamic>? original,
    required Map<String, dynamic> fields,
  }) async {
    final current = (await billingPages(channel))
        .where((row) => row['id'] == id || row['slug'] == slug)
        .firstOrNull;
    if (current != null &&
        current['id'] == id &&
        fields.entries.every(
          (field) => _billingValueEquals(current[field.key], field.value),
        )) {
      return;
    }
    if (original == null && current != null) {
      throw const AppEditorFailure('This signup slug already exists.');
    }
    if (original != null &&
        (original['release_channel'] != channel.key ||
            original['id'] != id ||
            current == null ||
            current['id'] != id ||
            fields.keys.any(
              (key) =>
                  !_billingValueEquals(current[key], original[key]) &&
                  !_billingValueEquals(current[key], fields[key]),
            ))) {
      throw const AppEditorFailure(
        'This billing page changed. Reopen it before saving.',
      );
    }

    final saved = await _action(
      original == null
          ? 'gravitee_directus_api_createitemscmsbillingpages'
          : 'gravitee_directus_api_updatesingleitemscmsbillingpages',
      {
        if (original != null) 'path': {'id': id},
        'body': {
          if (original == null) ...{
            'id': id,
            'slug': slug,
            'release_channel': channel.key,
          },
          ...fields,
        },
      },
    );
    if (_recordItem(saved)?['id'] != id) throw const GraphqlFailure();
  }

  Future<void> saveBillingSettings(
    BillingChannel channel, {
    required Map<String, dynamic>? original,
    required String origin,
    required String portalConfiguration,
  }) async {
    final fields = {
      'billing_origin': origin,
      'stripe_portal_configuration_id': portalConfiguration,
    };
    final current = await billingSettings(channel);
    if (current != null &&
        fields.entries.every((field) => current[field.key] == field.value)) {
      return;
    }
    if (original == null && current != null ||
        original != null &&
            (current == null ||
                original['id'] != channel.key ||
                fields.keys.any(
                  (key) =>
                      current[key] != original[key] &&
                      current[key] != fields[key],
                ))) {
      throw const AppEditorFailure(
        'Stripe setup changed. Reopen it before saving.',
      );
    }
    final saved = await _action(
      original == null
          ? 'gravitee_directus_api_createitemscmsbillingsettings'
          : 'gravitee_directus_api_updatesingleitemscmsbillingsettings',
      {
        if (original != null) 'path': {'id': channel.key},
        'body': {if (original == null) 'id': channel.key, ...fields},
      },
    );
    if (_recordItem(saved)?['id'] != channel.key) throw const GraphqlFailure();
  }
}

bool _billingValueEquals(Object? left, Object? right) {
  if (left is Map && right is Map) {
    return left.length == right.length &&
        left.keys.every(
          (key) =>
              right.containsKey(key) &&
              _billingValueEquals(left[key], right[key]),
        );
  }
  if (left is List && right is List) {
    return left.length == right.length &&
        List.generate(
          left.length,
          (index) => index,
        ).every((index) => _billingValueEquals(left[index], right[index]));
  }
  return left == right;
}

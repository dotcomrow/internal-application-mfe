part of 'platform.dart';

enum CommunicationsConfigurationKind {
  sender(
    'platformnotificationsenderprofiles',
    'profile_key',
    'name,profile_key,id',
    'channel',
    'description,provider_key,from_name,from_address,reply_to_address,'
        'rate_per_minute,batch_size,settings_json',
  ),
  campaign(
    'platformnotificationcampaigns',
    'campaign_key',
    '-scheduled_for,-date_created,id',
    'scheduled_for,timezone',
    'description,message_class,template_id,sender_profile_id,'
        'audience_key,audience_filter_json,recurrence_rule,quiet_hours_json,'
        'rate_per_minute,batch_size',
  );

  const CommunicationsConfigurationKind(
    this.collection,
    this.keyField,
    this.sort,
    this.listDetails,
    this.editDetails,
  );

  final String collection;
  final String keyField;
  final String sort;
  final String listDetails;
  final String editDetails;

  String get listFields => 'id,$keyField,name,status,$listDetails';
  List<String> get editableFields =>
      '$keyField,name,status,$listDetails,$editDetails'.split(',');
  String get readAction => 'gravitee_directus_api_readitems$collection';
}

const communicationsConfigurationPageSize = 25;

typedef CommunicationsConfigurationPage = ({
  List<Map<String, dynamic>> items,
  bool hasNext,
});

extension InternalCommunicationsConfigurationApi on InternalPlatform {
  Future<CommunicationsConfigurationPage> communicationsConfiguration(
    CommunicationsConfigurationKind kind, {
    required int offset,
    String search = '',
  }) async {
    final rows = await _readInventory(kind.readAction, {
      'fields': kind.listFields,
      'sort': kind.sort,
      'limit': communicationsConfigurationPageSize + 1,
      'offset': offset,
      if (search.isNotEmpty) 'filter[_or][0][name][_icontains]': search,
      if (search.isNotEmpty)
        'filter[_or][1][${kind.keyField}][_icontains]': search,
    });
    return (
      items: [
        for (final row in rows.take(communicationsConfigurationPageSize))
          if (_text(row['id']).isNotEmpty) row,
      ],
      hasNext: rows.length > communicationsConfigurationPageSize,
    );
  }

  Future<Map<String, dynamic>> readCommunicationsConfiguration(
    CommunicationsConfigurationKind kind,
    String id,
  ) async =>
      await _findCommunicationsConfiguration(kind, id) ??
      (throw const GraphqlFailure());

  Future<Map<String, dynamic>?> _findCommunicationsConfiguration(
    CommunicationsConfigurationKind kind,
    String id,
  ) async {
    final rows = await _readInventory(kind.readAction, {
      'fields': [
        'id',
        ...kind.editableFields,
        if (kind == CommunicationsConfigurationKind.campaign) ...[
          'template_id.id',
          'template_id.name',
          'sender_profile_id.id',
          'sender_profile_id.name',
          'template_revision_id',
        ],
      ].join(','),
      'filter[id][_eq]': id,
      'limit': 1,
    });
    return rows.where((row) => row['id'] == id).firstOrNull;
  }

  Future<void> saveCommunicationsConfiguration(
    CommunicationsConfigurationKind kind, {
    required String id,
    required Map<String, dynamic> values,
    required Map<String, dynamic>? original,
  }) async {
    final fields = {
      for (final key in kind.editableFields)
        if (values.containsKey(key) &&
            (original == null ||
                !_configurationValueEquals(key, values[key], original[key])))
          key: values[key],
      if (kind == CommunicationsConfigurationKind.campaign &&
          original?['template_revision_id'] != null &&
          !_configurationValueEquals(
            'template_id',
            values['template_id'],
            original?['template_id'],
          ))
        'template_revision_id': null,
    };
    if (fields.isEmpty) return;

    final current = await _findCommunicationsConfiguration(kind, id);
    if (current != null &&
        fields.entries.every(
          (entry) => _configurationValueEquals(
            entry.key,
            entry.value,
            current[entry.key],
          ),
        )) {
      return;
    }
    if (original == null
        ? current != null
        : current == null ||
              current['status'] != original['status'] ||
              fields.entries.any(
                (entry) =>
                    !_configurationValueEquals(
                      entry.key,
                      current[entry.key],
                      original[entry.key],
                    ) &&
                    !_configurationValueEquals(
                      entry.key,
                      current[entry.key],
                      entry.value,
                    ),
              )) {
      throw const AppEditorFailure(
        'This record changed. Reopen it to review the saved version.',
      );
    }

    final saved = await _action(
      original == null
          ? 'gravitee_directus_api_createitems${kind.collection}'
          : 'gravitee_directus_api_updatesingleitems${kind.collection}',
      {
        if (original != null) 'path': {'id': id},
        'body': {if (original == null) 'id': id, ...fields},
      },
    );
    if (_recordItem(saved)?['id'] != id) throw const GraphqlFailure();
  }
}

String communicationsReferenceId(Object? value) =>
    _text(value is Map ? value['id'] : value);

bool _configurationValueEquals(String key, Object? left, Object? right) {
  switch (key) {
    case 'template_id':
    case 'sender_profile_id':
    case 'template_revision_id':
      return communicationsReferenceId(left) ==
          communicationsReferenceId(right);
    case 'scheduled_for':
      return _date(left) == _date(right);
    case 'batch_size':
    case 'rate_per_minute':
      return int.tryParse('$left') == int.tryParse('$right');
  }
  if (key.endsWith('_json')) {
    return _jsonValueEquals(
      _structured(left) ?? const {},
      _structured(right) ?? const {},
    );
  }
  return _jsonValueEquals(left ?? '', right ?? '');
}

part of 'platform.dart';

enum TemplatePreviewChannel {
  email('email', 'Email'),
  browserPush('browser_push', 'Browser push'),
  sms('sms', 'SMS');

  const TemplatePreviewChannel(this.key, this.label);

  final String key;
  final String label;
}

const notificationTemplateStatuses = {
  'draft': 'Draft',
  'published': 'Published',
  'active': 'Active',
  'archived': 'Archived',
};

const _templateAction =
    'gravitee_directus_api_readitemsplatformnotificationtemplates';
const _templateMetadata =
    'id,notification_key,name,description,status,locale,channels_json,'
    'message_class,template_version,date_updated';
const _templateTextFields = [
  'subject_template',
  'title_template',
  'body_template',
  'text_template',
  'html_template',
  'preheader_template',
];

extension InternalCommunicationsApi on InternalPlatform {
  Future<({List<NotificationTemplate> items, bool hasNext})>
  notificationTemplates({
    required String search,
    required String status,
    required int offset,
  }) async {
    final rows = await _readInventory(_templateAction, {
      'fields': _templateMetadata,
      'sort': 'notification_key,locale,-date_updated,id',
      'limit': notificationTemplatePageSize + 1,
      'offset': offset,
      if (search.isNotEmpty) 'filter[_or][0][name][_icontains]': search,
      if (search.isNotEmpty)
        'filter[_or][1][notification_key][_icontains]': search,
      if (status.isNotEmpty) 'filter[status][_eq]': status,
    });
    return (
      items: [
        for (final row in rows.take(notificationTemplatePageSize))
          if (_text(row['id']).isNotEmpty) NotificationTemplate(row),
      ],
      hasNext: rows.length > notificationTemplatePageSize,
    );
  }

  Future<NotificationTemplate> readNotificationTemplate(String id) async =>
      await _findNotificationTemplate(id) ?? (throw const GraphqlFailure());

  Future<NotificationTemplate?> _findNotificationTemplate(String id) async {
    final rows = await _readInventory(_templateAction, {
      'fields': [
        _templateMetadata,
        ..._templateTextFields,
        'editor_document_json',
        'required_parameters_json',
        'sample_parameters_json',
      ].join(','),
      'filter[id][_eq]': id,
      'limit': 1,
    });
    final row = rows.where((row) => row['id'] == id).firstOrNull;
    return row == null ? null : NotificationTemplate(row);
  }

  Future<void> saveNotificationTemplate(
    NotificationTemplate draft, {
    required NotificationTemplate? original,
  }) async {
    final fields = {
      for (final key in _templateEditableFields)
        if (original == null || !_templateValueEquals(key, original, draft))
          key: draft._record[key],
    };
    if (fields.isEmpty) return;

    final current = await _findNotificationTemplate(draft.id);
    if (current != null &&
        fields.keys.every((key) => _templateValueEquals(key, current, draft))) {
      return;
    }

    if (original == null
        ? current != null
        : current == null ||
              current.status != original.status ||
              fields.keys.any(
                (key) =>
                    !_templateValueEquals(key, original, current) &&
                    !_templateValueEquals(key, current, draft),
              )) {
      throw const AppEditorFailure(
        'This template changed. Reopen it to review the saved version.',
      );
    }

    final saved = await _action(
      original == null
          ? 'gravitee_directus_api_createitemsplatformnotificationtemplates'
          : 'gravitee_directus_api_updatesingleitemsplatformnotificationtemplates',
      {
        if (original != null) 'path': {'id': draft.id},
        'body': {if (original == null) 'id': draft.id, ...fields},
      },
    );
    if (_recordItem(saved)?['id'] != draft.id) throw const GraphqlFailure();
  }

  Future<NotificationTemplatePreview> previewNotificationTemplate(
    NotificationTemplate template,
    TemplatePreviewChannel channel,
  ) async {
    if (!template.previewChannels.contains(channel)) {
      throw const GraphqlFailure();
    }
    final result = await _action(
      'gravitee_platform_notification_api_previewnotificationtemplate',
      {'body': template._previewInput(channel)},
    );
    return NotificationTemplatePreview.fromResult(result, channel);
  }
}

const notificationTemplatePageSize = 25;

const _templateEditableFields = [
  'notification_key',
  'name',
  'description',
  'locale',
  'channels_json',
  'message_class',
  'status',
  'template_version',
  ..._templateTextFields,
  'editor_document_json',
  'required_parameters_json',
  'sample_parameters_json',
];

bool _templateValueEquals(
  String key,
  NotificationTemplate left,
  NotificationTemplate right,
) {
  if (key == 'message_class') return left.messageClass == right.messageClass;
  if (key == 'locale') return left.locale == right.locale;
  if (key == 'template_version') {
    return (left.version ?? 1) == (right.version ?? 1);
  }
  final a = left._record[key];
  final b = right._record[key];
  return key.endsWith('_json')
      ? _jsonValueEquals(_structured(a), _structured(b))
      : _jsonValueEquals(a ?? '', b ?? '');
}

final class NotificationTemplate {
  const NotificationTemplate(this._record);

  final Map<String, dynamic> _record;

  String get id => _text(_record['id']);
  String get key => _text(_record['notification_key']);
  String get name => _text(_record['name'], key);
  String get description => _text(_record['description']);
  String get status => _text(_record['status']);
  String get locale => _text(_record['locale'], 'en');
  String get messageClass => _text(_record['message_class'], 'transactional');
  int? get version => int.tryParse('${_record['template_version']}');
  DateTime? get updatedAt => _date(_record['date_updated']);

  String sourceText(String key) =>
      _record[key] is String ? _record[key] as String : '';

  Map<String, dynamic> get sampleParameters =>
      switch (_structured(_record['sample_parameters_json'])) {
        final Map<String, dynamic> parameters => parameters,
        _ => const {},
      };

  Map<String, dynamic> get editorDocument =>
      switch (_structured(_record['editor_document_json'])) {
        final Map<String, dynamic> document => document,
        _ => const {},
      };

  Object get requiredParameterData =>
      _structured(_record['required_parameters_json']) ?? const <String>[];

  List<String> get channelKeys =>
      _strings(_structured(_record['channels_json']));
  List<TemplatePreviewChannel> get previewChannels {
    final keys = channelKeys;
    return TemplatePreviewChannel.values
        .where((channel) => keys.contains(channel.key))
        .toList();
  }

  List<String> get requiredParameters =>
      switch (_structured(_record['required_parameters_json'])) {
        Map<String, dynamic> parameters => parameters.keys.toList(),
        final values => _strings(values),
      };

  Map<String, dynamic> _previewInput(TemplatePreviewChannel channel) => {
    'channel': channel.key,
    for (final field in _templateTextFields)
      field: _record[field] is String ? _record[field] : '',
    'message_class': messageClass,
    if (editorDocument['blocks'] case final List blocks when blocks.isNotEmpty)
      'editor_document_json': editorDocument,
    'sample_parameters_json': sampleParameters,
  };
}

final class NotificationTemplatePreview {
  const NotificationTemplatePreview({
    required this.heading,
    required this.text,
    required this.warnings,
    required this.smsSegments,
    required this.emailHtml,
  });

  final String heading;
  final String text;
  final List<String> warnings;
  final int? smsSegments;
  final String emailHtml;

  bool get hasEmailLayout => emailHtml.isNotEmpty;

  factory NotificationTemplatePreview.fromResult(
    Object? value,
    TemplatePreviewChannel channel,
  ) {
    for (var depth = 0; depth < 6; depth++) {
      final row = _structured(value);
      if (row is! Map<String, dynamic> ||
          row['ok'] == false ||
          row.containsKey('errors')) {
        break;
      }
      if (row['channel'] == channel.key &&
          (row['text'] is String ||
              row['body'] is String ||
              row['html'] is String)) {
        return NotificationTemplatePreview(
          heading: channel == TemplatePreviewChannel.email
              ? _text(row['subject'])
              : _text(row['title']),
          text: _text(row['text'], _text(row['body'])),
          warnings: _strings(row['warnings']),
          smsSegments:
              channel == TemplatePreviewChannel.sms &&
                  row['sms_segment_count'] is int
              ? row['sms_segment_count'] as int
              : null,
          emailHtml: channel == TemplatePreviewChannel.email
              ? _text(row['html'])
              : '',
        );
      }
      value = row['preview'] ?? row['body'] ?? row['data'] ?? row['response'];
    }
    throw const GraphqlFailure();
  }
}

Object? _structured(Object? value) {
  if (value is! String) return value;
  try {
    return jsonDecode(value);
  } on FormatException {
    return null;
  }
}

List<String> _strings(Object? value) => value is List
    ? [
        for (final item in value)
          if (_text(item).isNotEmpty) _text(item),
      ]
    : const [];

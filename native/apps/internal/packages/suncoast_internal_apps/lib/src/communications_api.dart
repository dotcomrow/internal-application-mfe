part of 'platform.dart';

enum TemplatePreviewChannel {
  email('email', 'Email text'),
  browserPush('browser_push', 'Browser push'),
  sms('sms', 'SMS');

  const TemplatePreviewChannel(this.key, this.label);

  final String key;
  final String label;
}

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

  Future<NotificationTemplate> readNotificationTemplate(String id) async {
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
    if (row == null) throw const GraphqlFailure();
    return NotificationTemplate(row);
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
    if (_structured(_record['editor_document_json'])
        case final Map<String, dynamic> editor)
      'editor_document_json': editor,
    'sample_parameters_json': switch (_structured(
      _record['sample_parameters_json'],
    )) {
      final Map<String, dynamic> parameters => parameters,
      _ => <String, dynamic>{},
    },
  };
}

final class NotificationTemplatePreview {
  const NotificationTemplatePreview({
    required this.heading,
    required this.text,
    required this.warnings,
    required this.smsSegments,
    required this.hasEmailLayout,
  });

  final String heading;
  final String text;
  final List<String> warnings;
  final int? smsSegments;
  final bool hasEmailLayout;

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
          hasEmailLayout:
              channel == TemplatePreviewChannel.email &&
              _text(row['html']).isNotEmpty,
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

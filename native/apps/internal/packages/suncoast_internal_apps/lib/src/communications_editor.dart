import 'dart:async';
import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'app_configuration.dart';
import 'communications_preview.dart';
import 'platform.dart';
import 'presentation.dart';
import 'record_id.dart';

const _blockTypes = {
  'heading': 'Heading',
  'paragraph': 'Paragraph',
  'button': 'Button',
  'image': 'Image',
  'callout': 'Callout',
  'divider': 'Divider',
  'spacer': 'Spacer',
};

const _messageClasses = {
  'transactional': 'Transactional',
  'operational': 'Operational',
  'marketing': 'Marketing',
};

const _templateFields = {
  'subject_template': 'Email subject',
  'preheader_template': 'Email preheader',
  'title_template': 'Push title',
  'body_template': 'Message body',
  'text_template': 'Plain-text email',
  'html_template': 'Email HTML',
};

class NotificationTemplateEditor extends StatefulWidget {
  const NotificationTemplateEditor({
    super.key,
    required this.platform,
    this.original,
  });

  final InternalPlatform platform;
  final NotificationTemplate? original;

  @override
  State<NotificationTemplateEditor> createState() =>
      _NotificationTemplateEditorState();
}

class _NotificationTemplateEditorState
    extends State<NotificationTemplateEditor> {
  late final _original = widget.original;
  late final _id = _original?.id ?? newRecordId();
  late final _fields = {
    'notification_key': TextEditingController(text: _original?.key),
    'name': TextEditingController(text: _original?.name),
    'description': TextEditingController(text: _original?.description),
    'locale': TextEditingController(text: _original?.locale ?? 'en'),
    for (final key in _templateFields.keys)
      key: TextEditingController(text: _original?.sourceText(key)),
    'required_parameters_json': TextEditingController(
      text: _pretty(_original?.requiredParameterData ?? const []),
    ),
    'sample_parameters_json': TextEditingController(
      text: _pretty(_original?.sampleParameters ?? const {}),
    ),
    'theme': TextEditingController(
      text: _pretty(_original?.editorDocument['theme'] ?? const {}),
    ),
  };
  late final _channels = <String>{
    ...(_original?.channelKeys ?? ['email']),
  };
  late final _blocks = [
    for (final item in _documentBlocks(_original?.editorDocument['blocks']))
      if (item is Map<String, dynamic>) item,
  ];
  late String _messageClass = _original?.messageClass ?? 'transactional';
  TemplatePreviewChannel? _selectedChannel;
  bool _busy = false;
  String? _error;
  NotificationTemplatePreview? _preview;

  @override
  void dispose() {
    for (final field in _fields.values) {
      field.dispose();
    }
    super.dispose();
  }

  String _read(String key) => _fields[key]!.text;

  Map<String, dynamic> _object(String key, String label) {
    final value = _json(key, label);
    if (value is Map<String, dynamic>) return value;
    throw AppEditorFailure('$label must be a JSON object.');
  }

  Object? _json(String key, String label) {
    try {
      return jsonDecode(_read(key));
    } on FormatException {
      throw AppEditorFailure('$label must be valid JSON.');
    }
  }

  NotificationTemplate _draft({required bool saving}) {
    final notificationKey = _read('notification_key').trim();
    final name = _read('name').trim();
    final locale = _read('locale').trim();
    if (saving && (notificationKey.isEmpty || name.isEmpty || locale.isEmpty)) {
      throw const AppEditorFailure('Enter the template key, name, and locale.');
    }
    if (_channels.isEmpty) {
      throw const AppEditorFailure('Choose at least one delivery channel.');
    }
    final required = _json('required_parameters_json', 'Required parameters');
    if (required is! List && required is! Map<String, dynamic>) {
      throw const AppEditorFailure(
        'Required parameters must be a JSON list or object.',
      );
    }
    final theme = _object('theme', 'Theme');
    final preheader = _read('preheader_template');
    final document = {
      ...?_original?.editorDocument,
      'version': _original?.editorDocument['version'] ?? 1,
      'blocks': _blocks,
      if (theme.isNotEmpty ||
          _original?.editorDocument.containsKey('theme') == true)
        'theme': theme,
      if (preheader != _original?.sourceText('preheader_template') ||
          _original?.editorDocument.containsKey('preheader') == true)
        'preheader': preheader == _original?.sourceText('preheader_template')
            ? _original?.editorDocument['preheader'] ?? preheader
            : preheader,
    };
    return NotificationTemplate({
      'id': _id,
      'notification_key': notificationKey,
      'name': name,
      'description': _read('description'),
      'locale': locale,
      'channels_json': _channels.toList(),
      'message_class': _messageClass,
      for (final key in _templateFields.keys) key: _read(key),
      'editor_document_json': document,
      'required_parameters_json': required,
      'sample_parameters_json': _object(
        'sample_parameters_json',
        'Sample parameters',
      ),
    });
  }

  Future<void> _save() async {
    if (_busy) return;
    setState(() => _error = null);
    try {
      final draft = _draft(saving: true);
      final status = _original?.status;
      if (status == 'active' || status == 'published') {
        final confirmed = await confirmSuncoastAction(
          context,
          title: 'Save the live template?',
          message: 'Future messages can use the updated template.',
          action: 'Save changes',
        );
        if (!mounted || !confirmed) return;
      }
      setState(() => _busy = true);
      await widget.platform.saveNotificationTemplate(
        draft,
        original: _original,
      );
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = _message(error, 'Could not save the template.'),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _render(TemplatePreviewChannel channel) async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _error = null;
      _preview = null;
    });
    try {
      final preview = await widget.platform.previewNotificationTemplate(
        _draft(saving: false),
        channel,
      );
      if (mounted) setState(() => _preview = preview);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = _message(error, 'Could not render the preview.'),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _message(Object error, String fallback) => error is AppEditorFailure
      ? error.message
      : appActionError(error, fallback);

  void _markEdited() {
    if (_preview != null) setState(() => _preview = null);
  }

  Future<void> _editBlock({int? index}) async {
    final original = index == null ? null : _blocks[index];
    final changed = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (_) => _ContentBlockDialog(original: original),
    );
    if (!mounted || changed == null) return;
    setState(() {
      if (index == null) {
        _blocks.add(changed);
      } else {
        _blocks[index] = changed;
      }
      _preview = null;
    });
  }

  void _moveBlock(int index, int offset) => setState(() {
    _blocks.insert(index + offset, _blocks.removeAt(index));
    _preview = null;
  });

  @override
  Widget build(BuildContext context) {
    final layout = SuncoastLayout.of(context);
    final channels = TemplatePreviewChannel.values
        .where((channel) => _channels.contains(channel.key))
        .toList();
    final previewChannel = channels.contains(_selectedChannel)
        ? _selectedChannel
        : channels.firstOrNull;
    return Scaffold(
      appBar: AppBar(
        title: Text(_original == null ? 'New template' : 'Edit template'),
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: layout.contentWidth),
          child: ListView(
            padding: EdgeInsets.all(layout.pagePadding),
            children: [
              _field('notification_key', 'Template key'),
              _field('name', 'Name'),
              _field('locale', 'Locale'),
              _field('description', 'Description', multiline: true),
              Wrap(
                spacing: 8,
                children: [
                  for (final channel in TemplatePreviewChannel.values)
                    FilterChip(
                      label: Text(channel.label),
                      selected: _channels.contains(channel.key),
                      onSelected: _busy
                          ? null
                          : (selected) => setState(() {
                              if (selected) {
                                _channels.add(channel.key);
                              } else {
                                _channels.remove(channel.key);
                              }
                              _preview = null;
                            }),
                    ),
                  for (final channel in _channels)
                    if (!TemplatePreviewChannel.values.any(
                      (entry) => entry.key == channel,
                    ))
                      Chip(label: Text(statusLabel(channel))),
                ],
              ),
              DropdownButtonFormField<String>(
                initialValue: _messageClass,
                decoration: const InputDecoration(labelText: 'Message class'),
                items:
                    {
                          ..._messageClasses,
                          if (!_messageClasses.containsKey(_messageClass))
                            _messageClass: statusLabel(_messageClass),
                        }.entries
                        .map(
                          (entry) => DropdownMenuItem(
                            value: entry.key,
                            child: Text(entry.value),
                          ),
                        )
                        .toList(),
                onChanged: _busy
                    ? null
                    : (value) => setState(() {
                        _messageClass = value ?? _messageClass;
                        _preview = null;
                      }),
              ),
              _field('subject_template', 'Email subject'),
              _field('preheader_template', 'Email preheader'),
              _field('title_template', 'Push title'),
              const SizedBox(height: 12),
              Text(
                'Content blocks',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              for (var index = 0; index < _blocks.length; index++)
                _blockCard(index),
              Align(
                alignment: Alignment.centerLeft,
                child: OutlinedButton.icon(
                  onPressed: _busy ? null : () => unawaited(_editBlock()),
                  icon: const Icon(Icons.add),
                  label: const Text('Add content block'),
                ),
              ),
              ExpansionTile(
                title: const Text('Fallback content'),
                children: [
                  for (final key in [
                    'body_template',
                    'text_template',
                    'html_template',
                  ])
                    _field(key, _templateFields[key]!, multiline: true),
                ],
              ),
              ExpansionTile(
                title: const Text('Theme and sample data'),
                children: [
                  _field('theme', 'Theme JSON', multiline: true),
                  _field(
                    'required_parameters_json',
                    'Required parameters JSON',
                    multiline: true,
                  ),
                  _field(
                    'sample_parameters_json',
                    'Sample parameters JSON',
                    multiline: true,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 12,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  if (previewChannel != null)
                    DropdownButton<TemplatePreviewChannel>(
                      value: previewChannel,
                      items: [
                        for (final channel in channels)
                          DropdownMenuItem(
                            value: channel,
                            child: Text(channel.label),
                          ),
                      ],
                      onChanged: _busy
                          ? null
                          : (value) => setState(() {
                              _selectedChannel = value;
                              _preview = null;
                            }),
                    ),
                  OutlinedButton(
                    onPressed: _busy || previewChannel == null
                        ? null
                        : () => unawaited(_render(previewChannel)),
                    child: const Text('Preview draft'),
                  ),
                  FilledButton(
                    onPressed: _busy ? null : () => unawaited(_save()),
                    child: Text(
                      _original == null ? 'Save draft' : 'Save template',
                    ),
                  ),
                ],
              ),
              if (_busy) const LinearProgressIndicator(),
              if (_error case final error?)
                Text(
                  error,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              if (_preview case final preview?)
                CommunicationsPreviewCard(preview: preview),
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String key, String label, {bool multiline = false}) =>
      TextField(
        controller: _fields[key],
        enabled: !_busy,
        decoration: InputDecoration(labelText: label),
        minLines: multiline ? 2 : 1,
        maxLines: multiline ? 8 : 1,
        onChanged: (_) => _markEdited(),
      );

  Widget _blockCard(int index) {
    final block = _blocks[index];
    final type = '${block['type'] ?? ''}';
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ListTile(
              title: Text(_blockTypes[type] ?? statusLabel(type)),
              subtitle: Text(
                '${block['text'] ?? block['alt'] ?? ''}',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              onTap: _busy || !_blockTypes.containsKey(type)
                  ? null
                  : () => unawaited(_editBlock(index: index)),
            ),
            Wrap(
              children: [
                IconButton(
                  tooltip: 'Move block up',
                  icon: const Icon(Icons.arrow_upward),
                  onPressed: _busy || index == 0
                      ? null
                      : () => _moveBlock(index, -1),
                ),
                IconButton(
                  tooltip: 'Move block down',
                  icon: const Icon(Icons.arrow_downward),
                  onPressed: _busy || index == _blocks.length - 1
                      ? null
                      : () => _moveBlock(index, 1),
                ),
                IconButton(
                  tooltip: 'Remove block',
                  icon: const Icon(Icons.remove_circle_outline),
                  onPressed: _busy
                      ? null
                      : () => setState(() {
                          _blocks.removeAt(index);
                          _preview = null;
                        }),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

List<Object?> _documentBlocks(Object? value) =>
    value is List ? value : const [];

String _pretty(Object? value) =>
    const JsonEncoder.withIndent('  ').convert(value);

class _ContentBlockDialog extends StatefulWidget {
  const _ContentBlockDialog({this.original});

  final Map<String, dynamic>? original;

  @override
  State<_ContentBlockDialog> createState() => _ContentBlockDialogState();
}

class _ContentBlockDialogState extends State<_ContentBlockDialog> {
  late final _original = widget.original;
  late String _type = '${_original?['type'] ?? 'paragraph'}';
  late final _content = TextEditingController(
    text:
        '${_original?['text'] ?? _original?['body'] ?? _original?['heading'] ?? _original?['label'] ?? ''}',
  );
  late final _url = TextEditingController(
    text: '${_original?['url'] ?? _original?['src'] ?? ''}',
  );
  late final _alt = TextEditingController(text: '${_original?['alt'] ?? ''}');

  @override
  void dispose() {
    _content.dispose();
    _url.dispose();
    _alt.dispose();
    super.dispose();
  }

  bool get _hasText =>
      const {'heading', 'paragraph', 'button', 'callout'}.contains(_type);
  bool get _hasUrl => _type == 'button' || _type == 'image';

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(_original == null ? 'Add content block' : 'Edit content block'),
    scrollable: true,
    content: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        DropdownButtonFormField<String>(
          initialValue: _type,
          decoration: const InputDecoration(labelText: 'Block type'),
          onChanged: _original != null
              ? null
              : (value) => setState(() => _type = value ?? _type),
          items: _blockTypes.entries
              .map(
                (entry) => DropdownMenuItem(
                  value: entry.key,
                  child: Text(entry.value),
                ),
              )
              .toList(),
        ),
        if (_hasText)
          TextField(
            controller: _content,
            decoration: const InputDecoration(labelText: 'Block text'),
            minLines: 2,
            maxLines: 5,
          ),
        if (_hasUrl)
          TextField(
            controller: _url,
            decoration: const InputDecoration(labelText: 'URL'),
          ),
        if (_type == 'image')
          TextField(
            controller: _alt,
            decoration: const InputDecoration(labelText: 'Alternative text'),
          ),
      ],
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.of(context).pop(),
        child: const Text('Back'),
      ),
      FilledButton(
        onPressed: () => Navigator.of(context).pop({
          ...?_original,
          'id': _original?['id'] ?? newRecordId(),
          'type': _type,
          if (_hasText) ...{
            'text': _content.text,
            if (_original?.containsKey('body') == true) 'body': _content.text,
            if (_original?.containsKey('heading') == true)
              'heading': _content.text,
            if (_original?.containsKey('label') == true) 'label': _content.text,
          },
          if (_hasUrl) ...{
            'url': _url.text,
            if (_original?.containsKey('src') == true) 'src': _url.text,
          },
          if (_type == 'image') 'alt': _alt.text,
        }),
        child: const Text('Apply block'),
      ),
    ],
  );
}

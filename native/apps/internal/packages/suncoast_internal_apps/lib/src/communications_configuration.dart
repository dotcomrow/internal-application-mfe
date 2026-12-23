part of 'communications.dart';

extension on CommunicationsConfigurationKind {
  bool get isCampaign => this == CommunicationsConfigurationKind.campaign;
  String get label => isCampaign ? 'campaign' : 'sender';
  String get plural => isCampaign ? 'campaigns' : 'sender profiles';
}

class _ConfigurationList extends StatefulWidget {
  const _ConfigurationList({required this.platform, required this.kind});

  final InternalPlatform platform;
  final CommunicationsConfigurationKind kind;

  @override
  State<_ConfigurationList> createState() => _ConfigurationListState();
}

class _ConfigurationListState extends State<_ConfigurationList> {
  var _offset = 0;
  late var _page = _load();

  Future<CommunicationsConfigurationPage> _load() =>
      widget.platform.communicationsConfiguration(widget.kind, offset: _offset);

  void _refresh(int offset) => setState(() {
    _offset = offset;
    _page = _load();
  });

  Future<void> _open([String? id]) async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => _ConfigurationEditor(
          platform: widget.platform,
          kind: widget.kind,
          id: id,
        ),
      ),
    );
    if (mounted && saved == true) _refresh(id == null ? 0 : _offset);
  }

  @override
  Widget build(BuildContext context) => FutureBuilder(
    future: _page,
    builder: (context, snapshot) {
      final loading = snapshot.connectionState != ConnectionState.done;
      final page = snapshot.data;
      final kind = widget.kind;
      return _CommunicationsList(
        children: [
          Wrap(
            spacing: 12,
            runSpacing: 8,
            children: [
              FilledButton.icon(
                onPressed: loading || snapshot.hasError ? null : () => _open(),
                icon: const Icon(Icons.add),
                label: Text('New ${kind.label}'),
              ),
              TextButton.icon(
                onPressed: loading ? null : () => _refresh(_offset),
                icon: const Icon(Icons.refresh),
                label: const Text('Refresh'),
              ),
            ],
          ),
          if (loading)
            LinearProgressIndicator(semanticsLabel: 'Loading ${kind.plural}')
          else if (snapshot.hasError)
            Text(
              appActionError(snapshot.error!, 'Could not load ${kind.plural}.'),
            )
          else if (page != null) ...[
            if (page.items.isEmpty) Text('No ${kind.plural} on this page.'),
            for (final row in page.items)
              Card(
                child: ListTile(
                  title: Text('${row['name'] ?? row[kind.keyField]}'),
                  subtitle: Text(
                    [
                      '${row[kind.keyField]}',
                      statusLabel('${row['status'] ?? ''}'),
                      if (!kind.isCampaign)
                        statusLabel('${row['channel'] ?? ''}'),
                      if (kind.isCampaign) ..._campaignScheduleLabel(row),
                    ].join(' · '),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => _open(row['id'] as String),
                ),
              ),
            _PageControls(
              offset: _offset,
              size: communicationsConfigurationPageSize,
              hasNext: page.hasNext,
              onPage: _refresh,
            ),
          ],
        ],
      );
    },
  );
}

List<String> _campaignScheduleLabel(Map<String, dynamic> row) {
  final instant = DateTime.tryParse('${row['scheduled_for']}');
  if (instant == null) return const [];
  final timeZone = '${row['timezone'] ?? defaultCampaignTimeZone}';
  final zone = campaignLocation(timeZone) == null ? 'UTC' : timeZone;
  return ['${campaignWallTime(instant, zone)} $zone'];
}

class _PageControls extends StatelessWidget {
  const _PageControls({
    required this.offset,
    required this.size,
    required this.hasNext,
    required this.onPage,
  });

  final int offset;
  final int size;
  final bool hasNext;
  final ValueChanged<int> onPage;

  @override
  Widget build(BuildContext context) => offset == 0 && !hasNext
      ? const SizedBox.shrink()
      : Wrap(
          spacing: 8,
          runSpacing: 8,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            OutlinedButton(
              onPressed: offset == 0 ? null : () => onPage(offset - size),
              child: const Text('Previous page'),
            ),
            Text('Page ${offset ~/ size + 1}'),
            OutlinedButton(
              onPressed: hasNext ? () => onPage(offset + size) : null,
              child: const Text('Next page'),
            ),
          ],
        );
}

class _ConfigurationEditor extends StatelessWidget {
  _ConfigurationEditor({required this.platform, required this.kind, this.id})
    : configuration = id == null
          ? Future<Map<String, dynamic>?>.value(null)
          : platform.readCommunicationsConfiguration(kind, id);

  final InternalPlatform platform;
  final CommunicationsConfigurationKind kind;
  final String? id;
  final Future<Map<String, dynamic>?> configuration;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('${id == null ? 'New' : 'Edit'} ${kind.label}')),
    body: FutureBuilder(
      future: configuration,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return _CommunicationsList(
            children: [
              Text(
                appActionError(
                  snapshot.error!,
                  'Could not load the ${kind.label}.',
                ),
              ),
            ],
          );
        }
        return _ConfigurationForm(
          platform: platform,
          kind: kind,
          original: snapshot.data,
        );
      },
    ),
  );
}

const _senderStatuses = {
  'draft': 'Draft',
  'active': 'Active',
  'archived': 'Archived',
};
const _campaignStatuses = {
  'draft': 'Draft',
  'scheduled': 'Scheduled',
  'paused': 'Paused',
  'completed': 'Completed',
  'canceled': 'Canceled',
};

typedef _Reference = ({String id, String label});

_Reference? _reference(Object? value) {
  final id = communicationsReferenceId(value);
  if (id.isEmpty) return null;
  final name = value is Map ? value['name'] : null;
  return (id: id, label: name is String && name.isNotEmpty ? name : id);
}

class _ConfigurationForm extends StatefulWidget {
  const _ConfigurationForm({
    required this.platform,
    required this.kind,
    required this.original,
  });

  final InternalPlatform platform;
  final CommunicationsConfigurationKind kind;
  final Map<String, dynamic>? original;

  @override
  State<_ConfigurationForm> createState() => _ConfigurationFormState();
}

class _ConfigurationFormState extends State<_ConfigurationForm> {
  late final _original = widget.original;
  late final _id = '${_original?['id'] ?? newRecordId()}';
  late final _isCampaign = widget.kind.isCampaign;
  late final _timeZone = '${_original?['timezone'] ?? defaultCampaignTimeZone}';
  late final _scheduled = DateTime.tryParse('${_original?['scheduled_for']}');
  late final _initialTime = _scheduled == null
      ? ''
      : campaignWallTime(_scheduled, _timeZone);

  late final _fields = <String, TextEditingController>{
    for (final key in [widget.kind.keyField, 'name', 'description'])
      key: _controller(key),
    'rate_per_minute': _controller('rate_per_minute', '60'),
    'batch_size': _controller('batch_size', '100'),
    if (_isCampaign) ...{
      'timezone': TextEditingController(text: _timeZone),
      'scheduled_for': TextEditingController(text: _initialTime),
      'recurrence_rule': _controller('recurrence_rule'),
      'audience_key': _controller('audience_key'),
      'audience_filter_json': _jsonController('audience_filter_json'),
      'quiet_hours_json': _jsonController('quiet_hours_json'),
    } else ...{
      'provider_key': _controller('provider_key', 'smtp:default'),
      'from_name': _controller('from_name', 'Suncoast Systems'),
      'from_address': _controller('from_address'),
      'reply_to_address': _controller('reply_to_address'),
      'settings_json': _jsonController('settings_json'),
    },
  };
  late String _status = '${_original?['status'] ?? 'draft'}';
  late String _channel = '${_original?['channel'] ?? 'email'}';
  late String _messageClass = '${_original?['message_class'] ?? 'marketing'}';
  late _Reference? _template = _reference(_original?['template_id']);
  late _Reference? _sender = _reference(_original?['sender_profile_id']);
  bool _saving = false;
  String? _error;

  TextEditingController _controller(String key, [String fallback = '']) =>
      TextEditingController(text: '${_original?[key] ?? fallback}');

  TextEditingController _jsonController(String key) {
    final value = _original?[key];
    return TextEditingController(
      text: value is String
          ? value
          : const JsonEncoder.withIndent('  ').convert(value ?? const {}),
    );
  }

  @override
  void dispose() {
    for (final field in _fields.values) {
      field.dispose();
    }
    super.dispose();
  }

  String _read(String key) => _fields[key]!.text.trim();

  int _positive(String key, String label) {
    final value = int.tryParse(_read(key));
    if (value == null || value < 1 || value > 2147483647) {
      throw AppEditorFailure('$label must be a positive whole number.');
    }
    return value;
  }

  Map<String, dynamic> _json(String key, String label) {
    try {
      final value = jsonDecode(_read(key));
      if (value is Map<String, dynamic>) return value;
    } on FormatException {
      // The editor can display a field-specific message for invalid JSON.
    }
    throw AppEditorFailure('$label must be a JSON object.');
  }

  Future<void> _pickSchedule() async {
    DateTime initial;
    try {
      initial = parseCampaignWallTime(_read('scheduled_for'));
    } on AppEditorFailure {
      initial = parseCampaignWallTime(
        campaignWallTime(DateTime.now(), _read('timezone')),
      );
    }
    final first = DateTime(1900);
    final last = DateTime(9999, 12, 31);
    final initialDate = DateTime(initial.year, initial.month, initial.day);
    final day = await showDatePicker(
      context: context,
      initialDate: initialDate.isBefore(first) ? first : initialDate,
      firstDate: first,
      lastDate: last,
    );
    if (!mounted || day == null) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(initial),
    );
    if (!mounted || time == null) return;
    final selected = DateTime.utc(
      day.year,
      day.month,
      day.day,
      time.hour,
      time.minute,
    );
    _fields['scheduled_for']!.text = selected
        .toIso8601String()
        .substring(0, 16)
        .replaceFirst('T', ' ');
  }

  Future<({bool canceled, DateTime? instant})> _resolveSchedule() async {
    final zoneName = _read('timezone');
    final value = _read('scheduled_for');
    if (_original != null && zoneName == _timeZone && value == _initialTime) {
      return (canceled: false, instant: _scheduled);
    }
    final zone = campaignLocation(zoneName);
    if (zone == null) {
      throw const AppEditorFailure(
        'Enter an IANA time zone such as America/New_York.',
      );
    }
    if (value.isEmpty) return (canceled: false, instant: null);

    final candidates = campaignScheduleInstants(
      parseCampaignWallTime(value),
      zone,
    );
    if (candidates.isEmpty) {
      throw const AppEditorFailure(
        'This time is skipped by daylight saving. Choose a different time.',
      );
    }
    if (candidates.length == 1) {
      return (canceled: false, instant: candidates.single);
    }
    final chosen = await showDialog<DateTime>(
      context: context,
      builder: (context) => SimpleDialog(
        title: const Text('This local time occurs twice'),
        children: [
          for (final candidate in candidates)
            SimpleDialogOption(
              onPressed: () => Navigator.of(context).pop(candidate),
              child: Text(campaignTimeZoneOffset(candidate, zone)),
            ),
        ],
      ),
    );
    return (canceled: chosen == null, instant: chosen);
  }

  Future<void> _pickReference({required bool template}) async {
    final selected = await Navigator.of(context).push<_Reference>(
      MaterialPageRoute(
        builder: (_) => _CampaignReferencePicker(
          platform: widget.platform,
          template: template,
        ),
      ),
    );
    if (!mounted || selected == null) return;
    setState(() {
      if (template) {
        _template = selected;
      } else {
        _sender = selected;
      }
    });
  }

  Future<void> _save() async {
    if (_saving) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final keyField = widget.kind.keyField;
      if (_read(keyField).isEmpty || _read('name').isEmpty) {
        throw const AppEditorFailure('Enter a key and name.');
      }
      final values = <String, dynamic>{
        keyField: _read(keyField),
        'name': _read('name'),
        'description': _read('description'),
        'status': _status,
        'rate_per_minute': _positive('rate_per_minute', 'Rate per minute'),
        'batch_size': _positive('batch_size', 'Batch size'),
      };
      if (_isCampaign) {
        final resolved = await _resolveSchedule();
        if (!mounted || resolved.canceled) return;
        final instant = resolved.instant;
        if (_status == 'scheduled' &&
            (_original?['status'] != 'scheduled' || instant != _scheduled)) {
          if (instant == null || !instant.isAfter(DateTime.now())) {
            throw const AppEditorFailure(
              'Choose a future date and time to schedule the campaign.',
            );
          }
          if (_template == null || _read('audience_key').isEmpty) {
            throw const AppEditorFailure(
              'Choose a template and enter an audience key to schedule the campaign.',
            );
          }
        }
        values.addAll({
          'template_id': _template?.id,
          'sender_profile_id': _sender?.id,
          'message_class': _messageClass,
          'timezone': _read('timezone'),
          'scheduled_for': instant?.toUtc().toIso8601String(),
          'recurrence_rule': _read('recurrence_rule'),
          'audience_key': _read('audience_key'),
          'audience_filter_json': _json(
            'audience_filter_json',
            'Audience filters',
          ),
          'quiet_hours_json': _json('quiet_hours_json', 'Quiet hours'),
        });
        if (_status == 'scheduled') {
          final confirmed = await confirmSuncoastAction(
            context,
            title: 'Save scheduled campaign?',
            message:
                'This saves the schedule and audience for ${_read('name')}.',
            action: 'Save schedule',
          );
          if (!mounted || !confirmed) return;
        }
      } else {
        for (final entry in {
          'from_address': 'From address',
          'reply_to_address': 'Reply-to address',
        }.entries) {
          final address = _read(entry.key);
          if (address.isNotEmpty &&
              !RegExp(r'^[^@\s]+@[^@\s]+$').hasMatch(address)) {
            throw AppEditorFailure('${entry.value} must be an email address.');
          }
        }
        values.addAll({
          'channel': _channel,
          for (final key in const [
            'provider_key',
            'from_name',
            'from_address',
            'reply_to_address',
          ])
            key: _read(key),
          'settings_json': _json('settings_json', 'Provider settings'),
        });
      }
      await widget.platform.saveCommunicationsConfiguration(
        widget.kind,
        id: _id,
        values: values,
        original: _original,
      );
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = error is AppEditorFailure
              ? error.message
              : appActionError(
                  error,
                  'Could not save the ${widget.kind.label}.',
                );
        });
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => _CommunicationsList(
    children: [
      _field(widget.kind.keyField, _isCampaign ? 'Campaign key' : 'Sender key'),
      _field('name', 'Name'),
      _field('description', 'Description', multiline: true),
      _choice(
        'Status',
        _status,
        _isCampaign ? _campaignStatuses : _senderStatuses,
        (value) => _status = value,
      ),
      if (_isCampaign) ...[
        _choice('Message class', _messageClass, const {
          'marketing': 'Marketing / newsletter',
          'transactional': 'Transactional',
          'operational': 'Operational',
        }, (value) => _messageClass = value),
        _referenceField('Template', _template, template: true),
        _referenceField('Sender profile', _sender, template: false),
        _field('audience_key', 'Audience key'),
        _field('timezone', 'Time zone', hint: 'America/New_York'),
        _field(
          'scheduled_for',
          'Scheduled date and time',
          hint: 'YYYY-MM-DD HH:MM',
          suffix: IconButton(
            onPressed: _saving ? null : _pickSchedule,
            tooltip: 'Pick date and time',
            icon: const Icon(Icons.calendar_month),
          ),
        ),
        _field(
          'recurrence_rule',
          'Recurrence rule (RRULE)',
          hint: 'FREQ=WEEKLY;BYDAY=MO',
        ),
      ] else ...[
        _choice('Channel', _channel, {
          for (final channel in TemplatePreviewChannel.values)
            channel.key: channel.label,
        }, (value) => _channel = value),
        _field('provider_key', 'Provider key', hint: 'smtp:default'),
        _field('from_name', 'From name'),
        _field(
          'from_address',
          'From address',
          keyboard: TextInputType.emailAddress,
        ),
        _field(
          'reply_to_address',
          'Reply-to address',
          keyboard: TextInputType.emailAddress,
        ),
      ],
      _field(
        'rate_per_minute',
        'Rate per minute',
        keyboard: TextInputType.number,
      ),
      _field('batch_size', 'Batch size', keyboard: TextInputType.number),
      ExpansionTile(
        title: const Text('Advanced settings'),
        children: [
          if (_isCampaign) ...[
            _field(
              'audience_filter_json',
              'Audience filters JSON',
              multiline: true,
            ),
            _field('quiet_hours_json', 'Quiet hours JSON', multiline: true),
          ] else
            _field('settings_json', 'Provider settings JSON', multiline: true),
        ],
      ),
      if (_error != null)
        Text(
          _error!,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
      if (_saving) const LinearProgressIndicator(),
      Align(
        alignment: Alignment.centerLeft,
        child: FilledButton(
          onPressed: _saving ? null : _save,
          child: Text('Save ${widget.kind.label}'),
        ),
      ),
    ],
  );

  Widget _field(
    String key,
    String label, {
    String? hint,
    Widget? suffix,
    bool multiline = false,
    TextInputType? keyboard,
  }) => TextField(
    enabled: !_saving,
    controller: _fields[key],
    keyboardType: keyboard,
    minLines: multiline ? 2 : 1,
    maxLines: multiline ? 5 : 1,
    decoration: InputDecoration(
      labelText: label,
      hintText: hint,
      suffixIcon: suffix,
    ),
  );

  Widget _choice(
    String label,
    String value,
    Map<String, String> options,
    ValueChanged<String> onChange,
  ) => DropdownButtonFormField<String>(
    initialValue: value,
    isExpanded: true,
    decoration: InputDecoration(labelText: label),
    onChanged: _saving
        ? null
        : (next) {
            if (next != null) setState(() => onChange(next));
          },
    items: [
      for (final entry in {
        ...options,
        if (!options.containsKey(value)) value: statusLabel(value),
      }.entries)
        DropdownMenuItem(value: entry.key, child: Text(entry.value)),
    ],
  );

  Widget _referenceField(
    String label,
    _Reference? reference, {
    required bool template,
  }) => ListTile(
    contentPadding: EdgeInsets.zero,
    title: Text(label),
    subtitle: Text(reference?.label ?? 'Select $label'.toLowerCase()),
    onTap: _saving ? null : () => _pickReference(template: template),
    trailing: reference == null
        ? const Icon(Icons.chevron_right)
        : IconButton(
            tooltip: 'Clear $label',
            onPressed: _saving
                ? null
                : () => setState(() {
                    if (template) {
                      _template = null;
                    } else {
                      _sender = null;
                    }
                  }),
            icon: const Icon(Icons.clear),
          ),
  );
}

typedef _ReferencePage = ({List<_Reference> items, bool hasNext});

class _CampaignReferencePicker extends StatefulWidget {
  const _CampaignReferencePicker({
    required this.platform,
    required this.template,
  });

  final InternalPlatform platform;
  final bool template;

  @override
  State<_CampaignReferencePicker> createState() =>
      _CampaignReferencePickerState();
}

class _CampaignReferencePickerState extends State<_CampaignReferencePicker> {
  final _search = TextEditingController();
  String _query = '';
  int _offset = 0;
  late var _page = _load();
  String get _label => widget.template ? 'template' : 'sender profile';
  int get _pageSize => widget.template
      ? notificationTemplatePageSize
      : communicationsConfigurationPageSize;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<_ReferencePage> _load() async {
    if (widget.template) {
      final page = await widget.platform.notificationTemplates(
        search: _query,
        status: '',
        offset: _offset,
      );
      return (
        items: [
          for (final item in page.items)
            (id: item.id, label: '${item.name} (${item.locale})'),
        ],
        hasNext: page.hasNext,
      );
    }
    final page = await widget.platform.communicationsConfiguration(
      CommunicationsConfigurationKind.sender,
      offset: _offset,
      search: _query,
    );
    return (
      items: [
        for (final item in page.items)
          (
            id: item['id'] as String,
            label: '${item['name'] ?? item['profile_key']}',
          ),
      ],
      hasNext: page.hasNext,
    );
  }

  void _refresh(int offset) => setState(() {
    _offset = offset;
    _page = _load();
  });

  void _applySearch() {
    _query = _search.text.trim();
    _refresh(0);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('Select $_label')),
    body: FutureBuilder(
      future: _page,
      builder: (context, snapshot) {
        final loading = snapshot.connectionState != ConnectionState.done;
        final page = snapshot.data;
        return _CommunicationsList(
          children: [
            TextField(
              controller: _search,
              enabled: !loading,
              onSubmitted: (_) => _applySearch(),
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                labelText: 'Search $_label',
                suffixIcon: IconButton(
                  tooltip: 'Search',
                  onPressed: loading ? null : _applySearch,
                  icon: const Icon(Icons.search),
                ),
              ),
            ),
            if (loading)
              const LinearProgressIndicator()
            else if (snapshot.hasError)
              Text(
                appActionError(
                  snapshot.error!,
                  'Could not load $_label choices.',
                ),
              )
            else if (page != null) ...[
              if (page.items.isEmpty) const Text('No matching records.'),
              for (final item in page.items)
                ListTile(
                  title: Text(item.label),
                  onTap: () => Navigator.of(context).pop(item),
                ),
              _PageControls(
                offset: _offset,
                size: _pageSize,
                hasNext: page.hasNext,
                onPage: _refresh,
              ),
            ],
          ],
        );
      },
    ),
  );
}

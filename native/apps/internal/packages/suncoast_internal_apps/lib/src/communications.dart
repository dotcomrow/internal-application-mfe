import 'dart:async';
import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'app_configuration.dart';
import 'campaign_schedule.dart';
import 'communications_editor.dart';
import 'communications_preview.dart';
import 'platform.dart';
import 'presentation.dart';
import 'record_id.dart';

part 'communications_configuration.dart';

const _templateStatuses = {
  '': 'All statuses',
  'active': 'Active',
  'published': 'Published',
  'draft': 'Draft',
  'archived': 'Archived',
};

class InternalCommunications extends StatelessWidget {
  const InternalCommunications({super.key, required this.services});

  final ModuleServices services;

  @override
  Widget build(BuildContext context) {
    final platform = InternalPlatform(services);
    return DefaultTabController(
      length: 3,
      child: Column(
        children: [
          const TabBar(
            tabs: [
              Tab(text: 'Templates'),
              Tab(text: 'Senders'),
              Tab(text: 'Campaigns'),
            ],
          ),
          Expanded(
            child: TabBarView(
              children: [
                _Templates(platform: platform),
                _ConfigurationList(
                  platform: platform,
                  kind: CommunicationsConfigurationKind.sender,
                ),
                _ConfigurationList(
                  platform: platform,
                  kind: CommunicationsConfigurationKind.campaign,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Templates extends StatefulWidget {
  const _Templates({required this.platform});

  final InternalPlatform platform;

  @override
  State<_Templates> createState() => _TemplatesState();
}

class _TemplatesState extends State<_Templates> {
  InternalPlatform get _platform => widget.platform;
  final _search = TextEditingController();
  final _scroll = ScrollController();
  String _appliedSearch = '';
  String _status = '';
  int _offset = 0;
  bool _hasNext = false;
  bool _loading = false;
  List<NotificationTemplate> _items = const [];
  GraphqlFailure? _error;

  @override
  void initState() {
    super.initState();
    unawaited(_load(offset: 0));
  }

  @override
  void dispose() {
    _search.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load({required int offset}) async {
    if (_loading) return;
    setState(() {
      _loading = true;
      _offset = offset;
      _error = null;
    });
    if (_scroll.hasClients) _scroll.jumpTo(0);
    try {
      final page = await _platform.notificationTemplates(
        search: _appliedSearch,
        status: _status,
        offset: offset,
      );
      if (!mounted) return;
      setState(() {
        _items = page.items;
        _hasNext = page.hasNext;
      });
    } on GraphqlFailure catch (error) {
      if (mounted) setState(() => _error = error);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _applyFilters(String status) {
    _appliedSearch = _search.text.trim();
    _status = status;
    unawaited(_load(offset: 0));
  }

  Future<void> _open(NotificationTemplate item) async {
    final changed = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => _TemplateDetails(platform: _platform, item: item),
      ),
    );
    if (mounted && changed == true) await _load(offset: _offset);
  }

  Future<void> _create() async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => NotificationTemplateEditor(platform: _platform),
      ),
    );
    if (mounted && saved == true) await _load(offset: 0);
  }

  @override
  Widget build(BuildContext context) => _CommunicationsList(
    controller: _scroll,
    children: [
      TextField(
        controller: _search,
        enabled: !_loading,
        textInputAction: TextInputAction.search,
        onSubmitted: (_) => _applyFilters(_status),
        decoration: InputDecoration(
          labelText: 'Search templates',
          suffixIcon: IconButton(
            tooltip: 'Search',
            onPressed: _loading ? null : () => _applyFilters(_status),
            icon: const Icon(Icons.search),
          ),
        ),
      ),
      Wrap(
        spacing: 12,
        runSpacing: 8,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          DropdownButton<String>(
            value: _status,
            items: [
              for (final entry in _templateStatuses.entries)
                DropdownMenuItem(value: entry.key, child: Text(entry.value)),
            ],
            onChanged: _loading ? null : (value) => _applyFilters(value ?? ''),
          ),
          FilledButton.icon(
            onPressed: _loading ? null : () => unawaited(_create()),
            icon: const Icon(Icons.add),
            label: const Text('New template'),
          ),
          TextButton.icon(
            onPressed: _loading
                ? null
                : () => unawaited(_load(offset: _offset)),
            icon: const Icon(Icons.refresh),
            label: const Text('Refresh'),
          ),
        ],
      ),
      if (_loading)
        const LinearProgressIndicator(semanticsLabel: 'Loading templates')
      else if (_error case final error?)
        Text(appActionError(error, 'Could not load templates. Try refreshing.'))
      else if (_items.isEmpty)
        const Text('No templates match these filters.')
      else
        for (final item in _items)
          Card(
            child: ListTile(
              title: Text(item.name),
              subtitle: Text(
                [item.key, item.locale, statusLabel(item.status)].join(' · '),
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => unawaited(_open(item)),
            ),
          ),
      if (!_loading && _error == null && (_offset > 0 || _hasNext))
        Wrap(
          spacing: 12,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            OutlinedButton(
              onPressed: _offset > 0
                  ? () => unawaited(
                      _load(offset: _offset - notificationTemplatePageSize),
                    )
                  : null,
              child: const Text('Previous page'),
            ),
            Text('Page ${_offset ~/ notificationTemplatePageSize + 1}'),
            OutlinedButton(
              onPressed: _hasNext
                  ? () => unawaited(
                      _load(offset: _offset + notificationTemplatePageSize),
                    )
                  : null,
              child: const Text('Next page'),
            ),
          ],
        ),
    ],
  );
}

class _TemplateDetails extends StatefulWidget {
  const _TemplateDetails({required this.platform, required this.item});

  final InternalPlatform platform;
  final NotificationTemplate item;

  @override
  State<_TemplateDetails> createState() => _TemplateDetailsState();
}

class _TemplateDetailsState extends State<_TemplateDetails> {
  NotificationTemplate? _template;
  TemplatePreviewChannel? _channel;
  NotificationTemplatePreview? _preview;
  bool _loading = true;
  bool _rendering = false;
  GraphqlFailure? _loadError;
  GraphqlFailure? _previewError;

  @override
  void initState() {
    super.initState();
    unawaited(_load());
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });
    try {
      final template = await widget.platform.readNotificationTemplate(
        widget.item.id,
      );
      if (!mounted) return;
      setState(() {
        _template = template;
        _channel = template.previewChannels.firstOrNull;
      });
    } on GraphqlFailure catch (error) {
      if (mounted) setState(() => _loadError = error);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _edit(NotificationTemplate template) async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => NotificationTemplateEditor(
          platform: widget.platform,
          original: template,
        ),
      ),
    );
    if (mounted && saved == true) Navigator.of(context).pop(true);
  }

  Future<void> _render() async {
    final template = _template;
    final channel = _channel;
    if (template == null || channel == null || _rendering) return;
    setState(() {
      _rendering = true;
      _preview = null;
      _previewError = null;
    });
    try {
      final preview = await widget.platform.previewNotificationTemplate(
        template,
        channel,
      );
      if (mounted) setState(() => _preview = preview);
    } on GraphqlFailure catch (error) {
      if (mounted) setState(() => _previewError = error);
    } finally {
      if (mounted) setState(() => _rendering = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final template = _template;
    final preview = _preview;
    final channel = _channel;
    return Scaffold(
      appBar: AppBar(title: const Text('Template details')),
      body: _CommunicationsList(
        children: [
          Text(
            template?.name ?? widget.item.name,
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          if (_loading)
            const LinearProgressIndicator(semanticsLabel: 'Loading template')
          else if (_loadError case final error?) ...[
            Text(appActionError(error, 'Could not load this template.')),
            OutlinedButton(
              onPressed: () => unawaited(_load()),
              child: const Text('Retry'),
            ),
          ] else if (template != null) ...[
            Align(
              alignment: Alignment.centerLeft,
              child: OutlinedButton.icon(
                onPressed: _rendering ? null : () => unawaited(_edit(template)),
                icon: const Icon(Icons.edit_outlined),
                label: const Text('Edit template'),
              ),
            ),
            SelectableText(template.key),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                operationStatus(template.status),
                Chip(label: Text(template.locale)),
                Chip(label: Text(statusLabel(template.messageClass))),
                if (template.version case final version?)
                  Chip(label: Text('Version $version')),
              ],
            ),
            if (template.description.isNotEmpty) Text(template.description),
            if (template.updatedAt case final updatedAt?)
              Text('Updated ${shortTime(context, updatedAt)}'),
            if (template.requiredParameters.isNotEmpty)
              Text(
                'Required parameters\n${template.requiredParameters.join(', ')}',
              ),
            if (channel == null)
              const Text('This template has no supported preview channel.')
            else ...[
              Text(
                'Sample preview',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              Wrap(
                spacing: 12,
                runSpacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  DropdownButton<TemplatePreviewChannel>(
                    value: channel,
                    items: [
                      for (final item in template.previewChannels)
                        DropdownMenuItem(value: item, child: Text(item.label)),
                    ],
                    onChanged: _rendering
                        ? null
                        : (value) => setState(() {
                            _channel = value;
                            _preview = null;
                            _previewError = null;
                          }),
                  ),
                  FilledButton.icon(
                    onPressed: _rendering ? null : () => unawaited(_render()),
                    icon: const Icon(Icons.preview_outlined),
                    label: const Text('Render preview'),
                  ),
                ],
              ),
            ],
          ],
          if (_rendering)
            const LinearProgressIndicator(semanticsLabel: 'Rendering preview'),
          if (_previewError case final error?)
            Text(appActionError(error, 'Could not render the preview.')),
          if (preview != null) CommunicationsPreviewCard(preview: preview),
        ],
      ),
    );
  }
}

class _CommunicationsList extends StatelessWidget {
  const _CommunicationsList({required this.children, this.controller});

  final List<Widget> children;
  final ScrollController? controller;

  @override
  Widget build(BuildContext context) {
    final layout = SuncoastLayout.of(context);
    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: layout.contentWidth),
        child: ListView.separated(
          controller: controller,
          padding: EdgeInsets.all(layout.pagePadding),
          itemCount: children.length,
          itemBuilder: (_, index) => children[index],
          separatorBuilder: (_, _) => const SizedBox(height: 8),
        ),
      ),
    );
  }
}

import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:suncoast_internal_operations/suncoast_internal_operations.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

import 'package:url_launcher/url_launcher.dart';

part 'src/auth_registration_editor.dart';
part 'src/mfe_release.dart';
part 'src/registry_detail.dart';

enum RegistryCollection {
  authApps('auth-apps', 'Auth apps', {
    'all': 'All apps',
    'enabled': 'Enabled',
    'disabled': 'Disabled',
  }),
  keycloakAccounts('keycloak-app-accounts', 'Keycloak app accounts', {
    'internal': 'Internal',
    'external': 'External',
  }),
  modules('modules', 'MFEs', {
    'all': 'All channels',
    'preview': 'Preview',
    'prod': 'Production',
  });

  const RegistryCollection(this.key, this.label, this.filters);

  final String key;
  final String label;
  final Map<String, String> filters;
}

class InternalAuth extends StatefulWidget {
  const InternalAuth({super.key, required this.services});

  final ModuleServices services;

  @override
  State<InternalAuth> createState() => _InternalAuthState();
}

class _InternalAuthState extends State<InternalAuth> {
  RegistryCollection _collection = RegistryCollection.authApps;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: Wrap(
          spacing: 8,
          children: [
            for (final collection in [
              RegistryCollection.authApps,
              RegistryCollection.keycloakAccounts,
            ])
              ChoiceChip(
                label: Text(collection.label),
                selected: _collection == collection,
                onSelected: (selected) {
                  if (selected) setState(() => _collection = collection);
                },
              ),
          ],
        ),
      ),
      Expanded(
        child: InternalRegistry(
          services: widget.services,
          collection: _collection,
        ),
      ),
    ],
  );
}

class InternalRegistry extends StatefulWidget {
  const InternalRegistry({
    super.key,
    required this.services,
    required this.collection,
    this.showPreviewRegistry = false,
    this.allowProductionPromotion = false,
  });

  final ModuleServices services;
  final RegistryCollection collection;
  final bool showPreviewRegistry;
  final bool allowProductionPromotion;

  @override
  State<InternalRegistry> createState() => _InternalRegistryState();
}

class _InternalRegistryState extends State<InternalRegistry> {
  static const _pageSize = 20;
  final _search = TextEditingController();
  OperationTracking? _tracking;
  late Future<Map<String, dynamic>> _page = _load();
  bool _previewRegistry = false;
  late String _filter = widget.collection.filters.keys.first;
  String _query = '';
  int _offset = 0;

  bool get _isModules => widget.collection == RegistryCollection.modules;

  bool get _isAccounts =>
      widget.collection == RegistryCollection.keycloakAccounts;

  Future<Map<String, dynamic>> _load() {
    _tracking?.close();
    final tracking = OperationTracking();
    _tracking = tracking;
    return PlatformOperations(widget.services).submit(
      command: _previewRegistry
          ? InternalCommands.registryPreviewInventory
          : InternalCommands.registryInventory,
      resourceId: widget.collection.key,
      resourceName: widget.collection.label,
      payload: {
        'collection': widget.collection.key,
        'filter': _filter,
        'query': _query,
        'limit': _pageSize,
        'offset': _offset,
      },
      tracking: tracking,
    );
  }

  void _showPage(int offset) {
    setState(() {
      _offset = offset;
      _page = _load();
    });
  }

  void _runSearch() {
    _query = _search.text.trim();
    _showPage(0);
  }

  @override
  void didUpdateWidget(InternalRegistry oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.collection != widget.collection) {
      _filter = widget.collection.filters.keys.first;
      _query = '';
      _search.clear();
      _offset = 0;
      _page = _load();
    }
  }

  @override
  void dispose() {
    _tracking?.close();
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Center(
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 820),
      child: FutureBuilder<Map<String, dynamic>>(
        future: _page,
        builder: (context, state) {
          final loading = state.connectionState != ConnectionState.done;
          final data = state.data;
          final rawItems = data?['items'];
          final total = data?['total'];
          final items = rawItems is List
              ? rawItems.whereType<Map<String, dynamic>>().toList()
              : const <Map<String, dynamic>>[];
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              if (widget.showPreviewRegistry)
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: FilterChip(
                    label: const Text('Preview registry'),
                    selected: _previewRegistry,
                    onSelected: (selected) {
                      _previewRegistry = selected;
                      _filter = 'all';
                      _showPage(0);
                    },
                  ),
                ),
              if (_isModules)
                TextField(
                  controller: _search,
                  maxLength: 120,
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    labelText: 'Search MFEs',
                    counterText: '',
                    suffixIcon: IconButton(
                      tooltip: 'Search',
                      icon: const Icon(Icons.search),
                      onPressed: _runSearch,
                    ),
                  ),
                  onSubmitted: (_) => _runSearch(),
                ),
              Wrap(
                spacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  for (final filter in widget.collection.filters.entries)
                    ChoiceChip(
                      label: Text(filter.value),
                      selected: _filter == filter.key,
                      onSelected: (selected) {
                        if (!selected) return;
                        _filter = filter.key;
                        _showPage(0);
                      },
                    ),
                  IconButton(
                    tooltip: 'Refresh',
                    onPressed: loading ? null : () => _showPage(_offset),
                    icon: const Icon(Icons.refresh),
                  ),
                ],
              ),
              if (loading)
                const LinearProgressIndicator(
                  semanticsLabel: 'Loading registry',
                )
              else if (state.error case final error?)
                Text(
                  error is GraphqlFailure && error.kind == GraphqlError.denied
                      ? 'You do not have access to the registry.'
                      : _isAccounts
                      ? 'Unable to load Keycloak app accounts. Try refreshing.'
                      : _previewRegistry
                      ? 'The Preview registry is unavailable. Refresh to try again.'
                      : 'Unable to load the registry. Try refreshing.',
                )
              else if (rawItems is! List || (!_isAccounts && total is! int))
                const Text('Unable to read the registry response.')
              else if (items.isEmpty)
                Text(switch (widget.collection) {
                  RegistryCollection.keycloakAccounts =>
                    'No Keycloak app accounts found.',
                  RegistryCollection.modules => 'No MFEs found.',
                  RegistryCollection.authApps => 'No Auth apps found.',
                })
              else ...[
                Text(
                  _isAccounts
                      ? 'Accounts ${_offset + 1}–${_offset + items.length}'
                      : '${_offset + 1}–${_offset + items.length} of $total',
                ),
                for (final item in items)
                  Card(
                    child: switch (widget.collection) {
                      RegistryCollection.keycloakAccounts => _keycloakAccount(
                        item,
                      ),
                      RegistryCollection.modules => _module(item),
                      RegistryCollection.authApps => _authApp(item),
                    },
                  ),
              ],
              if (!loading && (_offset > 0 || data?['has_more'] == true))
                Wrap(
                  spacing: 12,
                  children: [
                    TextButton(
                      onPressed: _offset == 0
                          ? null
                          : () => _showPage(_offset - _pageSize),
                      child: const Text('Previous'),
                    ),
                    TextButton(
                      onPressed: data?['has_more'] == true
                          ? () => _showPage(_offset + _pageSize)
                          : null,
                      child: const Text('Next'),
                    ),
                  ],
                ),
            ],
          );
        },
      ),
    ),
  );

  void _openDetail(Object? key) {
    if (key is! String || key.isEmpty) return;
    Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => _RegistryDetail(
          services: widget.services,
          collection: widget.collection,
          registryKey: key,
          previewRegistry: _previewRegistry,
          allowProductionPromotion: widget.allowProductionPromotion,
        ),
      ),
    );
  }

  Widget _module(Map<String, dynamic> item) => ListTile(
    onTap: () => _openDetail(item['module_key']),
    trailing: const Icon(Icons.chevron_right),
    title: Text(_text(item['module_key'], 'MFE')),
    subtitle: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (item['provider'] case final String provider) Text(provider),
        if (item['component_type'] case final String type) Text(type),
        Text("Preview ${_text(item['latest_version_preview'], '—')}"),
        Text("Production ${_text(item['latest_version_prod'], '—')}"),
      ],
    ),
  );

  Widget _keycloakAccount(Map<String, dynamic> item) {
    final clientId = _text(item['client_id'], '');
    final displayName = _text(item['display_name'], clientId);
    final credentials = item['service_account_enabled'] == true
        ? 'Service account enabled'
        : item['public_client'] == true
        ? 'Public client'
        : 'Confidential client';
    return ListTile(
      title: Text(displayName),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (displayName != clientId) Text(clientId),
          Text(credentials),
          Text(item['enabled'] == true ? 'Enabled' : 'Disabled'),
        ],
      ),
    );
  }

  Widget _authApp(Map<String, dynamic> item) => ListTile(
    onTap: () => _openDetail(item['slug']),
    trailing: const Icon(Icons.chevron_right),
    title: Text(_text(item['display_name'], _text(item['slug'], 'Auth app'))),
    subtitle: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (item['slug'] case final String slug) Text(slug),
        if (item['enabled'] case final bool enabled)
          Text(enabled ? 'Enabled' : 'Disabled'),
        if (item['module_key'] case final String moduleKey) Text(moduleKey),
      ],
    ),
  );

  String _text(Object? value, String fallback) =>
      value is String && value.trim().isNotEmpty ? value : fallback;
}

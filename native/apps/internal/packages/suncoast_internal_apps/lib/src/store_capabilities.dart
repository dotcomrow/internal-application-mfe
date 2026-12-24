import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'app_configuration.dart';
import 'platform.dart';
import 'presentation.dart';

const _capabilities = {
  'push_notifications': 'Push Notifications',
  'associated_domains': 'Associated Domains',
};
const _channels = {'preview': 'Preview', 'production': 'Production'};

Map<String, dynamic> _object(Object? value) =>
    value is Map<String, dynamic> ? value : const {};

Map<String, dynamic> _savedPolicy(AppConfiguration app) => _object(
  _object(_object(app.row['config_json'])['nativeStore'])['capabilities'],
);

enum _Setting {
  appDefault('Use app default', null),
  enabled('Enabled', true),
  disabled('Disabled', false);

  const _Setting(this.label, this.value);
  final String label;
  final bool? value;
}

class StoreCapabilitiesEditor extends StatefulWidget {
  const StoreCapabilitiesEditor({
    super.key,
    required this.app,
    required this.platform,
  });

  final AppRecord app;
  final InternalPlatform platform;

  @override
  State<StoreCapabilitiesEditor> createState() =>
      _StoreCapabilitiesEditorState();
}

class _StoreCapabilitiesEditorState extends State<StoreCapabilitiesEditor> {
  late final _load = widget.platform.loadAppConfiguration(widget.app.id);
  final _edits = <String, Map<String, dynamic>>{};
  String _channel = 'preview';
  bool _saving = false;
  String? _error;

  Map<String, dynamic> _policy(AppConfiguration app, String channel) =>
      _edits[channel] ?? _object(_savedPolicy(app)[channel]);

  void _set(AppConfiguration app, String capability, _Setting setting) {
    final next = {..._policy(app, _channel)};
    if (setting.value == null) {
      next.remove(capability);
    } else {
      next[capability] = setting.value;
    }
    setState(() => _edits[_channel] = next);
  }

  Future<void> _save(AppConfiguration app) async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final config = {..._object(app.row['config_json'])};
      final native = {..._object(config['nativeStore'])};
      final policy = {..._savedPolicy(app)};
      for (final entry in _edits.entries) {
        if (entry.value.isEmpty) {
          policy.remove(entry.key);
        } else {
          policy[entry.key] = entry.value;
        }
      }
      if (policy.isEmpty) {
        native.remove('capabilities');
      } else {
        native['capabilities'] = policy;
      }
      if (native.isEmpty) {
        config.remove('nativeStore');
      } else {
        config['nativeStore'] = native;
      }
      await widget.platform.saveApp(
        id: app.id,
        existing: app,
        changes: {'config_json': config},
      );
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = switch (error) {
            AppEditorFailure(:final message) => message,
            _ => appActionError(error, 'Could not save capabilities.'),
          };
        });
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _copySavedSettings(AppConfiguration app) async {
    final policy = _object(_savedPolicy(app)[_channel]);
    final snapshot = {
      'version': 1,
      'app': widget.app.key,
      'channel': _channel,
      for (final key in _capabilities.keys)
        if (policy[key] is bool) key: policy[key],
    };
    try {
      await Clipboard.setData(ClipboardData(text: jsonEncode(snapshot)));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${_channels[_channel]} workflow settings copied.'),
          ),
        );
      }
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not copy workflow settings.');
    }
  }

  Widget _editor(AppConfiguration app) {
    final policy = _policy(app, _channel);
    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: SuncoastLayout.of(context).contentWidth,
        ),
        child: ListView(
          padding: EdgeInsets.all(SuncoastLayout.of(context).pagePadding),
          children: [
            Text(
              widget.app.name,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              children: [
                for (final channel in _channels.entries)
                  ChoiceChip(
                    label: Text(channel.value),
                    selected: _channel == channel.key,
                    onSelected: _saving
                        ? null
                        : (_) => setState(() => _channel = channel.key),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            const Text(
              'Store builds use the settings for their selected environment.',
            ),
            for (final capability in _capabilities.entries) ...[
              const SizedBox(height: 16),
              InputDecorator(
                decoration: InputDecoration(labelText: capability.value),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<_Setting>(
                    key: ValueKey(capability.key),
                    isExpanded: true,
                    value: _Setting.values.firstWhere(
                      (setting) => setting.value == policy[capability.key],
                      orElse: () => _Setting.appDefault,
                    ),
                    items: [
                      for (final setting in _Setting.values)
                        DropdownMenuItem(
                          value: setting,
                          child: Text(setting.label),
                        ),
                    ],
                    onChanged: _saving
                        ? null
                        : (setting) {
                            if (setting != null) {
                              _set(app, capability.key, setting);
                            }
                          },
                  ),
                ),
              ),
            ],
            if (_error case final message?) ...[
              const SizedBox(height: 12),
              Text(
                message,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ],
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _saving || _edits.isEmpty ? null : () => _save(app),
              child: Text(_saving ? 'Saving…' : 'Save capabilities'),
            ),
            TextButton(
              onPressed: _saving || _edits.isNotEmpty
                  ? null
                  : () => _copySavedSettings(app),
              child: const Text('Copy saved workflow settings'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Capabilities')),
    body: SafeArea(
      child: FutureBuilder<AppConfiguration>(
        future: _load,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return const Center(
              child: Text('Could not load the app capabilities.'),
            );
          }
          if (snapshot.data case final app?) return _editor(app);
          return const Center(child: CircularProgressIndicator());
        },
      ),
    ),
  );
}

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'app_configuration.dart';
import 'platform.dart';
import 'presentation.dart';

class DeploymentSecretsEditor extends StatefulWidget {
  const DeploymentSecretsEditor({super.key, required this.platform});

  final InternalPlatform platform;

  @override
  State<DeploymentSecretsEditor> createState() =>
      _DeploymentSecretsEditorState();
}

class _DeploymentSecretsEditorState extends State<DeploymentSecretsEditor> {
  static const _privateKeyField = 'github_app_private_key';
  final _controllers = {
    for (final key in deploymentSecretFields.keys)
      if (key != _privateKeyField) key: TextEditingController(),
  };
  late Future<DeploymentSecretsInfo> _loaded = _load();
  String _mode = 'token';
  String _privateKey = '';
  bool _saving = false;
  String? _error;

  Future<DeploymentSecretsInfo> _load() async {
    final info = await widget.platform.loadDeploymentSecrets();
    if (mounted) _mode = info.mode;
    return info;
  }

  Future<void> _pastePrivateKey() async {
    try {
      final value = (await Clipboard.getData(Clipboard.kTextPlain))?.text
          ?.trim();
      if (!mounted || _saving || _mode != 'github_app') return;
      setState(() {
        if (value != null && value.isNotEmpty) _privateKey = value;
        _error = value == null || value.isEmpty
            ? 'No key found in the clipboard.'
            : null;
      });
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not paste the key.');
    }
  }

  Future<void> _save(DeploymentSecretsInfo info) async {
    if (_saving) return;
    final changes = {
      for (final entry in _controllers.entries)
        if (entry.value.text.trim().isNotEmpty)
          entry.key: entry.value.text.trim(),
      if (_mode == 'github_app' && _privateKey.isNotEmpty)
        _privateKeyField: _privateKey,
    };
    if (changes.isEmpty && _mode == info.mode) {
      setState(() => _error = 'Enter a replacement value to make a change.');
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.platform.saveDeploymentSecrets(
        originalMode: info.mode,
        mode: _mode,
        changes: changes,
      );
      if (!mounted) return;
      for (final controller in _controllers.values) {
        controller.clear();
      }
      _privateKey = '';
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Deployment secrets saved to Vault.')),
      );
      Navigator.of(context).pop();
    } on AppEditorFailure catch (error) {
      if (mounted) setState(() => _error = error.message);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = appActionError(
            error,
            'Could not save deployment secrets.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  void dispose() {
    for (final controller in _controllers.values) {
      controller.dispose();
    }
    _privateKey = '';
    super.dispose();
  }

  Widget _field(String key, DeploymentSecretsInfo info) {
    final field = deploymentSecretFields[key]!;
    final identifier = info.identifiers[key];
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        key: ValueKey(key),
        controller: _controllers[key],
        enabled: !_saving,
        obscureText: field.sensitive,
        autocorrect: false,
        enableSuggestions: false,
        decoration: InputDecoration(
          labelText: field.label,
          helperText: (identifier?.isNotEmpty ?? false)
              ? 'Current: $identifier'
              : info.configured.contains(key)
              ? 'Configured'
              : null,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Deployment secrets')),
    body: SafeArea(
      child: FutureBuilder<DeploymentSecretsInfo>(
        future: _loaded,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          final info = snapshot.data;
          if (info == null) {
            return Center(
              child: TextButton.icon(
                onPressed: () => setState(() => _loaded = _load()),
                icon: const Icon(Icons.refresh),
                label: Text(
                  appActionError(
                    snapshot.error ?? StateError('Empty deployment settings'),
                    'Could not load deployment secrets. Retry',
                  ),
                ),
              ),
            );
          }
          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 700),
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  const Text(
                    'Credentials are stored in Vault. Enter the values you want to replace.',
                  ),
                  const SizedBox(height: 16),
                  for (final key in commonDeploymentSecretKeys)
                    _field(key, info),
                  DropdownButtonFormField<String>(
                    initialValue: _mode,
                    decoration: const InputDecoration(
                      labelText: 'GitHub authentication',
                    ),
                    items: const [
                      DropdownMenuItem(value: 'token', child: Text('Token')),
                      DropdownMenuItem(
                        value: 'github_app',
                        child: Text('GitHub App'),
                      ),
                    ],
                    onChanged: _saving
                        ? null
                        : (value) => setState(() => _mode = value ?? _mode),
                  ),
                  const SizedBox(height: 12),
                  if (_mode == 'github_app') ...[
                    _field('github_app_id', info),
                    _field('github_app_installation_id', info),
                    ListTile(
                      title: const Text('GitHub App private key'),
                      subtitle: Text(
                        _privateKey.isNotEmpty
                            ? 'Replacement entered'
                            : info.configured.contains(_privateKeyField)
                            ? 'Configured'
                            : 'Required',
                      ),
                      trailing: TextButton(
                        onPressed: _saving ? null : _pastePrivateKey,
                        child: const Text('Paste key'),
                      ),
                    ),
                  ] else
                    _field('github_token', info),
                  if (_error case final error?)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        error,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  if (_saving) const LinearProgressIndicator(),
                  const SizedBox(height: 16),
                  FilledButton(
                    onPressed: _saving ? null : () => _save(info),
                    child: Text(
                      _saving ? 'Saving…' : 'Save deployment secrets',
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    ),
  );
}

part of '../suncoast_internal_registry.dart';

class _MfeRelease extends StatefulWidget {
  const _MfeRelease({
    required this.services,
    required this.module,
    required this.allowProduction,
  });

  final ModuleServices services;
  final String module;
  final bool allowProduction;

  @override
  State<_MfeRelease> createState() => _MfeReleaseState();
}

class _MfeReleaseState extends State<_MfeRelease> {
  final _tracking = OperationTracking();
  Timer? _poll;
  Map<String, dynamic>? _state;
  bool _busy = false;
  bool _production = false;
  String? _receipt;
  String? _receiptMode;
  String? _message;

  Map<String, dynamic>? get _run => _state?['run'] is Map<String, dynamic>
      ? _state!['run'] as Map<String, dynamic>
      : null;
  Map<String, dynamic>? get _release =>
      _state?['release'] is Map<String, dynamic>
      ? _state!['release'] as Map<String, dynamic>
      : null;
  bool get _active => _run != null && _run!['status'] != 'completed';

  @override
  void initState() {
    super.initState();
    unawaited(_request('list'));
  }

  @override
  void dispose() {
    _poll?.cancel();
    _tracking.close();
    super.dispose();
  }

  Future<Map<String, dynamic>> _submit(
    PlatformCommand command,
    Map<String, dynamic> arguments,
  ) => PlatformOperations(widget.services).submit(
    command: command,
    resourceId: widget.module,
    resourceName: widget.module,
    payload: {'module_key': widget.module, ...arguments},
    tracking: _tracking,
  );

  String _rolloutMessage(Map<String, dynamic> result) {
    final channels = result['channels'];
    final changes = result['changed'];
    if (channels is! List || changes is! int) {
      return 'Rollout finished. Refresh to check the registry version.';
    }
    final counts = [
      for (final row in channels.whereType<Map<String, dynamic>>())
        '${row['channel'] == 'prod' ? 'Production' : 'Preview'} · ${row['bindings']} references',
    ];
    return '${result['module_version']} · $changes references updated. ${counts.join(', ')}.';
  }

  Future<void> _request(String mode) async {
    if (_busy || (_receipt != null && mode != 'receipt')) return;
    _poll?.cancel();
    final receipt = _receipt;
    var step = mode == 'receipt' ? _receiptMode! : mode;
    var refresh = false;
    setState(() {
      _busy = true;
      if (mode != 'list') _message = null;
    });
    try {
      if (mode == 'rollout' &&
          _production &&
          _release?['production_published'] != true) {
        step = 'promote';
        await _submit(InternalCommands.registryMfeProductionPromotion, {
          'module_version': _release!['version'],
          'source_channel': 'preview',
          'target_channel': 'prod',
        });
        if (!mounted) return;
        step = 'rollout';
      }
      final result = mode == 'receipt'
          ? await PlatformOperations(widget.services)
                .waitForResult(receipt!, _tracking)
          : await _submit(InternalCommands.registryMfeRelease, {
              'mode': mode,
              if (mode == 'rollout') ...{
                'run_id': _run!['id'],
                'destination': _production ? 'both' : 'preview',
              },
            });
      if (!mounted) return;
      setState(() {
        _receipt = null;
        _receiptMode = null;
        switch (step) {
          case 'list':
            _state = result;
          case 'publish':
            _state = {'managed': true, 'run': result['run']};
            _message = 'Publish workflow started.';
          case 'promote':
            _message = 'Production registry promotion finished. Select Roll out to update Directus.';
            refresh = true;
          case 'rollout':
            _message = _rolloutMessage(result);
            refresh = true;
        }
      });
    } on OperationPending catch (pending) {
      if (mounted) {
        setState(() {
          _receipt = pending.requestId;
          _receiptMode = step;
          _message = 'Waiting for the release receipt.';
        });
      }
    } on OperationRejected catch (error) {
      if (mounted) {
        setState(() {
          _receipt = null;
          _receiptMode = null;
          _message =
              'Release request ended with status ${error.status}. Refresh before trying again.';
        });
      }
    } on GraphqlFailure {
      if (mounted) {
        setState(() {
          _receipt = null;
          _receiptMode = null;
          _message = 'The release request could not be completed. Refresh before trying again.';
        });
      }
    } finally {
      if (mounted) {
        setState(() => _busy = false);
        if (refresh) {
          unawaited(_request('list'));
        } else if (_active && _receipt == null) {
          _poll = Timer(
            const Duration(seconds: 30),
            () => unawaited(_request('list')),
          );
        }
      }
    }
  }

  Future<void> _confirm(String mode) async {
    final publish = mode == 'publish';
    final target = _production ? 'Preview and Production' : 'Preview';
    final action = publish ? 'Build and publish' : 'Roll out';
    final accepted = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('$action?'),
        content: Text(
          publish
              ? 'Run Publish from prod for ${widget.module}. The build will publish to Preview in the production registry.'
              : 'Update Directus references for ${widget.module} to ${_release!['version']} in $target.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text(action),
          ),
        ],
      ),
    );
    if (mounted && accepted == true) await _request(mode);
  }

  @override
  Widget build(BuildContext context) {
    final run = _run;
    final release = _release;
    final ready = !_busy && _receipt == null && !_active;
    final managed = _state?['managed'] == true;
    final location = run?['url'];
    final uri = location is String ? Uri.tryParse(location) : null;
    return Scaffold(
      appBar: AppBar(title: const Text('MFE release')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 820),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  widget.module,
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                if (_state?['managed'] == false)
                  const Text('This MFE has no approved Publish workflow.'),
                if (managed) ...[
                  Wrap(
                    spacing: 8,
                    children: [
                      FilledButton(
                        onPressed: ready ? () => _confirm('publish') : null,
                        child: const Text('Build and publish'),
                      ),
                      OutlinedButton(
                        onPressed:
                            ready && release?['preview_published'] == true
                            ? () => _confirm('rollout')
                            : null,
                        child: const Text('Roll out'),
                      ),
                    ],
                  ),
                  if (widget.allowProduction)
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      value: _production,
                      onChanged: ready
                          ? (value) => setState(() => _production = value)
                          : null,
                      title: const Text('Include Production'),
                      subtitle: const Text(
                        'Preview is included in every rollout.',
                      ),
                    ),
                ],
                if (run != null) ...[
                  ListTile(
                    title: Text('Publish run ${run['id']}'),
                    subtitle: Text('${run['conclusion'] ?? run['status']}'),
                  ),
                  if (uri != null &&
                      uri.scheme == 'https' &&
                      uri.host == 'github.com')
                    Align(
                      alignment: AlignmentDirectional.centerStart,
                      child: TextButton(
                        onPressed: () async {
                          if (!await launchUrl(
                                uri,
                                mode: LaunchMode.externalApplication,
                              ) &&
                              mounted) {
                            setState(() => _message = 'Could not open GitHub.');
                          }
                        },
                        child: const Text('View Publish run on GitHub'),
                      ),
                    ),
                ],
                if (release != null)
                  ListTile(
                    title: Text('${release['version']}'),
                    subtitle: Text(
                      release['production_published'] == true
                          ? 'Published in Preview and Production'
                          : release['preview_published'] == true
                          ? 'Published in Preview'
                          : 'Waiting for the Preview registry version',
                    ),
                  ),
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: TextButton.icon(
                    onPressed: _busy
                        ? null
                        : () => _request(_receipt == null ? 'list' : 'receipt'),
                    icon: const Icon(Icons.refresh),
                    label: Text(
                      _receipt == null
                          ? 'Refresh release'
                          : 'Check request status',
                    ),
                  ),
                ),
                if (_busy)
                  const LinearProgressIndicator(
                    semanticsLabel: 'Waiting for release operation',
                  ),
                if (_message case final message?)
                  Semantics(liveRegion: true, child: Text(message)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

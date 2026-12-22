import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'platform.dart';
import 'presentation.dart';

class DeploymentHistoryTile extends StatelessWidget {
  const DeploymentHistoryTile({
    super.key,
    required this.app,
    required this.operation,
    required this.platform,
  });

  final AppRecord app;
  final DeploymentRecord operation;
  final InternalPlatform platform;

  @override
  Widget build(BuildContext context) => ListTile(
    title: Text(statusLabel(operation.type)),
    subtitle: Text(
      [
        statusLabel(operation.status),
        if (operation.date case final time?) shortTime(context, time),
      ].join(' · '),
    ),
    trailing: operation.id.isEmpty ? null : const Icon(Icons.chevron_right),
    onTap: operation.id.isEmpty
        ? null
        : () => Navigator.of(context).push<void>(
            MaterialPageRoute(
              builder: (_) => _DeploymentDetails(
                app: app,
                operation: operation,
                platform: platform,
              ),
            ),
          ),
  );
}

class _DeploymentDetails extends StatefulWidget {
  const _DeploymentDetails({
    required this.app,
    required this.operation,
    required this.platform,
  });

  final AppRecord app;
  final DeploymentRecord operation;
  final InternalPlatform platform;

  @override
  State<_DeploymentDetails> createState() => _DeploymentDetailsState();
}

class _DeploymentDetailsState extends State<_DeploymentDetails> {
  late DeploymentRecord _operation = widget.operation;
  List<DeploymentStep> _steps = const [];
  bool _loading = false;
  bool _loaded = false;
  String? _error;
  Timer? _poll;
  int _pollsLeft = 75;

  @override
  void initState() {
    super.initState();
    unawaited(_refresh());
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _refresh() async {
    if (_loading) return;
    _poll?.cancel();
    setState(() => _loading = true);
    try {
      final (operation, steps) = await (
        widget.platform.loadDeployment(widget.app.id, _operation.id),
        widget.platform.loadDeploymentSteps(widget.app.id, _operation.id),
      ).wait;
      if (!mounted) return;
      setState(() {
        _operation = operation;
        _steps = steps;
        _error = null;
        _loaded = true;
      });
    } catch (error) {
      if (mounted) {
        setState(() {
          _error = appActionError(error, 'Could not load deployment details.');
        });
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
        if (_operation.active && _pollsLeft-- > 0) {
          _poll = Timer(const Duration(seconds: 8), _refresh);
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final layout = SuncoastLayout.of(context);
    return Scaffold(
      appBar: AppBar(
        title: Text('${statusLabel(_operation.type)} details'),
        actions: [
          IconButton(
            tooltip: 'Refresh deployment details',
            icon: const Icon(Icons.refresh),
            onPressed: _loading
                ? null
                : () {
                    _pollsLeft = 75;
                    unawaited(_refresh());
                  },
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: layout.contentWidth),
            child: ListView(
              padding: EdgeInsets.all(layout.pagePadding),
              children: [
                if (_loading)
                  const LinearProgressIndicator(
                    semanticsLabel: 'Loading deployment details',
                  ),
                Text(
                  widget.app.name,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: operationStatus(_operation.status),
                ),
                _Fact('Operation ID', _operation.id),
                if (_operation.startedAt case final time?)
                  _Fact('Started', shortTime(context, time)),
                if (_operation.finishedAt case final time?)
                  _Fact('Finished', shortTime(context, time)),
                if (_operation.provider.isNotEmpty)
                  _Fact('Provider', _operation.provider),
                if (_operation.workspace.isNotEmpty)
                  _Fact('Terraform workspace', _operation.workspace),
                if (_operation.runId.isNotEmpty)
                  _Fact('Terraform run', _operation.runId),
                if (_operation.error.isNotEmpty)
                  _Fact('Deployment error', _operation.error),
                if (_error case final error?) ListTile(title: Text(error)),
                const Divider(),
                Text(
                  'Deployment steps',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                if (_loaded && _steps.isEmpty)
                  const ListTile(title: Text('No steps have been recorded.')),
                for (final step in _steps)
                  Card(
                    child: ExpansionTile(
                      title: Text(step.label),
                      subtitle: Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: operationStatus(step.status),
                      ),
                      expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (step.startedAt case final time?)
                          _Fact('Started', shortTime(context, time)),
                        if (step.finishedAt case final time?)
                          _Fact('Finished', shortTime(context, time)),
                        if (step.durationMs case final ms?
                            when ms >= 0 && ms.isFinite)
                          _Fact(
                            'Duration',
                            '${(ms / 1000).toStringAsFixed(1)} s',
                          ),
                        if (step.message.isNotEmpty)
                          _Fact('Message', step.message),
                        if (step.error.isNotEmpty) _Fact('Error', step.error),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Fact extends StatelessWidget {
  const _Fact(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => ListTile(
    title: Text(label),
    subtitle: SelectableText(_safeOperationText(value)),
  );
}

String _safeOperationText(String text) => text
    .replaceAllMapped(
      RegExp(r'\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+', caseSensitive: false),
      (match) => '${match[1]} [redacted]',
    )
    .replaceAllMapped(
      RegExp(
        r'([?&](?:token|access_token|refresh_token|key|secret)=)[^&\s]+',
        caseSensitive: false,
      ),
      (match) => '${match[1]}[redacted]',
    )
    .replaceAllMapped(
      RegExp(
        r'''((?:token|secret|password|credential|private[_-]?key)\s*["']?\s*[=:]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)''',
        caseSensitive: false,
      ),
      (match) => '${match[1]}[redacted]',
    );

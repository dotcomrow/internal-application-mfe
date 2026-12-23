import 'dart:async';
import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'operation_activity.dart';

class InternalOperationsLab extends StatefulWidget {
  const InternalOperationsLab({super.key, required this.services});

  final ModuleServices services;

  @override
  State<InternalOperationsLab> createState() => _InternalOperationsLabState();
}

class _InternalOperationsLabState extends State<InternalOperationsLab> {
  late final _activity = OperationActivity(widget.services);
  final _entries = <String, OperationEntry>{};
  StreamSubscription<List<OperationEntry>>? _live;
  OperationEntry? _cursor;
  bool _loading = false;
  bool _acting = false;
  bool _connected = false;
  String? _loadProblem;
  String? _notice;

  @override
  void initState() {
    super.initState();
    _connect();
    unawaited(_load());
  }

  @override
  void dispose() {
    unawaited(_live?.cancel());
    super.dispose();
  }

  void _merge(List<OperationEntry> entries) {
    for (final entry in entries) {
      final previous = _entries[entry.id];
      if (previous == null || !entry.updated.isBefore(previous.updated)) {
        _entries[entry.id] = entry;
      }
    }
  }

  void _connect() {
    if (_live != null) return;
    _live = _activity.watch().listen(
      (rows) {
        if (mounted) {
          setState(() {
            _connected = true;
            _merge(rows);
          });
        }
      },
      onError: (Object _) => _disconnect(),
      onDone: _disconnect,
      cancelOnError: true,
    );
  }

  void _disconnect() {
    _live = null;
    if (mounted) setState(() => _connected = false);
  }

  Future<void> _load({bool older = false}) async {
    if (_loading) return;
    setState(() {
      _loading = true;
      _loadProblem = null;
    });
    try {
      final rows = await _activity.history(before: older ? _cursor : null);
      if (!mounted) return;
      final page = rows.take(OperationActivity.pageSize).toList();
      setState(() {
        _merge(page);
        _cursor = rows.length > OperationActivity.pageSize ? page.last : null;
      });
    } catch (_) {
      if (mounted) {
        setState(() => _loadProblem = 'Could not load operation history.');
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _refresh() {
    _connect();
    unawaited(_load());
  }

  Future<void> _perform(
    Future<void> Function() action,
    String success,
    String uncertain,
  ) async {
    if (_acting) return;
    setState(() {
      _acting = true;
      _notice = null;
    });
    try {
      await action();
      if (mounted) setState(() => _notice = success);
    } on GraphqlFailure catch (error) {
      if (mounted) {
        setState(
          () => _notice = switch (error.kind) {
            GraphqlError.connection || GraphqlError.timeout => uncertain,
            GraphqlError.denied || GraphqlError.session =>
              'Your session could not perform the operation.',
            GraphqlError.operation => 'The server rejected the operation. Refresh for its latest status.',
          },
        );
      }
    } catch (_) {
      if (mounted) setState(() => _notice = uncertain);
    } finally {
      if (mounted) {
        setState(() => _acting = false);
        _refresh();
      }
    }
  }

  Future<void> _start(OperationProbe probe) {
    final id = newPlatformId();
    return _perform(
      () => _activity.submit(probe, id),
      '${probe.label} submitted. ID: $id',
      'Submission could not be confirmed. Check history for $id before trying again.',
    );
  }

  Future<void> _result(OperationEntry entry) {
    final resultFuture = _activity.result(entry.id);
    return showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(entry.label),
        content: FutureBuilder<Object?>(
          future: resultFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const LinearProgressIndicator();
            }
            if (snapshot.hasError) {
              return const Text('Could not load the result.');
            }
            final result = snapshot.data;
            return SingleChildScrollView(
              child: SelectableText(
                result == null
                    ? 'No result is available.'
                    : const JsonEncoder.withIndent('  ').convert(result),
              ),
            );
          },
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final layout = SuncoastLayout.of(context);
    final rows = _entries.values.toList()
      ..sort((a, b) => b.updated.compareTo(a.updated));
    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: layout.contentWidth),
        child: ListView(
          padding: EdgeInsets.all(layout.pagePadding),
          children: [
            Text(
              'Operation probes',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const Text(
              'Check GraphQL and Kafka delivery with a test operation.',
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final probe in OperationProbe.values)
                  FilledButton.tonal(
                    onPressed: _acting ? null : () => _start(probe),
                    child: Text(probe.label),
                  ),
              ],
            ),
            if (_notice case final message?)
              Semantics(liveRegion: true, child: SelectableText(message)),
            const SizedBox(height: 20),
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Operation history',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                ),
                IconButton(
                  onPressed: _loading ? null : _refresh,
                  tooltip: 'Refresh history',
                  icon: const Icon(Icons.refresh),
                ),
              ],
            ),
            if (_loading) const LinearProgressIndicator(),
            if (!_connected && !_loading)
              const Text(
                'Live updates unavailable. Refresh history to reconnect.',
              ),
            if (_loadProblem case final problem?) Text(problem),
            if (rows.isEmpty && !_loading && _loadProblem == null)
              const Text('No operation receipts yet.'),
            for (final entry in rows) _card(context, entry),
            if (_cursor != null)
              TextButton(
                onPressed: _loading ? null : () => _load(older: true),
                child: const Text('Load older receipts'),
              ),
          ],
        ),
      ),
    );
  }

  Widget _card(BuildContext context, OperationEntry entry) => Card(
    child: Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(entry.label, style: Theme.of(context).textTheme.titleMedium),
          Wrap(
            spacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              SuncoastStatus(
                entry.status,
                tone: entry.succeeded
                    ? SuncoastStatusTone.success
                    : entry.failed
                    ? SuncoastStatusTone.error
                    : entry.canCancel
                    ? SuncoastStatusTone.active
                    : SuncoastStatusTone.neutral,
              ),
              Text('${entry.attempt}/${entry.attempts} attempts'),
            ],
          ),
          SelectableText(entry.id),
          if (entry.progress case final progress?) Text(progress),
          if (entry.error case final message?) Text(message),
          Wrap(
            spacing: 4,
            children: [
              if (entry.succeeded)
                TextButton(
                  onPressed: () => _result(entry),
                  child: const Text('View result'),
                ),
              if (entry.canCancel)
                TextButton(
                  onPressed: _acting
                      ? null
                      : () => _lifecycle(entry, retry: false),
                  child: const Text('Cancel probe'),
                ),
              if (entry.canRetry)
                TextButton(
                  onPressed: _acting
                      ? null
                      : () => _lifecycle(entry, retry: true),
                  child: const Text('Retry probe'),
                ),
            ],
          ),
        ],
      ),
    ),
  );

  Future<void> _lifecycle(OperationEntry entry, {required bool retry}) =>
      _perform(
        () => _activity.lifecycle(entry, retry: retry),
        retry ? 'Retry queued.' : 'Cancellation requested.',
        'The request could not be confirmed. Check the operation status before trying again.',
      );
}

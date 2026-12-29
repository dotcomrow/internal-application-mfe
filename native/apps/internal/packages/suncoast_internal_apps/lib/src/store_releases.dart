import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:suncoast_ui/suncoast_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:suncoast_module_contract/suncoast_module_contract.dart';

import 'platform.dart';
import 'presentation.dart';

class NativeStoreReleases extends StatefulWidget {
  const NativeStoreReleases({
    super.key,
    required this.app,
    required this.platform,
  });

  final AppRecord app;
  final InternalPlatform platform;

  @override
  State<NativeStoreReleases> createState() => _NativeStoreReleasesState();
}

class _NativeStoreReleasesState extends State<NativeStoreReleases> {
  static const _maxHistoryRefreshes = 60;
  final _tracking = OperationTracking();
  int _historyRefreshesRemaining = _maxHistoryRefreshes;
  Timer? _historyRefresh;
  StoreReleaseState? _release;
  List<StoreBatchResult> _batch = const [];
  StoreChannel _channel = StoreChannel.preview;
  StoreTarget? _store;
  bool _working = false;
  String? _pendingReceipt;
  String? _notice;
  String? _error;

  bool get _canChange => !_working && _pendingReceipt == null;
  bool get _canSubmit =>
      _canChange &&
      _release != null &&
      !_release!.runs.any((run) => run.active);

  @override
  void initState() {
    super.initState();
    unawaited(_request(StoreMode.list));
  }

  @override
  void dispose() {
    _historyRefresh?.cancel();
    _tracking.close();
    super.dispose();
  }

  Future<void> _request(StoreMode mode, {bool autoRefresh = false}) {
    final batch = mode == StoreMode.batch || mode == StoreMode.productionBatch;
    if (!_canChange || (mode != StoreMode.list && !batch && !_canSubmit)) {
      return Future.value();
    }
    return _run(
      () => widget.platform.storeReleases(
        widget.app,
        mode,
        _tracking,
        channel: _channel,
        store: batch ? null : _store,
      ),
      started: mode != StoreMode.list,
      autoRefresh: autoRefresh,
    );
  }

  Future<void> _run(
    Future<StoreReleaseState> Function() request, {
    bool started = false,
    bool autoRefresh = false,
  }) async {
    _historyRefresh?.cancel();
    if (!autoRefresh) _historyRefreshesRemaining = _maxHistoryRefreshes;
    setState(() {
      _working = true;
      _notice = null;
      _error = null;
    });
    var reload = false;
    try {
      final result = await request();
      if (!mounted) return;
      setState(() {
        _pendingReceipt = null;
        if (result.batch.isNotEmpty) {
          _batch = result.batch;
          reload = true;
        } else {
          _release = result;
          _store = result.store;
          _batch = [
            for (final previous in _batch)
              StoreBatchResult(
                previous.target,
                previous.target == result.store
                    ? result.runs
                              .where((run) => run.id == previous.run?.id)
                              .firstOrNull ??
                          previous.run
                    : previous.run,
                previous.error,
              ),
          ];
          if (started) {
            _notice =
                'Workflow started. Build history refreshes while it runs.';
          }
        }
      });
    } on OperationPending catch (pending) {
      if (mounted) {
        setState(() {
          _pendingReceipt = pending.requestId;
          _notice = 'The release request is still awaiting a receipt.';
        });
      }
    } catch (error) {
      if (mounted) {
        setState(() {
          _pendingReceipt = null;
          _release = null;
          _error = appActionError(
            error,
            'The release request could not be completed. Refresh history.',
          );
        });
      }
    } finally {
      if (mounted) {
        setState(() => _working = false);
        if (reload) {
          unawaited(_request(StoreMode.list));
        } else if (_historyRefreshesRemaining > 0 &&
            _pendingReceipt == null &&
            (_release?.runs.any((run) => run.active) ?? false)) {
          _historyRefreshesRemaining--;
          _historyRefresh = Timer(
            const Duration(seconds: 30),
            () => unawaited(_request(StoreMode.list, autoRefresh: true)),
          );
        }
      }
    }
  }

  void _select(StoreChannel channel, StoreTarget? store) {
    if (!_canChange || (_channel == channel && _store == store)) return;
    setState(() {
      if (_channel != channel) _batch = const [];
      _channel = channel;
      _store = store;
      _release = null;
    });
    unawaited(_request(StoreMode.list));
  }

  String _destination(StoreOption option, {required bool productionBatch}) =>
      switch (option.target) {
        StoreTarget.ios => productionBatch ? 'App Store Connect' : 'TestFlight',
        StoreTarget.android =>
          productionBatch
              ? (option.modes.contains(StoreMode.publishProduction)
                    ? 'Google Play · Production track'
                    : 'Google Play · ${option.track}')
              : 'signed Android bundle',
        StoreTarget.windows => option.artifact,
        StoreTarget.macos => 'App Store Connect',
      };

  Future<void> _confirmBatch({required bool production}) async {
    final options = _release!.options.where(
      (option) => production || option.target != StoreTarget.macos,
    );
    final action = production
        ? 'Build and publish Production'
        : 'Build test releases';
    if (!await confirmSuncoastAction(
      context,
      title: '$action?',
      message:
          '${widget.app.name} · ${_channel.label}\n\n'
          '${options.map((option) => '${option.target.label} — ${_destination(option, productionBatch: production)}').join('\n')}',
      action: action,
    )) {
      return;
    }
    if (mounted) {
      await _request(production ? StoreMode.productionBatch : StoreMode.batch);
    }
  }

  String _uploadLabel(StoreOption option) => switch (option.target) {
    StoreTarget.android =>
      option.track == 'internal'
          ? 'Submit to Internal testing'
          : 'Publish to Google Play · ${option.track}',
    StoreTarget.ios when _channel == StoreChannel.preview =>
      'Submit to TestFlight',
    _ => 'Upload to App Store Connect',
  };

  Future<void> _publish(StoreOption option, StoreMode mode) async {
    final action = switch (mode) {
      StoreMode.testflight => 'Submit to TestFlight',
      StoreMode.publishProduction => 'Publish to Google Play Production',
      _ => _uploadLabel(option),
    };
    if (!await confirmSuncoastAction(
      context,
      title: '$action?',
      message:
          '${widget.app.name} · ${_channel.label} · ${option.target.label}',
      action: action,
    )) {
      return;
    }
    if (mounted) await _request(mode);
  }

  Future<void> _open(Uri url) async {
    try {
      if (await launchUrl(url, mode: LaunchMode.externalApplication)) return;
    } catch (_) {
      // Keep the release visible when the operating system cannot open the link.
    }
    if (mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Could not open GitHub.')));
    }
  }

  Widget _runCard(StoreRun run, StoreTarget target, {bool showTarget = false}) {
    final title = switch (run.mode) {
      StoreMode.build when target == StoreTarget.android => 'Unsigned bundle',
      StoreMode.build => 'Build package',
      StoreMode.sign when target == StoreTarget.android => 'Signed bundle',
      StoreMode.sign => 'Signed build',
      StoreMode.upload when target == StoreTarget.android =>
        'Google Play upload',
      StoreMode.upload
          when target == StoreTarget.ios && _channel == StoreChannel.preview =>
        'TestFlight upload',
      StoreMode.upload => 'App Store Connect upload',
      StoreMode.testflight => 'TestFlight upload',
      StoreMode.publishProduction => 'Google Play Production upload',
      _ => 'Build',
    };
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              showTarget ? '${target.label} · $title' : title,
              style: Theme.of(context).textTheme.titleSmall,
            ),
            Text(
              'Build ${run.id}${run.createdAt == null ? '' : ' · ${shortTime(context, run.createdAt!)}'}',
            ),
            operationStatus(run.conclusion ?? run.status),
            Wrap(
              spacing: 8,
              children: [
                TextButton(
                  onPressed: () => _open(run.url),
                  child: const Text('View build on GitHub'),
                ),
                if (run.canDownload)
                  TextButton(
                    onPressed: () =>
                        _open(run.url.replace(fragment: 'artifacts')),
                    child: Text(
                      target == StoreTarget.android
                          ? 'Download bundle'
                          : 'Download artifact',
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final receipt = _pendingReceipt;
    final options = _release?.options ?? const <StoreOption>[];
    final option = options.where((entry) => entry.target == _store).firstOrNull;
    final canBatch = _canChange && options.isNotEmpty;
    return Scaffold(
      appBar: AppBar(title: const Text('Native releases')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxWidth: SuncoastLayout.of(context).contentWidth,
            ),
            child: ListView(
              padding: EdgeInsets.all(SuncoastLayout.of(context).pagePadding),
              children: [
                Text(
                  widget.app.name,
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                Wrap(
                  spacing: 16,
                  children: [
                    DropdownButton<StoreChannel>(
                      value: _channel,
                      onChanged: _canChange
                          ? (channel) => _select(channel!, null)
                          : null,
                      items: [
                        for (final channel in StoreChannel.values)
                          DropdownMenuItem(
                            value: channel,
                            child: Text(channel.label),
                          ),
                      ],
                    ),
                    if (option != null)
                      DropdownButton<StoreTarget>(
                        value: option.target,
                        onChanged: _canChange
                            ? (store) => _select(_channel, store)
                            : null,
                        items: [
                          for (final entry in options)
                            DropdownMenuItem(
                              value: entry.target,
                              child: Text(entry.target.label),
                            ),
                        ],
                      ),
                  ],
                ),
                if (_release != null && options.isEmpty)
                  Text(
                    'No reviewed native release profiles for ${_channel.label}.',
                  ),
                if (options.isNotEmpty)
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (options.any(
                        (entry) => entry.target != StoreTarget.macos,
                      ))
                        FilledButton(
                          onPressed: canBatch
                              ? () => _confirmBatch(production: false)
                              : null,
                          child: const Text('Build test releases'),
                        ),
                      if (_channel == StoreChannel.production)
                        FilledButton(
                          onPressed: canBatch
                              ? () => _confirmBatch(production: true)
                              : null,
                          child: const Text('Build and publish Production'),
                        ),
                    ],
                  ),
                if (_batch.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Text(
                    'Release requests',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  for (final result in _batch)
                    if (result.run case final run?)
                      _runCard(run, result.target, showTarget: true)
                    else
                      ListTile(
                        title: Text(result.target.label),
                        subtitle: Text(
                          result.error ?? 'Dispatch was not confirmed. Check GitHub history.',
                        ),
                      ),
                ],
                if (option != null) ...[
                  const Divider(height: 24),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      if (option.modes.contains(StoreMode.build))
                        OutlinedButton(
                          onPressed: _canSubmit
                              ? () => _request(StoreMode.build)
                              : null,
                          child: Text(
                            option.target == StoreTarget.android
                                ? 'Build unsigned bundle'
                                : 'Build package',
                          ),
                        ),
                      if (option.modes.contains(StoreMode.sign))
                        OutlinedButton(
                          onPressed: _canSubmit
                              ? () => _request(StoreMode.sign)
                              : null,
                          child: Text(
                            option.target == StoreTarget.android
                                ? 'Build signed bundle'
                                : 'Verify signed build',
                          ),
                        ),
                      if (option.modes.contains(StoreMode.testflight))
                        OutlinedButton(
                          onPressed: _canSubmit
                              ? () => _publish(option, StoreMode.testflight)
                              : null,
                          child: const Text('Submit to TestFlight'),
                        ),
                      if (option.modes.contains(StoreMode.publishProduction))
                        FilledButton(
                          onPressed: _canSubmit
                              ? () => _publish(
                                  option,
                                  StoreMode.publishProduction,
                                )
                              : null,
                          child: const Text(
                            'Publish to Google Play Production',
                          ),
                        ),
                      if (option.modes.contains(StoreMode.upload))
                        FilledButton(
                          onPressed: _canSubmit
                              ? () => _publish(option, StoreMode.upload)
                              : null,
                          child: Text(_uploadLabel(option)),
                        ),
                    ],
                  ),
                ],
                const Divider(height: 24),
                Text(
                  'Build history',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Align(
                  alignment: AlignmentDirectional.centerStart,
                  child: receipt == null
                      ? TextButton.icon(
                          onPressed: _working
                              ? null
                              : () => _request(StoreMode.list),
                          icon: const Icon(Icons.refresh),
                          label: const Text('Refresh history'),
                        )
                      : TextButton(
                          onPressed: _working
                              ? null
                              : () => _run(
                                  () async => StoreReleaseState.parse(
                                    await PlatformOperations(
                                      widget.platform.services,
                                    ).waitForResult(receipt, _tracking),
                                  ),
                                ),
                          child: const Text('Check request status'),
                        ),
                ),
                if (_working)
                  const LinearProgressIndicator(
                    semanticsLabel: 'Waiting for store request',
                  ),
                if (_notice case final message?)
                  Semantics(
                    liveRegion: true,
                    child: ListTile(title: Text(message)),
                  ),
                if (_error case final message?)
                  Semantics(
                    liveRegion: true,
                    child: ListTile(title: Text(message)),
                  ),
                if (_release case final release?)
                  if (release.store case final target?)
                    if (release.runs.isEmpty)
                      const Text('No builds found.')
                    else
                      for (final run in release.runs) _runCard(run, target),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

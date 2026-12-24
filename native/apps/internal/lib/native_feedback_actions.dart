import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

import 'android_push_enrollment.dart';
import 'apple_push_enrollment.dart';

final _topicId = RegExp(r'^[1-9][0-9]{0,11}$');
final _requestId = RegExp(
  r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
);

final class NativeFeedbackReply {
  const NativeFeedbackReply._(
    this.topicId,
    this.releaseChannel,
    this.requestId,
    this.message,
  );

  final String topicId;
  final String releaseChannel;
  final String requestId;
  final String message;

  static NativeFeedbackReply? read(Object? value, String allowedChannel) {
    if (value is! Map ||
        value['releaseChannel'] != allowedChannel ||
        !const {'preview', 'production'}.contains(allowedChannel)) {
      return null;
    }
    final topic = value['topicId'];
    final id = value['requestId'];
    final text = value['message'];
    if (topic is! String ||
        !_topicId.hasMatch(topic) ||
        id is! String ||
        !_requestId.hasMatch(id) ||
        text is! String ||
        text.trim().isEmpty ||
        text.trim().runes.length > 240) {
      return null;
    }
    return NativeFeedbackReply._(topic, allowedChannel, id, text.trim());
  }

  Future<void> send(ModuleServices services, OperationTracking tracking) async {
    await PlatformOperations(services).submit(
      command: PlatformCommand(
        'reply',
        'signal.$releaseChannel.feedback.staff.reply',
        handler: 'signal-$releaseChannel-feedback-staff',
        moduleKey: 'internal.notifications',
        resourceKind: 'signal-feedback',
        attempts: 1,
        queueTimeout: const Duration(minutes: 2),
      ),
      resourceId: topicId,
      resourceName: 'Signal feedback',
      payload: {'topicId': topicId, 'message': message},
      tracking: tracking,
      requestId: requestId,
    );
  }
}

class NativeFeedbackActions extends StatefulWidget {
  const NativeFeedbackActions({
    super.key,
    required this.services,
    required this.releaseChannel,
    required this.child,
  });

  final ModuleServices services;
  final String releaseChannel;
  final Widget child;

  @override
  State<NativeFeedbackActions> createState() => _NativeFeedbackActionsState();
}

class _NativeFeedbackActionsState extends State<NativeFeedbackActions>
    with WidgetsBindingObserver {
  static const _channel = MethodChannel(
    'systems.suncoast.internal/feedback-replies',
  );
  final _tracking = OperationTracking();
  bool _sending = false;
  bool _drainRequested = false;

  bool get _supported =>
      !kIsWeb &&
      const {
        TargetPlatform.android,
        TargetPlatform.iOS,
        TargetPlatform.macOS,
      }.contains(defaultTargetPlatform);

  @override
  void initState() {
    super.initState();
    if (_supported) {
      WidgetsBinding.instance.addObserver(this);
      _channel.setMethodCallHandler((call) async {
        if (call.method == 'replyReady') unawaited(_drain());
      });
      WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(_drain()));
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) unawaited(_drain());
  }

  Future<void> _drain() async {
    if (!mounted) return;
    if (_sending) {
      _drainRequested = true;
      return;
    }
    _sending = true;
    try {
      while (mounted) {
        _drainRequested = false;
        final value = await _channel.invokeMethod<Object?>('nextReply');
        if (!mounted) return;
        if (value == null) {
          if (_drainRequested) continue;
          return;
        }
        final reply = NativeFeedbackReply.read(value, widget.releaseChannel);
        if (reply == null) {
          await _channel.invokeMethod<void>('discardReply');
          _show('This reply is too long or belongs to another environment.');
          continue;
        }
        try {
          await reply.send(widget.services, _tracking);
        } on OperationRejected {
          await _channel.invokeMethod<void>(
            'acknowledgeReply',
            reply.requestId,
          );
          _show('Signal could not save the reply.');
          continue;
        } catch (_) {
          _show('Signal could not confirm the reply.', retry: true);
          return;
        }
        if (!mounted) return;
        await _channel.invokeMethod<void>('acknowledgeReply', reply.requestId);
        _show('Reply sent to Signal.');
      }
    } on MissingPluginException {
      // This installed target has no native reply delivery configured.
    } on PlatformException {
      _show('The device could not open the pending reply.', retry: true);
    } finally {
      _sending = false;
    }
  }

  void _show(String message, {bool retry = false}) {
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)?.showSnackBar(
      SnackBar(
        content: Text(message),
        action: retry
            ? SnackBarAction(label: 'Retry', onPressed: _drain)
            : null,
      ),
    );
  }

  @override
  void dispose() {
    _tracking.close();
    if (_supported) {
      _channel.setMethodCallHandler(null);
      WidgetsBinding.instance.removeObserver(this);
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (kIsWeb) return widget.child;
    return switch (defaultTargetPlatform) {
      TargetPlatform.android
          when const bool.fromEnvironment(
            'SUNCOAST_PUSH_NOTIFICATIONS',
            defaultValue: true,
          ) =>
        AndroidPushEnrollment(
          services: widget.services,
          releaseChannel: widget.releaseChannel,
          child: widget.child,
        ),
      TargetPlatform.iOS
          when const bool.fromEnvironment('SUNCOAST_PUSH_NOTIFICATIONS') =>
        ApplePushEnrollment(
          services: widget.services,
          releaseChannel: widget.releaseChannel,
          child: widget.child,
        ),
      _ => widget.child,
    };
  }
}

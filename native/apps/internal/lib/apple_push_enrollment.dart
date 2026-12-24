import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

class ApplePushEnrollment extends StatefulWidget {
  const ApplePushEnrollment({
    super.key,
    required this.services,
    required this.releaseChannel,
    required this.child,
  });

  final ModuleServices services;
  final String releaseChannel;
  final Widget child;

  @override
  State<ApplePushEnrollment> createState() => _ApplePushEnrollmentState();
}

class _ApplePushEnrollmentState extends State<ApplePushEnrollment>
    with WidgetsBindingObserver {
  static const _channel = MethodChannel('systems.suncoast.internal/apple-push');
  final _tracking = OperationTracking();
  bool _registering = false;
  bool _saving = false;
  String? _savedToken;
  String? _message;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'registered') {
        unawaited(_save(call.arguments));
      } else if (call.method == 'registrationFailed') {
        _failed('Could not enroll this iPhone. Try again.');
      }
    });
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => unawaited(_register(requestPermission: false)),
    );
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _savedToken == null) {
      unawaited(_register(requestPermission: false));
    }
  }

  void _failed(String message) {
    if (!mounted) return;
    setState(() {
      _savedToken = null;
      _message = message;
      _registering = false;
    });
  }

  Future<void> _register({required bool requestPermission}) async {
    if (!mounted || _registering) return;
    setState(() {
      _registering = true;
      _message = null;
    });
    try {
      final authorized =
          await _channel.invokeMethod<bool>('register', requestPermission) ==
          true;
      if (authorized || !mounted) return;
      if (requestPermission) {
        _failed('Allow notifications in iPhone settings.');
      } else {
        setState(() => _registering = false);
      }
    } on PlatformException catch (error) {
      _failed(
        error.code == 'reply_actions_unavailable'
            ? 'Could not prepare the iPhone Reply action. Try again.'
            : 'Could not enroll this iPhone. Try again.',
      );
    } catch (_) {
      _failed('Could not enroll this iPhone. Try again.');
    }
  }

  Future<void> _save(Object? data) async {
    if (!mounted || _saving || data is! Map) return;
    final id = data['installationId'];
    final token = data['apnsToken'];
    if (id is! String || token is! String || token.isEmpty) return;
    if (token == _savedToken) {
      setState(() => _registering = false);
      return;
    }
    _saving = true;
    try {
      final receipt = await PlatformOperations(widget.services).submit(
        command: PlatformCommand(
          'register',
          'account.native-devices.${widget.releaseChannel}.register',
          handler: 'native-notification-devices-${widget.releaseChannel}',
          moduleKey: 'internal.notifications',
          resourceKind: 'apple-notifications',
          attempts: 1,
          queueTimeout: const Duration(minutes: 1),
        ),
        resourceId: id,
        resourceName: 'iPhone notifications',
        payload: {'installationId': id, 'apnsToken': token},
        tracking: _tracking,
      );
      if (!mounted) return;
      if (receipt['enrolled'] != true) {
        throw StateError('The iPhone enrollment was not confirmed.');
      }
      setState(() {
        _savedToken = token;
        _registering = false;
        _message = null;
      });
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        const SnackBar(content: Text('iPhone notifications enabled.')),
      );
    } catch (_) {
      _failed('Could not enroll this iPhone. Try again.');
    } finally {
      _saving = false;
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _channel.setMethodCallHandler(null);
    unawaited(_channel.invokeMethod<void>('stop').catchError((Object _) {}));
    _tracking.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_savedToken != null) return widget.child;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListTile(
          title: Text(_message ?? 'Enable iPhone notifications'),
          trailing: TextButton(
            onPressed: _registering
                ? null
                : () => unawaited(_register(requestPermission: true)),
            child: Text(_registering ? 'Enrolling…' : 'Enable'),
          ),
        ),
        Expanded(child: widget.child),
      ],
    );
  }
}

import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

class AndroidPushEnrollment extends StatefulWidget {
  const AndroidPushEnrollment({
    super.key,
    required this.services,
    required this.releaseChannel,
    required this.child,
  });

  final ModuleServices services;
  final String releaseChannel;
  final Widget child;

  @override
  State<AndroidPushEnrollment> createState() => _AndroidPushEnrollmentState();
}

class _AndroidPushEnrollmentState extends State<AndroidPushEnrollment> {
  static const _channel = MethodChannel(
    'systems.suncoast.internal/android-push',
  );
  final _tracking = OperationTracking();
  Map<String, dynamic>? _options;
  String? _firebaseId;
  bool _registering = false;
  bool _enrolled = false;
  String? _message;

  Future<Map<String, dynamic>> _command(
    String operation,
    Map<String, dynamic> payload,
  ) => PlatformOperations(widget.services).submit(
    command: PlatformCommand(
      operation,
      'account.native-devices.${widget.releaseChannel}.$operation',
      handler: 'native-notification-devices-${widget.releaseChannel}',
      moduleKey: 'internal.notifications',
      resourceKind: 'android-notifications',
      attempts: 1,
      queueTimeout: const Duration(minutes: 1),
    ),
    resourceId: payload['installationId'] as String? ?? 'current-installation',
    resourceName: 'Android notifications',
    payload: payload,
    tracking: _tracking,
  );

  @override
  void initState() {
    super.initState();
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'refreshEnrollment' && !_registering && _enrolled) {
        unawaited(_refresh(call.arguments));
      }
    });
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => unawaited(_configure()),
    );
  }

  Future<void> _configure() async {
    try {
      final response = await _command('configure', {});
      if (!mounted || response['available'] != true) return;
      final options = response['options'];
      if (options is! Map<String, dynamic>) return;
      setState(() => _options = options);
      if (await _channel.invokeMethod<bool>('alreadyEnrolled') == true) {
        await _register();
      }
    } catch (_) {
      // The account or environment can operate without native push.
    }
  }

  Future<void> _refresh(Object? value) async {
    if (_registering || !mounted) return;
    _registering = true;
    try {
      await _save(value);
    } catch (_) {
      if (mounted) {
        setState(() {
          _enrolled = false;
          _message = 'Android notifications need to reconnect.';
        });
      }
    } finally {
      _registering = false;
    }
  }

  Future<void> _save(Object? value) async {
    if (!mounted || value is! Map) return;
    final id = value['installationId'];
    final firebaseId = value['firebaseId'];
    if (id is! String || firebaseId is! String || firebaseId == _firebaseId) {
      return;
    }
    final receipt = await _command('register', {
      'installationId': id,
      'firebaseId': firebaseId,
    });
    if (!mounted) return;
    if (receipt['enrolled'] != true) {
      throw StateError('Android enrollment failed.');
    }
    if (await _channel.invokeMethod<bool>('accept', id) != true) {
      throw StateError('The device could not confirm Android enrollment.');
    }
    if (!mounted) return;
    final firstEnrollment = !_enrolled && _firebaseId == null;
    setState(() {
      _firebaseId = firebaseId;
      _enrolled = true;
      _message = null;
    });
    if (firstEnrollment) {
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        const SnackBar(content: Text('Android notifications enabled.')),
      );
    }
  }

  Future<void> _requestPermission() async {
    if (_registering || !mounted) return;
    try {
      if (await _channel.invokeMethod<bool>('requestPermission') != true) {
        if (mounted) {
          setState(() => _message = 'Allow notifications in Android settings.');
        }
        return;
      }
      await _register();
    } catch (_) {
      if (mounted) {
        setState(
          () => _message = 'Android notification permission is unavailable.',
        );
      }
    }
  }

  Future<void> _register() async {
    if (_registering || !mounted) return;
    setState(() {
      _registering = true;
      _message = null;
    });
    try {
      final value = await _channel.invokeMethod<Object?>('register', _options);
      if (value == null && mounted) {
        setState(() => _message = 'Allow notifications in Android settings.');
        return;
      }
      await _save(value);
    } catch (_) {
      if (mounted) {
        setState(() => _message = 'Could not enroll this device. Try again.');
      }
    } finally {
      if (mounted) setState(() => _registering = false);
    }
  }

  @override
  void dispose() {
    _tracking.close();
    _channel.setMethodCallHandler(null);
    if (_options != null) {
      unawaited(_channel.invokeMethod<void>('stop').catchError((Object _) {}));
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_options == null || _enrolled) return widget.child;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ListTile(
          title: Text(_message ?? 'Enable Android notifications'),
          trailing: TextButton(
            onPressed: _registering ? null : _requestPermission,
            child: Text(_registering ? 'Enrolling…' : 'Enable'),
          ),
        ),
        Expanded(child: widget.child),
      ],
    );
  }
}

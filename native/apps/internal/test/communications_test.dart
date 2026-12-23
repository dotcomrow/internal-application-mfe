import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_flutter_shell/suncoast_flutter_shell.dart';
import 'package:suncoast_internal/compiled_modules.dart';
import 'package:suncoast_internal/main.dart';
import 'package:suncoast_module_contract/suncoast_module_contract.dart';

const _template = {
  'id': 'signal-template',
  'name': 'Signal welcome',
  'notification_key': 'signal.welcome',
  'status': 'active',
  'locale': 'en',
  'channels_json': ['email', 'sms'],
  'template_version': 3,
};

class _CommunicationsShell implements ShellServices {
  final listQueries = <Map<String, dynamic>>[];
  final previewBodies = <Map<String, dynamic>>[];
  bool rejectPreview = false;
  bool paginate = false;

  @override
  bool get supportsSignIn => true;

  @override
  Future<void> signIn() async {}

  @override
  void signOut() {}

  @override
  Stream<Map<String, dynamic>> subscribe(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
  }) => throw StateError('The catalog uses the existing GraphQL actions.');

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    expect(operationName, 'PlatformManagementAction');
    final input = variables['input'] as Map<String, dynamic>;
    if (document.contains(
      'gravitee_directus_api_readitemsplatformnotificationtemplates',
    )) {
      final query = input['query'] as Map<String, dynamic>;
      if (query['filter[id][_eq]'] case final String id) {
        expect(id, 'signal-template');
        expect(query['limit'], 1);
        return {
          'platformManagementAction': {
            'data': [
              {
                ..._template,
                'samples_ignored': 'unrequested field',
                'sample_parameters_json': '{"first_name":"Taylor"}',
                'required_parameters_json': ['first_name'],
                'subject_template': 'Welcome {{first_name}}',
                'body_template': 'Example template body',
              },
            ],
          },
        };
      }
      listQueries.add(query);
      final records = switch ((query['offset'], paginate)) {
        (0, true) => [
          for (var index = 0; index < 26; index++)
            {
              ..._template,
              'id': 'id-$index',
              'name': 'Template $index',
              'notification_key': 'test.$index',
            },
        ],
        (25, true) => [
          {..._template, 'id': 'id-25', 'name': 'Template 25'},
        ],
        _ => [_template],
      };
      return {
        'platformManagementAction': {
          'body': jsonEncode({'data': records}),
        },
      };
    }

    expect(
      document,
      contains(
        'gravitee_platform_notification_api_previewnotificationtemplate',
      ),
    );
    final body = input['body'] as Map<String, dynamic>;
    previewBodies.add(body);
    if (rejectPreview) throw const GraphqlFailure(GraphqlError.denied);
    final channel = body['channel'];
    return {
      'platformManagementAction': {
        'ok': true,
        'preview': {
          'channel': channel,
          'subject': channel == 'email' ? 'Welcome Taylor' : '',
          'title': '',
          'text': channel == 'email'
              ? 'Your first report is ready.'
              : 'Your report is ready.',
          'html': '<script>not rendered</script>',
          'sms_segment_count': channel == 'sms' ? 1 : 0,
          'warnings': [if (channel == 'sms') 'Review required parameters.'],
        },
      },
    };
  }
}

Widget _app(_CommunicationsShell shell) => SuncoastApp(
  profile: internalProfile,
  registeredModules: internalModules,
  shell: shell,
  initiallySignedIn: true,
  configuration: const {
    'version': 1,
    'modules': [
      {'id': 'internal.communications', 'label': 'Communications'},
    ],
  },
);

void main() {
  testWidgets('browses and previews an authorized template on a phone', (
    tester,
  ) async {
    await tester.binding.setSurfaceSize(const Size(320, 680));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    final shell = _CommunicationsShell();
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();

    final listQuery = shell.listQueries.single;
    expect(listQuery['limit'], 26);
    expect(listQuery['fields'], isNot(contains('html_template')));
    await tester.enterText(find.byType(TextField), 'wel');
    await tester.tap(find.byTooltip('Search'));
    await tester.pumpAndSettle();
    expect(shell.listQueries.last['filter[_or][0][name][_icontains]'], 'wel');
    expect(
      shell.listQueries.last['filter[_or][1][notification_key][_icontains]'],
      'wel',
    );

    await tester.tap(find.text('Signal welcome'));
    await tester.pumpAndSettle();
    expect(find.text('Version 3'), findsOneWidget);
    expect(find.textContaining('first_name'), findsOneWidget);
    expect(shell.previewBodies, isEmpty);
    await tester.tap(find.text('Render preview'));
    await tester.pumpAndSettle();
    expect(shell.previewBodies.single['channel'], 'email');
    expect(shell.previewBodies.single['sample_parameters_json'], {
      'first_name': 'Taylor',
    });
    expect(shell.previewBodies.single.containsKey('samples_ignored'), isFalse);
    expect(find.text('Welcome Taylor'), findsOneWidget);
    expect(find.text('Your first report is ready.'), findsOneWidget);
    expect(find.textContaining('<script>'), findsNothing);

    await tester.tap(find.text('Email text'));
    await tester.pumpAndSettle();
    expect(find.text('Browser push'), findsNothing);
    await tester.tap(find.text('SMS').last);
    await tester.pumpAndSettle();
    expect(find.text('Welcome Taylor'), findsNothing);
    await tester.tap(find.text('Render preview'));
    await tester.pumpAndSettle();
    expect(shell.previewBodies.last['channel'], 'sms');
    expect(find.text('1 SMS segment'), findsOneWidget);
    expect(find.text('Review required parameters.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('pages the template catalog and keeps filters on refresh', (
    tester,
  ) async {
    final shell = _CommunicationsShell()..paginate = true;
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();

    await tester.tap(find.text('All statuses'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Active').last);
    await tester.pumpAndSettle();
    expect(shell.listQueries.last['filter[status][_eq]'], 'active');

    final catalog = find.ancestor(
      of: find.text('Template 0'),
      matching: find.byType(Scrollable),
    );
    final controller = tester.widget<Scrollable>(catalog.first).controller;
    await tester.scrollUntilVisible(
      find.text('Next page').hitTestable(),
      340,
      scrollable: find.byWidgetPredicate(
        (widget) => widget is Scrollable && widget.controller == controller,
      ),
    );
    await tester.tap(find.text('Next page'));
    await tester.pumpAndSettle();
    expect(shell.listQueries.last['offset'], 25);
    expect(shell.listQueries.last['filter[status][_eq]'], 'active');
    expect(find.text('Template 25'), findsOneWidget);
    expect(find.text('Page 2'), findsOneWidget);

    await tester.tap(find.text('Refresh'));
    await tester.pumpAndSettle();
    expect(shell.listQueries.last['offset'], 25);
    expect(shell.listQueries.last['filter[status][_eq]'], 'active');
  });

  testWidgets('shows an actionable error after preview access is denied', (
    tester,
  ) async {
    final shell = _CommunicationsShell()..rejectPreview = true;
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Signal welcome'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Render preview'));
    await tester.pumpAndSettle();
    expect(
      find.text('Your account does not have access to this action.'),
      findsOneWidget,
    );
    expect(find.text('Welcome Taylor'), findsNothing);
    shell.rejectPreview = false;
    await tester.tap(find.text('Render preview'));
    await tester.pumpAndSettle();
    expect(find.text('Welcome Taylor'), findsOneWidget);
  });
}

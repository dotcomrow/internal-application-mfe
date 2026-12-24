import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_flutter_shell/suncoast_flutter_shell.dart';
import 'package:suncoast_internal/compiled_modules.dart';
import 'package:suncoast_internal/main.dart';
import 'package:suncoast_internal_apps/src/email_preview.dart';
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
  final writes = <Map<String, dynamic>>[];
  final record = <String, dynamic>{
    ..._template,
    'samples_ignored': 'unrequested field',
    'sample_parameters_json': '{"first_name":"Taylor"}',
    'required_parameters_json': ['first_name'],
    'subject_template': 'Welcome {{first_name}}',
    'body_template': 'Example template body',
    'editor_document_json': {
      'version': 1,
      'theme': {'accent_color': '#1769e0'},
      'blocks': [
        {
          'id': 'existing-block',
          'type': 'paragraph',
          'text': 'Existing content',
          'align': 'center',
        },
      ],
    },
  };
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
        expect(query['limit'], 1);
        return {
          'platformManagementAction': {
            'data': [
              if (id == record['id']) {...record},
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
        _ => [record],
      };
      return {
        'platformManagementAction': {
          'body': jsonEncode({'data': records}),
        },
      };
    }

    if (document.contains(
          'gravitee_directus_api_updatesingleitemsplatformnotificationtemplates',
        ) ||
        document.contains(
          'gravitee_directus_api_createitemsplatformnotificationtemplates',
        )) {
      final body = input['body'] as Map<String, dynamic>;
      final id = (input['path'] as Map?)?['id'] ?? body['id'];
      if (input['path'] != null) {
        expect(id, record['id']);
        record.addAll(body);
      }
      writes.add({...body});
      return {
        'platformManagementAction': {
          'data': {'id': id},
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
          'html': channel == 'email'
              ? '<div style="background-color:#f4f7fb"><p>Rendered email body.</p></div>'
                    '<script>not rendered</script>'
              : '',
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
  test('visual email retains layout while removing active content and remote resources', () {
    final result = buildEmailPreviewLayout('''
      <body style="background-color:#f4f7fb">
        <table><tr><td style="color:#1769e0;background:url(https://example.invalid/pixel)">
          <a href="https://example.invalid/private" style="font-weight:700">Call to action</a>
          <img src="https://example.invalid/tracker" alt="Product logo">
          <script>executable content</script>
          <iframe src="https://example.invalid/embed"></iframe>
        </td></tr></table>
      </body>
    ''')!;
    expect(result, contains('background-color:#f4f7fb'));
    expect(result, contains('<table>'));
    expect(result, contains('color:#1769e0'));
    expect(result, contains('Call to action'));
    expect(result, contains('Image: Product logo'));
    expect(result, isNot(contains('example.invalid')));
    expect(result, isNot(contains('executable')));
    expect(result, isNot(contains('<script')));
    expect(result, isNot(contains('<iframe')));
  });

  testWidgets('saves changes to a live template after confirmation', (
    tester,
  ) async {
    final shell = _CommunicationsShell();
    await tester.binding.setSurfaceSize(const Size(1000, 1300));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Signal welcome'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Edit template'));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextField, 'Name'),
      'Signal welcome draft copy',
    );
    await tester.ensureVisible(find.text('Save template'));
    await tester.tap(find.text('Save template'));
    await tester.pumpAndSettle();
    expect(find.text('Save the live template?'), findsOneWidget);
    expect(shell.writes, isEmpty);

    await tester.tap(find.text('Save changes'));
    await tester.pumpAndSettle();
    expect(shell.writes.single, {'name': 'Signal welcome draft copy'});
    expect(shell.record['status'], 'active');
    expect(shell.record['editor_document_json'], contains('blocks'));
    expect(shell.previewBodies, isEmpty);
  });

  testWidgets(
    'publishes a draft and saves its version only after confirmation',
    (tester) async {
      final shell = _CommunicationsShell()..record['status'] = 'draft';
      await tester.binding.setSurfaceSize(const Size(1000, 1300));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(_app(shell));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Signal welcome'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Edit template'));
      await tester.pumpAndSettle();

      await tester.tap(
        find.widgetWithText(DropdownButtonFormField<String>, 'Template status'),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Published').last);
      await tester.pumpAndSettle();
      await tester.enterText(
        find.widgetWithText(TextField, 'Template version'),
        '4',
      );

      final save = find.text('Save template');
      await tester.ensureVisible(save);
      await tester.tap(save);
      await tester.pumpAndSettle();
      expect(find.text('Publish template?'), findsOneWidget);
      expect(shell.writes, isEmpty);
      await tester.tap(find.text('Back'));
      await tester.pumpAndSettle();
      expect(shell.writes, isEmpty);

      await tester.tap(save);
      await tester.pumpAndSettle();
      await tester.tap(find.text('Publish template'));
      await tester.pumpAndSettle();
      expect(shell.writes.single, {
        'status': 'published',
        'template_version': 4,
      });
    },
  );

  testWidgets(
    'archives a live template without modifying its version or content',
    (tester) async {
      final shell = _CommunicationsShell();
      await tester.binding.setSurfaceSize(const Size(1000, 1300));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(_app(shell));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Signal welcome'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Edit template'));
      await tester.pumpAndSettle();

      await tester.tap(
        find.widgetWithText(DropdownButtonFormField<String>, 'Template status'),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Archived').last);
      await tester.pumpAndSettle();

      final save = find.text('Save template');
      await tester.ensureVisible(save);
      await tester.tap(save);
      await tester.pumpAndSettle();
      expect(find.text('Archive template?'), findsOneWidget);
      expect(shell.writes, isEmpty);
      await tester.tap(find.text('Archive template'));
      await tester.pumpAndSettle();
      expect(shell.writes.single, {'status': 'archived'});
      expect(shell.record['template_version'], 3);
    },
  );

  testWidgets('creates a draft with a content block', (tester) async {
    final shell = _CommunicationsShell();
    await tester.binding.setSurfaceSize(const Size(1000, 1300));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await tester.tap(find.text('New template'));
    await tester.pumpAndSettle();

    await tester.enterText(
      find.widgetWithText(TextField, 'Template key'),
      'signal.test-draft',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Name'),
      'Example draft',
    );
    await tester.tap(find.text('Add content block'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextField, 'Block text'),
      'Sample content',
    );
    await tester.tap(find.text('Apply block'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Save draft'));
    await tester.tap(find.text('Save draft'));
    await tester.pumpAndSettle();

    final created = shell.writes.single;
    expect(created['id'], isA<String>());
    expect(created['status'], 'draft');
    expect(created['notification_key'], 'signal.test-draft');
    final document = created['editor_document_json'] as Map;
    final block = (document['blocks'] as List).single as Map;
    expect(block['id'], isA<String>());
    expect(block['type'], 'paragraph');
    expect(block['text'], 'Sample content');
  });

  testWidgets('edits the phone email layout before rendering a draft', (
    tester,
  ) async {
    final shell = _CommunicationsShell();
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Signal welcome'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Edit template'));
    await tester.pumpAndSettle();

    final page = find.byType(Scrollable).first;
    final subject = find.widgetWithText(TextField, 'Email subject');
    await tester.scrollUntilVisible(subject, 240, scrollable: page);
    await tester.enterText(subject, 'Hello {{first_name}}');
    final block = find.widgetWithText(TextFormField, 'Paragraph text');
    await tester.scrollUntilVisible(block, 240, scrollable: page);
    await tester.enterText(block, 'Your new report, {{first_name}}');
    await tester.pumpAndSettle();
    expect(shell.previewBodies, isEmpty);
    expect(shell.writes, isEmpty);

    await tester.ensureVisible(find.text('Desktop'));
    await tester.tap(find.text('Desktop'));
    await tester.pumpAndSettle();
    expect(find.text('Your new report, {{first_name}}'), findsOneWidget);

    final preview = find.text('Preview draft');
    await tester.scrollUntilVisible(preview, 240, scrollable: page);
    await tester.tap(preview);
    await tester.pumpAndSettle();

    final rendered = shell.previewBodies.single;
    expect(rendered['subject_template'], 'Hello {{first_name}}');
    expect(rendered['sample_parameters_json'], {'first_name': 'Taylor'});
    expect(rendered['editor_document_json']['blocks'], [
      {
        'id': 'existing-block',
        'type': 'paragraph',
        'text': 'Your new report, {{first_name}}',
        'align': 'center',
      },
    ]);
    expect(
      shell.record['editor_document_json']['blocks'][0]['text'],
      'Existing content',
    );
    expect(shell.writes, isEmpty);
    expect(find.text('Delivery preview'), findsOneWidget);
  });

  testWidgets('checks for a newer save before updating a template', (
    tester,
  ) async {
    final shell = _CommunicationsShell();
    await tester.binding.setSurfaceSize(const Size(1000, 1300));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Signal welcome'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Edit template'));
    await tester.pumpAndSettle();

    shell.record['name'] = 'A newer saved version';
    await tester.enterText(find.widgetWithText(TextField, 'Name'), 'My edit');
    await tester.ensureVisible(find.text('Save template'));
    await tester.tap(find.text('Save template'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Save changes'));
    await tester.pumpAndSettle();
    expect(find.textContaining('This template changed'), findsOneWidget);
    expect(shell.writes, isEmpty);
  });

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
    expect(find.text('Mobile'), findsOneWidget);
    expect(find.text('Desktop'), findsOneWidget);
    expect(find.text('Plain-text version'), findsOneWidget);
    expect(
      find.text('Rendered email body.', findRichText: true),
      findsOneWidget,
    );
    expect(find.textContaining('<script>'), findsNothing);

    await tester.tap(find.text('Email'));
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

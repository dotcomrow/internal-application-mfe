import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:suncoast_flutter_shell/suncoast_flutter_shell.dart';
import 'package:suncoast_internal/compiled_modules.dart';
import 'package:suncoast_internal/main.dart';
import 'package:suncoast_internal_apps/src/campaign_schedule.dart';

class _ConfigurationShell implements ShellServices {
  final sender = <String, dynamic>{
    'id': 'sender-mail',
    'profile_key': 'mail',
    'name': 'Customer email',
    'status': 'active',
    'channel': 'email',
    'provider_key': 'smtp:default',
    'from_name': 'Support',
    'from_address': 'support@example.invalid',
    'reply_to_address': 'reply@example.invalid',
    'rate_per_minute': 60,
    'batch_size': 100,
    'settings_json': {'queue': 'normal'},
  };
  final campaigns = <Map<String, dynamic>>[];
  final writes = <Map<String, dynamic>>[];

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
  }) => throw StateError('Use the shared GraphQL actions.');

  @override
  Future<Map<String, dynamic>> execute(
    String document,
    Map<String, dynamic> variables, {
    String? operationName,
    Duration? operationTimeout,
  }) async {
    expect(operationName, 'PlatformManagementAction');
    final input = variables['input'] as Map;
    if (input['query'] case final Map query) {
      final fields = query['fields'] as String;
      final records = switch (document) {
        final String value
            when value.contains('platformnotificationsenderprofiles') =>
          [sender],
        final String value
            when value.contains('platformnotificationcampaigns') =>
          campaigns,
        final String value
            when value.contains('platformnotificationtemplates') =>
          [
            <String, dynamic>{
              'id': 'template-welcome',
              'name': 'Welcome email',
              'notification_key': 'welcome',
              'locale': 'en',
              'status': 'published',
              'template_version': 1,
            },
          ],
        _ => throw StateError('Unexpected read'),
      };
      final selected = query['filter[id][_eq]'];
      return {
        'platformManagementAction': {
          'data': [
            for (final row in records)
              if (selected == null || row['id'] == selected)
                {
                  for (final key in fields.split(','))
                    if (row.containsKey(key)) key: row[key],
                },
          ],
        },
      };
    }

    final body = Map<String, dynamic>.from(input['body'] as Map);
    writes.add(body);
    if (document.contains(
      'updatesingleitemsplatformnotificationsenderprofiles',
    )) {
      expect(input['path'], {'id': 'sender-mail'});
      sender.addAll(body);
      return {
        'platformManagementAction': {'data': sender},
      };
    }
    expect(document, contains('createitemsplatformnotificationcampaigns'));
    campaigns.add(body);
    return {
      'platformManagementAction': {'data': body},
    };
  }
}

Widget _app(_ConfigurationShell shell) => SuncoastApp(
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

Future<void> _reach(WidgetTester tester, Finder control) async {
  await tester.scrollUntilVisible(
    control,
    210,
    scrollable: find.byType(Scrollable).last,
  );
}

Future<void> _enter(WidgetTester tester, String label, String text) async {
  final field = find.widgetWithText(TextField, label);
  await _reach(tester, field);
  await tester.enterText(field, text);
  await tester.pumpAndSettle();
}

Future<void> _open(WidgetTester tester, Finder control) async {
  await tester.ensureVisible(control);
  await tester.pumpAndSettle();
  await tester.tap(control);
  await tester.pumpAndSettle();
}

void main() {
  test(
    'campaign time uses the configured zone and resolves DST transitions',
    () {
      final zone = campaignLocation('America/New_York')!;
      expect(
        campaignScheduleInstants(
          parseCampaignWallTime('2030-07-01 09:00'),
          zone,
        ),
        [DateTime.utc(2030, 7, 1, 13)],
      );
      expect(
        campaignWallTime(DateTime.utc(2030, 7, 1, 13), zone.name),
        '2030-07-01 09:00',
      );
      expect(
        campaignScheduleInstants(
          parseCampaignWallTime('2027-03-14 02:30'),
          zone,
        ),
        isEmpty,
      );
      expect(
        campaignScheduleInstants(
          parseCampaignWallTime('2027-11-07 01:30'),
          zone,
        ),
        [DateTime.utc(2027, 11, 7, 5, 30), DateTime.utc(2027, 11, 7, 6, 30)],
      );
      expect(campaignLocation('UTC'), isNotNull);
      expect(campaignLocation('Unknown/Zone'), isNull);
    },
  );

  testWidgets('updates only the changed sender field on a phone', (
    tester,
  ) async {
    final shell = _ConfigurationShell();
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(_app(shell));
    await tester.pumpAndSettle();
    await _open(tester, find.text('Senders'));
    await _open(tester, find.text('Customer email'));

    await _enter(tester, 'Reply-to address', 'help@example.invalid');
    final save = find.text('Save sender');
    await _reach(tester, save);
    await _open(tester, save);

    expect(shell.writes, [
      {'reply_to_address': 'help@example.invalid'},
    ]);
    expect(shell.sender['settings_json'], {'queue': 'normal'});
    expect(find.text('Customer email'), findsOneWidget);
  });

  testWidgets(
    'confirms a scheduled campaign with a template, sender, and audience',
    (tester) async {
      final shell = _ConfigurationShell();
      await tester.binding.setSurfaceSize(const Size(390, 844));
      addTearDown(() => tester.binding.setSurfaceSize(null));
      await tester.pumpWidget(_app(shell));
      await tester.pumpAndSettle();
      await _open(tester, find.text('Campaigns'));
      await _open(tester, find.text('New campaign'));

      await _enter(tester, 'Campaign key', 'weekly-news');
      await _enter(tester, 'Name', 'Weekly news');
      await _open(tester, find.byType(DropdownButtonFormField<String>).first);
      await _open(tester, find.text('Scheduled').last);
      final template = find.text('Template');
      await _reach(tester, template);
      await _open(tester, template);
      await _open(tester, find.text('Welcome email (en)'));
      final sender = find.text('Sender profile');
      await _reach(tester, sender);
      await _open(tester, sender);
      await _open(tester, find.text('Customer email'));
      await _enter(tester, 'Audience key', 'updates_subscribers');
      await _enter(tester, 'Scheduled date and time', '2030-07-01 09:00');
      await _enter(tester, 'Recurrence rule (RRULE)', 'FREQ=WEEKLY;BYDAY=MO');
      final save = find.text('Save campaign');
      await _reach(tester, save);
      await tester.tap(save);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 350));
      expect(find.text('Save scheduled campaign?'), findsOneWidget);
      expect(shell.writes, isEmpty);
      await tester.tap(find.text('Save schedule'));
      await tester.pumpAndSettle();

      final saved = shell.writes.single;
      expect(saved['status'], 'scheduled');
      expect(saved['scheduled_for'], '2030-07-01T13:00:00.000Z');
      expect(saved['timezone'], 'America/New_York');
      expect(saved['template_id'], 'template-welcome');
      expect(saved['sender_profile_id'], 'sender-mail');
      expect(saved['audience_key'], 'updates_subscribers');
      expect(saved['recurrence_rule'], 'FREQ=WEEKLY;BYDAY=MO');
      expect(find.text('Weekly news'), findsOneWidget);
    },
  );
}

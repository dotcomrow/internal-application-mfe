import 'package:timezone/data/latest_all.dart' as zone_data;
import 'package:timezone/timezone.dart' as tz;

import 'app_configuration.dart';

const defaultCampaignTimeZone = 'America/New_York';

tz.Location? campaignLocation(String name) {
  if (tz.timeZoneDatabase.locations.isEmpty) zone_data.initializeTimeZones();
  return name == 'UTC' ? tz.UTC : tz.timeZoneDatabase.locations[name];
}

String campaignWallTime(DateTime instant, String timeZone) {
  final location = campaignLocation(timeZone);
  final local = location == null
      ? instant.toUtc()
      : tz.TZDateTime.from(instant, location);
  return local.toIso8601String().substring(0, 16).replaceFirst('T', ' ');
}

DateTime parseCampaignWallTime(String value) {
  final source = value.trim().replaceFirst(' ', 'T');
  final time = DateTime.tryParse('${source}Z');
  if (source.length != 16 ||
      time == null ||
      time.toIso8601String().substring(0, 16) != source) {
    throw const AppEditorFailure(
      'Enter the date and time as YYYY-MM-DD HH:MM.',
    );
  }
  return time;
}

List<DateTime> campaignScheduleInstants(DateTime wallTime, tz.Location zone) {
  // Resolve the wall time against the zone's known offsets, then check the
  // offset that was actually in effect at each candidate instant.
  final offsets = {for (final period in zone.zones) period.offset};
  if (offsets.isEmpty) offsets.add(Duration.zero);
  final candidates = [
    for (final offset in offsets)
      if (zone
              .timeZone(wallTime.subtract(offset).millisecondsSinceEpoch)
              .offset ==
          offset)
        wallTime.subtract(offset),
  ];
  return candidates..sort();
}

String campaignTimeZoneOffset(DateTime instant, tz.Location zone) {
  final local = tz.TZDateTime.from(instant, zone);
  final minutes = local.timeZoneOffset.inMinutes;
  final hours = (minutes.abs() ~/ 60).toString().padLeft(2, '0');
  final remainder = (minutes.abs() % 60).toString().padLeft(2, '0');
  return '${local.timeZoneName} (UTC${minutes < 0 ? '−' : '+'}$hours:$remainder)';
}

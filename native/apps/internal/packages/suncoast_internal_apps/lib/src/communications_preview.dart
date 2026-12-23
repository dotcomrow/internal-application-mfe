import 'package:material_ui/material_ui.dart';

import 'email_preview.dart';
import 'platform.dart';

class CommunicationsPreviewCard extends StatelessWidget {
  const CommunicationsPreviewCard({super.key, required this.preview});

  final NotificationTemplatePreview preview;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (preview.heading.isNotEmpty)
            SelectableText(
              preview.heading,
              style: Theme.of(context).textTheme.titleMedium,
            ),
          if (preview.hasEmailLayout) ...[
            EmailPreview(htmlSource: preview.emailHtml),
            if (preview.text.isNotEmpty)
              ExpansionTile(
                title: const Text('Plain-text version'),
                children: [SelectableText(preview.text)],
              ),
          ] else if (preview.text.isNotEmpty)
            SelectableText(preview.text)
          else
            const Text('This preview has no plain-text body.'),
          if (preview.smsSegments case final segments?)
            Text('$segments ${segments == 1 ? 'SMS segment' : 'SMS segments'}'),
          if (preview.warnings.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              'Preview warnings',
              style: Theme.of(context).textTheme.titleSmall,
            ),
            for (final warning in preview.warnings) Text(warning),
          ],
        ],
      ),
    ),
  );
}

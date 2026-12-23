import 'package:material_ui/material_ui.dart';

import 'email_preview.dart';

class EmailLayoutEditor extends StatelessWidget {
  const EmailLayoutEditor({
    super.key,
    required this.theme,
    required this.subject,
    required this.preheader,
    required this.blocks,
  });

  final EmailLayoutColors theme;
  final Widget subject;
  final Widget preheader;
  final List<Widget> blocks;

  @override
  Widget build(BuildContext context) => EmailPreviewViewport(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        subject,
        preheader,
        const SizedBox(height: 12),
        ColoredBox(
          color: theme.background,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: theme.surface,
                border: Border.all(color: theme.border),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: blocks.isEmpty
                      ? [
                          Text(
                            'Add a content block to edit the email layout.',
                            style: TextStyle(color: theme.text),
                          ),
                        ]
                      : blocks,
                ),
              ),
            ),
          ),
        ),
      ],
    ),
  );
}

class EditableEmailBlock extends StatelessWidget {
  const EditableEmailBlock({
    super.key,
    required this.block,
    required this.label,
    required this.theme,
    required this.actions,
    this.onTextChanged,
  });

  final Map<String, dynamic> block;
  final String label;
  final EmailLayoutColors theme;
  final Widget actions;
  final ValueChanged<String>? onTextChanged;

  @override
  Widget build(BuildContext context) {
    final type = block['type'];
    final alignment = switch (block['align']) {
      'center' => TextAlign.center,
      'right' => TextAlign.right,
      _ => TextAlign.left,
    };
    final fill = switch (type) {
      'button' => theme.accent,
      'callout' || 'image' => theme.background,
      _ => null,
    };
    final foreground = type == 'button' ? theme.accentText : theme.text;
    final headingSize = switch (int.tryParse('${block['level']}')) {
      1 => 34.0,
      3 => 20.0,
      _ => 26.0,
    };
    final content = switch (type) {
      'heading' || 'paragraph' || 'button' || 'callout' => TextFormField(
        initialValue: emailBlockText(block),
        onChanged: onTextChanged,
        readOnly: onTextChanged == null,
        minLines: 1,
        maxLines: 6,
        textAlign: alignment,
        decoration: InputDecoration(
          labelText: '$label text',
          floatingLabelBehavior: FloatingLabelBehavior.never,
          labelStyle: TextStyle(color: foreground.withValues(alpha: 0.75)),
          border: InputBorder.none,
          isDense: true,
          contentPadding: const EdgeInsets.all(10),
        ),
        style: TextStyle(
          color: foreground,
          fontSize: type == 'heading' ? headingSize : 16,
          fontWeight: type == 'heading' || type == 'button'
              ? FontWeight.bold
              : FontWeight.normal,
        ),
      ),
      'image' => Padding(
        padding: const EdgeInsets.all(10),
        child: Text(
          '${block['alt'] ?? ''}'.trim().isEmpty
              ? 'Image placeholder'
              : 'Image: ${block['alt']}',
          style: TextStyle(color: foreground),
          textAlign: alignment,
        ),
      ),
      'divider' => Divider(color: theme.border),
      'spacer' => SizedBox(height: emailSpacerHeight(block).toDouble()),
      _ => const SizedBox.shrink(),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(label, style: TextStyle(color: theme.text)),
            ),
            IconTheme.merge(
              data: IconThemeData(color: theme.text),
              child: actions,
            ),
          ],
        ),
        DecoratedBox(
          decoration: BoxDecoration(
            color: fill,
            borderRadius: BorderRadius.circular(8),
          ),
          child: content,
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}

String emailBlockText(Map<String, dynamic> block) {
  for (final key in const ['text', 'body', 'heading', 'label']) {
    final value = block[key];
    if (value is String && value.isNotEmpty) return value;
  }
  return '';
}

int emailSpacerHeight(Map<String, dynamic> block) =>
    (int.tryParse('${block['height']}') ?? 24).clamp(8, 96);

class EmailLayoutColors {
  const EmailLayoutColors(this.values);

  final Map<String, dynamic> values;

  Color get background => _color('background_color', 0xfff4f7fb);
  Color get surface => _color('surface_color', 0xffffffff);
  Color get text => _color('text_color', 0xff172033);
  Color get border => _color('border_color', 0xffdce3ec);
  Color get accent => _color('accent_color', 0xff1769e0);
  Color get accentText => _color('accent_text_color', 0xffffffff);

  Color _color(String key, int fallback) {
    final source = values[key];
    if (source is! String || !source.startsWith('#')) return Color(fallback);
    final hex = source.substring(1);
    final rgb = switch (hex.length) {
      3 => hex.split('').map((value) => '$value$value').join(),
      6 => hex,
      _ => '',
    };
    final value = int.tryParse(rgb, radix: 16);
    return Color(value == null ? fallback : 0xff000000 | value);
  }
}

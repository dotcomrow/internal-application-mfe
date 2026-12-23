import 'package:flutter_widget_from_html_core/flutter_widget_from_html_core.dart';
import 'package:html/dom.dart' as dom;
import 'package:html/parser.dart' as html;
import 'package:material_ui/material_ui.dart';

class EmailPreview extends StatefulWidget {
  const EmailPreview({super.key, required this.htmlSource});

  final String htmlSource;

  @override
  State<EmailPreview> createState() => _EmailPreviewState();
}

class _EmailPreviewState extends State<EmailPreview> {
  late String? _layout = buildEmailPreviewLayout(widget.htmlSource);

  @override
  void didUpdateWidget(covariant EmailPreview oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.htmlSource != oldWidget.htmlSource) {
      _layout = buildEmailPreviewLayout(widget.htmlSource);
    }
  }

  @override
  Widget build(BuildContext context) {
    final layout = _layout;
    if (layout == null) return const Text('Visual layout is unavailable.');
    return EmailPreviewViewport(
      child: ColoredBox(
        color: Colors.white,
        child: HtmlWidget(
          layout,
          materialThemeMode: MaterialThemeMode.materialUi,
          textStyle: const TextStyle(color: Color(0xff172033)),
          onTapUrl: (_) => true,
          onErrorBuilder: (_, _, _) =>
              const Text('Visual layout is unavailable.'),
        ),
      ),
    );
  }
}

class EmailPreviewViewport extends StatefulWidget {
  const EmailPreviewViewport({super.key, required this.child});

  final Widget child;

  @override
  State<EmailPreviewViewport> createState() => _EmailPreviewViewportState();
}

class _EmailPreviewViewportState extends State<EmailPreviewViewport> {
  bool _desktop = false;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 8,
          children: [
            ChoiceChip(
              label: const Text('Mobile'),
              selected: !_desktop,
              onSelected: (_) => setState(() => _desktop = false),
            ),
            ChoiceChip(
              label: const Text('Desktop'),
              selected: _desktop,
              onSelected: (_) => setState(() => _desktop = true),
            ),
          ],
        ),
        const SizedBox(height: 8),
        LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: ConstrainedBox(
              constraints: BoxConstraints(
                maxWidth: _desktop ? 680 : constraints.maxWidth,
              ),
              child: SizedBox(width: _desktop ? 680 : 360, child: widget.child),
            ),
          ),
        ),
      ],
    );
  }
}

const _displayTags = {
  'a',
  'address',
  'b',
  'blockquote',
  'br',
  'caption',
  'center',
  'code',
  'dd',
  'div',
  'dl',
  'dt',
  'em',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'i',
  'li',
  'main',
  'ol',
  'p',
  'pre',
  's',
  'section',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
};

const _styleProperties = {
  'background',
  'background-color',
  'border',
  'border-color',
  'border-radius',
  'border-style',
  'border-width',
  'color',
  'display',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'height',
  'letter-spacing',
  'line-height',
  'margin',
  'margin-bottom',
  'margin-left',
  'margin-right',
  'margin-top',
  'max-height',
  'max-width',
  'min-height',
  'opacity',
  'overflow',
  'padding',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'text-align',
  'text-decoration',
  'vertical-align',
  'white-space',
  'width',
};

final _styleValue = RegExp(r'^[a-zA-Z0-9\s#.,%_"\x27-]+$');
final _colorFunction = RegExp(r'^(?:rgba?|hsla?)\([0-9.%,\s]+\)$');
final _dimension = RegExp(r'^\d{1,4}%?$');
const _alignment = {
  'left',
  'right',
  'center',
  'justify',
  'top',
  'middle',
  'bottom',
};

String _previewStyle(String value) {
  final result = <String>[];
  for (final declaration in value.split(';')) {
    final colon = declaration.indexOf(':');
    if (colon < 0) continue;
    final property = declaration.substring(0, colon).trim().toLowerCase();
    final settings = declaration.substring(colon + 1).trim();
    if (!_styleProperties.contains(property) || settings.length > 128) continue;
    if (_styleValue.hasMatch(settings) || _colorFunction.hasMatch(settings)) {
      result.add('$property:$settings');
    }
  }
  return result.join(';');
}

/// Builds a static widget input from display elements. It contains no resource
/// URLs, active content, or styles that can load external resources.
String? buildEmailPreviewLayout(String source) {
  if (source.isEmpty || source.length > 200000) return null;
  final body = html.parse(source).body;
  if (body == null) return null;
  var remaining = 1500;

  dom.Node? copy(dom.Node source, int depth) {
    if (--remaining < 0 || depth > 48) return null;
    if (source is dom.Text) return dom.Text(source.data);
    if (source is! dom.Element ||
        source.namespaceUri != 'http://www.w3.org/1999/xhtml') {
      return null;
    }
    final tag = source.localName;
    if (tag == 'img') {
      final alt = source.attributes['alt']?.trim() ?? '';
      if (alt.isEmpty) return null;
      return dom.Element.tag('span')..text = 'Image: $alt';
    }
    if (tag == null || !_displayTags.contains(tag)) return null;
    final target = dom.Element.tag(tag);
    final style = _previewStyle(source.attributes['style'] ?? '');
    if (style.isNotEmpty) target.attributes['style'] = style;
    for (final option in ['align', 'valign']) {
      final alignment = source.attributes[option]?.toLowerCase();
      if (_alignment.contains(alignment)) {
        target.attributes[option] = alignment!;
      }
    }
    for (final option in [
      'width',
      'height',
      'colspan',
      'rowspan',
      'cellspacing',
      'cellpadding',
      'border',
    ]) {
      final dimension = source.attributes[option];
      if (dimension != null && _dimension.hasMatch(dimension)) {
        target.attributes[option] = dimension;
      }
    }
    for (final child in source.nodes) {
      if (copy(child, depth + 1) case final node?) target.nodes.add(node);
    }
    return target;
  }

  final layout = dom.Element.tag('div');
  final outerStyle = _previewStyle(body.attributes['style'] ?? '');
  if (outerStyle.isNotEmpty) layout.attributes['style'] = outerStyle;
  for (final node in body.nodes) {
    if (copy(node, 0) case final child?) layout.nodes.add(child);
  }
  return remaining < 0 || layout.nodes.isEmpty ? null : layout.outerHtml;
}

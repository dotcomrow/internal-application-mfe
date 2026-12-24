import 'package:material_ui/material_ui.dart';
import 'package:suncoast_ui/suncoast_ui.dart';

import 'app_configuration.dart';
import 'platform.dart';
import 'presentation.dart';

const _stores = {
  'common': 'Shared listing',
  'ios': 'iPhone and iPad',
  'macos': 'Mac App Store',
  'android': 'Google Play',
  'windows': 'Microsoft Store',
};

enum _ListingInput { text, multiline, url, list, files }

typedef _Field = ({String name, String label, _ListingInput type});

const _fields = <_Field>[
  (name: 'name', label: 'Store name', type: _ListingInput.text),
  (
    name: 'shortDescription',
    label: 'Short description',
    type: _ListingInput.text,
  ),
  (
    name: 'description',
    label: 'Full description',
    type: _ListingInput.multiline,
  ),
  (name: 'releaseNotes', label: 'Release notes', type: _ListingInput.multiline),
  (name: 'category', label: 'Category', type: _ListingInput.text),
  (
    name: 'privacyPolicyUrl',
    label: 'Privacy policy URL',
    type: _ListingInput.url,
  ),
  (name: 'supportUrl', label: 'Support URL', type: _ListingInput.url),
  (
    name: 'privacyDetails',
    label: 'Privacy and data handling',
    type: _ListingInput.multiline,
  ),
  (name: 'features', label: 'Features', type: _ListingInput.list),
  (
    name: 'requiredServices',
    label: 'Required services',
    type: _ListingInput.list,
  ),
  (
    name: 'phoneScreenshots',
    label: 'Phone screenshot IDs',
    type: _ListingInput.files,
  ),
  (
    name: 'tabletScreenshots',
    label: 'Tablet screenshot IDs',
    type: _ListingInput.files,
  ),
  (
    name: 'desktopScreenshots',
    label: 'Desktop screenshot IDs',
    type: _ListingInput.files,
  ),
];

const _appleFields = <_Field>[
  (name: 'keywords', label: 'App Store keywords', type: _ListingInput.text),
  (
    name: 'promotionalText',
    label: 'Promotional text',
    type: _ListingInput.multiline,
  ),
];
const _androidFields = <_Field>[
  (
    name: 'featureGraphic',
    label: 'Feature graphic ID',
    type: _ListingInput.files,
  ),
  (
    name: 'dataSafety',
    label: 'Google Play data safety details',
    type: _ListingInput.multiline,
  ),
];
const _windowsFields = <_Field>[
  (
    name: 'systemRequirements',
    label: 'Windows system requirements',
    type: _ListingInput.list,
  ),
];

final _localePattern = RegExp(r'^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$');
final _fileId = RegExp(
  r'^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$',
  caseSensitive: false,
);

Map<String, dynamic> _object(Object? value) =>
    value is Map<String, dynamic> ? value : const {};

String _display(Object? value) => value is List
    ? value.whereType<String>().join('\n')
    : value is String
    ? value
    : '';

class StoreListingEditor extends StatefulWidget {
  const StoreListingEditor({
    super.key,
    required this.app,
    required this.platform,
  });

  final AppRecord app;
  final InternalPlatform platform;

  @override
  State<StoreListingEditor> createState() => _StoreListingEditorState();
}

class _StoreListingEditorState extends State<StoreListingEditor> {
  late final _load = widget.platform.loadAppConfiguration(widget.app.id);
  late final _localeText = TextEditingController(text: 'en-US');
  final _values = <String, TextEditingController>{};
  String _locale = 'en-US';
  String _store = 'common';
  String? _error;
  bool _saving = false;

  List<_Field> get _visibleFields => [
    ..._fields,
    ...switch (_store) {
      'ios' || 'macos' => _appleFields,
      'android' => _androidFields,
      'windows' => _windowsFields,
      _ => const <_Field>[],
    },
  ];

  void _disposeValues() {
    for (final input in _values.values) {
      input.dispose();
    }
    _values.clear();
  }

  @override
  void dispose() {
    _disposeValues();
    _localeText.dispose();
    super.dispose();
  }

  Map<String, dynamic> _listings(AppConfiguration app) => _object(
    _object(_object(app.row['config_json'])['nativeStore'])['listings'],
  );

  bool _dirty = false;

  Future<void> _select(String locale, String store) async {
    if (locale == _locale && store == _store) return;
    if (_dirty &&
        !await confirmSuncoastAction(
          context,
          title: 'Discard unsaved listing changes?',
          message:
              'Save this listing before editing another language or store.',
          action: 'Discard changes',
        )) {
      _localeText.text = _locale;
      return;
    }
    if (!mounted) return;
    setState(() {
      _disposeValues();
      _locale = locale;
      _localeText.text = locale;
      _store = store;
      _dirty = false;
      _error = null;
    });
  }

  void _openLanguage() {
    final next = _localeText.text.trim();
    if (!_localePattern.hasMatch(next)) {
      setState(() => _error = 'Enter a language tag such as en-US.');
      return;
    }
    FocusScope.of(context).unfocus();
    _select(next, _store);
  }

  Future<void> _save(AppConfiguration app) async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      if (_localeText.text.trim() != _locale) {
        throw const AppEditorFailure(
          'Open the language before saving its listing.',
        );
      }
      final config = {..._object(app.row['config_json'])};
      final native = {..._object(config['nativeStore'])};
      final locales = {..._listings(app)};
      final locale = {..._object(locales[_locale])};
      final listing = {..._object(locale[_store])};
      for (final field in _visibleFields) {
        final value = _values[field.name]!.text.trim();
        if (value.isEmpty) {
          listing.remove(field.name);
          continue;
        }
        if (field.type == _ListingInput.url) {
          final uri = Uri.tryParse(value);
          if (uri?.scheme != 'https' ||
              uri?.host.isEmpty != false ||
              uri!.userInfo.isNotEmpty) {
            throw AppEditorFailure('${field.label} must use an HTTPS URL.');
          }
        }
        if (field.type == _ListingInput.files ||
            field.type == _ListingInput.list) {
          final values = value
              .split('\n')
              .map((line) => line.trim())
              .where((line) => line.isNotEmpty)
              .toList();
          if (field.type == _ListingInput.files &&
              values.any((id) => !_fileId.hasMatch(id))) {
            throw AppEditorFailure(
              'Enter one Directus file ID per line for ${field.label.toLowerCase()}.',
            );
          }
          if (field.name == 'featureGraphic' && values.length != 1) {
            throw const AppEditorFailure(
              'Enter one Directus file ID for the feature graphic.',
            );
          }
          listing[field.name] = values;
        } else {
          listing[field.name] = value;
        }
      }
      locale[_store] = listing;
      locales[_locale] = locale;
      native['listings'] = locales;
      config['nativeStore'] = native;
      await widget.platform.saveApp(
        id: app.id,
        existing: app,
        changes: {'config_json': config},
      );
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = switch (error) {
            AppEditorFailure(:final message) => message,
            _ => appActionError(error, 'Could not save the store listing.'),
          },
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Widget _editor(AppConfiguration app) {
    final listing = _object(_listings(app)[_locale]);
    final shared = _object(listing['common']);
    final current = _object(listing[_store]);
    final fields = _visibleFields;
    for (final field in fields) {
      _values.putIfAbsent(
        field.name,
        () => TextEditingController(text: _display(current[field.name])),
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        TextField(
          controller: _localeText,
          enabled: !_saving,
          decoration: const InputDecoration(labelText: 'Listing language'),
          onEditingComplete: _openLanguage,
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: _saving ? null : _openLanguage,
            child: const Text('Open language'),
          ),
        ),
        if (_listings(app).isNotEmpty)
          Wrap(
            spacing: 8,
            children: [
              for (final locale in _listings(app).keys)
                ChoiceChip(
                  label: Text(locale),
                  selected: _locale == locale,
                  onSelected: _saving
                      ? null
                      : (_) {
                          _localeText.text = locale;
                          _select(locale, _store);
                        },
                ),
            ],
          ),
        DropdownButton<String>(
          value: _store,
          isExpanded: true,
          onChanged: _saving
              ? null
              : (store) {
                  if (store != null) _select(_locale, store);
                },
          items: [
            for (final entry in _stores.entries)
              DropdownMenuItem(value: entry.key, child: Text(entry.value)),
          ],
        ),
        if (_store != 'common')
          const Padding(
            padding: EdgeInsets.only(bottom: 12),
            child: Text(
              'Empty fields use the shared listing for this language.',
            ),
          ),
        for (final field in fields)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: TextField(
              key: ValueKey(field.name),
              controller: _values[field.name],
              enabled: !_saving,
              onChanged: (_) => _dirty = true,
              maxLines: switch (field.type) {
                _ListingInput.multiline => 4,
                _ListingInput.list || _ListingInput.files => 3,
                _ => 1,
              },
              keyboardType: field.type == _ListingInput.url
                  ? TextInputType.url
                  : null,
              decoration: InputDecoration(
                labelText: field.label,
                helperText: switch (field.type) {
                  _ListingInput.files =>
                    'Use Directus File Library IDs in display order.',
                  _ListingInput.list => 'One item per line.',
                  _ => null,
                },
                hintText: _store == 'common'
                    ? null
                    : _display(shared[field.name]),
              ),
            ),
          ),
        if (_error case final error?)
          Text(
            error,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        FilledButton(
          onPressed: _saving ? null : () => _save(app),
          child: const Text('Save listing'),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Store listing')),
    body: SafeArea(
      child: FutureBuilder<AppConfiguration>(
        future: _load,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return const Center(
              child: Text('Could not load the app configuration.'),
            );
          }
          if (snapshot.data case final app?) return _editor(app);
          return const Center(child: CircularProgressIndicator());
        },
      ),
    ),
  );
}

Map<String, dynamic>? record(Object? value) =>
    value is Map<String, dynamic> ? value : null;

List<Map<String, dynamic>> records(Object? value) =>
    value is List ? value.whereType<Map<String, dynamic>>().toList() : const [];

String text(Object? value, [String fallback = '']) =>
    value is String && value.trim().isNotEmpty ? value.trim() : fallback;

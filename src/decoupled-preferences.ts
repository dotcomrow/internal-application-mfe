export type PreferenceSideEffectResult<T> =
  | { status: "skipped" }
  | { status: "succeeded"; value: T }
  | { status: "failed"; error: unknown };

export type PreferenceLoadResult<T> =
  | { status: "loaded"; value: T }
  | { status: "failed"; error: unknown };

export async function loadPreferencesResiliently<T>(
  loadPreferences: () => Promise<T>,
): Promise<PreferenceLoadResult<T>> {
  try {
    return { status: "loaded", value: await loadPreferences() };
  } catch (error) {
    return { status: "failed", error };
  }
}

export async function persistPreferencesIndependently<T>(
  persistPreferences: () => void | Promise<void>,
  sideEffect?: () => Promise<T>,
): Promise<PreferenceSideEffectResult<T>> {
  await persistPreferences();
  if (!sideEffect) {
    return { status: "skipped" };
  }

  try {
    return { status: "succeeded", value: await sideEffect() };
  } catch (error) {
    return { status: "failed", error };
  }
}

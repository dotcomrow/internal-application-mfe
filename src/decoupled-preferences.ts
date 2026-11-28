export type PreferenceSideEffectResult<T> =
  | { status: "skipped" }
  | { status: "succeeded"; value: T }
  | { status: "failed"; error: unknown };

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

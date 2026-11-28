export type PreferenceSideEffectResult<T> =
  | { status: "skipped" }
  | { status: "succeeded"; value: T }
  | { status: "failed"; error: unknown };

export type PreferenceLoadResult<T> =
  | { status: "loaded"; value: T }
  | { status: "failed"; error: unknown };

export type PreferenceRetryResult<T> =
  | { status: "loaded"; value: T; failedAttempts: number }
  | { status: "cancelled"; failedAttempts: number };

export type PreferenceRetryOptions = {
  shouldContinue: () => boolean;
  wait: (delayMs: number) => Promise<void>;
  onFailure?: (error: unknown, failedAttempts: number, nextDelayMs: number) => void;
  initialDelayMs?: number;
  maxDelayMs?: number;
};

export async function loadPreferencesResiliently<T>(
  loadPreferences: () => Promise<T>,
): Promise<PreferenceLoadResult<T>> {
  try {
    return { status: "loaded", value: await loadPreferences() };
  } catch (error) {
    return { status: "failed", error };
  }
}

export async function loadPreferencesUntilAvailable<T>(
  loadPreferences: () => Promise<T>,
  options: PreferenceRetryOptions,
): Promise<PreferenceRetryResult<T>> {
  const initialDelayMs = Math.max(1, options.initialDelayMs ?? 250);
  const maxDelayMs = Math.max(initialDelayMs, options.maxDelayMs ?? 5_000);
  let nextDelayMs = initialDelayMs;
  let failedAttempts = 0;

  while (options.shouldContinue()) {
    const result = await loadPreferencesResiliently(loadPreferences);
    if (result.status === "loaded") {
      return { ...result, failedAttempts };
    }

    failedAttempts += 1;
    options.onFailure?.(result.error, failedAttempts, nextDelayMs);
    if (!options.shouldContinue()) break;
    await options.wait(nextDelayMs);
    nextDelayMs = Math.min(maxDelayMs, nextDelayMs * 2);
  }

  return { status: "cancelled", failedAttempts };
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

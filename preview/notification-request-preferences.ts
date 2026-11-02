export type NotificationTestTargetType = "current_browser" | "browser_subscription" | "user" | "email";

/**
 * A user's saved notification preferences describe delivery to that user. They
 * must not be copied from the administrator's device into a request targeting
 * another user, because that would override the recipient's server-side
 * routing (for example, forcing current_device for the administrator's phone).
 */
export function notificationTestRequestPreferences<T extends object>(
  preferences: T,
  targetType: NotificationTestTargetType,
): T | undefined {
  if (targetType === "user") {
    return undefined;
  }
  return { ...preferences };
}

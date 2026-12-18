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

export type ResolvedNotificationDeviceTarget = "current_device" | "favorite_device" | "all_devices";

export function isResolvedNotificationDeviceTarget(value: unknown): value is ResolvedNotificationDeviceTarget {
  return value === "current_device" || value === "favorite_device" || value === "all_devices";
}

export function savedBrowserPushDeviceTarget(
  subscriptions: ReadonlyArray<{ user_email: string; browser_push_device_target: unknown }>,
  accountEmail: string,
): ResolvedNotificationDeviceTarget | undefined {
  for (const subscription of subscriptions) {
    const target = subscription.browser_push_device_target;
    if (subscription.user_email.trim().toLowerCase() === accountEmail && isResolvedNotificationDeviceTarget(target)) {
      return target;
    }
  }
  return undefined;
}

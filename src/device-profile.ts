const DEVICE_PROFILE_GLOBAL_KEY = "__SUNCOAST_DEVICE_PROFILE__" as const;
const DEVICE_PROFILE_GETTER_KEY = "__SUNCOAST_GET_DEVICE_PROFILE__" as const;

export type DeviceProfileSource = "shell" | "fallback";

export type DeviceProfileBrowserInfo = {
  name: string;
  version: string;
  major: string;
  engine: string;
};

export type DeviceProfileOsInfo = {
  name: string;
  version: string;
};

export type DeviceProfileViewport = {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  devicePixelRatio: number;
};

export type DeviceProfileInput = {
  hasTouch: boolean;
  hasFinePointer: boolean;
  hasCoarsePointer: boolean;
  hasHover: boolean;
  anyPointerFine: boolean;
  anyPointerCoarse: boolean;
  anyHover: boolean;
  touchPointCount: number;
};

export type DeviceProfileNavigation = {
  preferredMode: "touch" | "desktop";
  useStickyBottomBar: boolean;
  touchFriendly: boolean;
  rationale: string;
};

export type DeviceProfileNetwork = {
  online: boolean;
  effectiveType: string;
  downlink: number;
  rtt: number;
  saveData: boolean;
};

export type DeviceProfileHardware = {
  deviceMemoryGB: number | null;
  hardwareConcurrency: number | null;
};

export type DeviceProfileFormFactor = "mobile" | "tablet" | "desktop" | "other";

export type DeviceProfile = {
  source: DeviceProfileSource;
  detectedAt: string;
  raw: Record<string, unknown>;
  userAgent: string;
  language: string;
  timezone: string;
  platform: string;
  browser: DeviceProfileBrowserInfo;
  os: DeviceProfileOsInfo;
  input: DeviceProfileInput;
  viewport: DeviceProfileViewport;
  navigation: DeviceProfileNavigation;
  formFactor: DeviceProfileFormFactor;
  network: DeviceProfileNetwork;
  hardware: DeviceProfileHardware;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouch: boolean;
  resourceProfile?: Record<string, unknown>;
  clientHints?: Record<string, unknown>;
};

export type DeviceProfileRuntime = {
  getDeviceProfile?: () => DeviceProfile;
  getDisplayProfile?: () => DeviceProfile;
  deviceProfile?: DeviceProfile;
  displayProfile?: DeviceProfile;
};

type ShellBridge = Window & {
  __SUNCOAST_RUNTIME__?: {
    getDeviceProfile?: unknown;
    getDisplayProfile?: unknown;
    deviceProfile?: unknown;
    displayProfile?: unknown;
  };
  __SUNCOAST_AUTH__?: Record<string, unknown>;
};

type WindowWithDeviceProfile = Window & {
  [DEVICE_PROFILE_GLOBAL_KEY]?: unknown;
  [DEVICE_PROFILE_GETTER_KEY]?: () => DeviceProfile;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asRecordOptional(value: unknown): Record<string, unknown> | undefined {
  return asRecord(value) ?? undefined;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function matchMediaState(query: string): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false;
  } catch {
    return false;
  }
}

function parseBrowserFromUserAgent(userAgent: string): DeviceProfileBrowserInfo {
  const ua = userAgent.toLowerCase();

  const pairs: Array<[RegExp, string, string]> = [
    [/edg\/?([0-9.]+)?/, "Edge", "Blink"],
    [/opr\/?([0-9.]+)?/, "Opera", "Blink"],
    [/chrome\/?([0-9.]+)?/, "Chrome", "Blink"],
    [/firefox\/?([0-9.]+)?/, "Firefox", "Gecko"],
    [/version\/?([0-9.]+)?.*safari/, "Safari", "WebKit"],
    [/crios\/?([0-9.]+)?/, "Chrome (iOS)", "WebKit"],
    [/fxios\/?([0-9.]+)?/, "Firefox (iOS)", "WebKit"],
  ];

  for (const [pattern, name, engine] of pairs) {
    const match = pattern.exec(ua);
    if (match) {
      const version = asString(match[1]);
      return {
        name,
        version,
        major: version ? version.split(".")[0] : "",
        engine,
      };
    }
  }

  return {
    name: "Unknown",
    version: "",
    major: "",
    engine: "",
  };
}

function parseOsFromUserAgent(userAgent: string): DeviceProfileOsInfo {
  const ua = userAgent.toLowerCase();

  if (/windows/.test(ua)) {
    return { name: "Windows", version: "" };
  }
  if (/mac os x|macintosh|darwin/.test(ua)) {
    const match = /os x ([0-9_]+)/i.exec(userAgent);
    return {
      name: "macOS",
      version: asString(match?.[1], "").split("_").join("."),
    };
  }
  if (/android/.test(ua)) {
    const match = /android\s([0-9.]+)/i.exec(userAgent);
    return { name: "Android", version: asString(match?.[1], "") };
  }
  if (/iphone|ipad|ipod/.test(ua)) {
    const match = /os ([0-9_]+)/i.exec(userAgent);
    return {
      name: "iOS",
      version: asString(match?.[1], "").split("_").join("."),
    };
  }
  if (/linux/.test(ua)) {
    return { name: "Linux", version: "" };
  }

  return { name: "Unknown", version: "" };
}

function currentDateIso(): string {
  return new Date().toISOString();
}

function detectFallbackProfile(): DeviceProfile {
  if (typeof window === "undefined") {
    return {
      source: "fallback",
      detectedAt: currentDateIso(),
      raw: {},
      userAgent: "",
      language: "en-US",
      timezone: "",
      platform: "",
      browser: { name: "Unknown", version: "", major: "", engine: "" },
      os: { name: "Unknown", version: "" },
      input: {
        hasTouch: false,
        hasFinePointer: false,
        hasCoarsePointer: false,
        hasHover: false,
        anyPointerFine: false,
        anyPointerCoarse: false,
        anyHover: false,
        touchPointCount: 0,
      },
      viewport: { width: 0, height: 0, minWidth: 0, minHeight: 0, devicePixelRatio: 1 },
      navigation: {
        preferredMode: "desktop",
        useStickyBottomBar: false,
        touchFriendly: false,
        rationale: "fallback due to missing window",
      },
      formFactor: "other",
      network: {
        online: false,
        effectiveType: "",
        downlink: 0,
        rtt: 0,
        saveData: false,
      },
      hardware: {
        deviceMemoryGB: null,
        hardwareConcurrency: null,
      },
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isTouch: false,
    };
  }

  const userAgent = navigator.userAgent || "";
  const language = asString(navigator.language, "en-US");
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const platform = asString((navigator as Navigator & { platform?: unknown }).platform);

  const hasTouch =
    matchMediaState("(pointer: coarse)") ||
    (typeof navigator !== "undefined" && "maxTouchPoints" in navigator && (navigator.maxTouchPoints > 0)) ||
    "ontouchstart" in window;
  const hasFinePointer = matchMediaState("(pointer: fine)");
  const hasCoarsePointer = matchMediaState("(pointer: coarse)");
  const hasHover = matchMediaState("(hover: hover)");
  const anyPointerFine = matchMediaState("(any-pointer: fine)");
  const anyPointerCoarse = matchMediaState("(any-pointer: coarse)");
  const anyHover = matchMediaState("(any-hover: hover)");
  const touchPointCount = Math.max(0, Number((navigator as Navigator & { maxTouchPoints?: unknown }).maxTouchPoints || 0));

  const width = window.innerWidth || document.documentElement.clientWidth || 0;
  const height = window.innerHeight || document.documentElement.clientHeight || 0;
  const minWidth = window.screen?.width || width || 0;
  const minHeight = window.screen?.height || height || 0;
  const dpr = Number(window.devicePixelRatio || 1);

  const isSmallScreen = Math.min(width, height) <= 768;
  const isVeryLarge = Math.max(width, height) >= 1024;
  const isMobile = hasTouch && isSmallScreen;
  const isTablet = hasTouch && !isSmallScreen && !isVeryLarge ? true : hasTouch && isVeryLarge ? false : false;
  const isDesktop = !hasTouch && hasHover;

  const connection = asRecord((navigator as Navigator & { connection?: unknown }).connection);
  const effectiveType = typeof connection?.effectiveType === "string" ? connection.effectiveType : "";
  const downlink = typeof connection?.downlink === "number" ? connection.downlink : 0;
  const rtt = typeof connection?.rtt === "number" ? connection.rtt : 0;
  const saveData = Boolean(connection?.saveData === true);

  const navPreferredMode =
    isDesktop && !hasTouch
      ? "desktop"
      : isMobile || isTablet
        ? "touch"
        : hasHover
          ? "desktop"
          : "touch";

  return {
    source: "fallback",
    detectedAt: currentDateIso(),
    raw: {},
    userAgent,
    language,
    timezone,
    platform,
    browser: parseBrowserFromUserAgent(userAgent),
    os: parseOsFromUserAgent(userAgent),
    input: {
      hasTouch,
      hasFinePointer,
      hasCoarsePointer,
      hasHover,
      anyPointerFine,
      anyPointerCoarse,
      anyHover,
      touchPointCount,
    },
    viewport: {
      width,
      height,
      minWidth,
      minHeight,
      devicePixelRatio: dpr,
    },
    navigation: {
      preferredMode: navPreferredMode,
      useStickyBottomBar: !isDesktop,
      touchFriendly: !isDesktop,
      rationale: isDesktop ? "fine pointer with hover detected" : "touch/coarse pointer or small viewport",
    },
    formFactor: isDesktop ? "desktop" : isTablet ? "tablet" : isMobile ? "mobile" : "other",
    network: {
      online: typeof navigator.onLine === "boolean" ? navigator.onLine : true,
      effectiveType,
      downlink,
      rtt,
      saveData,
    },
    hardware: {
      deviceMemoryGB:
        typeof (navigator as { deviceMemory?: unknown }).deviceMemory === "number"
          ? Number((navigator as { deviceMemory?: unknown }).deviceMemory)
          : null,
      hardwareConcurrency:
        typeof (navigator as { hardwareConcurrency?: unknown }).hardwareConcurrency === "number"
          ? Number((navigator as { hardwareConcurrency?: unknown }).hardwareConcurrency)
          : null,
    },
    isMobile,
    isTablet,
    isDesktop,
    isTouch: hasTouch,
  };
}

function normalizeProfile(value: unknown, source: DeviceProfileSource): DeviceProfile | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  const fallback = detectFallbackProfile();
  const browser = asRecord(record.browser) ?? asRecord((record as { browserInfo?: unknown }).browserInfo) ?? {};
  const os = asRecord(record.os) ?? {};
  const input = asRecord(record.input) ?? {};
  const viewport = asRecord(record.viewport) ?? {};
  const navigation = asRecord(record.navigation) ?? {};
  const network = asRecord(record.network) ?? {};
  const hardware = asRecord(record.hardware) ?? {};

  return {
    source,
    detectedAt: asString(record.detectedAt, currentDateIso()),
    raw: record,
    userAgent: asString(record.userAgent, fallback.userAgent),
    language: asString(record.language, fallback.language),
    timezone: asString(record.timezone, fallback.timezone),
    platform: asString(record.platform, fallback.platform),
    browser: {
      name: asString(browser.name, fallback.browser.name),
      version: asString(browser.version, fallback.browser.version),
      major: asString(browser.major, fallback.browser.major),
      engine: asString(browser.engine, fallback.browser.engine),
    },
    os: {
      name: asString(os.name, fallback.os.name),
      version: asString(os.version, fallback.os.version),
    },
    input: {
      hasTouch: Boolean(input.hasTouch ?? fallback.input.hasTouch),
      hasFinePointer: Boolean(input.hasFinePointer ?? fallback.input.hasFinePointer),
      hasCoarsePointer: Boolean(input.hasCoarsePointer ?? fallback.input.hasCoarsePointer),
      hasHover: Boolean(input.hasHover ?? fallback.input.hasHover),
      anyPointerFine: Boolean(input.anyPointerFine ?? fallback.input.anyPointerFine),
      anyPointerCoarse: Boolean(input.anyPointerCoarse ?? fallback.input.anyPointerCoarse),
      anyHover: Boolean(input.anyHover ?? fallback.input.anyHover),
      touchPointCount: asNumber(input.touchPointCount),
    },
    viewport: {
      width: asNumber(viewport.width),
      height: asNumber(viewport.height),
      minWidth: asNumber(viewport.minWidth),
      minHeight: asNumber(viewport.minHeight),
      devicePixelRatio: asNumber(viewport.devicePixelRatio) || 1,
    },
    navigation: {
      preferredMode: ((asString(navigation.preferredMode, fallback.navigation.preferredMode) as "touch" | "desktop")
      ) || fallback.navigation.preferredMode,
      useStickyBottomBar: Boolean(navigation.useStickyBottomBar ?? fallback.navigation.useStickyBottomBar),
      touchFriendly: Boolean(navigation.touchFriendly ?? fallback.navigation.touchFriendly),
      rationale: asString(navigation.rationale, fallback.navigation.rationale),
    },
    formFactor: (asString(record.formFactor, fallback.formFactor) as DeviceProfileFormFactor) || fallback.formFactor,
    network: {
      online: typeof network.online === "boolean" ? Boolean(network.online) : fallback.network.online,
      effectiveType: asString(network.effectiveType, fallback.network.effectiveType),
      downlink: asNumber(network.downlink),
      rtt: asNumber(network.rtt),
      saveData: Boolean(network.saveData ?? fallback.network.saveData),
    },
    hardware: {
      deviceMemoryGB: asNumber(hardware.deviceMemoryGB) || null,
      hardwareConcurrency: asNumber(hardware.hardwareConcurrency) || null,
    },
    isMobile: Boolean(record.isMobile ?? fallback.isMobile),
    isTablet: Boolean(record.isTablet ?? fallback.isTablet),
    isDesktop: Boolean(record.isDesktop ?? fallback.isDesktop),
    isTouch: Boolean(record.isTouch ?? fallback.isTouch),
    resourceProfile: asRecordOptional((record as { resourceProfile?: unknown }).resourceProfile),
    clientHints: asRecordOptional((record as { clientHints?: unknown }).clientHints),
  };
}

export function publishDeviceProfile(profile: DeviceProfile): void {
  if (typeof window === "undefined") {
    return;
  }

  const bridge = window as ShellBridge & WindowWithDeviceProfile;
  const runtime = bridge.__SUNCOAST_RUNTIME__;

  if (runtime) {
    runtime.deviceProfile = profile;
    runtime.getDeviceProfile = () => profile;
  }

  bridge[DEVICE_PROFILE_GLOBAL_KEY] = profile;
  bridge[DEVICE_PROFILE_GETTER_KEY] = () => profile;
}

export function readDeviceProfileFromShell(): DeviceProfile | null {
  if (typeof window === "undefined") {
    return null;
  }

  const bridge = window as ShellBridge & WindowWithDeviceProfile;
  const rawProfileCandidate = getRawShellDeviceProfile();

  if (rawProfileCandidate) {
    const normalized = normalizeProfile(rawProfileCandidate, "shell");
    if (normalized) {
      return normalized;
    }
  }

  const profileFromGlobal = normalizeProfile(bridge[DEVICE_PROFILE_GLOBAL_KEY], "shell");
  if (profileFromGlobal) {
    return profileFromGlobal;
  }

  if (typeof bridge[DEVICE_PROFILE_GETTER_KEY] === "function") {
    try {
      const candidate = bridge[DEVICE_PROFILE_GETTER_KEY]?.();
      const normalized = normalizeProfile(candidate, "shell");
      if (normalized) {
        return normalized;
      }
    } catch {
      // ignore shell errors
    }
  }

  const authDeviceProfile = asRecord(asRecord(bridge.__SUNCOAST_AUTH__ as unknown)?.deviceProfile);
  const authNormalized = normalizeProfile(authDeviceProfile, "shell");
  return authNormalized;
}

export function getRawShellDeviceProfile(): Record<string, unknown> | null {
  if (typeof window === "undefined") {
    return null;
  }

  const bridge = window as ShellBridge & WindowWithDeviceProfile;
  const runtime = asRecord(bridge.__SUNCOAST_RUNTIME__);
  if (!runtime) {
    return null;
  }

  if (typeof runtime.getDeviceProfile === "function") {
    try {
      const candidate = runtime.getDeviceProfile.call(runtime);
      const profileCandidate = asRecord(candidate);
      if (profileCandidate) {
        return profileCandidate;
      }
    } catch {
      // ignore shell errors
    }
  }

  if (typeof runtime.getDisplayProfile === "function") {
    try {
      const candidate = runtime.getDisplayProfile.call(runtime);
      const displayCandidate = asRecord(candidate);
      if (displayCandidate) {
        return displayCandidate;
      }
    } catch {
      // ignore shell errors
    }
  }

  const profileFromRuntime = asRecord(runtime.deviceProfile);
  if (profileFromRuntime) {
    return profileFromRuntime;
  }

  const displayFromRuntime = asRecord(runtime.displayProfile);
  if (displayFromRuntime) {
    return displayFromRuntime;
  }

  return null;
}

export function getDeviceProfile(): DeviceProfile {
  const fromShell = readDeviceProfileFromShell();
  const profile = fromShell ?? detectFallbackProfile();
  publishDeviceProfile(profile);
  return profile;
}

export function shouldUseDesktopNavigation(profile: DeviceProfile): boolean {
  return profile.navigation.preferredMode === "desktop";
}

export function isTouchBasedDevice(profile: DeviceProfile): boolean {
  return profile.navigation.preferredMode === "touch" || profile.isTouch;
}

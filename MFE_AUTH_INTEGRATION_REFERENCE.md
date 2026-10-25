# MFE Auth Integration Reference

This repo is a template baseline for MFEs that run inside a shell-owned auth/session model.

## Ownership Model

- Shell owns login, logout, token refresh, and session-expiry UX.
- MFE consumes token-free identity and authorization state through `runtime.services.auth`.
- MFE requests authenticated HTTP, GraphQL, and realtime work through named shell services so credentials remain host-owned.
- MFE may clear its own local state when sign-out is announced.

## Contract Auth Service

For contract-v1 modules, use `runtime.services.auth.getSnapshot()` for the current identity and `runtime.services.auth.subscribe()` for session changes. The snapshot contains status, subject, profile, roles, permissions, expiry, and session identity but never bearer, ID, refresh, exchanged, or service tokens.

Use `runtime.services.auth.authorize()` for client-side presentation decisions. Treat a positive result as an early UI decision only; every protected backend operation must enforce authorization again. If auth is declared as a required capability and is unavailable, authorization-sensitive work must fail closed.

## Standard Logout Event

Use `auth-logout` as the platform-standard browser event.

- Event name: `auth-logout`
- Event payload (`event.detail`):
  - `localOnly` (`boolean`): `true` when only local auth state was cleared.
  - `at` (`number`): epoch milliseconds when logout was emitted.

Backward compatibility:

- Current shell also emits legacy `suncoast-auth-logout`.
- Template MFEs should listen to both while older shells still exist.

## Listener Pattern for MFEs

```ts
const AUTH_LOGOUT_EVENTS = ["auth-logout", "suncoast-auth-logout"] as const;

const onAuthLogout = () => {
  // Clear module-local auth/session data only.
  // Example: exchanged token cache, pending subscriptions, drafts.
};

for (const eventName of AUTH_LOGOUT_EVENTS) {
  window.addEventListener(eventName, onAuthLogout);
}

// On unmount:
for (const eventName of AUTH_LOGOUT_EVENTS) {
  window.removeEventListener(eventName, onAuthLogout);
}
```

The legacy example module (`src/module.ts`) implements this browser-event pattern. The active internal-operations bundle uses the contract auth subscription and clears its in-memory exchanged-token cache whenever the authenticated session identity changes or the module unmounts. A legacy-only MFE should clear, as applicable:

- token-exchange cache
- active stream subscription
- pending submit state
- input draft text

## Legacy Token Sources

The following order applies only while migrating a legacy transport that cannot yet use a named contract service:

Resolve runtime tokens/URLs in this order:

1. Module props (`props.graphql.*`)
2. Host runtime (`window.__SUNCOAST_RUNTIME__.graphql`, DOM data attrs)
3. Host auth API (`window.__SUNCOAST_AUTH__`)
4. Storage fallback (preview/dev only)

Do not hardcode auth endpoints or static bearer tokens in source.

## Token Exchange Guidance

- Preferred: exchange via backend endpoint (`graphql.tokenExchange.exchangeUrl`).
- Use audience/scope from config (`requestedAudience`, `requestedAudiences`, `requestedScope`).
- Keep exchanged tokens in memory cache with expiry checks; avoid persisting them to browser storage.

## Security Checklist for New MFEs

- Listen for `auth-logout` and clear module-local auth state.
- Do not persist exchanged access tokens.
- Do not bypass shell auth runtime unless explicitly required.
- Treat all auth settings as runtime config, not build-time constants.

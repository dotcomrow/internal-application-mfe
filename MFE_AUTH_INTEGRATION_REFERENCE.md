# MFE Auth Integration Reference

The internal operations MFE is contract-only and runs inside a shell-owned authentication and session model.

## Ownership Model

- The shell owns login, logout, token refresh, token exchange, credential caching, and session-expiry UX.
- The MFE consumes token-free identity through `runtime.services.auth`.
- Authenticated HTTP and GraphQL work uses named contract targets, so credentials remain shell-owned.
- Protected backend operations enforce authorization independently of client presentation state.

## Required Auth Contract

Use `runtime.services.auth.getSnapshot()` for the current identity and `runtime.services.auth.subscribe()` for session changes. The snapshot contains status, subject, profile, roles, permissions, expiry, and session identity, but never bearer, ID, refresh, exchanged, or service tokens.

Use `runtime.services.auth.authorize()` for client-side presentation decisions. A positive result is only an early UI decision; it never replaces backend authorization.

The `auth` capability is required. Missing capability grants, snapshot failures, and subscription failures are fatal integration errors. The MFE does not inspect shell globals, DOM auth attributes, URL tokens, `sessionStorage`, or `localStorage`.

## Session Changes

The auth subscription is the only session lifecycle signal consumed by this MFE. When the snapshot identity changes, the MFE:

- invalidates shell-owned administrative cache namespaces;
- rehydrates scoped contract storage for the new user and tenant;
- refreshes derived notification attribution;
- clears module-local transient state tied to the prior session.

## Security Checklist

- Declare `auth`, `http`, and `graphql` as required capabilities.
- Never expose or persist access, refresh, ID, exchanged, or service tokens.
- Use named HTTP and GraphQL targets for all credentialed work.
- Fail closed when a required service is unavailable or returns an error.
- Treat authorization failures as final; never retry through a direct browser transport.

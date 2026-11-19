---
name: microsoft-oauth
description: Use when implementing or debugging Microsoft (Entra ID) sign-in through login.microsoftonline.com, choosing the common, organizations or consumers tenant, deciding which claim identifies a Microsoft user, or seeing an issuer mismatch with openid-client/oauth4webapi.
---

# Microsoft (Entra ID) sign-in

Last verified: 2026-11-18 against openid-client 6.8.4 source.

## Tenant choice follows the account types you need

| Need | Endpoint |
|---|---|
| Personal Microsoft accounts only | `https://login.microsoftonline.com/consumers/v2.0` |
| Work or school only | `.../organizations/v2.0` (or a specific tenant id) |
| Both | `.../common/v2.0` |

Decide this from the product requirement first. Do not pick `consumers` just to avoid issuer
handling: it silently excludes work and school accounts.

## `common` and `organizations` work with openid-client v6 as-is

Their discovery documents advertise a templated issuer,
`https://login.microsoftonline.com/{tenantid}/v2.0`. Generic OIDC validators reject that, which is
why older advice says "don't use common". openid-client v6 special-cases it: when the discovery
URL's origin is `login.microsoftonline.com`, `discovery()` skips the issuer comparison
(`handleEntraId`) and validates each ID token against `{tenantid}` replaced by that token's `tid`.
So `client.discovery(new URL('https://login.microsoftonline.com/common/v2.0'), id, secret)` works.

This is internal behaviour. Before relying on it, grep the installed version:
`grep -n handleEntraId node_modules/openid-client/build/index.js`. Other libraries and hand-rolled
validators need their own `{tenantid}` substitution.

## Identity comes from the ID token

- `sub` is **pairwise**: unique per user per application registration. It is stable for one app
  but differs between two app registrations (for example separate staging and production apps).
  Keep one app registration per product if accounts must match across environments, or key on
  `tid` + `oid` (`oid` is the same across apps within a tenant) and say so deliberately.
- Personal accounts all carry `tid` `9188040d-6c67-4c5b-b112-36a304b66dad`.
- With `common` or `organizations`, *any* tenant can sign in. If only certain organisations should,
  check `tid` against an allow-list after validation.
- `name` gives a display name; no userinfo call is needed. Profile photos need a separate Graph
  call (`/me/photo/$value`, binary); leave avatar empty on purpose if it is not required.

## Button

Pair Microsoft's four-square logo with "Sign in with Microsoft"; use Microsoft's published button
assets (learn.microsoft.com/entra/identity-platform/howto-add-branding-in-apps). Call accounts
"work or school account" and "personal account", never Azure/Entra names.

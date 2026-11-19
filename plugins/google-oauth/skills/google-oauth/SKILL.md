---
name: google-oauth
description: Use when implementing Google sign-in (OpenID Connect) with openid-client v6/oauth4webapi, hitting OAUTH_INVALID_RESPONSE about a missing 'iss' parameter or redirect_uri_mismatch, handling ?error= on the callback, or configuring Google sign-in for a new deployed environment.
---

# Google sign-in (OpenID Connect)

Last verified: 2026-11-18 against openid-client 6.8.x and Google's discovery document.

## Callback URL for `authorizationCodeGrant`

Google advertises `authorization_response_iss_parameter_supported`, so oauth4webapi requires the
`iss` query parameter (RFC 9207). A callback URL rebuilt from the redirect URI with only `code`
added throws `OAUTH_INVALID_RESPONSE` ("response parameter 'iss' (issuer) missing"); see
panva/openid-client#712. Taking the whole URL from the incoming request is also wrong: origin and
path may then differ from the redirect URI sent on the authorization leg. Take origin and path from
configuration and the query from the request:

```ts
const callbackUrl = new URL(config.redirectUri);
callbackUrl.search = new URL(requestUrl, config.redirectUri).search;
```

## Redirect URI: one configured source

- Derive the redirect URI once from a configured public base URL and use it on both legs.
- Refuse to boot in a deployed environment if the base URL is missing, still a localhost default,
  not an absolute http(s) origin, or ends with a slash. Audit every other `?? 'http://localhost'`
  default the same day you find one.

## `?error=` on the callback

Handle it before the state check: `access_denied` means the user cancelled; other values mean
failure. **Do not clear or modify the sign-in flow cookie on this branch.** Otherwise anyone can
send a victim's browser to `callback?error=access_denied` (allowed under SameSite=Lax) and cancel
their in-progress sign-in.

## Error boundary and timeouts

- Wrap only the exchange and userinfo calls, return a discriminated outcome, log the cause, show a
  generic message. Session issuance stays outside the catch.
- Set `configuration.timeout` (seconds) after `discovery()`. The 30-second default covers only
  discovery itself; later token and userinfo requests otherwise have no timeout and hang until a
  gateway gives up.

## Each new environment in Google Cloud

- A separate OAuth client per environment, with that environment's exact redirect URI registered
  (HTTPS required except on localhost).
- **Publishing status.** While the consent screen is in "Testing", only listed test users (max 100)
  can sign in. Publish to "In production" before real users arrive. Scopes `openid email profile`
  are non-sensitive, so publishing needs no verification review.
- Do one real interactive sign-in after deploying; automated tests use a fake provider.

## Button

Follow developers.google.com/identity/branding-guidelines: official copy ("Sign in with Google"),
theme colours and the unaltered four-colour G. Link to the page rather than copying values.

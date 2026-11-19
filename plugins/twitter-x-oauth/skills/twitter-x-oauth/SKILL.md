---
name: twitter-x-oauth
description: Use when implementing or debugging Twitter/X OAuth 2.0 sign-in (authorization code + PKCE), especially a token exchange failing with unauthorized_client "Missing valid authorization header" or invalid_client, a sign-in that hangs or surfaces as a 502/504, or wiring X login with openid-client/oauth4webapi.
---

# Twitter/X OAuth 2.0 sign-in

Last verified: 2026-11-18 against openid-client 6.8.x / oauth4webapi 3.8.x and docs.x.com.

## 1. `unauthorized_client: Missing valid authorization header` with correct credentials

Check in this order:

1. **Client type.** Base64-decode the client id (it is not secret):
   `node -e "console.log(Buffer.from('<client id>','base64').toString())"`.
   Suffix `:ci` = confidential ("Web App", uses a secret). `:na` = public/native (PKCE only,
   Basic auth rejected). A server-side flow needs `:ci`.
2. **oauth4webapi's `ClientSecretBasic` encoding.** It percent-encodes `-_.!~*'()` in id and
   secret before base64 (RFC 6749 Appendix B). X never decodes them, and X secrets usually
   contain `-` or `_`, so X sees a wrong secret. Send a raw header instead:

```ts
export function rawClientSecretBasic(clientId: string, clientSecret: string): client.ClientAuth {
  return (_as, _client, _body, headers) => {
    headers.set('authorization', `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`);
  };
}
new client.Configuration(server, clientId, clientSecret, rawClientSecretBasic(clientId, clientSecret));
```

Unit-test it with a secret containing `-_.~*'()` and assert plain `base64("id:secret")`; never
assert against oauth4webapi's helper.

## 2. No discovery, no id_token

X is OAuth 2.0, not OIDC. Hand-build the metadata and pass `idTokenExpected: false`:

```ts
const server = {
  issuer: 'https://api.x.com',
  authorization_endpoint: 'https://x.com/i/oauth2/authorize',
  token_endpoint: 'https://api.x.com/2/oauth2/token',
};
```

The `twitter.com` / `api.twitter.com` equivalents also work and the token endpoint does not
redirect, so do not chase "redirect dropped the Authorization header" theories.
Profile: `GET https://api.x.com/2/users/me` with the access token as Bearer; scopes
`users.read tweet.read`.

## 3. Sign-in hangs, then the gateway returns 504

openid-client applies its 30-second default only to `discovery()`. A `Configuration` starts with
`timeout` unset, and every later request (token exchange, userinfo) then has **no timeout at all**
(`signal(timeout)` returns undefined). When X's token endpoint stalls, the request hangs until the
platform gateway gives up. Set `configuration.timeout = <seconds>` after building it, and bound
the separate profile `fetch` with `AbortSignal.timeout(ms)` (Node fetch has no default). This
applies to every provider, not only X.

## 4. Diagnosing "our code vs. their app config"

Bypass the library with a hand-built request and compare error *categories*:

- Register a second, throwaway redirect URI (for example `http://127.0.0.1:9999/callback`) whose
  listener only records the query string. Your real callback would consume the single-use code,
  which also expires within about 30 seconds.
- Build the authorize URL yourself with your own PKCE verifier/challenge, authorize, then POST the
  code to the token endpoint with a raw Basic header.
- Read the result:
  - `invalid_request ... authorization code was invalid`: header accepted; credentials are fine.
  - `invalid_client ... client id was invalid`: header parsed; wrong id.
  - `unauthorized_client ... Missing valid authorization header`: header rejected. If the raw
    request is accepted but the library's is not, it is the encoding bug above; if both fail,
    it is app configuration (client type).

## 5. Product facts to raise, not decide

- Since February 2026 new X developer accounts get pay-per-use API access instead of a free tier
  (third-party reports; confirm on docs.x.com/developer console). The `users/me` read at every
  sign-in may cost money. Record it as an open question for the project owner.
- X publishes no "Sign in with X" button spec. Use the current black/white X mark from a real asset
  file (ask the owner for it; the brand toolkit site may refuse automated fetches), never the bird
  or Twitter blue.

---
name: facebook-oauth
description: Use when implementing or debugging Facebook Login with openid-client/oauth4webapi, Graph API /me profile calls, Graph API version pinning, or a deploy failing because an all-digit Facebook App ID was parsed as a number in a YAML spec.
---

# Facebook Login

Last verified: 2026-11-18 against openid-client 6.8.x and Meta's Graph API changelog.

## Build the Configuration by hand

Facebook's discovery document (`https://www.facebook.com/.well-known/openid-configuration/`) has
`issuer` and `authorization_endpoint` but **no `token_endpoint`**, so `discovery()` gives an
unusable configuration. Build it:

```ts
const GRAPH = 'v26.0'; // pin a current version and track its expiry
new client.Configuration(
  {
    issuer: 'https://www.facebook.com',
    authorization_endpoint: `https://www.facebook.com/${GRAPH}/dialog/oauth`,
    token_endpoint: `https://graph.facebook.com/${GRAPH}/oauth/access_token`,
  },
  clientId,
  clientSecret, // client_secret_post, openid-client's default here
);
```

- Graph API versions expire about two years after release (v21.0 expires around January 2027).
  Check developers.facebook.com/docs/graph-api/changelog/versions and keep the pinned version in
  one constant.

## No ID token

The classic token endpoint never returns an `id_token`. Pass `idTokenExpected: false` and do not
request the `openid` scope: a hand-built configuration has no `jwks_uri` to verify one. Keep a
comment on the flag. Tests with a mocked token response will not catch its removal, but every real
sign-in would break.

## Profile call

`GET https://graph.facebook.com/<version>/me?fields=id,name,picture` with the access token in an
`Authorization: Bearer` header rather than the `access_token` query parameter, so the token cannot
end up in URL logs. Bound the fetch with `AbortSignal.timeout(ms)`.

## Quote client ids in YAML specs

The App ID is all digits. `envsubst` into an unquoted YAML value turns it into a number, and typed
specs reject it (DigitalOcean App Platform: `cannot unmarshal number into Go struct field ... of
type string`). Quote every client-id placeholder: `value: "${FACEBOOK_CLIENT_ID}"`.

## Button

Use Meta's circular "f" mark in Facebook Blue (`#1877F2`) with "Continue with Facebook"; never the
bare glyph or a recoloured mark (meta.com/brand/resources/facebook/logo).

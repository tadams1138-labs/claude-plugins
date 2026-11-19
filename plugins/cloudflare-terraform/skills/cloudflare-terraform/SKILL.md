---
name: cloudflare-terraform
description: Use when writing or migrating Terraform for the Cloudflare provider v5 (cloudflare_ruleset, cloudflare_zone_setting, cloudflare_dns_record), deciding which Cloudflare resources are zone-wide versus per environment, or hitting Free-plan limits at apply time. For Workers and Wrangler use the official Cloudflare plugin skills.
---

# Cloudflare with Terraform (provider v5)

Last verified: 2026-11-18 against provider 5.28 and developers.cloudflare.com.

## Zone-wide resources go in one shared root

Each ruleset phase (`http_request_firewall_custom`, `http_ratelimit`,
`http_request_cache_settings`, ...) allows **one custom ruleset per zone**. Staging and production
on subdomains of one zone share it. A per-environment module that creates a `cloudflare_ruleset`
works for the first environment and fails on the second:
`A similar configuration with rules already exists and overwriting will have unintended consequences.`

| Resource | Scope | Put it in |
|---|---|---|
| `cloudflare_ruleset` (any phase) | zone | shared root, applied once |
| `cloudflare_zone_setting` (one per setting) | zone | shared root |
| `cloudflare_dns_record` | hostname | per environment |
| `cloudflare_pages_domain`, `cloudflare_workers_route` | hostname | per environment |

Rule expressions that match only on path were never environment-specific.

**Moving a ruleset from per-environment state to shared state:** if shared applies first, creating
the shared copy collides with the stale per-environment one. Use `terraform state mv`, or two
separate applies (remove from the environment root first, then add to shared). Never do both in one
pipeline run.

## Free plan limits that only fail at apply

- `http_ratelimit`: one rule per zone, `period = 10` only, and `mitigation_timeout = 10` only (a
  separate error). Scale `requests_per_period` to keep the intended rate.
- `regex_replace` in rewrites needs Business or WAF Advanced; use `substring(...)` for a fixed
  prefix.
- Origin Rules Host header override needs a paid plan. A Worker that `fetch`es the other hostname
  avoids it.
- A Worker's `fetch` `cf` options override Cache Rules only with `compatibility_date >= 2025-04-02`.
- `respect_origin` cache TTL modes reject a numeric `default`.

## v4 to v5

v5 is current; do not write v4 resources. Renames that matter most: `cloudflare_record` became
`cloudflare_dns_record` (`value` became `content`); `cloudflare_zone_settings_override` became one
`cloudflare_zone_setting` per setting. Migrate with `moved` blocks and `import` blocks, or
Cloudflare's `tf-migrate` tool; check the provider's upgrade guide for other resources instead of
guessing attribute names.

## DNS details

Proxied records need `ttl = 1`. When a CNAME target comes from another provider's output, check
its format: some "host" outputs are full `https://` URLs and need `trimprefix`.

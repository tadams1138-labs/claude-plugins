---
name: digitalocean-app-platform
description: Use when deploying to DigitalOcean App Platform with Terraform (digitalocean_app, digitalocean_database_*, DOCR, Spaces) and a CI pipeline using doctl, especially for Terraform rolling back the app spec, a first apply failing health checks, managed database TLS errors, or a deploy that does not pick up a new image.
---

# DigitalOcean App Platform with Terraform

Last verified: 2026-11-18 against DigitalOcean docs and provider ~2.x as used in production.

## Who owns the spec

- Terraform creates `digitalocean_app` with `lifecycle { ignore_changes = [spec] }`; the deploy
  pipeline owns the running spec (`doctl apps update --spec`). Without it, every `terraform apply`
  rolls the app back to Terraform's stale spec.
- The first apply needs an image before the real app has built one. Use a trivial bootstrap image
  (for example busybox httpd serving one file on the app's port) pushed to your registry under a
  fixed tag by a one-off workflow. The real image needs runtime secrets, exits non-zero and fails
  `terraform apply` (`DeployContainerExitNonZero` / `DeployContainerHealthChecksFailed`).
- Docker Hub images are supported; set `registry_type = "DOCKER_HUB"` **and** `registry` to the
  owning organisation. A missing or wrong `registry` gives "Image does not exist or is private".

## Managed database TLS

Managed databases use a cluster-specific CA. `sslmode=require` alone fails with
`self-signed certificate in certificate chain`. Bind `${db.CA_CERT}` to an env var and start each
process through a wrapper:

```sh
sh -c 'echo "$DATABASE_CA_CERT" > /tmp/ca.pem && NODE_EXTRA_CA_CERTS=/tmp/ca.pem node dist/server.js'
```

Apply the same wiring to **every** component that opens a connection, including each `PRE_DEPLOY`
migration job; they fail separately from the service.

## Provider quirks

- `digitalocean_database_user` on Postgres: add
  `lifecycle { ignore_changes = [mysql_auth_plugin, settings] }`. Otherwise a later plan tries to
  update them and the API returns `400 ... missing the following required fields: user_settings`.
  (Observed with provider 2.x; re-check on upgrade.)
- The container registry is one per account. Put it (and other account-scoped resources) in a
  shared Terraform root, not a per-environment module.
- A Spaces bucket needs separate Spaces keys (`spaces_access_id` / `spaces_secret_key`); the API
  token does not cover it. Granular API tokens need every scope used, including `tag` and `cdn`;
  missing ones produce 403s on operations that look unrelated.
- An app's default ingress output is a full `https://` URL. Use `trimprefix(..., "https://")`
  before putting it in a CNAME. Right after creation it can be empty; a short `time_sleep` and a
  data-source re-read fixes that.

## Deploying

- Deploy by image **digest** (or an immutable SHA tag). `doctl apps update` with an unchanged spec
  does not redeploy a re-pushed tag; use a new digest or `doctl apps create-deployment`.
- Pass `--wait` so a failed `PRE_DEPLOY` job fails the pipeline.
- The official `digitalocean/app_action/deploy@v2` substitutes `${...}` in the spec and supports
  `IMAGE_DIGEST_<component>`; consider it over hand-rolled `envsubst`. If you do use `envsubst`,
  pass an explicit variable list, or `$DATABASE_CA_CERT`-style runtime references get blanked.

## Spaces as a Terraform backend

S3 backend with `skip_credentials_validation`, `skip_metadata_api_check`, `skip_region_validation`,
`skip_requesting_account_id`, `skip_s3_checksum` all true, and a placeholder `region`. Before
trusting `use_lockfile`, test that concurrent plans actually block; Spaces' support for the
conditional writes it relies on is unverified.

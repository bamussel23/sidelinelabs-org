# SideLineLabs App Launchpad 1.0

This is an independent Workers Static Assets project. Run commands from launchpad/. Only public/ is the asset root. Leave the apex site, its build, DNS and redirects alone. Never put private data anywhere in this public repository, including in branches, docs, workflow logs or fixtures.

## Evidence and scope

GitHub Pages metadata supplied the project roots for ATMAN Research, Latent Dream Hub (Holo Shapes), FT Calc, AOP Dream Gallery, 0xAA Dream Vault and SideLineLabs Dreams. ATMAN Archive is the archive/ subdirectory in the research project. The company site uses its canonical apex from _redirects. The source of each icon is brand_logos/logo_green_dark_bg.png resized proportionally and padded to a square. Fonts are local Fontsource Latin variable builds with adjacent licenses.

## Release checklist

1. Require a directory decision for every application release. Review data classification and rights before adding anything. For public apps edit public/registry.json. Use a stable unique id, name, description, category, access set to public and a status from public/schema.mjs. Optional repo is a public bamussel23 slug. Optional docs and url require canonical HTTPS. Omit guesses. Record source sha and updated (ISO date), provider, version and pwa when known. Check that public repositories remain public.
2. Independently verify each new deployment destination. Add its exact URL to approved.json only after reviewing DNS ownership, public routing and path. Never approve local, private, credentialed, user-controlled or redirect destinations. Require owner review for changes to the allowlist, tracker and workflows. Registry imports preview locally. Export, review the diff, and submit via PR. Owner exports are sensitive.
3. Run `node track.mjs && node checks.mjs` with Node 22+. After approval run `node track.mjs --refresh && node checks.mjs` to regenerate status, including when deleting or moving entries. Commit the reviewed public files. PR validation does no monitoring. Every six hours on main the workflow attempts to commit status only. It requires Actions write access and a branch policy permitting that commit. If blocked, use reviewed refresh PRs and retain branch protections.
4. Check timestamps. A HEAD 2xx is Live. A network failure, 404 or 5xx means Unreachable from this runner. Other responses including redirects are Unverified. No result proves downtime. GitHub HEAD tracks source changes and hashed HTTP ETags indicate possible deployment changes. Neither identifies a deployed commit. Updated sorts by source commit date. Bump the cache version in public/sw.js for shell changes. Publish a new Worker build to serve new snapshots. For continuous updates connect Workers Builds to main with root launchpad and deploy command `node track.mjs && node checks.mjs && npx wrangler@4 deploy` after reviewing build permissions and verifying bot pushes trigger builds.

## Activate only after approval

1. In the intended Cloudflare account verify the sidelinelabs.org zone is active and apps has no conflicting DNS, route or Access policy. Stop on a conflict. Confirm the Worker name is unused or belongs to this project. Authenticate Wrangler with `npx wrangler@4 login` and confirm `npx wrangler@4 whoami`.
2. For owner mode create a dedicated KV namespace with `npx wrangler@4 kv namespace create OWNER_DIRECTORY`. Add the returned binding to wrangler.jsonc as a top-level property `"kv_namespaces":[{"binding":"OWNER_DIRECTORY","id":"RETURNED_ID"}]`. Preserve this binding in future deployments. Keep the private source in owner-controlled version storage outside this repo. Review entries and run `node validate-owner.mjs /secure/owner.json` then `npx wrangler@4 kv key put registry --binding OWNER_DIRECTORY --path /secure/owner.json --remote`. Back up the preceding value before updates. Allow KV propagation time.
3. Run the release checks, then `npx wrangler@4 deploy --dry-run` and `npx wrangler@4 deploy`. No custom domain is defined in the supplied config. Keep workers.dev and preview URLs disabled. Use `npx wrangler@4 secret put OWNER_KEY` and paste a unique password-manager-generated 64-character random hex value at the prompt. Never put it in source, commands or local browser storage. Without the key and KV the owner API denies access. Rate limit POST /api/owner in Cloudflare WAF. Restrict the API with existing Access controls where applicable. The key grants full read/export access. Rotate it on disclosure. Lock after use. No private app authentication is conferred by the directory.
4. After explicit DNS approval add `"routes":[{"pattern":"apps.sidelinelabs.org","custom_domain":true}]` to wrangler.jsonc and redeploy. Cloudflare creates DNS and provisions TLS. Do not replace an existing record. Wait for certificate activation. Confirm HTTPS at the target, apex and existing routes, check /api/owner denies unauthenticated POST, verify owner unlock and lock, public offline reload, and real-device installation via Safari Share or Chrome Install. Check cache contents and response headers before release.

## Validation and rollback

Run the browser suite with Python Playwright and Chromium at /usr/bin/chromium. Use a disposable local copy of the config with the KV binding above and a dummy 32-hex ID. Seed only synthetic data with
```sh
npx wrangler@4 kv key put registry '[{"id":"sample","access":"owner","name":"Restricted","category":"Test","description":"Test","status":"Local"}]' --binding OWNER_DIRECTORY --local
npx wrangler@4 dev --local --port 8788 --var OWNER_KEY:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
# second terminal
python browser_test.py
```
The launch test intercepts outbound navigation. Separate HTTPS monitoring checks actual destinations.

Disable scheduled refresh if publishing bad data. Use Workers & Pages → sll-launchpad → Deployments → previous known-good version → Rollback. Restore the prior registry and KV snapshot separately, bump the cache version and redeploy a reviewed revert. A rollback cannot recall downloaded copies. Rotate compromised secrets and treat any private publication as an incident. For initial launch failure remove only the new custom domain with owner approval and revert its config. Leave apex records untouched.

# Changelog

## v3.8.1 - 2027-01-01
1. **Shorter rules** - repeated conditions in Parts 1, 3 and 5 are now grouped, which leaves more room for `allowlist.txt` and `challengelist.txt` entries under the 4096-character limit. What gets blocked is unchanged ([#15](https://github.com/sefinek/Cloudflare-WAF-Expressions/issues/15)).
2. **`deleteWAFRules.js` now deletes only the IP list managed by this script** instead of every IP list on the account. It also processes all zones, not just the first 20.
3. Failed email and Discord alerts are now actually retried, up to 5 attempts with a growing delay. Previously they were lost after the first failure.
4. The old `CF_IP_LIST_NAME` variable works again. Since the rename, the IP list was not synced when only the old name was set, although the rules still referenced it.
5. `NODE_ENV=development` makes the script use the local files from `rules/` instead of downloading them.


## v3.8.0 - 2026-12-23
1. **An outage of SniffCat or AbuseIPDB no longer unblocks their IPs** - the last successfully downloaded copy (`data/ip-sources`) is used instead. If there is no copy yet, the list in Cloudflare is left unchanged.
2. **Bots verified by Cloudflare are no longer blocked by the IP list** - SniffCat and AbuseIPDB sometimes report IPs of legitimate crawlers, so Part 4 now uses `ip.src in $sefinek_cf_waf and not cf.client.bot`.
3. The IP list is now replaced in one operation instead of delete + add, so a rejected request no longer leaves it incomplete.
4. Invalid lines in `rules/my-lists/ip-blocklist.txt` are skipped with a warning, and a failed IP list sync no longer stops the rules from being updated.
5. Fixed rule updates when IP list sync is disabled (empty `CF_IP_BLOCKLIST_NAME` or `CF_ACCOUNT_ID`) - Part 4 no longer references a list that does not exist.
6. Custom dashboard rules with "Part N" inside their name (e.g. "Block Part 2 API") are no longer treated as managed and removed.
7. A Part left empty by `PHP_SUPPORT` or `WORDPRESS_SUPPORT` is now dropped instead of becoming `(true)`, which would match all traffic.


## v3.7.1 - 2026-11-22
1. Removed the deprecated `axios-retry` dependency. Failed requests are no longer retried automatically.
2. Refactored [data/services/axios.js](data/services/axios.js): the Cloudflare, SniffCat and AbuseIPDB clients are now created by one shared factory instead of three copies of the same code and counters. The exported API is unchanged.
3. The `User-Agent` of API requests now takes the project URL from `homepage` in `package.json`.
4. Simplified the HTTP client setup used for downloading rules.
5. Changelog headings now use the `## vX.Y.Z - YYYY-MM-DD` format.


## v3.7.0 - 2026-10-31
1. **Per-zone PHP and WordPress support** - new `PHP_SUPPORT_ZONES` and `WORDPRESS_SUPPORT_ZONES` variables (comma-separated zone names). A zone gets the support if the global flag is `true` or the zone is on the list, so you no longer need separate instances for domains with and without PHP/WordPress.
2. `WORDPRESS_SUPPORT=true` now also removes the Managed Challenge rule for `/wp-admin`, which previously blocked the admin panel and its AJAX/REST requests.


## v3.6.0 - 2026-10-17
1. The rules are now downloaded from `https://api.sefinek.net/api/v2/cloudflare-waf/rules` (`RULES_API_URL`), with raw GitHub (`RULES_SOURCE_URL`) as a fallback. The API publishes only validated snapshots and serves the newest rules in the format your version supports, so a broken commit never reaches your zones and older versions keep receiving updates. Both files come from one snapshot and are verified with SHA-256.


## v3.5.0 - 2026-10-17
1. **`rules/my-lists/challengelist.txt` (BETA)** - expressions that get a Managed Challenge, synced alongside the managed Part 1-5 rules. Works like `blocklist.txt`: on plans with no spare rule slot (e.g. Free) it is merged into the Managed Challenge Part, otherwise it gets its own rule. Supports `[zone.com]` / `[!zone.com]` prefixes and respects `allowlist.txt`.


## v3.4.0 - 2026-10-17
1. **Rules are downloaded automatically** - `rules/expressions.md` and `rules/ip-blocklist.txt` are fetched before every sync (`RULES_SOURCE_URL`, GitHub by default), so new rules no longer require updating the script. Each file is validated first; a broken file or one that requires a newer version of the script is rejected and the last valid copy is kept.
2. Added a rules format version (`<!-- rules-format: N -->` in `rules/expressions.md`). Older installs reject a newer format instead of breaking.
3. **Removed automatic script updates** (`git pull` + restart). You are now notified when a new version is available; update with `npm run update`. `GIT_PULL_CRON` is no longer used and logs a warning if still set.
4. `NODE_ENV` is no longer required.
5. Removed the `simple-git` dependency.


## v3.3.2 - 2026-09-21
1. Added [data/tools/probeWAF.js](data/tools/probeWAF.js).
2. Updated the WAF expressions (21.09.2026). [#10](https://github.com/sefinek/Cloudflare-WAF-Expressions/issues/10)
3. Added recursive URL decoding to path and query checks, consolidated redundant conditions, and expanded WAF probes for encoded requests.


## v3.3.1 - 2026-09-19
1. Added `MAILER_FROM` - a sender address separate from `MAILER_AUTH_USER`. [#9](https://github.com/sefinek/Cloudflare-WAF-Expressions/issues/9)
2. Fixed a Part 1-5 rule exceeding the 4096-character limit no longer failing the whole zone - the rule is skipped with a warning, the rest of the zone still updates.
3. Fixed duplicate email/Discord alerts on a partial send failure.
4. Fixed a shutdown race condition (SIGTERM/SIGINT) that could drop an alert being sent at that moment.


## v3.3.0 - 2026-09-06
1. **`rules/my-lists/blocklist.txt` (BETA)** - list of expressions to always block, synced alongside the managed Part 1-5 rules. On plans with no spare rule slot (e.g. Free), the content is automatically merged into the Part rule with the most spare room instead of creating a separate rule. Supports `[zone.com]` / `[!zone.com]` prefixes, just like `allowlist.txt`.
2. **Email and Discord notifications** for warnings/errors from the logs, and optionally for successful updates. Entries from a single "batch" (e.g. several zones failing during one sync) are collected and sent as one combined message 30 seconds after the last one, instead of a separate email/webhook per log entry. Configured via `MAILER_*` and `DISCORD_WEBHOOK_URL` in `.env`.
3. The WAF rule limit per zone is now auto-detected based on the plan (`free`/`lite`: 5, `pro`: 20, `business`: 100, `enterprise`: 1000) and shown in the zone summary log.
4. `data/scripts/parseAllowlist.js` replaced with the generic `data/scripts/parseZoneScopedList.js`, now used by both the allowlist and the blocklist.
5. Exceeding the 4096-character limit per expression (Part 1-5 or blocklist) no longer aborts the sync with an error - the affected zone is skipped with a warning logged instead.
6. File paths in the log (e.g. when creating `rules/my-lists/*`) are now clickable links in terminals that support OSC 8.
7. Requires Node.js >= 20.19.0 (added to `engines` in `package.json`).
8. `deleteWAFRules.js` now also detects and removes the blocklist rule, not just Part 1-5.


## v3.2.2 - 2026-08-10
- Fixed the IP list sync reporting false success - the script now waits for Cloudflare's asynchronous operation to actually complete.
- The list item cap (shared account-wide) is now detected automatically based on your plan, instead of being hardcoded.
- When the cap is exceeded, the sync trims the lowest-confidence AbuseIPDB IPs and logs a warning, instead of silently failing on Cloudflare's end.
- The list is now recreated automatically if it was deleted manually from the Cloudflare dashboard.
- Changed default values for `ABUSEIPDB_LIMIT` (8000) and `SNIFFCAT_LIMIT` (2000).


## v3.2.1 - 2026-08-10
- Leaving `CF_IP_BLOCKLIST_NAME` empty in `.env` now disables IP list synchronization with Cloudflare entirely.
- Added a note in `.env.example` that `rules/my-lists/allowlist.txt` and `rules/my-lists/ip-blocklist.txt` are created automatically on the script's first run.
- Other minor fixes.


## v3.2.0 - 2026-07-27

### Added
- **AbuseIPDB IP integration** - the script now also fetches malicious IPs from [AbuseIPDB](https://www.abuseipdb.com) and merges them with the static blocklist and [SniffCat](https://sniffcat.com) on every sync. Requires `ABUSEIPDB_API_KEY`. Configurable via `ABUSEIPDB_CONFIDENCE_MIN` (default: `75`) and `ABUSEIPDB_LIMIT` (default: `3000`).

### Changed
- Requests to Cloudflare, SniffCat, and AbuseIPDB now go through separate axios instances with independent request counters; `axios-retry` is now also applied to SniffCat and AbuseIPDB requests.
- Reorganized `.env.example` into labeled sections (Application, Cloudflare, WAF rule behavior, SniffCat, AbuseIPDB, Scheduling) for easier navigation.
- Removed most IP addresses from [rules/ip-blocklist.txt](rules/ip-blocklist.txt) that most likely were no longer involved in abusive activity.
- Improved logging.
- Updated [rules/cache.md](rules/cache.md).


## v3.1.1 - 2026-07-13
- Significantly improved the regular expressions, resolving numerous false-positive issues.


## v3.1.0 - 2026-06-29
- Added `rules/my-lists/allowlist.txt`. Defines WAF expressions excluded from all managed rules (Part 1-5). Supports per-zone targeting via `[zone.com]` and `[!zone.com]` prefixes.
- On first run, if `rules/my-lists/` files are missing, an info box is printed and the files are created automatically.


## v3.0.0 - 2026-06-22

> [!WARNING]
> Your Cloudflare API token now requires the **Zone WAF → Edit** permission - the old **Firewall Services** permission may no longer be sufficient. Migrating to an [Account API token](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens) (`cfat_` prefix) is recommended. See the README for the full list of permissions.

### Changed
- **WAF rule management has been moved from the deprecated Firewall Rules API to the Rulesets API (WAF custom rules).** Cloudflare put the old API into maintenance mode (error 10020, `firewallrules.api.maintenance_mode`), causing rule updates to fail on affected accounts. Your existing rules (`Part N`) are detected and reused automatically - no manual steps needed. [#5](https://github.com/sefinek/Cloudflare-WAF-Expressions/issues/5)
- Fewer API requests per run: one read and at most one write per zone.


## v2.3.1 - 2026-06-12

### Added
- Added automatic creation of the `rules/my-lists/ip-blocklist.txt` file if it doesn't exist.

### Fixed
- Fixed known issues in the rules.


## v2.3.0 - 2026-06-01

### Added
- Blocking for backup and archive extensions: `.bak`, `.old`, `.orig`, `.swp`, `.gz`, `.tgz`, `.tar`, `.bz2`, `.xz`, `.7z`. Archives excluded on `cdn.` hosts.
- One-time post-sync notice to verify the site loads correctly.
- Jest test suite (`test/`). Run with `npm test`.

### Fixed
- Part 2 extension rules were matching `.ext` anywhere in the path, causing false-positive 403s on content-hashed assets (e.g. `/_next/static/chunks/11.shudcv6pi8.css`). Extensions are now anchored to the end of the path.


## v2.2.0 - 2026-05-26

### Added
- `rules/my-lists/ip-blocklist.txt` - custom IP blocklist, merged automatically with the built-in list and SniffCat on every sync. The folder is excluded from git.
- `EXCLUDED_ZONES` - comma-separated list of domains to skip during WAF rule updates. Excluded zones are shown in the log when retrieving zones.

### Changed
- `CF_IP_LIST_NAME` renamed to `CF_IP_BLOCKLIST_NAME`. The old name still works as a fallback - updating the variable is recommended.


## v2.1.1 - 2026-05-23

### Fixed
- Zone fetching (`/zones`) did not handle pagination - with more than 20 domains, some zones were skipped and WAF rules were not applied to them.

### Changed
- Zone summary log now includes more details: active zone count, number of accounts, and plans. Warnings for paused, partial, and dev mode zones are shown only when they occur.


## v2.1.0 - 2026-05-22

### Added
- New `WORDPRESS_SUPPORT` environment variable - when set to `true`, Managed Challenge rules for `/wp-content` and `/wp-includes` paths are removed, allowing WordPress themes, plugins, CSS, images and JS to load correctly. The `/wp-admin` rule remains active.


## v2.0.2 - 2026-05-14

### Fixed
- Removed redundant `verifyFilterUpdate` call after each filter PUT - the extra GET request was doubling API usage per updated rule and likely contributing to Cloudflare rate limiting (HTTP 429, code 10040).

### Changed
- Default `RULES_UPDATE_CRON` changed from `0 11,14,16,18,20 * * *` to `0 9,15,18,22 * * *` - 4 runs per day with better spacing to reduce API pressure.
- Default `GIT_PULL_CRON` changed from `0 13 * * *` to `30 8 * * *` - runs 30 minutes before the first WAF update, ensuring code is up to date before the 9:00 sync.


## v2.0.1 - 2026-05-01

### Fixed
- `CF_IP_LIST_NAME` was not applied to WAF expressions - the list name in `expressions.md` was hardcoded and the env variable was ignored. The correct name is now injected automatically at parse time.
- `axios.js`: missing optional chaining on `err.response.data` in the `onRetry` callback, could cause a `TypeError` crash on network errors (`ECONNABORTED`, `ENOTFOUND`).

### Changed
- Renamed default IP list from `sefinek_waf` to `sefinek_cf_waf` for consistency.
- Rewrote `.env.example` - descriptions are now more accurate and detailed.
- `CF_IP_LIST_NAME` now has a default value (`sefinek_cf_waf`) instead of being empty.
- Removed `CF_API_TOKEN` length validation - Cloudflare API tokens do not have a fixed length (e.g. may be 53 characters despite previously being 40).


## v2.0.0 - 2026-04-26

### Breaking Changes
- Renamed `markdown/` folder to `rules/` - update any scripts or references pointing to the old path.
- `CF_ACCOUNT_ID` is now required in `.env` - without it the IP list will not be created or updated.
- API token permissions changed - `Zone WAF: Edit` is no longer needed. Required permissions are now: `Account / Account Filter Lists: Edit`, `Zone / Zone: Read`, `Zone / Firewall Services: Edit`.

### Added
- **SniffCat IP blocklist integration** - the script now fetches malicious IPs dynamically from the [SniffCat](https://sniffcat.com) database and merges them with the static `rules/ip-blocklist.txt` on every sync. Requires `SNIFFCAT_API_TOKEN`. Configurable via `SNIFFCAT_CONFIDENCE_MIN` (default: `78`) and `SNIFFCAT_LIMIT` (default: `4000`).
- **Cloudflare Lists integration** - IP blocklist (`rules/ip-blocklist.txt`) is now synced automatically to a Cloudflare Custom IP List and referenced in WAF rules as `ip.src in $<list_name>`. Configurable via `CF_IP_LIST_NAME`.
- **Rule ID cache** (`data/rule-ids.json`) - WAF rule and filter IDs are cached locally to avoid fragile name-based matching on every run.
- **Cleanup tool** (`data/scripts/deleteWAFRules.js`) - removes all custom WAF rules, filters, and the managed IP list from Cloudflare, then clears the local cache. Shows a full preview and requires confirmation before proceeding.
- New environment variables `CF_ACCOUNT_ID`, `CF_IP_LIST_NAME`, `SNIFFCAT_API_TOKEN`, `SNIFFCAT_CONFIDENCE_MIN`, `SNIFFCAT_LIMIT` (see `.env.example`).

### Changed
- **WAF rules restructured** - new names, emojis, and order optimized for Cloudflare's 4096-character limit per rule:
  - 🔥 Part 1 - Suspicious paths & headers (Block)
  - 🧨 Part 2 - Malicious extensions & injections (Block)
  - 🤖 Part 3 - Unwanted bots (Block)
  - 🦕 Part 4 - Ancient browsers & IP blocklist (Block)
  - 🗑️ Part 5 - Deprecated browsers & CMS (Managed Challenge)
- IP blocklist moved from inline WAF expression (Part 5) to a dedicated Cloudflare List - removes the per-rule character limit constraint for IPs.
- `verifyAndReorderParts` now reuses already-fetched rules when no new rules were created, reducing redundant API calls.

### Fixed
- `RULES_UPDATE_CRON` and `GIT_PULL_CRON` env variables were swapped - `RULES_UPDATE_CRON` now correctly controls WAF rule updates, `GIT_PULL_CRON` controls git pull + restart.
- Wrong rule priority on creation (was offset by 1).
- Null crash in `verifyAndReorderParts` when a rule had no description.

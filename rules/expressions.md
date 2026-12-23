<!-- rules-format: 1 -->
# ☁️ Firewall Rules for Cloudflare WAF
1. If **you use PHP**: for requests ending with `.php`, the **MANAGED CHALLENGE** event will be triggered.
    - **Using the script:** set `PHP_SUPPORT=true` in the `.env` file
    - **Not using the script:** remove the entire `wildcard "*.php*"` line from Part 5
2. There's no need to manually copy these expressions into Cloudflare or update them. The [script](https://github.com/sefinek/Cloudflare-WAF-Expressions?tab=readme-ov-file#automatic-highly-recommended) automatically and continuously manages these rules.
3. If you encounter any false positives, report them in the [Issues](https://github.com/sefinek/Cloudflare-WAF-Expressions/issues) section or on my [Discord server](https://discord.gg/RVH8UXgmzs).
4. If you host an API, use the `api.` subdomain (e.g., `api.example.com`).
5. If you use a CDN, use the `cdn.` subdomain (e.g., `cdn.example.com`).
6. Got any suggestions or ideas? Feel free to share them. Thanks!


## 🔥 Part 1 - Suspicious paths & headers<div id="part1"></div>
> **Action:** Block
```
(http.referer eq "binance.com") or
(http.referer eq "bing.com") or
(http.referer eq "google.com") or
(http.referer eq "http://n666888.com") or
(http.referer eq "https://bing.com") or
(http.referer eq "https://bing.com/") or
(http.referer eq "https://google.com") or
(http.referer eq "https://google.com/") or
(url_decode(http.request.uri.path, "r") contains "\\") or
(url_decode(http.request.uri.path, "r") eq "/backup") or
(url_decode(http.request.uri.path, "r") eq "/git") or
(url_decode(http.request.uri.path, "r") eq "/old") or
(url_decode(http.request.uri.path, "r") wildcard "*/.*" and not starts_with(url_decode(http.request.uri.path, "r"), "/.well-known/")) or
(url_decode(http.request.uri.path, "r") wildcard "*//*") or
(url_decode(http.request.uri.path, "r") wildcard "*/actuator*") or
(url_decode(http.request.uri.path, "r") wildcard "*/aws-ses.json") or
(url_decode(http.request.uri.path, "r") wildcard "*/aws/*.json") or
(url_decode(http.request.uri.path, "r") wildcard "*/aws_s3_config.json") or
(url_decode(http.request.uri.path, "r") wildcard "*/client_secret*.json") or
(url_decode(http.request.uri.path, "r") wildcard "*/dbadmin*") or
(url_decode(http.request.uri.path, "r") wildcard "*/etc/passwd*") or
(url_decode(http.request.uri.path, "r") wildcard "*/etc/shadow*") or
(url_decode(http.request.uri.path, "r") wildcard "*/login.action*") or
(url_decode(http.request.uri.path, "r") wildcard "*/phpmyadmin*") or
(url_decode(http.request.uri.path, "r") wildcard "*/s3.*") or
(url_decode(http.request.uri.path, "r") wildcard "*/sito*") or
(url_decode(http.request.uri.path, "r") wildcard "*/terraform.tfstate*") or
(url_decode(http.request.uri.path, "r") wildcard "*/user.action*") or
(url_decode(http.request.uri.path, "r") wildcard "*/webdav*") or
(url_decode(http.request.uri.path, "r") wildcard "*/~adm*") or
(url_decode(http.request.uri.path, "r") wildcard "*/~sysadm*") or
(url_decode(http.request.uri.path, "r") wildcard "*/~webmaster*") or
(url_decode(http.request.uri.path, "r") wildcard "*_all_dbs*") or
(url_decode(http.request.uri.path, "r") wildcard "*_debugbar*") or
(url_decode(http.request.uri.path, "r") wildcard "*appsettings*") or
(url_decode(http.request.uri.path, "r") wildcard "*authorized_keys*") or
(url_decode(http.request.uri.path, "r") wildcard "*backup.*") or
(url_decode(http.request.uri.path, "r") wildcard "*docker-compose*") or
(url_decode(http.request.uri.path, "r") wildcard "*dockerfile*") or
(url_decode(http.request.uri.path, "r") wildcard "*dump.*") or
(url_decode(http.request.uri.path, "r") wildcard "*file_put_contents*") or
(url_decode(http.request.uri.path, "r") wildcard "*id_ed25519*") or
(url_decode(http.request.uri.path, "r") wildcard "*id_rsa*") or
(url_decode(http.request.uri.path, "r") wildcard "*keys.json*") or
(url_decode(http.request.uri.path, "r") wildcard "*pboot:if*") or
(url_decode(http.request.uri.path, "r") wildcard "*server.key*") or
(url_decode(http.request.uri.path, "r") wildcard "*sftp*") or
(url_decode(http.request.uri.path, "r") wildcard "*wlwmanifest*") or
(url_decode(http.request.uri.path, "r") wildcard "*www-sql*") or
(url_decode(http.request.uri.path, "r") wildcard "*~ftp*") or
(url_decode(http.request.uri.path, "r") wildcard "*~tmp*") or
(url_decode(http.request.uri.query, "r") wildcard "*.env*") or
(url_decode(http.request.uri.query, "r") wildcard "*/.git*") or
(url_decode(http.request.uri.query, "r") wildcard "*etc/passwd*")
```

## 🧨 Part 2 - Malicious extensions & injections<div id="part2"></div>
> **Action:** Block
```
(
  http.user_agent contains "aiohttp" or
  http.user_agent contains "aioquic" or
  http.user_agent contains "curl" or
  http.user_agent contains "okhttp" or
  http.user_agent contains "python-httpx" or
  http.user_agent contains "python-requests" or
  http.user_agent contains "wget"
) and not (
  starts_with(http.host, "api.") or
  starts_with(http.host, "api-") or
  starts_with(http.host, "cdn.") or
  http.host eq "blocklist.sefinek.net"
) or
(
  (url_decode(http.request.uri.path, "r") wildcard "*.7z") or
  (url_decode(http.request.uri.path, "r") wildcard "*.bz2") or
  (url_decode(http.request.uri.path, "r") wildcard "*.gz") or
  (url_decode(http.request.uri.path, "r") wildcard "*.log" and http.host ne "blocklist.sefinek.net") or
  (url_decode(http.request.uri.path, "r") wildcard "*.sh") or
  (url_decode(http.request.uri.path, "r") wildcard "*.tar") or
  (url_decode(http.request.uri.path, "r") wildcard "*.tgz") or
  (url_decode(http.request.uri.path, "r") wildcard "*.xz") or
  (url_decode(http.request.uri.path, "r") wildcard "*.yaml") or
  (url_decode(http.request.uri.path, "r") wildcard "*.yml")
) and not http.host contains "cdn." or
(url_decode(http.request.uri.path, "r") wildcard "*.bak") or
(url_decode(http.request.uri.path, "r") wildcard "*.key") or
(url_decode(http.request.uri.path, "r") wildcard "*.old") or
(url_decode(http.request.uri.path, "r") wildcard "*.orig") or
(url_decode(http.request.uri.path, "r") wildcard "*.pem") or
(url_decode(http.request.uri.path, "r") wildcard "*.py") or
(url_decode(http.request.uri.path, "r") wildcard "*.sql") or
(url_decode(http.request.uri.path, "r") wildcard "*.swp") or
(url_decode(http.request.uri.path, "r") wildcard "*/.env*") or
(url_decode(http.request.uri.path, "r") wildcard "*auth.json*") or
(url_decode(http.request.uri.path, "r") wildcard "*conf.*") or
(url_decode(http.request.uri.path, "r") wildcard "*crlfinjection*") or
(url_decode(http.request.uri.path, "r") wildcard "*curl *") or
(url_decode(http.request.uri.path, "r") wildcard "*env.js*") or
(url_decode(http.request.uri.path, "r") wildcard "*fancyupload*") or
(url_decode(http.request.uri.path, "r") wildcard "*id_dsa*") or
(url_decode(http.request.uri.path, "r") wildcard "*id_ecdsa*") or
(url_decode(http.request.uri.path, "r") wildcard "*key.json*") or
(url_decode(http.request.uri.path, "r") wildcard "*php.ini*") or
(url_decode(http.request.uri.path, "r") wildcard "*phpinfo*") or
(url_decode(http.request.uri.path, "r") wildcard "*phpsysinfo*") or
(url_decode(http.request.uri.path, "r") wildcard "*settings.local*") or
(url_decode(http.request.uri.path, "r") wildcard "*settings.prod*") or
(url_decode(http.request.uri.path, "r") wildcard "*wget *") or
(lower(raw.http.request.uri.query) contains "%00") or
(lower(raw.http.request.uri.query) contains "%0a") or
(lower(raw.http.request.uri.query) contains "%0d") or
(lower(raw.http.request.uri.query) contains "%2e%2e") or
(url_decode(http.request.uri.query, "r") contains "../") or
(url_decode(http.request.uri.query, "r") contains "..\\") or
(url_decode(http.request.uri.query, "r") wildcard "*auto_prepend_file*") or
(url_decode(http.request.uri.query, "r") wildcard "*crlfinjection*") or
(url_decode(http.request.uri.query, "r") wildcard "*curl *") or
(url_decode(http.request.uri.query, "r") wildcard "*ed25519*") or
(url_decode(http.request.uri.query, "r") wildcard "*file://*") or
(url_decode(http.request.uri.query, "r") wildcard "*formfinder*") or
(url_decode(http.request.uri.query, "r") wildcard "*php://*") or
(url_decode(http.request.uri.query, "r") wildcard "*secrets.json*") or
(url_decode(http.request.uri.query, "r") wildcard "*set-cookie:*") or
(url_decode(http.request.uri.query, "r") wildcard "*wget *") or
(http.user_agent wildcard "*\"*") or
(http.user_agent wildcard "*alittle client*")
```

## 🤖 Part 3 - Unwanted bots<div id="part3"></div>
> **Action:** Block
```
(cf.verified_bot_category in {"Archiver"}) or
(http.user_agent contains "   ") or
(http.user_agent eq "" and not http.host contains "api." and not starts_with(http.host, "api-") and not http.host contains "cdn." and http.host ne "blocklist.sefinek.net") or
(http.user_agent eq "Mozilla/5.0") or
(http.user_agent eq "Mozilla/5.0 (Windows NT 10.0; Win64; x64)") or
(http.user_agent wildcard "*2ip*") or
(http.user_agent wildcard "*awariobot*") or
(http.user_agent wildcard "*barkrowler*") or
(http.user_agent wildcard "*blexbot*") or
(http.user_agent wildcard "*bomborabot*") or
(http.user_agent wildcard "*br-crawler*") or
(http.user_agent wildcard "*brightbot*") or
(http.user_agent wildcard "*buck/*") or
(http.user_agent wildcard "*buckyohare/*") or
(http.user_agent wildcard "*bvbot*") or
(http.user_agent wildcard "*bytespider*") or
(http.user_agent wildcard "*ccbot*") or
(http.user_agent wildcard "*checkhost*") or
(http.user_agent wildcard "*cincraw*") or
(http.user_agent wildcard "*clickagy*") or
(http.user_agent wildcard "*cocolyzebot*") or
(http.user_agent wildcard "*criteobot*") or
(http.user_agent wildcard "*df bot 1.0*") or
(http.user_agent wildcard "*domainstatsbot*") or
(http.user_agent wildcard "*domcopbot*") or
(http.user_agent wildcard "*dotbot*") or
(http.user_agent wildcard "*elevenlabscrawler*") or
(http.user_agent wildcard "*embeddedbrowser*" and not http.host contains "api." and not starts_with(http.host, "api-") and not http.host contains "cdn." and http.host ne "blocklist.sefinek.net") or
(http.user_agent wildcard "*globalping*") or
(http.user_agent wildcard "*go-http-client*" and not http.host contains "api." and not starts_with(http.host, "api-") and not http.host contains "cdn." and http.host ne "blocklist.sefinek.net") or
(http.user_agent wildcard "*gulperbot*") or
(http.user_agent wildcard "*headless*" and not http.host contains "api." and not starts_with(http.host, "api-") and not http.host contains "cdn." and http.host ne "blocklist.sefinek.net") or
(http.user_agent wildcard "*httrack*") or
(http.user_agent wildcard "*intelx.io*") or
(http.user_agent wildcard "*internet-structure*") or
(http.user_agent wildcard "*internetmeasurement*") or
(http.user_agent wildcard "*ioncrawl*") or
(http.user_agent wildcard "*keys-so-bot*") or
(http.user_agent wildcard "*magpie-crawler*") or
(http.user_agent wildcard "*masscan*") or
(http.user_agent wildcard "*megaindex*") or
(http.user_agent wildcard "*mirendilbot*") or
(http.user_agent wildcard "*mj12bot*") or
(http.user_agent wildcard "*moe-downloader*") or
(http.user_agent wildcard "*mozilla/4*") or
(http.user_agent wildcard "*nimbostratus*") or
(http.user_agent wildcard "*omgili*") or
(http.user_agent wildcard "*onalyticabot*") or
(http.user_agent wildcard "*padicat*") or
(http.user_agent wildcard "*palo alto networks company*") or
(http.user_agent wildcard "*panscient.com*") or
(http.user_agent wildcard "*peer39_crawler*") or
(http.user_agent wildcard "*private_keys*") or
(http.user_agent wildcard "*proximic*") or
(http.user_agent wildcard "*riddler*") or
(http.user_agent wildcard "*rogerbot*") or
(http.user_agent wildcard "*sbl-bot*") or
(http.user_agent wildcard "*scrapy*") or
(http.user_agent wildcard "*semantic-visions*") or
(http.user_agent wildcard "*semanticbot*") or
(http.user_agent wildcard "*serankingbacklinksbot*") or
(http.user_agent wildcard "*serpstatbot*") or
(http.user_agent wildcard "*shapbot*") or
(http.user_agent wildcard "*sleepbot*") or
(http.user_agent wildcard "*sqlmap*") or
(http.user_agent wildcard "*thinkbot*") or
(http.user_agent wildcard "*tlm-audit-scanner*") or
(http.user_agent wildcard "*trendictionbot*") or
(http.user_agent wildcard "*ttd-content*") or
(http.user_agent wildcard "*voluumdsp*") or
(http.user_agent wildcard "*wc-test-dev-bot*") or
(http.user_agent wildcard "*webtechbot*") or
(http.user_agent wildcard "*what10bot*") or
(http.user_agent wildcard "*whatcms*") or
(http.user_agent wildcard "*windows 11*") or
(http.user_agent wildcard "*zgrab*")
```

## 🦕 Part 4 - Ancient browsers & IP blocklist<div id="part4"></div>
> **Action:** Block
```
(http.user_agent wildcard "*chrome/17.*") or
(http.user_agent wildcard "*chrome/30*") or
(http.user_agent wildcard "*chrome/31*") or
(http.user_agent wildcard "*chrome/32*") or
(http.user_agent wildcard "*chrome/33*") or
(http.user_agent wildcard "*chrome/34*") or
(http.user_agent wildcard "*chrome/35*") or
(http.user_agent wildcard "*chrome/36*") or
(http.user_agent wildcard "*chrome/37*") or
(http.user_agent wildcard "*chrome/38*") or
(http.user_agent wildcard "*chrome/39*") or
(http.user_agent wildcard "*chrome/41*") or
(http.user_agent wildcard "*chrome/42*") or
(http.user_agent wildcard "*chrome/44*") or
(http.user_agent wildcard "*chrome/48*") or
(http.user_agent wildcard "*chrome/49*") or
(http.user_agent wildcard "*chrome/52*") or
(http.user_agent wildcard "*chrome/53*") or
(http.user_agent wildcard "*chrome/58*") or
(http.user_agent wildcard "*chrome/59*") or
(http.user_agent wildcard "*chrome/60*") or
(http.user_agent wildcard "*chrome/61*") or
(http.user_agent wildcard "*chrome/62*") or
(http.user_agent wildcard "*chrome/64*") or
(http.user_agent wildcard "*chrome/65*") or
(http.user_agent wildcard "*chrome/67*") or
(http.user_agent wildcard "*chrome/68*") or
(http.user_agent wildcard "*chrome/69*") or
(http.user_agent wildcard "*chrome/71*") or
(http.user_agent wildcard "*firefox/10.*") or
(http.user_agent wildcard "*firefox/45*") or
(http.user_agent wildcard "*firefox/52*") or
(http.user_agent wildcard "*firefox/57*") or
(http.user_agent wildcard "*html5plus*") or
(http.user_agent wildcard "*msie*") or
(http.user_agent wildcard "*netfront*") or
(http.user_agent wildcard "*symbianos*") or
(http.user_agent wildcard "*trident/*") or
(ip.src.continent eq "T1" and http.host ne "blocklist.sefinek.net") or
(ip.src.asnum in {10630 46851}) or
(ip.src in $sefinek_cf_waf and not cf.client.bot)
```

## 🗑️ Part 5 - Deprecated browsers & CMS<div id="part5"></div>
> **Action:** Managed Challenge
```
(cf.waf.credential_check.password_leaked) or
(starts_with(http.referer, "http://") and not http.referer contains "localhost" and not http.referer contains "127.0.0.1" and not cf.client.bot) or
(url_decode(http.request.uri.path, "r") wildcard "*.php*" and not cf.client.bot) or
(url_decode(http.request.uri.path, "r") wildcard "*/wp-admin*") or
(url_decode(http.request.uri.path, "r") wildcard "*/wp-content*" and not cf.client.bot) or
(url_decode(http.request.uri.path, "r") wildcard "*/wp-includes*" and not cf.client.bot or http.request.uri.path wildcard "*/wp-json*" and not cf.client.bot or http.request.uri.path wildcard "*/wp-login*" and not cf.client.bot or http.request.uri.path wildcard "*/wp-config*" and not cf.client.bot or http.request.uri.path wildcard "*/xmlrpc*" and not cf.client.bot or http.request.uri.query wildcard "*rest_route=*" and not cf.client.bot) or
(http.user_agent contains "Windows NT 5" and not cf.client.bot) or
(http.user_agent wildcard "*android 8*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/101*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/103*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/104*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/112*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/113*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/114*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/118*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/119*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/120*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/73*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/74*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/77*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/78*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/79*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/80*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/81*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/83*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/84*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/85*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/86*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/87*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/88*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/89*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/91*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/92*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/93*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/94*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/95*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/96*" and not cf.client.bot) or
(http.user_agent wildcard "*chrome/97*" and not cf.client.bot) or
(http.user_agent wildcard "*crios/121*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/114*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/118*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/62*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/76*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/77*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/79*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/83*" and not cf.client.bot) or
(http.user_agent wildcard "*firefox/84*" and not cf.client.bot)
```

<div align="right">
    <h4>📥 » Last update: 23.12.2026 (DD.MM.YYYY)</h4>
</div>

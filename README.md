# Sea of Sorrow Countdown

An unofficial fan-made countdown to *Hollow Knight: Silksong — Sea of Sorrow* (December 11, 2026).
It is not affiliated with Team Cherry. All artwork is original CSS and SVG, and no official assets are used.

## Layout

```
site/                 static files served as-is
  index.html          page markup (no inline JS/CSS)
  css/style.css
  js/main.js          countdown + share logic
  sea-of-sorrow.ics   calendar file (Apple Calendar / Outlook desktop / anything else)
  404.html, favicon.svg, robots.txt
nginx/
  default.conf        server config (GET/HEAD only, dotfiles blocked, tight limits)
  security-headers.conf  CSP + security headers, included per location
Dockerfile            nginx-unprivileged, pinned tag, root-owned read-only files
docker-compose.yml    Portainer stack: web + cloudflared, no host ports
```

## Release time

Team Cherry has confirmed the **date** but not the unlock time. The page uses **15:00 UTC (7:00 AM PT)**, which matches Silksong's own launch time.
If the official time is announced, update it in **all four** places:

1. `data-target` and `datetime` in `site/index.html`
2. The Google / Outlook link `dates` / `startdt` / `enddt` params in `site/index.html`
3. `DTSTART` / `DTEND` in `site/sea-of-sorrow.ics`. Keep CRLF line endings; the file is generated with `\r\n`.
4. The footer note in `site/index.html`

## Local test

```bash
docker build -t sos-test .
docker run --rm --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true -p 127.0.0.1:8088:8080 sos-test
```

Then open http://127.0.0.1:8088. The iOS Simulator reaches it at the same address.

Two header choices make plain-HTTP local testing work without weakening production:
- The CSP has no `upgrade-insecure-requests`. Safari would otherwise rewrite the CSS/JS URLs to `https://127.0.0.1`, and the page would render blank. All assets are same-origin relative URLs, so the directive adds nothing in production.
- HSTS is sent only when `X-Forwarded-Proto: https`, which cloudflared sets. A browser therefore never pins HSTS for `localhost`.

## Deploy (Portainer)

1. Build the image on the Pi from the repo folder. The tag must match `image:` in `docker-compose.yml`:
   ```bash
   docker build -t sea-of-sorrow-countdown:1.0.0 .
   ```
   For a new release, bump the tag in both places. A new tag makes the stack pick up the new image, and you can go back to the previous one if needed.
2. In Portainer, create a stack (the web editor is fine) with the contents of `docker-compose.yml`. It has no `build:` step and `pull_policy: never`, so it only uses your local image and never pulls a same-named one from Docker Hub.
3. Add the stack env var `TUNNEL_TOKEN`. Never commit it. To get it, go to the Cloudflare dashboard → **Networking → Tunnels**, then create or open the tunnel. Copy only the `eyJ...` value after `--token` in the Docker install command.
4. In the tunnel's public hostname settings, map `countdown.<your-domain>` to `http://web:8080`. Keep the catch-all rule as `http_status:404`.

## Cloudflare settings (important for the CSP)

The CSP only allows scripts from the page's own origin and enforces Trusted Types. Turn **off** any Cloudflare feature that injects scripts into the page. Otherwise the browser blocks them, or worse, they push you to loosen the policy:

- Speed → **Rocket Loader**: off
- Scrape Shield → **Email Address Obfuscation**: off
- Web Analytics **automatic injection** (RUM beacon): off
- Zaraz / Apps: none

Also enable these: Always Use HTTPS, minimum TLS 1.2, WAF managed rules, Bot Fight Mode, a rate-limit rule, and a "Cache Everything" rule for the hostname.
Cache TTLs are short (HTML 5 min, assets 1 h). **When you change CSS or JS, bump the `?v=` number** on the `<link>`/`<script>` tags in `index.html` (and `404.html`), so browsers and Cloudflare fetch the new files immediately. Purge the Cloudflare cache if you change the release time.

## Add to calendar behaviour

Browsers have no API that writes to a calendar, so the button hands off per platform:

| Platform | What happens |
|---|---|
| iPhone / iPad (any browser) | `.ics` is served `inline` → native **Add Event** sheet, saves to the default calendar |
| Android | Google Calendar's prefilled event page opens; the Calendar app takes over if it claims the link |
| Desktop | Menu: Google, Apple (.ics), Outlook.com, Microsoft 365, other (.ics) |

On phones an "Other calendar apps" link under the buttons opens the full menu. Without JavaScript, the button always opens the menu.

## Updating

Base images are pinned (`nginx-unprivileged:1.30.6-alpine3.24`, `cloudflared:2026.11.2`). Bump them periodically and rebuild. A pinned tag only protects you if you actually update it.

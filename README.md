# LR MOVIE MINE PRO 2.0

A responsive, static movie guide built with HTML, CSS, and Vanilla JavaScript. It needs no account, backend, or paid API for its movie-guide features and can be served from a static web host.

## Preview locally

Run a static file server in this directory, for example:

```sh
python3 -m http.server 3000
```

Then open `http://localhost:3000`.

## Posters and official trailers

The exact 15 movie records and editable poster paths live in [`scripts/movies.js`](scripts/movies.js). Poster files are in [`assets/posters/`](assets/posters/); filenames and source notes are listed in [`assets/posters/README.md`](assets/posters/README.md). The first three catalog records are Ramayana (2026), Dhurandhar: The Revenge (2026), and Dhurandhar (2025), in that order. Dhurandhar: The Revenge opens its official Netflix title page from Watch; its verified Jio Studios Hindi trailer remains separately listed in movie details.

The separate [`scripts/trailers.js`](scripts/trailers.js) file contains the official YouTube video options keyed by the movie's catalog ID. Each entry has `language`, `title`, `url`, `channel`, and `source`. Add only a direct YouTube watch link published by the exact film's official studio/distributor channel. The Watch button opens the English option when available, otherwise the first listed official-language link. The movie-details popup lists all available verified language options. Every link opens in a new tab.

The Home hero uses the existing `assets/posters/the-batman-2022.jpg` poster as a subtle, masked background behind “Find the story that stays with you”; it does not add another movie to the 15-title catalog. The single `#watchAdPlacement` block beside the featured Watch card is an empty responsive publisher slot for the site owner to edit. No standard AdSense code is included; the slot does not trigger, refresh, or gate the official trailer.

The Fantastic Four: First Steps poster in the Home hero is decorative only and is not a catalog entry. It is based on the [official Disney UK press gallery](https://press.disney.co.uk/gallery/the-fantastic-four-first-steps-logos-and-images), which says “All images ©Disney. Editorial use only.” Confirm that the intended use is permitted, especially before placing paid advertising on pages using this image.

## Optional 1-day Pro setting

The Settings section's **View 1-day Pro task** button opens ten numbered task steps. An eligible Google Ad Manager rewarded-web ad request requires a separate user tap; progress advances only after Google's actual `rewardedSlotGranted` event. Ten reward events activate a 24-hour local Pro flag. There is no artificial 20-second countdown, and regular AdSense impressions do not count. Google Publisher Tag loads only after the user has saved an eligible unit path and taps the optional rewarded-ad button.

While Pro is active, the movie posters and details include star controls for a personal **My List** watchlist, and a gold-accented Pro badge appears in the header. The Settings task panel displays saved movies and lets the user remove them. The list is stored locally in this browser.

This static website stores the ad-unit path, progress, Pro flag, and watchlist in the current browser. It has no server-side validation, account sync, or tamper-resistant entitlement. Use the Pro state only as a local demonstration until a secure entitlement system is provided. A valid, approved Google Ad Manager rewarded-web unit and any required privacy/consent setup must be supplied by the site owner; a normal AdSense unit is not a substitute.

Google's documentation: [Ad Manager rewarded ads for web](https://support.google.com/admanager/answer/9116812?hl=en), [Google Publisher Tag rewarded-ad sample](https://developers.google.com/publisher-tag/samples/display-rewarded-ad), and [AdSense invalid-traffic and rewarded-inventory policy](https://support.google.com/adsense/answer/48182?hl=en).

## Install on mobile

The **Settings** section contains the site's only **Install app** option; the hamburger navigation does not duplicate it. Installation is direct and never requires a Pro task, reward, ad view, or unlock. This adds LR MOVIE MINE PRO 2.0 as a Progressive Web App (PWA), not as an APK or app-store download. Chromium-based browsers can open their native install prompt from the Settings button when the device considers the site installable. On iPhone, open the site in Safari, tap **Share → Add to Home Screen**, turn on **Open as Web App**, then tap **Add**. The root-scoped service worker caches the app shell and same-origin assets for repeat and offline visits. The linked manifest is `/manifest.json`, served as `application/json` by the static host; MDN notes that browsers generally support `.json` manifests with this MIME type.

Official references: [Chrome installable-manifest requirements](https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest), [MDN manifest deployment and MIME types](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest), [MDN install-prompt guidance](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt), and [Apple's iPhone web-app installation steps](https://support.apple.com/en-au/guide/iphone/iphea86e5236/ios).

## Search visibility

The homepage uses the exact `LR MOVIE MINE PRO 2.0` brand, a canonical URL, descriptive title and snippet text, share metadata, and JSON-LD for its 15-film collection. Its sitemap lists the single canonical homepage; same-page section anchors are not separate pages. The keywords meta tag is present because it was requested, but Google says it has no effect on Google Search indexing or ranking. Google may also select a different title or snippet from the page content. A sitemap and crawl permission help discovery, but neither guarantees indexing or a particular search position. If you control the domain in Search Console, verify it there and submit `/sitemap.xml` for monitoring.

Official references: [Title links](https://developers.google.com/search/docs/appearance/title-link), [snippets and meta descriptions](https://developers.google.com/search/docs/appearance/snippet), [supported meta tags](https://developers.google.com/search/docs/crawling-indexing/special-tags), [robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [JSON-LD structured data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data), and [structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## Host for free

Upload the project files to a static host. Keep `index.html`, `styles.css`, `scripts/`, and `assets/` together at the site root. The movie-guide features require no server-side code to deploy.


## Razorpay optional donations — Test mode only

The Razorpay donation is voluntary and does not issue or reveal an access code, change the existing UPI/code timer, or trigger a redirect. The page displays **Thanks for your donation!** only after the server verifies that the Razorpay payment is captured and matches its stored INR Order. Failed, pending, or merely authorized payments do not receive a success message. The donation amount remains a whole-rupee INR amount with a minimum of ₹19; the server validates it and creates the Razorpay Order in paise. No donor email or other donor profile data is collected by this flow.

The project uses the Manus-managed `DATABASE_URL` for its minimal donation ledger. Configure these values only through the Manus protected-secret input, never in source code, `.env` files, or browser settings:

- `RAZORPAY_KEY_ID` — a Razorpay **Test** Key ID beginning with `rzp_test_`.
- `RAZORPAY_KEY_SECRET` — the matching Test Key Secret; server-side only.
- `RAZORPAY_WEBHOOK_SECRET` — the secret configured for the Test-mode webhook endpoint.

For webhook delivery, configure the Razorpay **Test mode** Dashboard to send only the `payment.captured` event to the application's HTTPS endpoint `/api/razorpay/webhook`, using the same Test webhook secret. Razorpay requires a publicly reachable HTTPS staging host for webhook delivery; `localhost` cannot receive the event. Keep automatic capture enabled in Razorpay Test settings if you want Checkout payments to reach `captured`; until capture is confirmed, the page will remain pending and will not show Thanks. Do not configure Live keys, Live webhooks, or a Live payment flow as part of this setup.

In the Manus project environment, `npm ci && npm run dev` starts the combined Vite/Node server on port 3000 for Preview. The plain Python static server described earlier can still display the movie guide, but it cannot process donations or receive payment webhooks. See [`docs/razorpay-integration-sources.md`](docs/razorpay-integration-sources.md) for the official Razorpay references used.

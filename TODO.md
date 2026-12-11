# कार्य सूची — CinemaHub Movie Guide

## मौजूदा वेबसाइट को Manus WebDev में आयात करना
- [x] दिए गए ZIP के मौजूदा HTML, CSS, Vanilla JavaScript, Vite configuration, PWA files, local assets और documentation को Manus project में रखें; user-requested UPI timer और free-code pause के अलावा redesign या unrelated feature न जोड़ें।
- [x] ZIP का original TODO अलग `TODO.imported.md` के रूप में सुरक्षित रहे; इस file में current Manus setup की स्थिति track हो।

## मौजूदा साइट और व्यवहार को जस का तस रखना
- [x] मौजूदा movie guide, catalog, trailers, Settings, local behavior, PWA manifest/service worker, supplied assets, `robots.txt`, `sitemap.xml` और route manifest को unrelated बदलावों के बिना preserve करें।
- [x] मौजूदा UPI code timer केवल owner-requested behavior के अनुसार preserve हो; Razorpay donation confirmation code/access से अलग रहे।

## Vite build और Preview
- [x] मौजूदा Vite setup और lockfile से clean install/build चलाएँ; `dist/index.html` तथा सभी referenced site assets बने रहें।
- [x] Website Manus Preview के configured port `3000` पर serve हो और `/manus-routes.json` पर valid route manifest उपलब्ध हो।

## User-initiated publishing
- [x] Static build declaration `dist` output के लिए configured रहे; public publishing उपयोगकर्ता के अनुरोध के बिना न हो।
- [x] Razorpay server के लिए Dockerfile, database-aware health endpoint, server deploy declaration और ordered hybrid routes तैयार हों; public site अभी publish न हो।
- [x] Razorpay donation backend के लिए Manus Server और Database enable हों; Live payments enable या configured न हों।

## Razorpay donation confirmation — Test mode only, code/access से अलग
- [x] Existing optional donation amount INR में लिया जाए; न्यूनतम donation ₹19 रहे और amount server पर validate होकर paise में बदले।
- [ ] Owner Razorpay Test `Key ID`, `Key Secret` और `Webhook Secret` को Manus protected input से configure करे; browser या build output में private keys न जाएँ। Razorpay `Test` Key ID के अलावा अन्य mode keys reject हों।
- [x] Server Checkout signature verify करे और matching `order_id`, `payment_id`, amount तथा `INR` currency को जाँचे; केवल `captured` payment को confirmed donation माने।
- [x] `/api/razorpay/webhook` raw request body पर Razorpay HMAC signature जाँचे; matching `payment.captured` event को सही order, amount और currency से मिलाए। Duplicate webhook event को Razorpay event ID से idempotently संभाले।
- [x] Confirmed donation का न्यूनतम status MySQL में migration history सहित सुरक्षित रहे; migration केवल एक बार सफल होने पर दर्ज हो और app restart के बाद donation record बना रहे।
- [x] Captured payment की पुष्टि के बाद ही donor को “Thanks for your donation!” संदेश दिखे। Failed, pending या केवल authorized payment पर success message न दिखे।
- [x] Razorpay donation code, `Get` timer, access-code validation या Play4u/watch redirect को trigger या alter न करे; donation के बदले कोई code, content या access न दिया जाए।
- [x] इस scope में donor email/PII न माँगी जाए और न भेजी जाए।
- [ ] Owner Razorpay Test Dashboard में HTTPS endpoint `/api/razorpay/webhook` और केवल `payment.captured` event configure करे; public deployment, Live mode और Live webhook setup उपयोगकर्ता की अलग अनुमति तक न हों।

## Free code अस्थायी रूप से बंद — resume केवल user के कहने पर
- [x] एक reversible `FREE_CODE_ENABLED` switch `false` पर रहे; user के स्पष्ट रूप से फिर शुरू करने को कहने तक free-code availability बंद रहे।
- [x] `Get` button hidden रहे और पहले से saved UPI wait timestamp clear हो; कोई पुराना timer free code reveal न करे।
- [x] Free code offer/reveal disabled रहे, लेकिन manually typed `ABC1`/`abc1` home access-code form और featured Watch prompt से valid हो तथा दोनों अपने existing redirects trigger करें।
- [x] Optional UPI और Razorpay donation controls उपलब्ध रहें और code से अलग रहें; existing Play4u redirect destination तथा expiry behavior न बदले।
- [x] PWA cache/version update से installed clients भी नया free-code-off behavior प्राप्त करें।

## Google Search Console verification
- [x] Add this exact tag once, without changing it, inside the Homepage `<head>`: `<meta name="google-site-verification" content="5-K9fGopCafFYdF07tiyjdx7Rhm0h0kIPluUK8a1o0k" />`.
- [x] Do not change the website design, Movies, Posters, Watch Buttons, or any other SEO settings.

## Sitemap and canonical domain correction
- [x] Update every sitemap URL to the exact user-provided origin `https://cinemahub-nu74s4bp.manus.space/` and remove the old origin; keep valid XML and include every actual public page in `manus-routes.json` (currently only `/`).
- [x] Change homepage canonical and other existing absolute SEO URL references (Open Graph, Twitter images/URL, JSON-LD URLs/IDs) to the new origin while preserving their paths and all non-URL metadata values; update the `robots.txt` Sitemap pointer to the new `/sitemap.xml`.
- [x] Do not change Movies, Posters, Watch Buttons, page design or unrelated SEO settings.

## Shared Your Link redirect with owner-code protection
- [x] Keep the shared destination hidden from visitors; only an owner who submits the private server-side owner code can set or replace the shared HTTP/HTTPS URL, with no account/login system.
- [x] Store the shared destination in the managed database so it applies to every visitor; never expose the owner code in frontend code or return the saved destination in the owner editor unless needed for editing.
- [x] Visitors enter ABC1 to redirect to the shared destination; reject invalid owner codes and invalid/non-HTTP(S) destination values without changing the saved setting.
- [x] Keep URL values out of chat, logs and external fetches; do not open or check a destination URL.

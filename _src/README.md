# Clock In Pro website

The public site is static on GitHub Pages. From the repository root, use Node.js 22.12 or newer to rebuild and check it.

```sh
node _src/build.mjs
node _src/test.mjs
python3 -m http.server 8765 --bind 127.0.0.1
```

Edit templates in `_src`, then commit the generated HTML and sitemap with the templates. CSS and browser modules in `assets` are served directly. The shared clock works on the homepage and in `/app/`. The three calculator pages are disposable worksheets. Only the tracker saves shifts.

The tracker uses the mobile WebView time helpers, forms and language tables. It keeps completed entries, settings, deductions and the active clock in IndexedDB on this browser profile. Imports validate first, then replace the stored data in one transaction. Only completed shifts go into JSON and CSV. There is no automatic app sync. The selected workweek start defines seven full days. Overtime is allocated by shift start date across the whole week, including on month boundaries. Each fixed deduction applies once per nonempty report.

The five production pages start the website-only GA4 stream automatically. The tag respects previously saved declines, Global Privacy Control and Do Not Track. It uses the public canonical address and only the referring origin. Keep advertising features and enhanced measurement off. Never send time, pay, notes or form fields. Google tag regional defaults disable analytics storage in the EEA, UK, Switzerland and Quebec. Cookieless measurements can be absent from user and session reports.

The mobile apps link to `/privacy.html` and `/terms.html`. Both stay free of website analytics. Keep the website disclosure in all three policy translations and preserve the app text, query behavior, referenced assets, custom domain and app configuration. The legal file checksums in `_src/test.mjs` guard against unintended changes.

## Search engine verification

Keep both the Google Search Console and Bing Webmaster Tools verification tags on the homepage. The root file `a9327278a87a4555a186c61d935565a0.txt` is the public [IndexNow verification file](https://www.indexnow.org/documentation). After changes are live, send just the new, updated or removed public URLs to a single IndexNow endpoint. The network shares the submission with participating engines. Never submit personal data, query strings or local tracker records.

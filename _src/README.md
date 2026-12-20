# Clock In Pro website

The public site is static on GitHub Pages. From the repository root, use Node.js 22.12 or newer to rebuild and check it.

```sh
node _src/build.mjs
node _src/test.mjs
python3 -m http.server 8765 --bind 127.0.0.1
```

Edit templates in `_src`, then commit the generated HTML and sitemap with the templates. CSS and browser modules in `assets` are served directly. The shared clock works on the homepage and in `/app/`. The three calculator pages are disposable worksheets. Only the tracker saves shifts.

The tracker uses the mobile WebView time helpers, forms and language tables. It keeps completed entries, settings, deductions and the active clock in IndexedDB on this browser profile. Imports validate first, then replace the stored data in one transaction. Only completed shifts go into JSON and CSV. There is no automatic app sync. The selected workweek start defines seven full days. Overtime is allocated by shift start date across the whole week, including on month boundaries. Each fixed deduction applies once per nonempty report.

The Google tag only starts on the production origin after the visitor chooses Allow. The Analytics settings button reopens that choice. Keep the public Search Console verification tag in the homepage template. The mobile apps link to `/privacy.html` and `/terms.html`. Preserve these pages, their query behavior, referenced assets, the custom domain and app configuration when deploying.

## Search engine verification

Keep both the Google Search Console and Bing Webmaster Tools verification tags on the homepage. The root file `a9327278a87a4555a186c61d935565a0.txt` is the public [IndexNow verification file](https://www.indexnow.org/documentation). After changes are live, send just the new, updated or removed public URLs to a single IndexNow endpoint. The network shares the submission with participating engines. Never submit personal data, query strings or local tracker records.

// Run with node _src/build.mjs. GitHub Pages serves the rendered static files.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {calculators} from './calculators.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const origin = 'https://www.clockinpro.app';
const apple = 'https://apps.apple.com/us/app/clock-in-pro/id6760953624';
const android = 'https://play.google.com/store/apps/details?id=com.nocturnaldevs.hourstracker';
const brand = '<a href="/" class="brand"><img src="/assets/mark.svg" width="39" height="39" alt="">Clock In Pro</a>';
const source = name => readFileSync('_src/'+name+'.html','utf8');
const escape = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const paths = {
  phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M11 18.5h2',
  forward:'M4 12h16M13 5l7 7-7 7', down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6',
  menu:'M3 6h18M3 12h18M3 18h18', plus:'M5 12h14M12 5v14',
  cal:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18M8 14h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1',
  shield:'M12 2 3.7 5v5c0 5.8 3.3 9.5 8.3 12 5-2.5 8.3-6.2 8.3-12V5L12 2Zm-4 10 2.6 2.6L16 9',
  watch:'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 2h4m-2 0v3m7.5 3 1.8-1.8M12 14l3-4',
  card:'M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 9h16M9 9v12m-5-6h16',
  coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM15 8h-4a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4H9m3-10v2m0 8v2',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  edit:'m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4',
  settings:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  file:'M13 2H5v20h14V8l-6-6Zm0 0v6h6M9 13h6m-6 4h4',
  check:'M4 12l5 5 11-11', lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  bars:'M4 20V9h3v11zm7 0V4h3v16zm7 0v-8h3v8z'
};
function icon(name) {
  if (!paths[name]) throw Error(name);
  return `<svg class="icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const links = calculators.map(c => `<a href="/${c.slug}/">${icon(c.icon)} ${c.name}</a>`).join('\n');
const cards = calculators.map(c => `<a class="tool" href="/${c.slug}/"><span class="tile">${icon(c.icon)}</span><div><h3>${c.name}</h3><p>${c.teaser}</p></div>${icon('forward')}</a>`).join('\n');
const nav = `<header><div class="wrap nav">${brand}
  <nav id="main-menu" aria-label="Main">
    <a href="/app/">Time tracker</a>
    <details class="tools-menu"><summary>Calculators ${icon('down')}</summary><div>${links}</div></details>
    <a href="/#how">How it works</a><a href="/#faq">FAQ</a>
  </nav>
  <a class="btn small navy" href="/#download">${icon('phone')} Get the app</a>
  <button class="menu-toggle" aria-label="Menu" aria-expanded="false" aria-controls="main-menu">${icon('menu')}</button>
</div></header>`;
const footer = `<footer><div class="wrap foot">
  <div>${brand}<p>© 2026 <a href="https://www.nocturnaldevs.com/">Nocturnal Devs</a></p></div>
  <div><strong>Clock In Pro</strong><a href="/app/">Online time tracker</a><a href="/#how">How it works</a><a href="/#download">iOS &amp; Android</a></div>
  <div><strong>Free tools</strong>${links}</div>
  <div><strong>Support</strong><a href="/#faq">Help &amp; FAQ</a><a href="/privacy.html">Privacy Policy</a><a href="/terms.html">Terms of Use</a><button class="plain" id="choices">Analytics settings</button></div>
</div></footer>`;
const consent = `<aside id="analytics" hidden aria-label="Optional analytics"><div class="wrap choices">
<p>Allow Google Analytics cookies to measure visits? Your shifts, pay and notes stay in this browser. <a href="/privacy.html">Privacy</a></p>
<div><button id="decline" class="btn small soft">Decline</button><button id="allow" class="btn small soft">Allow</button></div>
</div></aside>`;
const pages = [
  {slug:'',title:'Free Work Hours Tracker & Online Time Clock | Clock In Pro',
    name:'Clock In Pro',description:'Clock in online, pause for breaks and track your work hours for free. Calculate overtime, estimate pay and export a timesheet. No account or download required.',
    html:source('home'),script:'clock'},
  {slug:'app',name:'Online time tracker',title:'Online Time Tracker & Personal Timesheet | Clock In Pro',
    description:'Start a shift, add past hours, manage breaks and see weekly and monthly pay estimates. Use the free Clock In Pro timesheet in your browser and export CSV or JSON.',
    html:source('app'),script:'tracker'}, ...calculators
];
const org = {'@type':'Organization','@id':origin+'/#publisher',name:'Nocturnal Devs',url:'https://www.nocturnaldevs.com/'};
const site = {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Clock In Pro',publisher:{'@id':org['@id']},inLanguage:'en',sameAs:[apple,android]};
for (const page of pages) {
  const path = page.slug ? '/'+page.slug+'/' : '/';
  const url = origin + path;
  const home = !page.slug, app = page.slug === 'app';
  const graph = [org,site,{'@type':'WebPage','@id':url+'#page',url,name:page.title,
    description:page.description,isPartOf:{'@id':site['@id']},isAccessibleForFree:true,inLanguage:'en',
    primaryImageOfPage:origin+'/assets/clock-in-pro.jpg'}];
  if (!home) graph.push({'@type':'BreadcrumbList',itemListElement:[
    {'@type':'ListItem',position:1,name:'Clock In Pro',item:origin+'/'},
    {'@type':'ListItem',position:2,name:page.name,item:url}]});
  const title = escape(page.title), desc = escape(page.description);
  const content = page.html.replaceAll('{{clock}}',source('clock')).replaceAll('{{cards}}',cards)
    .replaceAll('{{apple}}',apple).replaceAll('{{android}}',android)
    .replaceAll('{{choices}}',consent).replace(/\{\{icon:(\w+)\}\}/g,(_,key) => icon(key));
  if (content.includes('{{')) throw Error(page.name);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta name="theme-color" content="#ffffff">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="author" content="Nocturnal Devs">
  <meta name="application-name" content="Clock In Pro">
  ${home ? `<meta name="google-site-verification" content="nwtEsoho2i8-FmwmTaJnZTqJYfQ_R2DMcDQjEqgvMJQ">
  <meta name="msvalidate.01" content="96372FDF0734692CDE44727029667E5A">
  <meta name="apple-itunes-app" content="app-id=6760953624">
  <meta name="google-play-app" content="app-id=com.nocturnaldevs.hourstracker">` : ''}
  <link rel="canonical" href="${url}">
  <link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/icon.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Clock In Pro">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:image" content="${origin}/assets/clock-in-pro.jpg">
  <meta property="og:image:alt" content="Clock In Pro online time clock against a riverside skyline at sunrise">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${desc}">
  <meta name="twitter:image" content="${origin}/assets/clock-in-pro.jpg">
  <link rel="preload" href="/assets/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/site.css">
  ${home ? '' : '<link rel="stylesheet" href="/assets/tools.css">'}
  ${['time-utils.js','hours.mjs',...(home || app ? ['store.js'] : []),...(app ? ['clock.js','languages.js'] : [])].map(file=>`<link rel="modulepreload" href="/assets/${file}">`).join('\n  ')}
  <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph},null,2)}</script>
  <script defer src="/assets/site.js?v=2"></script>
  <script type="module" src="/assets/${page.script || 'calculator'}.js"></script>
</head>
<body class="${home?'home':app?'tracker':'calculator'}">
<a class="skip" href="#main">Skip to content</a>
${app ? source('app-header') : nav}
<main id="main">
${content}
</main>
${app ? `<footer><div class="wrap compact"><a href="/">Clock In Pro</a><a id="view-privacy" href="/privacy.html" data-lang="privacy-policy">Privacy Policy</a><a id="view-terms" href="/terms.html" data-lang="terms-of-use">Terms of Use</a><button class="plain" id="choices">Analytics settings</button></div></footer>` : footer}
</body>
</html>
`;
  if(page.slug) mkdirSync(page.slug,{recursive:true});
  writeFileSync('.'+path+'index.html',html.replace(/^ +$/gm,''));
}
writeFileSync('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => '  <url><loc>'+origin+'/'+(p.slug?p.slug+'/':'')+'</loc></url>').join('\n')}
</urlset>
`);

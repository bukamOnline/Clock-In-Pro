(() => {
  const menu = document.querySelector('#main-menu');
  const button = document.querySelector('.menu-toggle');
  const list = document.querySelector('.tools-menu');
  if (menu) {
    const close = () => {
      button.setAttribute('aria-expanded','false');
      menu.classList.remove('open');
      list.open = false;
    };
    button.addEventListener('click',() => {
      const open = menu.classList.toggle('open');
      button.setAttribute('aria-expanded', String(open));
      if (!open) list.open = false;
    });
    document.addEventListener('click',e => {
      if (!list.contains(e.target)) list.open = false;
      if (e.target.closest('a') || !e.target.closest('header')) close();
    });
    document.addEventListener('keydown',e => {
      if (e.key === 'Escape') {
        if (list.open) list.querySelector('summary').focus();
        if (menu.classList.contains('open')) button.focus();
        close();
      }
    });
  }

  // Website-only GA4 property. Never send shift data, form events, URL arguments or hashes.
  const id = 'G-R2PK4WGHSE';
  const key = 'cip-analytics';
  const panel = document.querySelector('#analytics');
  const choices = document.querySelector('#choices');
  const production = location.origin === 'https://www.clockinpro.app';
  let loaded = false;
  function launch() {
    if (!production || loaded) return;
    loaded = true;
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    const params = {page_location:document.querySelector('link[rel="canonical"]').href,
      page_referrer:document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals:false, allow_ad_personalization_signals:false};
    gtag('set',params);
    gtag('js',new Date());
    gtag('config',id,params);
    document.head.appendChild(tag);
  }
  function choose(allow) {
    try {localStorage.setItem(key,allow ? 'allow':'decline')} catch {}
    panel.hidden = true;
    window['ga-disable-' + id] = !allow;
    if (allow) launch();
    else {
      for (const name of ['_ga','_ga_'+id.slice(2)]) {
        for (const domain of ['', '; Domain=clockinpro.app','; Domain=www.clockinpro.app']) {
          document.cookie = name + '=;Max-Age=0;Path=/' + domain;
        }
      }
    }
  }
  if (!panel) return;
  let choice;
  try {choice = localStorage.getItem(key)} catch {}
  if (!choice && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') panel.hidden = false;
  if (choice === 'allow') launch();
  window.addEventListener('storage',event => {
    if (event.key === key || event.key === null) {
      window['ga-disable-' + id] = event.newValue !== 'allow';
      if (event.newValue === 'allow') launch();
      panel.hidden = Boolean(event.newValue);
    }
  });
  choices.addEventListener('click', () => {
    panel.hidden = false;
    document.getElementById('decline').focus();
  });
  document.getElementById('allow').addEventListener('click',()=>choose(true));
  document.getElementById('decline').addEventListener('click',()=>choose(false));
})();

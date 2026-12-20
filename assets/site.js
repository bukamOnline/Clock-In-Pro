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

  // Only the public website uses this GA4 stream. Leave local previews and WebViews alone.
  if (location.origin !== 'https://www.clockinpro.app') return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  try {
    // Respect a refusal saved before the site switched to automatic measurement.
    if (localStorage.getItem('cip-analytics') === 'decline') return;
  } catch { return; }

  const id = 'G-R2PK4WGHSE';
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  if (!canonical || window['ga-disable-' + id]) return;
  const params = {
    page_location: canonical,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  };

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  // Let the Google tag apply regional defaults without a separate geolocation service.
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT',
             'LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH','CA-QC']
  });
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
  });
  gtag('set', 'ads_data_redaction', true);
  // Apply canonical URLs before the very first page view. No form values or tracker events.
  gtag('set', params);
  gtag('js', new Date());
  gtag('config', id, params);
  const tag = document.createElement('script');
  tag.async = true;
  tag.referrerPolicy = 'no-referrer';
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(tag);
})();

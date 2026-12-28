(() => {
  // Show the name in the top bar once the large name has scrolled away.
  const bar = document.querySelector('.bar');
  const name = document.getElementById('name');
  if (bar && name && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => bar.classList.toggle('past', !e.isIntersecting && e.boundingClientRect.top < 0),
      { rootMargin: '-60px 0px 0px 0px' }).observe(name);
  }

  // Mark the part of the page that is being read in the menu: the last one whose heading is in the upper third of the screen or above.
  // The last parts are short and share one screen, so at the end of the page the clicked one counts.
  const links = [...document.querySelectorAll('.bar-nav a')];
  const parts = links.map((a) => document.querySelector(`${a.hash} h2`));
  let marked = -1;
  let clicked = -1;
  let waiting = false;
  const mark = () => {
    waiting = false;
    let now = parts.findLastIndex((part) => part.getBoundingClientRect().top < innerHeight / 3);
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 4) now = clicked >= now ? clicked : links.length - 1;
    if (now === marked) return;
    links[marked]?.removeAttribute('aria-current');
    links[now]?.setAttribute('aria-current', 'true');
    marked = now;
  };
  const markSoon = () => {
    if (!waiting) requestAnimationFrame(mark);
    waiting = true;
  };
  addEventListener('scroll', markSoon, { passive: true });
  links.forEach((a, i) => a.addEventListener('click', () => { clicked = i; markSoon(); }));

  // Fetch a large picture or the CV as soon as the pointer, a finger or the keyboard reaches its link.
  const large = new Map();
  const fetchLarge = (link) => {
    if (!large.has(link.href)) large.set(link.href, Object.assign(new Image(), { src: link.href }));
    return large.get(link.href);
  };
  const near = (e) => {
    const link = e.target.closest?.('a[data-zoom], a[href$=".pdf"]');
    if (!link) return;
    if (link.dataset.zoom) fetchLarge(link);
    else if (!document.querySelector('link[rel="prefetch"]')) {
      document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: link.href }));
    }
  };
  document.addEventListener('pointerover', near, { passive: true });
  document.addEventListener('focusin', near);

  // Open certificates and photos in place. Without JavaScript the links open the image itself.
  // The small picture stands in, at full size, until the large one is ready.
  const box = document.querySelector('.zoom');
  if (!box || !box.showModal) return;
  const caption = box.querySelector('figcaption');
  const img = new Image();
  let open = '';
  caption.before(img);
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-zoom]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const small = link.querySelector('img');
    open = link.href;
    img.src = small.currentSrc || small.src;
    img.alt = small.alt;
    img.style.setProperty('--w', small.getAttribute('width'));
    img.style.setProperty('--h', small.getAttribute('height'));
    caption.textContent = link.dataset.zoom;
    box.showModal();
    fetchLarge(link).decode().then(() => { if (open === link.href) img.src = link.href; }).catch(() => {});
  });
  box.addEventListener('click', (e) => { if (e.target !== img && e.target !== caption) box.close(); });
  box.addEventListener('close', () => { open = ''; img.removeAttribute('src'); });
})();

// Added to site.js when the public website is built. Nothing in here changes how the page looks.
(() => {
  // The first screen shows before the sections below it are laid out (see content-visibility in the styles).
  // Do that right afterwards, one section at a time, so that the page can already be scrolled in between.
  const later = [...document.querySelectorAll('main > section + section ~ section, .foot')];
  const layOutNext = () => {
    const section = later.shift();
    if (!section) return;
    section.style.contentVisibility = 'visible';
    section.getBoundingClientRect(); // makes the browser do the work now, for this section only
    setTimeout(layOutNext);
  };
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(layOutNext))); // after the first screen is drawn
  setTimeout(layOutNext, 300); // for robots and background tabs, which may draw nothing at first

  // Then fetch the pictures further down, so that none of them appears late while scrolling.
  // On a phone that is set to save data, each picture loads when it comes near.
  const fetchPictures = () => document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
  if (!navigator.connection?.saveData) {
    if (document.readyState === 'complete') fetchPictures();
    else addEventListener('load', fetchPictures);
  }
})();

// Later visits open from a copy that sw.js keeps in the visitor's browser.
(() => {
  if (!('serviceWorker' in navigator) || location.hostname !== 'nazmus-mahdi.github.io') return;
  navigator.serviceWorker.addEventListener('message', () => {
    // The site has changed since the last visit: show the new version, unless the visitor is already reading.
    if (scrollY > 100 || document.querySelector('dialog[open]')) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem('renewed')) < 60000) return;
      sessionStorage.setItem('renewed', Date.now());
    } catch { return; }
    location.reload();
  });
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js');
      const { active } = await navigator.serviceWorker.ready;
      const keep = () => active.postMessage(['/', ...performance.getEntriesByType('resource')
        .filter((e) => e.name.startsWith(location.origin)).map((e) => new URL(e.name).pathname)]);
      keep();
      setTimeout(keep, 4000); // the pictures further down have arrived by then
    } catch { /* the site works the same without the copy */ }
  });
})();

// Visitor counter. It adds one line to a private sheet: country, the site the visitor came from,
// type of device, and whether it is a first visit. No cookies, no names, no addresses.
(() => {
  const COUNTER = 'https://script.google.com/macros/s/AKfycbyNeQpsXRzrZ12uxXzGcQ379pMX4KSjB1JrgUOGo2YPILnMDc8iMk4m5CVqLcDzaD84/exec';
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage is switched off */ } };

  // Opening the site once with #not-me at the end of the address stops counting that browser.
  const stopCounting = () => {
    if (location.hash !== '#not-me') return;
    set('not-me', '1');
    alert('Visits from this browser are no longer counted.');
  };
  stopCounting();
  addEventListener('hashchange', stopCounting);
  const robot = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse/i.test(navigator.userAgent);
  if (!COUNTER || robot || get('not-me') || location.hostname !== 'nazmus-mahdi.github.io') return;

  const touch = matchMedia('(pointer: coarse)').matches;
  const device = !touch ? 'computer' : Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet';
  const today = new Date().toISOString().slice(0, 10);
  const last = get('last-visit');
  let from = '';
  let country = '';
  try { from = new URL(document.referrer).hostname; } catch { /* typed in, or opened from an app */ }
  if (from === location.hostname) from = '';

  // If the country cannot be looked up, the time zone of the device gives it.
  const countryFromClock = () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    try {
      for (const a of abc) for (const b of abc) {
        const place = new Intl.Locale('und-' + a + b);
        if ((place.getTimeZones?.() ?? place.timeZones ?? []).includes(zone)) return place.region;
      }
    } catch { /* an old browser: the country stays unknown */ }
    return '';
  };
  const send = (what) => {
    const body = new URLSearchParams({ what, country: country || countryFromClock(), from, device, first: last ? '0' : '1' });
    fetch(COUNTER, { method: 'POST', mode: 'no-cors', keepalive: true, body }).catch(() => {});
  };
  let counted = last === today; // one visit per browser per day
  const countVisit = () => {
    if (counted) return;
    counted = true;
    set('last-visit', today);
    send('visit');
  };

  // A visit counts once someone moves the mouse, touches, scrolls or types. Robots and speed tests do not.
  const signs = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown'];
  const someoneIsHere = async () => {
    signs.forEach((s) => removeEventListener(s, someoneIsHere));
    try {
      const reply = await fetch('https://www.cloudflare.com/cdn-cgi/trace', { cache: 'no-store' });
      country = (await reply.text()).match(/^loc=([A-Z]{2})$/m)?.[1] || '';
      if (country === 'XX') country = '';
    } catch { /* the time zone is used instead */ }
    countVisit();
  };
  signs.forEach((s) => addEventListener(s, someoneIsHere, { passive: true }));

  document.addEventListener('click', (e) => {
    if (!e.target.closest('a[href$=".pdf"]')) return;
    countVisit();
    send('cv');
  });
})();

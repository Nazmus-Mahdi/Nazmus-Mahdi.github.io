(() => {
  // Show the name in the top bar once the large name has scrolled away.
  const bar = document.querySelector('.bar');
  const name = document.getElementById('name');
  if (bar && name && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => bar.classList.toggle('past', !e.isIntersecting && e.boundingClientRect.top < 0),
      { rootMargin: '-60px 0px 0px 0px' }).observe(name);
  }

  // Open certificates and photos in place. Without JavaScript the links open the image itself.
  const box = document.querySelector('.zoom');
  if (!box || !box.showModal) return;
  const caption = box.querySelector('figcaption');
  const img = new Image();
  caption.before(img);
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-zoom]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    img.src = link.href;
    img.alt = link.querySelector('img').alt;
    caption.textContent = link.dataset.zoom;
    box.showModal();
  });
  box.addEventListener('click', (e) => { if (e.target !== img && e.target !== caption) box.close(); });
  box.addEventListener('close', () => img.removeAttribute('src'));
})();

// Visitor counter. It adds one line to a private sheet: country, the site the visitor came from,
// type of device, and whether it is a first visit. No cookies, no names, no addresses.
(() => {
  const COUNTER = '';
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage is switched off */ } };

  // Opening the site once with #not-me at the end of the address stops counting that browser.
  if (location.hash === '#not-me') {
    set('not-me', '1');
    alert('Visits from this browser are no longer counted.');
  }
  const robot = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse/i.test(navigator.userAgent);
  if (!COUNTER || robot || get('not-me') || location.hostname !== 'nazmus-mahdi.github.io') return;

  const touch = matchMedia('(pointer: coarse)').matches;
  const device = touch ? (Math.min(screen.width, screen.height) < 600 ? 'p' : 't') : 'c';
  const today = new Date().toISOString().slice(0, 10);
  const last = get('last-visit');
  let from = '';
  let country = '';
  try { from = new URL(document.referrer).hostname; } catch { /* typed in, or opened from an app */ }
  if (from === location.hostname) from = '';

  const send = (what) => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const body = new URLSearchParams({ k: what, c: country, z: zone, f: from, d: device, n: last ? '0' : '1' });
    fetch(COUNTER, { method: 'POST', mode: 'no-cors', keepalive: true, body }).catch(() => {});
  };
  const count = async () => {
    try {
      const reply = await fetch('https://www.cloudflare.com/cdn-cgi/trace', { cache: 'no-store' });
      country = (await reply.text()).match(/^loc=([A-Z]{2})$/m)?.[1] || '';
    } catch { /* the time zone is used instead */ }
    if (last === today) return; // one visit per browser per day
    set('last-visit', today);
    send('visit');
  };

  // Count only pages that someone really looks at for a few seconds.
  const wait = () => {
    if (document.visibilityState === 'visible') setTimeout(count, 3000);
    else document.addEventListener('visibilitychange', wait, { once: true });
  };
  if (document.readyState === 'complete') wait();
  else addEventListener('load', wait);

  document.addEventListener('click', (e) => { if (e.target.closest('a[href$=".pdf"]')) send('cv'); });
})();

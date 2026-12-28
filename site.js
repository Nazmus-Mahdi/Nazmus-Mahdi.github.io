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

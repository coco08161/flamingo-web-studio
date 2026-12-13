// Flamingo Web Studio, About page: phone menu only. No inline scripts (CSP).
(function () {
  var header = document.getElementById('header');
  var nav = document.getElementById('nav');
  var btn = header && header.querySelector('.menu-btn');
  if (!btn || !nav) return;

  function setOpen(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
  }
  btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
})();

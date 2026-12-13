// Flamingo Web Studio, Concept 1 "The Kinetic Monogram": page behaviour.
// Modes (set in <head> before paint): html.motion = WebGL + GSAP story, html.static = still image, no scroll animation.
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const SHOTS = [
  { src: 'assets/img/work-beauty-studio-miami.jpg', url: 'coco08161.github.io/beauty-studio-miami' },
  { src: 'assets/img/work-mainstreet-acres.jpg', url: 'coco08161.github.io/mainstreet-acres-website' },
  { src: 'assets/img/work-mainstreet-market.jpg', url: 'coco08161.github.io/mainstreet-acres-farmers-market' },
];

/* ------------------------------------------------------------ header: solid bar after the stage, phone menu */
const header = $('#header');
// solid once the hero view has scrolled away (pinned story: after the pin; still page: before the white steps list)
const heroView = $('.stage-view');
function headerState() { header.classList.toggle('solid', heroView.getBoundingClientRect().bottom < 72); }
addEventListener('scroll', headerState, { passive: true });
headerState();

const menuBtn = $('.menu-btn'), nav = $('#nav');
menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Close' : 'Menu';
  nav.classList.toggle('open', open);
  header.classList.toggle('menu-open', open);
});
nav.addEventListener('click', (e) => {
  if (e.target.closest('a')) { menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; nav.classList.remove('open'); }
});

/* ------------------------------------------------------------ quote sentence (real package prices: Startup $100, Professional $175, Business $300) */
(() => {
  const picks = $$('.pick');
  $('#quote').addEventListener('submit', (e) => e.preventDefault());
  const biz = $('#q-biz'), need = $('#q-need'), extra = $('#q-extra');
  const est = $('#est'), breakdown = $('#breakdown');
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const opt = (s) => s.options[s.selectedIndex];
  const still = root.classList.contains('static');

  const meas = document.createElement('span');
  meas.className = 'measure'; meas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(meas);
  function size(sel) {
    const cs = getComputedStyle(sel);
    // copy each font property: the `font` shorthand reads back empty when font-stretch is a percentage
    for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'letterSpacing']) meas.style[k] = cs[k];
    meas.textContent = opt(sel).text;
    const w = meas.getBoundingClientRect().width + parseFloat(cs.paddingRight) + 2;
    sel.style.width = Math.min(w, sel.parentElement.clientWidth) + 'px';
  }
  const sizeAll = () => picks.forEach(size);

  let shown = 175, raf;
  function update(animate) {
    const n = opt(need), x = opt(extra);
    const total = +n.dataset.price, isBiz = n.dataset.short === 'Business';
    let note = '';
    if (x.value === 'none') note = '';
    else if (x.dataset.incl) note = ', ' + x.dataset.short + ' included';
    else if (x.dataset.store) note = isBiz ? ', online store included' : '. Online stores come with Business';
    else note = ', and we\'ll talk about ' + x.dataset.short;
    breakdown.textContent = n.dataset.short + ', ' + n.dataset.pages + note;
    cancelAnimationFrame(raf);
    if (!animate || still) { shown = total; est.textContent = money(total); return; }
    const from = shown, t0 = performance.now(), dur = 650;
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      shown = from + (total - from) * e;
      est.textContent = money(Math.round(shown / 10) * 10);
      if (t < 1) raf = requestAnimationFrame(tick); else { shown = total; est.textContent = money(total); }
    };
    raf = requestAnimationFrame(tick);
  }
  function pop(sel) {
    if (still) return;
    sel.classList.remove('swap'); void sel.offsetWidth; sel.classList.add('swap');
  }
  let extraTouched = false;
  picks.forEach((sel) => sel.addEventListener('change', () => {
    if (sel === extra) extraTouched = true;
    if (sel === biz && !extraTouched) { extra.value = opt(biz).dataset.extra; size(extra); pop(extra); }
    size(sel); pop(sel); update(true);
  }));
  update(false);
  sizeAll();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(sizeAll);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(sizeAll, 120); });
})();

/* ------------------------------------------------------------ contact form: FormSubmit (AJAX) */
(() => {
  const form = $('#contact-form'), note = $('#form-note'), btn = form.querySelector('button[type="submit"]');
  const quote = $('#c-quote'), msg = $('#c-msg');
  const FALLBACK = 'Call 305-798-5990 or email flamingowebstudio.co@gmail.com.';
  let sending = false;

  // "Ask about this" in the price sentence: carry the sentence into the form.
  const send = $('#quote-send');
  if (send) send.addEventListener('click', () => {
    const pick = (id) => { const el = $(id); return el ? el.options[el.selectedIndex].text : ''; };
    const extraVal = ($('#q-extra') || {}).value;
    const text = 'I run a ' + pick('#q-biz') + ' in ' + pick('#q-where') + ' and I need ' + pick('#q-need') +
      (extraVal && extraVal !== 'none' ? ' with ' + pick('#q-extra') : '') + '.';
    const pkg = ($('#breakdown') || {}).textContent || '';
    const needSel = $('#q-need'); const price = needSel ? '$' + needSel.options[needSel.selectedIndex].dataset.price : '';
    if (text) {
      quote.value = text + ' (' + pkg + ', ' + price + ')';
      if (!msg.value.trim()) msg.value = text + '\n';
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    if (form.querySelector('[name="_honey"]').value) { form.reset(); note.textContent = 'Thanks! Your message was sent.'; return; } // bot: fake success, nothing sent
    // validate required fields
    let bad = null;
    form.querySelectorAll('[required]').forEach((el) => {
      const ok = el.value.trim() !== '' && (el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.closest('.field').classList.toggle('invalid', !ok);
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) { note.textContent = 'Please add your name and a valid email.'; bad.focus(); return; }

    sending = true; btn.disabled = true; note.textContent = 'Sending...';
    const data = {};
    new FormData(form).forEach((v, k) => { if (k !== '_honey') data[k] = v; });
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data), signal: ctrl.signal,
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === false || out.success === 'false') throw new Error(out.message || 'Send failed');
      form.reset(); quote.value = '';
      note.textContent = 'Thanks! Your message was sent. I\'ll get back to you by email.';
    } catch (err) {
      note.textContent = 'Sorry, it did not send. ' + FALLBACK;
    } finally {
      clearTimeout(timer); sending = false; btn.disabled = false;
    }
  });
})();

/* ------------------------------------------------------------ the 3D story */
function goStatic(reason) {
  if (reason) console.warn('[monogram] still mode:', reason);
  root.classList.remove('motion');
  root.classList.add('static');
}

async function initMotion() {
  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return goStatic('GSAP did not load');
  gsap.registerPlugin(ScrollTrigger);

  const stageEl = $('.stage'), view = $('.stage-view'), canvas = $('.stage-canvas');
  const params = new URLSearchParams(location.search);
  let stage, ctx, io, dead = false;
  // the device can't keep up even at the lowest quality: drop the 3D and show the still page
  function fallback(reason) {
    if (dead) return;
    dead = true;
    if (io) io.disconnect();
    if (stage) stage.destroy();
    if (ctx) ctx.revert();          // un-pins the story and clears every inline style GSAP set
    // revert can leave hidden end-states behind on pieces that never played; wipe them
    gsap.set('.chapter, .placard, .scroll-note, .section-head, .work-item, .ledger-row, .quote, .contact-side, .contact-form', { clearProps: 'all' });
    $('.steps').classList.remove('show');
    stageEl.classList.remove('ready');
    goStatic(reason);
    ScrollTrigger.refresh();
  }
  try {
    const { createStage } = await import('./scene.js?v=2026121306');
    stage = await createStage({
      canvas,
      modelUrl: 'assets/models/flamingo.glb',
      shots: SHOTS,
      onFirstFrame: () => stageEl.classList.add('ready'),
      onSlow: (why) => fallback(why),
      allowSoftware: params.has('shot') || params.has('force3d'),   // checks only: software rendering on purpose
    });
  } catch (err) {
    return goStatic(err && err.message ? err.message : err);
  }
  const { S, L } = stage;

  // headless screenshots (?shot): requestAnimationFrame is frozen under --virtual-time-budget,
  // so drive GSAP and the WebGL render from a timer instead. Normal visits never take this path.
  if (params.has('shot')) {
    gsap.ticker.lagSmoothing(0);
    stageEl.classList.add('ready');
    setInterval(() => gsap.ticker.tick(), 16);
    setInterval(() => stage.renderOnce(), 150);   // software WebGL is slow; the last frame is what gets captured
  }

  // run only while the stage is on screen and the tab is visible
  let onScreen = true;
  const sync = () => (!dead && onScreen && !document.hidden ? stage.start() : stage.stop());
  io = new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; sync(); }, { rootMargin: '80px' });
  io.observe(view);
  document.addEventListener('visibilitychange', sync);
  sync();

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    stage.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  // every tween and ScrollTrigger lives in one context, so fallback() can undo them in one go
  ctx = gsap.context(() => {
  // load-in: dead-on flat logo, then ease into a slight orbit and lift the beak a little out
  const steps = $('.steps');
  gsap.timeline({ delay: 0.7 })
    .to(S, { intro: 1, duration: 2.8, ease: 'expo.inOut' })
    .to(S, { lift: 1, duration: 1.6, ease: 'power3.out' }, 1.8)
    .add(() => steps.classList.add('show'), 2.4);

  // pinned scroll story: Sketch, Structure, Design, Launch
  const ch = $$('.chapter');
  const stepEls = $$('.steps li');
  let current = -1;
  const setStep = (p) => {
    const i = p < 0.26 ? 0 : p < 0.5 ? 1 : p < 0.74 ? 2 : 3;
    if (i === current) return;
    current = i;
    stepEls.forEach((li, j) => li.classList.toggle('on', j === i));
  };
  setStep(0);
  const inC = { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' };
  const outC = { autoAlpha: 0, y: -18, duration: 0.4, ease: 'power3.in' };

  const tl = gsap.timeline({
    defaults: { ease: 'power3.inOut', duration: 1 },
    scrollTrigger: {
      trigger: stageEl, start: 'top top',
      end: () => '+=' + Math.round(innerHeight * (L.narrow ? 3.8 : 4.4)),
      pin: true, scrub: 0.9, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (self) => setStep(self.progress),
    },
  });
  gsap.set(ch, { y: 24 });
  tl.to('.placard', { autoAlpha: 0, y: -24, duration: 0.6, ease: 'power3.in' }, 0)
    .to('.scroll-note', { autoAlpha: 0, duration: 0.4 }, 0)
    // Sketch: orbit round, drafting grids appear, the parts loosen
    .to(S, { hero: 0, yaw: -30, pitch: 13, frame: () => L.sketchFrame, duration: 2.2 }, 0.1)
    .to(S, { grids: 1, duration: 1.4 }, 0.5)
    .to(S, { explode: 0.3, duration: 1.8 }, 0.8)
    .to(ch[0], inC, 0.7).to(ch[0], outC, 2.4)
    // Structure: the parts float apart and turn into wireframe pieces
    .to(S, { explode: 1, yaw: 10, pitch: 7, frame: () => L.structFrame, duration: 1.8 }, 2.6)
    .to(S, { morph: 1, duration: 1.5 }, 3.6)
    .to(ch[1], inC, 2.9).to(ch[1], outC, 4.9)
    // Design: wireframes fill in as glowing cards and settle on a board
    .to(S, { card: 1, duration: 1.0 }, 5.1)
    .to(S, { drift: 1, yaw: -12, pitch: 4, frame: () => L.designFrame, duration: 1.8 }, 5.4)
    .to(S, { grids: 0.35, duration: 1 }, 5.4)
    .to(ch[2], inC, 5.3).to(ch[2], outC, 7.3)
    // Launch: the cards pour into browser windows showing real client sites
    .to(S, { launch: 1, duration: 1.0, ease: 'power3.in' }, 7.5)
    .to(S, { grids: 0, duration: 0.8 }, 7.6)
    .to(S, { frames: 1, yaw: 0, pitch: 3, frame: () => L.launchFrame, duration: 1.8, ease: 'power3.out' }, 7.9)
    .to(ch[3], inC, 8.1)
    .to({}, { duration: 0.7 }, 9.7);

  // section reveals (content stays visible if this never runs)
  $$('.section-head, .work-item, .ledger-row, .quote, .contact-side, .contact-form').forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 28, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  // optional deep link for checks: ?p=0.55 jumps into the story
  const p = parseFloat(new URLSearchParams(location.search).get('p'));
  if (!isNaN(p)) {
    S.intro = 1; S.lift = 1; steps.classList.add('show');
    const st = tl.scrollTrigger;
    setTimeout(() => scrollTo(0, st.start + (st.end - st.start) * Math.min(1, Math.max(0, p))), 300);
  }
  });

  // checks: ?slow forces the still-page fallback, ?perf logs the quality governor every 2 s
  if (params.has('slow')) setTimeout(() => fallback('forced by ?slow'), 2500);
  if (params.has('perf')) setInterval(() => console.info('[monogram]', JSON.stringify(stage.info())), 2000);
}

if (root.classList.contains('motion')) initMotion();

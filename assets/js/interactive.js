/* ==========================================================================
   EXTRA INTERACTIONS: scroll reveal, typing, counters, tilt, progress bar,
   active nav, back-to-top, mobile menu, lightbox, deck keyboard/swipe
   ========================================================================== */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Scroll progress bar ---------- */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);

  /* ---------- Back to top ---------- */
  const topBtn = document.createElement('button');
  topBtn.className = 'back-to-top';
  topBtn.setAttribute('aria-label', 'Back to top');
  topBtn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(topBtn);

  /* ---------- Active nav link ---------- */
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const sections = navLinks
    .map(l => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);

  function onScroll() {
    const h = document.documentElement;
    const pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
    bar.style.width = pct + '%';
    topBtn.classList.toggle('show', h.scrollTop > 600);
    document.querySelector('.site-header')?.classList.toggle('scrolled', h.scrollTop > 10);

    let current = null;
    sections.forEach(sec => {
      if (sec.getBoundingClientRect().top <= 120) current = sec.id;
    });
    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const menuBtn = document.getElementById('menuBtn');
  const navList = document.querySelector('.nav-links');
  if (menuBtn && navList) {
    menuBtn.addEventListener('click', () => {
      const open = navList.classList.toggle('open');
      menuBtn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
    });
    navList.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      navList.classList.remove('open');
      menuBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
    }));
  }

  /* ---------- Scroll reveal ---------- */
  const revealSelectors = [
    '.section-header', '.project-card', '.deck-viewer-box', '.about-card',
    '.skill-category-card', '.contact-card-box', '.metric-card', '.timeline-item'
  ];
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  function setupReveal() {
    document.querySelectorAll(revealSelectors.join(',')).forEach((el, i) => {
      if (el.dataset.reveal) return;
      el.dataset.reveal = '1';
      el.classList.add('reveal');
      el.style.transitionDelay = (i % 4) * 80 + 'ms';
      if (reduceMotion) el.classList.add('in-view'); else io.observe(el);
    });
  }
  setupReveal();
  // Project cards are re-rendered when filtering
  const grid = document.getElementById('projectsGrid');
  if (grid) new MutationObserver(() => { setupReveal(); setupTilt(); }).observe(grid, { childList: true });

  /* ---------- Typing effect ---------- */
  const typed = document.getElementById('typedText');
  if (typed) {
    const words = ['recommendation systems.', 'AI chatbots.', 'intuitive UI/UX.', 'products people love.'];
    let w = 0, c = 0, deleting = false;
    (function tick() {
      const word = words[w];
      typed.textContent = word.slice(0, c);
      if (!deleting && c < word.length) c++;
      else if (deleting && c > 0) c--;
      else if (!deleting) { deleting = true; return setTimeout(tick, 1400); }
      else { deleting = false; w = (w + 1) % words.length; }
      setTimeout(tick, deleting ? 40 : 80);
    })();
  }

  /* ---------- Animated counters ---------- */
  const counterIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      counterIO.unobserve(el);
      const raw = el.textContent.trim();
      const target = parseInt(raw, 10);
      const suffix = raw.replace(/^\d+/, '');
      if (isNaN(target) || reduceMotion) return;
      const start = performance.now(), dur = 1200;
      (function step(now) {
        const p = Math.min(1, (now - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(step);
      })(start);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.metric-num').forEach(el => counterIO.observe(el));

  /* ---------- 3D tilt ---------- */
  function setupTilt() {
    if (reduceMotion || window.matchMedia('(hover: none)').matches) return;
    document.querySelectorAll('.project-card, .profile-card').forEach(card => {
      if (card.dataset.tilt) return;
      card.dataset.tilt = '1';
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`;
        card.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
        card.style.setProperty('--my', `${(y + 0.5) * 100}%`);
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }
  setupTilt();

  /* ---------- Hero spotlight follows cursor ---------- */
  const hero = document.querySelector('.hero');
  if (hero && !reduceMotion) {
    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--sx', `${e.clientX - r.left}px`);
      hero.style.setProperty('--sy', `${e.clientY - r.top}px`);
    });
  }

  /* ---------- Deck: keyboard, swipe, lightbox ---------- */
  const deckImg = document.getElementById('deckCurrentImage');
  const prev = document.getElementById('deckPrevBtn');
  const next = document.getElementById('deckNextBtn');
  const deckBox = document.querySelector('.deck-slide-display');

  document.addEventListener('keydown', e => {
    if (document.querySelector('.modal-overlay.active') || ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    const lb = document.querySelector('.lightbox.open');
    const deck = document.getElementById('deck');
    const r = deck?.getBoundingClientRect();
    const deckVisible = r && r.top < window.innerHeight && r.bottom > 0;
    if (!(lb || deckVisible)) return;
    if (e.key === 'ArrowRight') next?.click();
    if (e.key === 'ArrowLeft') prev?.click();
    if (e.key === 'Escape' && lb) lb.classList.remove('open');
  });

  if (deckBox) {
    let sx = null;
    deckBox.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    deckBox.addEventListener('touchend', e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) (dx < 0 ? next : prev)?.click();
      sx = null;
    });
  }

  // Lightbox
  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.innerHTML = `
    <button class="lightbox-btn lb-prev" aria-label="Previous"><i class="fa-solid fa-chevron-left"></i></button>
    <img alt="Slide preview" />
    <button class="lightbox-btn lb-next" aria-label="Next"><i class="fa-solid fa-chevron-right"></i></button>
    <button class="lightbox-btn lb-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>`;
  document.body.appendChild(lightbox);
  const lbImg = lightbox.querySelector('img');
  const syncLb = () => { lbImg.src = deckImg.src; };
  if (deckImg) {
    deckImg.style.cursor = 'zoom-in';
    deckImg.title = 'Click to enlarge';
    deckImg.addEventListener('click', () => { syncLb(); lightbox.classList.add('open'); });
    new MutationObserver(syncLb).observe(deckImg, { attributes: true, attributeFilter: ['src'] });
  }
  lightbox.querySelector('.lb-prev').addEventListener('click', e => { e.stopPropagation(); prev?.click(); });
  lightbox.querySelector('.lb-next').addEventListener('click', e => { e.stopPropagation(); next?.click(); });
  lightbox.querySelector('.lb-close').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.classList.remove('open'); });

  /* ---------- Click ripple on buttons ---------- */
  document.addEventListener('click', e => {
    const btn = e.target.closest('.btn, .filter-btn, .deck-btn');
    if (!btn || reduceMotion) return;
    const r = btn.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.left = e.clientX - r.left + 'px';
    s.style.top = e.clientY - r.top + 'px';
    btn.appendChild(s);
    setTimeout(() => s.remove(), 600);
  });
})();

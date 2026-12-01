(() => {
  /* Header background once you leave the hero */
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > innerHeight * 0.6);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Close' : 'Menu';
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = 'Menu'; }
  });

  /* Full-page previews: scroll by themselves (down, pause, back up, repeat).
     Hovering or focusing keeps the same motion going. */
  const reduceMotionPrefs = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.scroll-frame').forEach(frame => {
    const img = frame.querySelector('img');
    img.style.transition = 'none';
    const SPEED = 55;        // px per second
    const PAUSE = 1400;      // ms to rest at the top and bottom
    let pos = 0, dir = 1, restUntil = 0, last = 0, raf = 0, visible = false;
    const distance = () => Math.max(0, img.getBoundingClientRect().height - frame.clientHeight);
    const step = now => {
      const d = distance();
      if (!d) { frame.classList.add('no-scroll'); raf = 0; return; }
      frame.classList.remove('no-scroll');
      frame.classList.add('is-scrolling');
      const dt = last ? Math.min(now - last, 64) : 0;
      last = now;
      if (now >= restUntil) {
        pos += dir * SPEED * dt / 1000;
        if (pos >= d) { pos = d; dir = -1; restUntil = now + PAUSE; }
        else if (pos <= 0) { pos = 0; dir = 1; restUntil = now + PAUSE; }
      }
      img.style.transform = `translateY(${-pos.toFixed(1)}px)`;
      raf = visible ? requestAnimationFrame(step) : 0;
    };
    const start = () => { if (!raf && !reduceMotionPrefs) { last = 0; raf = requestAnimationFrame(step); } };
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start();
    }, { threshold: 0.05 }).observe(frame);
    if (!img.complete) img.addEventListener('load', () => visible && start(), { once: true });
    if (reduceMotionPrefs) {
      // no autoplay: keep the old hover / focus behaviour
      img.style.transition = '';
      const go = () => { const d = distance(); if (d) { img.style.transform = `translateY(${-d}px)`; frame.classList.add('is-scrolling'); } };
      const back = () => { img.style.transform = ''; frame.classList.remove('is-scrolling'); };
      frame.addEventListener('mouseenter', go); frame.addEventListener('mouseleave', back);
      frame.addEventListener('focus', go); frame.addEventListener('blur', back);
    }
  });

  /* Lightbox for every work image */
  const lb = document.getElementById('lightbox');
  const lbImg = lb.querySelector('img');
  document.addEventListener('click', e => {
    const img = e.target.closest('img[data-zoom]');
    if (!img) return;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lb.showModal();
  });
  lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  document.querySelectorAll('img[data-zoom]').forEach(img => {
    if (img.closest('.scroll-frame')) return; // frame itself is focusable
    img.tabIndex = 0;
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); } });
  });

  /* Breadcrumb company links: jump to the job in the CV and flash its name twice */
  document.addEventListener('click', e => {
    const link = e.target.closest('a[data-job]');
    if (!link) return;
    const job = document.getElementById(link.dataset.job);
    if (!job) return;
    e.preventDefault();
    const name = job.querySelector('.co');
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    job.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    history.replaceState(null, '', '#' + job.id);
    let done = false;
    const flash = () => {
      if (done) return; done = true;
      name.classList.remove('flash'); void name.offsetWidth; name.classList.add('flash');
    };
    if ('onscrollend' in window) addEventListener('scrollend', flash, { once: true });
    setTimeout(flash, smooth ? 1100 : 50);
  });

  /* Text reveal every time it scrolls into view */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const SEL = 'main h1, main h2, main h3:not(.visually-hidden), main h4, main p, main li, main dt, main dd, main blockquote footer, main .crumb, main .btn, .site-footer p';
    const all = [...document.querySelectorAll(SEL)];
    // animate the innermost text blocks only, so nothing is animated twice
    const items = all.filter(el => !all.some(o => o !== el && el.contains(o)) && !el.closest('.hero-foot, #lightbox, svg'));
    items.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver(entries => {
      let i = 0;
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.style.setProperty('--d', Math.min(i++ * 0.06, 0.6) + 's');
          en.target.classList.add('in');
        } else {
          en.target.style.setProperty('--d', '0s');
          en.target.classList.remove('in');
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
    items.forEach(el => io.observe(el));
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Moving collages: clone each row until it can loop seamlessly */
  document.querySelectorAll('[data-collage]').forEach(collage => {
    const rows = [...collage.querySelectorAll('.collage-track')];
    const originals = rows.map(t => [...t.children]);
    const SPEED = 38; // px per second
    const build = () => {
      rows.forEach((track, i) => {
        // reset to the original set
        [...track.children].forEach(el => { if (el.dataset.clone) el.remove(); });
        if (calm) return;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const setW = originals[i].reduce((w, el) => w + el.getBoundingClientRect().width + gap, 0);
        if (!setW) return;
        const viewW = collage.clientWidth;
        // enough copies to cover the view, then one extra full pass for the loop
        let copies = Math.max(1, Math.ceil(viewW / setW));
        const frag = document.createDocumentFragment();
        for (let c = 0; c < copies; c++) originals[i].forEach(el => {
          const k = el.cloneNode(true);
          k.dataset.clone = '1'; k.alt = ''; k.setAttribute('aria-hidden', 'true'); k.tabIndex = -1;
          k.loading = 'eager';
          k.querySelectorAll?.('video').forEach(v => { v.muted = true; v.play?.().catch(() => {}); });
          frag.appendChild(k);
        });
        track.appendChild(frag);
        track.style.setProperty('--shift', setW + 'px');
        track.style.setProperty('--dur', (setW / SPEED).toFixed(1) + 's');
      });
    };
    // wait for images so widths are real
    const imgs = rows.flatMap(t => [...t.querySelectorAll('img:not([data-tile])')]);
    let pending = imgs.filter(im => !im.complete).length;
    imgs.forEach(im => { im.loading = 'eager'; });
    const ready = () => { if (--pending <= 0) build(); };
    if (!pending) build(); else imgs.forEach(im => { if (!im.complete) { im.addEventListener('load', ready, { once: true }); im.addEventListener('error', ready, { once: true }); } });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
    // tiles (video or image): show the file once it loads, take its real shape, then re-measure the loop
    let rb;
    originals.flat().filter(el => el.classList.contains('collage-tile')).forEach(tile => {
      const m = tile.querySelector('[data-tile]');
      const done = (w, h) => {
        tile.classList.add('has-media');
        if (w && h) tile.style.setProperty('--ar', (w / h).toFixed(3));
        clearTimeout(rb); rb = setTimeout(build, 120);
      };
      if (m.tagName === 'VIDEO') m.addEventListener('loadedmetadata', () => done(m.videoWidth, m.videoHeight), { once: true });
      else if (m.complete && m.naturalWidth) done(m.naturalWidth, m.naturalHeight);
      else m.addEventListener('load', () => done(m.naturalWidth, m.naturalHeight), { once: true });
    });
    // slide the rows in each time the collage comes into view
    new IntersectionObserver(([en]) => collage.classList.toggle('in', en.isIntersecting), { threshold: 0.2 }).observe(collage);
  });

  /* Links with a speech bubble: the bubble pops twice when the text comes into view */
  const popIO = new IntersectionObserver(entries => entries.forEach(en => {
    const el = en.target;
    if (en.isIntersecting) { el.classList.remove('pop'); void el.offsetWidth; setTimeout(() => el.classList.add('pop'), 600); }
    else el.classList.remove('pop');
  }), { threshold: 0.6 });
  document.querySelectorAll('.try-link.has-bubble').forEach(el => popIO.observe(el));

  /* Peeling Xpand video: fall back to the still image if the browser can't play it */
  document.querySelectorAll('.peel-video').forEach(v => {
    const fallback = () => { const img = v.querySelector('img'); if (img && v.isConnected) v.replaceWith(img); };
    if (!v.canPlayType('video/webm; codecs="vp9"') && !v.canPlayType('video/webm')) fallback();
    v.querySelector('source')?.addEventListener('error', fallback);
  });

  /* Social media carousel */
  document.querySelectorAll('[data-carousel]').forEach(car => {
    const track = car.querySelector('.carousel-track');
    const slides = [...track.children];
    const dotsBox = car.querySelector('.car-dots');
    const dots = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', `Go to post ${i + 1}`);
      b.addEventListener('click', () => { go(i); hold(); });
      dotsBox.appendChild(b); return b;
    });
    const maxLeft = () => track.scrollWidth - track.clientWidth;
    const current = () => {
      if (track.scrollLeft >= maxLeft() - 4) return slides.length - 1;
      let best = 0, bd = Infinity;
      slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft - track.offsetLeft - track.scrollLeft); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const go = i => {
      const n = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[n].offsetLeft - slides[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
    };
    const mark = () => { const c = current(); dots.forEach((d, i) => d.setAttribute('aria-current', i === c ? 'true' : 'false')); };
    let st; track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(mark, 60); }, { passive: true });
    car.querySelector('.car-prev').addEventListener('click', () => { go(current() - 1); hold(); });
    car.querySelector('.car-next').addEventListener('click', () => { go(current() + 1); hold(); });
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); hold(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); hold(); }
    });
    mark();

    // autoplay, paused while hovered, focused, touched or off-screen
    let timer = 0, paused = false, inView = false, holdUntil = 0;
    const hold = () => { holdUntil = performance.now() + 8000; };
    const tick = () => { if (!paused && inView && performance.now() > holdUntil) go(current() + 1); };
    if (!calm) timer = setInterval(tick, 3500);
    car.addEventListener('mouseenter', () => { paused = true; });
    car.addEventListener('mouseleave', () => { paused = false; });
    car.addEventListener('focusin', () => { paused = true; });
    car.addEventListener('focusout', () => { paused = false; });
    track.addEventListener('pointerdown', hold, { passive: true });
    track.addEventListener('touchstart', hold, { passive: true });
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; }, { threshold: 0.5 }).observe(car);
  });

  /* Video slots (APX, banners, CTV, DOOH): show the video once its file exists,
     play only while on screen. Until then the placeholder stays. */
  const slotIO = new IntersectionObserver(entries => entries.forEach(en => {
    const v = en.target;
    if (!v.closest('.has-media') || v.closest('.sc-slide')) return;
    if (en.isIntersecting && !calm) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.25 });
  document.querySelectorAll('video[data-media]').forEach(v => {
    const scr = v.closest('[data-screen]');
    v.addEventListener('loadedmetadata', () => {
      scr.classList.add('has-media');
      const frame = scr.closest('.billboard');
      if (frame && v.videoWidth) {
        scr.style.setProperty('--ar', v.videoWidth + ' / ' + v.videoHeight);
        frame.classList.toggle('is-portrait', v.videoHeight > v.videoWidth);
      }
      slotIO.unobserve(v); slotIO.observe(v);
    });
    slotIO.observe(v);
  });

  /* Contact (desktop): circle sized to wrap the copy, so the copy can sit on the logo's line */
  const contact = document.querySelector('.contact');
  const sphere = contact?.querySelector('.contact-sphere');
  if (sphere) {
    const fit = () => {
      if (innerWidth <= 760) { contact.style.removeProperty('--d'); sphere.style.removeProperty('--d'); return; }
      const r = sphere.getBoundingClientRect();
      const d = Math.round(Math.hypot(r.width, r.height) + 110);
      sphere.style.setProperty('--d', d + 'px');
      contact.style.setProperty('--d', d + 'px');
    };
    new ResizeObserver(fit).observe(sphere);
    document.fonts?.ready.then(fit);
    fit();
  }

  /* APX screen carousels: only the content inside the laptop / phone slides */
  document.querySelectorAll('[data-sc]').forEach(fig => {
    const screen = fig.querySelector('[data-screen-carousel]');
    const track = screen.querySelector('.sc-track');
    const slides = [...track.children];
    const dotsBox = fig.querySelector('.sc-dots');
    let i = 0, inView = false;
    const dots = slides.map((_, n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', `Show format ${n + 1}`);
      b.addEventListener('click', () => { go(n); hold(); });
      dotsBox.appendChild(b); return b;
    });
    const sync = () => slides.forEach((sl, n) => {
      const v = sl.querySelector('video');
      sl.setAttribute('aria-hidden', n === i ? 'false' : 'true');
      if (n === i && inView && sl.classList.contains('has-media') && !calm) { v.currentTime = 0; v.play().catch(() => {}); }
      else v.pause();
    });
    const go = n => {
      i = (n + slides.length) % slides.length;
      track.style.transform = `translateX(${-i * 100}%)`;
      dots.forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
      sync();
      schedule();
    };
    fig.querySelector('.sc-prev').addEventListener('click', () => { go(i - 1); hold(); });
    fig.querySelector('.sc-next').addEventListener('click', () => { go(i + 1); hold(); });
    screen.tabIndex = 0;
    screen.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); hold(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); hold(); }
    });
    // swipe on touch screens
    let sx = null;
    screen.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    screen.addEventListener('touchend', e => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); hold(); }
    });
    slides.forEach(sl => sl.querySelector('video').addEventListener('loadedmetadata', sync));
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; sync(); }, { threshold: 0.3 }).observe(screen);

    // autoplay: 1.5s per slide, then the next one slides in.
    // Paused while hovered, focused or off-screen; waits 8s after a manual click / swipe.
    const SLIDE_MS = 3000;
    let timer = 0, paused = false, holdUntil = 0;
    function schedule() {
      clearTimeout(timer);
      if (calm) return;
      timer = setTimeout(tick, SLIDE_MS);
    }
    function tick() {
      if (!paused && inView && performance.now() >= holdUntil) go(i + 1);
      else timer = setTimeout(tick, 500);
    }
    function hold() { holdUntil = performance.now() + 8000; }
    fig.addEventListener('mouseenter', () => { paused = true; });
    fig.addEventListener('mouseleave', () => { paused = false; });
    fig.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) paused = true; }); // keyboard focus only
    fig.addEventListener('focusout', () => { paused = false; });
    go(0);
  });

  /* Table of content: underline sweeps from the top item to the bottom, two passes */
  const tocList = [...document.querySelectorAll('.toc a span')];
  const toc = document.querySelector('.toc');
  if (toc && tocList.length && !calm) {
    let timers = [];
    const play = () => {
      timers.forEach(clearTimeout); timers = [];
      const STEP = 110, PASS = tocList.length * STEP + 500;
      for (let pass = 0; pass < 2; pass++) tocList.forEach((el, i) => {
        timers.push(setTimeout(() => {
          el.classList.remove('uline'); void el.offsetWidth; el.classList.add('uline');
        }, 400 + pass * PASS + i * STEP));
      });
    };
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) play();
      else { timers.forEach(clearTimeout); timers = []; tocList.forEach(el => el.classList.remove('uline')); }
    }, { threshold: 0.35 }).observe(toc);
    tocList.forEach(el => el.addEventListener('animationend', () => el.classList.remove('uline')));
  }
})();

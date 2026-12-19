/* =========================================================
   Haseeb Arshad — portfolio behaviour
   GSAP + ScrollTrigger for scroll choreography, Lenis for
   smooth scrolling. Every effect degrades to a complete,
   static page when JS, a library, or motion is unavailable.
   ========================================================= */
(function () {
  'use strict';

  var doc = document.documentElement;
  var RM = doc.classList.contains('rm');
  var FINE = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var HAS_GSAP = !!(G && ST);
  var lenis = null;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function raf(fn) { return requestAnimationFrame(fn); }

  if (!RM) doc.classList.add('ready');
  if (HAS_GSAP) G.registerPlugin(ST);

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------------- theme ---------------- */
  var themeTg = $('#themeTg');
  function setThemeLabel() {
    var dark = doc.getAttribute('data-theme') === 'dark';
    if (themeTg) themeTg.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  setThemeLabel();
  if (themeTg) themeTg.addEventListener('click', function () {
    var next = doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    doc.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    setThemeLabel();
  });

  /* ---------------- split headings into words ---------------- */
  function splitEl(el) {
    var full = el.textContent.replace(/\s+/g, ' ').trim();
    var i = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('span'); inner.textContent = p;
            inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    }
    var wrap = document.createElement('span');
    wrap.setAttribute('aria-hidden', 'true');
    while (el.firstChild) wrap.appendChild(el.firstChild);
    walk(wrap);
    var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = full;
    el.appendChild(sr); el.appendChild(wrap);
    el.classList.add('is-split');
  }
  if (!RM) $$('[data-split]').forEach(splitEl);

  /* ---------------- marquee: clone for a seamless loop ---------------- */
  var track = $('#track');
  if (track) Array.prototype.slice.call(track.children).forEach(function (c) {
    var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.appendChild(k);
  });

  /* ---------------- reveal on scroll ---------------- */
  $$('.work').forEach(function (w) { w.classList.add('rv'); });
  var revealTargets = $$('.rv, [data-split]:not(.hero-h), .job, .perf, .about-media');
  $$('.pills').forEach(function (ul) { $$('li', ul).forEach(function (li, i) { li.style.setProperty('--i', i); }); });

  if (RM || !('IntersectionObserver' in window)) {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
  } else {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        if (el.classList.contains('rv')) {
          var sibs = Array.prototype.filter.call(el.parentNode.children, function (n) { return n.classList.contains('rv') && !n.hidden; });
          var idx = Math.min(sibs.indexOf(el), 6);
          el.style.setProperty('--rd', (idx > 0 ? idx * 90 : 0) + 'ms');
        }
        el.classList.add('in');
        rio.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    revealTargets.forEach(function (el) { rio.observe(el); });
  }

  /* ---------------- counters ---------------- */
  function fmt(v, dec) { return dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); }
  function count(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (RM) { el.textContent = fmt(target, dec); return; }
    var dur = 1400 + Math.min(target, 2000) * 0.2, t0 = null;
    el.textContent = fmt(0, dec);
    (function tick(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(target * e, dec);
      if (p < 1) raf(tick);
    })(performance.now());
  }
  var nums = $$('[data-count]');
  if ('IntersectionObserver' in window && !RM) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { count(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { cio.observe(n); });
  }

  /* ---------------- toggle `.live` on things in view (pauses loops offscreen) ---------------- */
  if ('IntersectionObserver' in window) {
    var lio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('live', e.isIntersecting); });
    }, { threshold: 0.05 });
    $$('.work, .eco-map').forEach(function (n) { lio.observe(n); });
  } else { $$('.work, .eco-map').forEach(function (n) { n.classList.add('live'); }); }

  /* ---------------- smooth scroll (Lenis) ---------------- */
  if (!RM && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    if (HAS_GSAP) {
      lenis.on('scroll', ST.update);
      G.ticker.add(function (t) { lenis.raf(t * 1000); });
      G.ticker.lagSmoothing(0);
    } else {
      (function loop(t) { lenis.raf(t); raf(loop); })(performance.now());
    }
  }
  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -72, duration: 1.4 });
    else if (target === 0) window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    var t = id === '#top' ? 0 : document.getElementById(id.slice(1));
    if (t === null) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(t);
    if (t && t.focus && id !== '#top') { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  });

  /* ---------------- scroll-driven UI: progress, nav, to-top ---------------- */
  var prog = $('#prog'), nav = $('#nav'), totop = $('#totop'), totopP = $('#totopP'), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    raf(function () {
      var y = window.scrollY, h = doc.scrollHeight - innerHeight, p = h > 0 ? Math.min(1, y / h) : 0;
      if (prog) prog.style.transform = 'scaleX(' + p + ')';
      if (nav) nav.classList.toggle('scrolled', y > 24);
      if (totop) totop.classList.toggle('on', y > 800);
      if (totopP) totopP.style.strokeDashoffset = (125.7 * (1 - p)).toFixed(1);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (totop) totop.addEventListener('click', function () { scrollToTarget(0); });

  /* ---------------- active section indicator ---------------- */
  var links = $$('.nav-links a'), ind = $('.nav-ind');
  function moveInd(a) {
    if (!ind) return;
    if (!a) { ind.style.opacity = '0'; return; }
    ind.style.opacity = '1';
    ind.style.width = a.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  if ('IntersectionObserver' in window && links.length) {
    var current = null;
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        var a = links.filter(function (l) { return l.getAttribute('href') === '#' + id; })[0] || null;
        if (e.target.id === 'top') a = null;
        if (a === current) return;
        current = a;
        links.forEach(function (l) { l.classList.toggle('active', l === a); if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
        moveInd(a);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['top', 'work', 'impact', 'about', 'experience', 'skills', 'process', 'principles', 'contact'].forEach(function (id) {
      var s = document.getElementById(id); if (s) sio.observe(s);
    });
    links.forEach(function (l) { l.addEventListener('mouseenter', function () { moveInd(l); }); });
    $('.nav-links').addEventListener('mouseleave', function () { moveInd(current); });
    window.addEventListener('resize', function () { moveInd(current); });
  }

  /* ---------------- mobile menu ---------------- */
  var burger = $('#burger'), mnav = $('#mnav');
  function openMenu() {
    if (!mnav) return;
    mnav.hidden = false;
    raf(function () { raf(function () { mnav.classList.add('open'); }); });
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu');
    if (lenis) lenis.stop(); else document.body.style.overflow = 'hidden';
    var f = $('a', mnav); if (f) setTimeout(function () { f.focus(); }, 300);
  }
  function closeMenu() {
    if (!mnav || mnav.hidden) return;
    mnav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu');
    if (lenis) lenis.start(); else document.body.style.overflow = '';
    setTimeout(function () { if (!mnav.classList.contains('open')) mnav.hidden = true; }, RM ? 0 : 700);
  }
  if (burger) burger.addEventListener('click', function () { mnav.hidden ? openMenu() : closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav && !mnav.hidden) { closeMenu(); burger.focus(); } });
  window.addEventListener('resize', function () { if (innerWidth > 920) closeMenu(); });

  /* ---------------- loader → hero intro ---------------- */
  var loader = $('#loader'), loaderBar = $('#loaderBar'), loaderNum = $('#loaderNum'), heroH = $('.hero-h');
  function startIntro() {
    document.body.classList.add('intro');
    if (heroH) heroH.classList.add('in');
    if (HAS_GSAP) setTimeout(function () { ST.refresh(); }, 1200);
  }
  if (RM || !loader) {
    if (loader) loader.remove();
    startIntro();
  } else {
    if (lenis) lenis.stop();
    var shown = 0, target = 0, loaded = false, t0 = performance.now(), MIN = 1100, MAX = 2400;
    window.addEventListener('load', function () { loaded = true; });
    if (document.readyState === 'complete') loaded = true;
    (function step(now) {
      var el = now - t0;
      target = loaded ? 100 : Math.min(90, (el / MAX) * 100);
      if (el > MAX) target = 100;
      shown += (target - shown) * 0.08;
      var timeOk = el > MIN;
      if (target === 100 && timeOk && shown > 99.4) shown = 100;
      if (loaderBar) loaderBar.style.transform = 'scaleX(' + (shown / 100) + ')';
      if (loaderNum) loaderNum.textContent = Math.round(shown);
      if (shown < 100) { raf(step); return; }
      loader.classList.add('out');
      setTimeout(startIntro, 380);
      setTimeout(function () { loader.remove(); if (lenis) lenis.start(); }, 950);
    })(t0);
  }

  /* ---------------- hero pointer spotlight + floating tag parallax ---------------- */
  var hero = $('.hero'), spot = $('.hero-spot'), ftags = $$('.ftag');
  if (hero && !RM && FINE) {
    var mx = 0, my = 0, px = 0, py = 0, heroRaf = null;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      if (spot) { hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
      mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5);
      if (!heroRaf) heroRaf = raf(followTags);
    }, { passive: true });
    function followTags() {
      px += (mx - px) * 0.08; py += (my - py) * 0.08;
      ftags.forEach(function (t) {
        var d = parseFloat(t.getAttribute('data-depth')) || 10;
        t.style.transform = 'translate3d(' + (px * d * 2).toFixed(2) + 'px,' + (py * d * 2).toFixed(2) + 'px,0)';
      });
      if (Math.abs(mx - px) > 0.001 || Math.abs(my - py) > 0.001) heroRaf = raf(followTags); else heroRaf = null;
    }
  }

  /* ---------------- AI architecture: animated request trace ---------------- */
  (function arch() {
    var root = $('#arch'); if (!root) return;
    var nodes = $$('.node', root), edges = $$('.edge', root), dot = $('.pulse-dot', root);
    var stepEl = $('#archStep'), tEl = $('#archT'), dEl = $('#archD');
    var lens = edges.map(function (p) { return p.getTotalLength(); });
    var active = -1, HOLD = 650, TRAVEL = 1000, CYCLE = HOLD + TRAVEL;
    var running = false, visible = false, paused = false, start = 0, offset = 0, rid = null;

    function setActive(i) {
      if (i === active) return; active = i;
      nodes.forEach(function (n, k) { n.classList.toggle('active', k === i); });
      edges.forEach(function (e, k) { e.classList.toggle('lit', k < i); });
      var n = nodes[i];
      if (stepEl) stepEl.textContent = '0' + (i + 1) + ' / 06';
      if (tEl) tEl.textContent = n.getAttribute('data-t');
      if (dEl) dEl.textContent = n.getAttribute('data-d');
    }
    function placeDot(k, f) {
      if (!dot) return;
      if (k < 0 || k >= edges.length) { dot.style.opacity = '0'; return; }
      var pt = edges[k].getPointAtLength(lens[k] * f);
      dot.setAttribute('cx', pt.x.toFixed(1)); dot.setAttribute('cy', pt.y.toFixed(1));
      dot.style.opacity = '1';
    }
    function frame(now) {
      if (!running) return;
      var el = Math.max(0, now - start + offset), total = nodes.length * CYCLE + 600;
      el = el % total;
      var i = Math.max(0, Math.min(nodes.length - 1, Math.floor(el / CYCLE))), within = el - i * CYCLE;
      setActive(i);
      if (i < edges.length && within > HOLD) {
        var f = (within - HOLD) / TRAVEL; f = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        placeDot(i, f);
      } else placeDot(-1);
      rid = raf(frame);
    }
    function play() {
      if (running || RM || paused || !visible || document.hidden) return;
      running = true; start = performance.now(); rid = raf(frame);
    }
    function stop() { running = false; if (rid) cancelAnimationFrame(rid); rid = null; }

    setActive(0); placeDot(-1);
    if (RM) { edges.forEach(function (e) { e.classList.add('lit'); }); }

    nodes.forEach(function (n, i) {
      function focusNode() {
        paused = true; stop(); setActive(i); placeDot(-1);
        edges.forEach(function (e, k) { e.classList.toggle('lit', k < i); });
      }
      function release() { paused = false; offset = i * CYCLE; play(); }
      n.addEventListener('mouseenter', focusNode);
      n.addEventListener('focus', focusNode);
      n.addEventListener('mouseleave', release);
      n.addEventListener('blur', release);
      n.addEventListener('click', focusNode);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) play(); else { offset = 0; stop(); }
      }, { threshold: 0.2 }).observe(root);
    } else { visible = true; play(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else play(); });
  })();

  /* ---------------- work: auto-moving project rail ---------------- */
  // Cards are cloned once so the row can loop. It moves on its own, pauses on
  // hover, focus, drag, when offscreen or with the pause button, and never
  // auto-plays under reduced motion (there it is a plain swipe row).
  (function rail() {
    var wrap = $('#railwrap'), track = $('#rail'); if (!wrap || !track) return;
    var cards = $$('.pcard', track), bar = $('#railBar');
    var bPrev = $('#railPrev'), bNext = $('#railNext'), bPlay = $('#railPlay');
    var SPEED = 38, x = 0, setW = 0, step = 0, last = 0, rid = null, tween = null;
    var userPaused = RM, hover = false, focusIn = false, onScreen = false, drag = null, moved = false;

    if (!RM) cards.forEach(function (c) {
      var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true');
      $$('a,button', k).forEach(function (el) { el.setAttribute('tabindex', '-1'); });
      track.appendChild(k);
    });
    function measure() {
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      step = cards[0].getBoundingClientRect().width + gap;
      setW = step * cards.length;
    }
    function wrapX() { if (setW) { while (x <= -setW) x += setW; while (x > 0) x -= setW; } }
    function render() {
      if (RM) return;
      wrapX(); track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      if (bar) bar.style.transform = 'scaleX(' + (setW ? (-x / setW) : 0).toFixed(4) + ')';
    }
    function playing() { return !RM && !userPaused && !hover && !focusIn && !drag && !tween && onScreen && !document.hidden; }
    function loop(t) {
      rid = null;
      if (!playing()) { last = 0; return; }
      if (last) x -= SPEED * Math.min(64, t - last) / 1000;
      last = t; render(); rid = raf(loop);
    }
    function kick() { if (!rid && playing()) { last = 0; rid = raf(loop); } }

    function go(dir) {
      if (RM) { wrap.scrollBy({ left: dir * step, behavior: 'auto' }); return; }
      var to = Math.round((x - dir * step) / step) * step, from = x, t0 = performance.now(), D = 550;
      if (tween) cancelAnimationFrame(tween);
      tween = raf(function anim(t) {
        var f = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - Math.pow(1 - f, 3);
        x = from + (to - from) * e; render();
        if (f < 1) tween = raf(anim); else { tween = null; kick(); }
      });
    }
    if (bPrev) bPrev.addEventListener('click', function () { go(-1); });
    if (bNext) bNext.addEventListener('click', function () { go(1); });
    if (bPlay) {
      if (RM) { bPlay.setAttribute('aria-pressed', 'true'); bPlay.setAttribute('aria-label', 'Play the project carousel'); bPlay.disabled = true; }
      bPlay.addEventListener('click', function () {
        userPaused = !userPaused;
        bPlay.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
        bPlay.setAttribute('aria-label', (userPaused ? 'Play' : 'Pause') + ' the project carousel');
        kick();
      });
    }

    if (FINE) {
      wrap.addEventListener('pointerenter', function () { hover = true; });
      wrap.addEventListener('pointerleave', function () { hover = false; kick(); });
    }
    wrap.addEventListener('focusin', function (e) {
      focusIn = true;
      var c = e.target.closest('.pcard'); if (!c || RM) return;
      wrap.scrollLeft = 0;
      var r = c.getBoundingClientRect(), w = wrap.getBoundingClientRect();
      if (r.left < w.left + 20 || r.right > w.right - 20) { x += (w.left + 40) - r.left; render(); }
    });
    wrap.addEventListener('focusout', function (e) { if (!wrap.contains(e.relatedTarget)) { focusIn = false; kick(); } });

    // drag / swipe
    if (!RM) {
      wrap.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || e.target.closest('a,button')) return;
        drag = { x0: e.clientX, y0: e.clientY, start: x, id: e.pointerId, axis: null }; moved = false;
      });
      wrap.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
        if (!drag.axis) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          if (drag.axis === 'y') { drag = null; kick(); return; }
          wrap.setPointerCapture(e.pointerId); wrap.classList.add('dragging');
        }
        moved = true; x = drag.start + dx; render();
      });
      var end = function () { if (!drag) return; drag = null; wrap.classList.remove('dragging'); setTimeout(function () { moved = false; }, 60); kick(); };
      wrap.addEventListener('pointerup', end);
      wrap.addEventListener('pointercancel', end);
    }

    // open the case study from its button or a click on the card
    $$('.pcard', track).forEach(function (c) {
      c.addEventListener('click', function (e) {
        if (moved) { moved = false; return; }
        if (e.target.closest('a')) return;
        var id = c.getAttribute('data-id'), real = $('.pcard[data-id="' + id + '"]', track);
        openCase(id, $('.pc-case', real));
      });
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; kick(); }).observe(wrap);
    } else { onScreen = true; }
    document.addEventListener('visibilitychange', kick);
    window.addEventListener('resize', function () { var f = setW ? x / setW : 0; measure(); x = f * setW; render(); });
    measure(); render(); kick();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { var f = setW ? x / setW : 0; measure(); x = f * setW; render(); });
  })();

  /* ---------------- case studies ---------------- */
  var CALL = ['https://calendly.com/arshadhaseeb473/30min', 'Book a walkthrough call'];
  var CASES = {
    workflow: {
      name: 'Workflow Builder', tags: ['Frontend', 'React Flow', 'Client work · NDA'],
      lede: 'A node-based workflow editor rebuilt so it stays smooth with more than a thousand nodes on screen.',
      role: 'Rebuilt the editor: custom node types, graph explorer and rendering performance',
      platform: 'Web', stack: 'React Flow · D3 · Cytoscape',
      shot: { mock: 'workflow' },
      challenge: 'The old editor froze on large graphs, so the people who built the biggest workflows had the worst experience.',
      solution: ['Rebuilt the editor in React Flow with custom node types.', 'A graph explorer in Cytoscape and D3 for finding your way around large graphs.', 'Virtualized rendering, so only what is on screen gets drawn.'],
      flow: [['Load', 'Graph data', 'Nodes and edges'], ['Window', 'Virtualized renderer', 'Draws only what is visible'], ['Render', 'Custom node types', 'React Flow'], ['Explore', 'Graph explorer', 'Cytoscape and D3'], ['Edit', 'Editor', 'Smooth at 1,000+ nodes']],
      graph: 'Node graph',
      results: [['1,000+', 'Nodes on screen, still smooth']],
      links: [CALL],
      note: 'Client work under NDA, so the visuals here are illustrative concept UI. Walkthrough on a call.'
    },
    powerhouse: {
      name: 'Powerhouse', tags: ['AI', 'Legal', 'RAG · Agents · Evals'],
      lede: 'An AI legal workflow platform. I built the AI layer and led 2 developers on it.',
      role: 'Built the AI layer: RAG, stateful agents, tool calling, evals and model routing; led 2 developers',
      platform: 'Web', stack: 'LLMs · RAG · AI Agents · Evals',
      shot: { web: 'assets/work/powerhouse.jpg', host: 'powerhouse.so' },
      challenge: 'Reviewing a legal matter took around two hours of manual work, and running LLMs on every step was expensive.',
      solution: ['RAG, so answers are grounded in the matter’s own documents.', 'Stateful agents with tool calling for multi-step work.', 'Evals to measure quality before and after every change.', 'Model routing to send each task to the cheapest model that handles it well.'],
      flow: [['Retrieve', 'RAG search', 'Grounded context'], ['Reason', 'Stateful agent', 'Plans the steps'], ['Act', 'Tool calling', 'Typed tools'], ['Route', 'Model routing', 'Right model per task'], ['Check', 'Evals', 'Quality gates']],
      graph: 'Agent workflow',
      results: [['2h → 15m', 'Review time'], ['35–40%', 'Lower LLM costs']],
      links: [CALL],
      note: 'The product is no longer public. Diagrams are simplified illustrations; walkthrough on a call.'
    },
    payments: {
      name: 'Payments Backend', tags: ['Fintech', 'Payments', 'NDA'],
      lede: 'A payroll, salary advance and payments platform. I worked on the payments backend.',
      role: 'Payments backend: double-entry ledger, idempotent payment APIs and reconciliation',
      platform: 'Backend · web and mobile clients', stack: 'Node.js · PostgreSQL · Redis',
      shot: { phones: ['assets/work/abhi-2.jpg', 'assets/work/abhi-1.jpg'] },
      challenge: 'When money moves, every payment has to stay correct, including when a request is retried or a third-party system fails.',
      solution: ['A double-entry ledger, so every movement balances.', 'Idempotent payment APIs, so a retry never moves money twice.', 'Reconciliation to catch and resolve mismatches.'],
      flow: [['Request', 'Client app', 'Payroll or salary advance'], ['Guard', 'Payment API', 'Idempotency key'], ['Record', 'Ledger', 'Double-entry, PostgreSQL'], ['Cache', 'Redis', 'Fast reads'], ['Verify', 'Reconciliation', 'Mismatches caught']],
      results: [['$500M+', 'Processed'], ['450+', 'Companies']],
      links: [['https://abhi.com.pk/', 'abhi.com.pk']],
      note: 'Code under NDA. Store screenshots show the live app; ledger panel and flow are illustrative.'
    },
    pos: {
      name: 'POS Integrations', tags: ['Integrations', 'Restaurants', 'Client work · NDA'],
      lede: 'One restaurant product connected to four point-of-sale systems.',
      role: 'Built the integrations',
      platform: 'Backend', stack: 'Node.js · REST · SOAP · VPN',
      shot: { mock: 'pos' },
      challenge: 'Restaurants run on different POS systems, each with its own API style and network setup, and the product had to work with all of them.',
      solution: ['Integrations with Foodics, Oracle Micros/Simphony, Revel and Posist.', 'Orders sent into the POS.', 'Menu and price sync.', 'Sales and loyalty data pulled back into the product.'],
      flow: [['Order', 'Restaurant product', 'Orders and menus'], ['Adapt', 'Integration layer', 'Node.js'], ['Connect', 'REST · SOAP · VPN', 'Per-POS transport'], ['POS', 'Foodics · Micros · Revel · Posist', '4 systems'], ['Return', 'Sales & loyalty', 'Back into the product']],
      results: [['4', 'POS systems'], ['1', 'Restaurant product']],
      links: [CALL],
      note: 'Client work under NDA, so the visuals here are illustrative concept UI. Walkthrough on a call.'
    },
    checkout: {
      name: 'Checkout Funnels', tags: ['E-commerce', 'Tracking', 'Client work · NDA'],
      lede: 'Checkouts, upsells and landing pages for US e-commerce brands, with tracking moved server-side.',
      role: 'Built checkouts, upsells and landing pages; moved purchase tracking server-side',
      platform: 'Web', stack: 'CheckoutChamp · Meta CAPI · GTM',
      shot: { mock: 'checkout' },
      challenge: 'Brands needed checkouts and upsells that convert, and purchase tracking they could trust when browser-side tracking misses events.',
      solution: ['CheckoutChamp checkouts, upsells and landing pages.', 'Purchase tracking moved server-side through Meta Conversions API.', 'Google Tag Manager for the tracking setup.'],
      flow: [['Land', 'Landing page', 'CheckoutChamp'], ['Buy', 'Checkout', 'Info, shipping, payment'], ['Upsell', 'Upsell', 'Post-purchase offer'], ['Track', 'Server-side events', 'Meta CAPI · GTM']],
      results: [['10+', 'US e-commerce brands']],
      links: [CALL],
      note: 'Client work under NDA, so the visuals here are illustrative concept UI. Walkthrough on a call.'
    },
    skillmatch: {
      name: 'SkillMatch AI', tags: ['AI', 'Hiring', 'Web'],
      lede: 'An AI hiring platform that screens resumes and matches candidates to roles for HR and talent teams.',
      role: 'Team lead and senior full stack on the product',
      platform: 'Web', stack: 'AI screening · Candidate matching · Full stack',
      shot: { web: 'assets/work/skillmatch.jpg', host: 'skillmatchai.in' },
      challenge: 'HR and talent teams spend hours reading resumes one by one before they can shortlist anyone.',
      solution: ['AI screening of resumes.', 'Matching candidates to roles.', 'Led the team and worked across the full stack.'],
      flow: [['Input', 'Resumes', 'Uploaded by HR'], ['Screen', 'AI screening', 'Skills and experience'], ['Match', 'Role matching', 'Candidate to role'], ['Act', 'Talent team', 'Shortlist and hire']],
      results: [['Lead', 'Team lead and senior full stack']],
      links: [['https://www.skillmatchai.in/', 'skillmatchai.in']],
      note: 'Flow is a simplified illustration.'
    },
    healthcare: {
      name: 'The Health Care', tags: ['AI', 'Healthcare', 'Android'],
      lede: 'Clinic management: appointments, patient summaries and visit reports.',
      role: 'Built with a team; I worked mostly on appointments and the backend',
      platform: 'Android', stack: 'Appointments · Backend · Patient summaries',
      shot: { phones: ['assets/work/careflow-2.jpg', 'assets/work/careflow-1.jpg'] },
      challenge: 'Clinics needed appointments, patient summaries and visit reports in one app.',
      solution: ['Appointments flow.', 'The backend behind it.', 'Built with a team.'],
      flow: [['Book', 'Appointments', 'Schedule visits'], ['Serve', 'Backend', 'APIs and data'], ['Summarise', 'Patient summaries', 'Before the visit'], ['Report', 'Visit reports', 'After the visit']],
      results: [['Live', 'On Google Play']],
      links: [['https://play.google.com/store/apps/details?id=io.xtnd.careflow', 'Google Play']],
      note: 'Store screenshots show the live app; flow is a simplified illustration.'
    }
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function graphSVG(id) {
    var N = id === 'workflow' ? [
      { id: 'a', x: 20, y: 120, w: 150, k: 'TRIGGER', t: 'Webhook', c: '' },
      { id: 'b', x: 210, y: 120, w: 140, k: 'TRANSFORM', t: 'Map fields', c: '' },
      { id: 'c', x: 390, y: 40, w: 150, k: 'CONDITION', t: 'If amount > 0', c: 't' },
      { id: 'd', x: 390, y: 200, w: 150, k: 'LLM', t: 'Classify', c: '' },
      { id: 'e', x: 580, y: 120, w: 150, k: 'HTTP', t: 'Call API', c: '' },
      { id: 'f', x: 770, y: 120, w: 160, k: 'DATABASE', t: 'Write row', c: 't' },
      { id: 'g', x: 770, y: 230, w: 160, k: 'NOTIFY', t: 'Send alert', c: 'h' }
    ] : [
      { id: 'a', x: 20, y: 120, w: 150, k: 'TRIGGER', t: 'New matter', c: '' },
      { id: 'b', x: 210, y: 120, w: 140, k: 'AGENT', t: 'Plan steps', c: 't' },
      { id: 'c', x: 390, y: 40, w: 150, k: 'RAG', t: 'Retrieve + cite', c: '' },
      { id: 'd', x: 390, y: 200, w: 150, k: 'TOOLS', t: 'Call tools', c: '' },
      { id: 'e', x: 580, y: 120, w: 150, k: 'EVAL', t: 'Check output', c: '' },
      { id: 'f', x: 770, y: 120, w: 160, k: 'ROUTING', t: 'Pick model', c: 'h' },
      { id: 'g', x: 770, y: 230, w: 160, k: 'OUTPUT', t: 'Review result', c: 't' }
    ];
    var by = {}; N.forEach(function (n) { by[n.id] = n; });
    function out(n) { return [n.x + n.w, n.y + 26]; }
    function inn(n) { return [n.x, n.y + 26]; }
    function edge(a, b) {
      var p = out(by[a]), q = inn(by[b]), mx = (p[0] + q[0]) / 2;
      return '<path class="cg-edge" d="M' + p[0] + ' ' + p[1] + ' C ' + mx + ' ' + p[1] + ', ' + mx + ' ' + q[1] + ', ' + q[0] + ' ' + q[1] + '"/>';
    }
    var E = [['a', 'b'], ['b', 'c'], ['b', 'd'], ['c', 'e'], ['d', 'e'], ['e', 'f']].map(function (e) { return edge(e[0], e[1]); }).join('');
    E += '<path class="cg-edge" d="M850 172 L850 230"/>';
    var R = N.map(function (n) {
      return '<g class="cg-node ' + n.c + '"><rect x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="52" rx="12"/>' +
        '<text class="cg-k" x="' + (n.x + 14) + '" y="' + (n.y + 20) + '">' + n.k + '</text>' +
        '<text x="' + (n.x + 14) + '" y="' + (n.y + 39) + '">' + esc(n.t) + '</text></g>';
    }).join('');
    var label = id === 'workflow' ? 'Example node graph: a webhook feeds a field mapping step, which branches into a condition and an LLM classifier, then an API call, a database write and an alert.' : 'Agent workflow: a new matter triggers an agent that plans the steps, retrieves cited context with RAG and calls tools, checks its output with evals, routes to the right model, and returns the review result.';
    return '<svg viewBox="0 0 950 300" role="img" aria-label="' + label + '">' + E + R + '</svg>';
  }

  function caseHTML(id) {
    var c = CASES[id]; if (!c) return '';
    var w = $('.pcard[data-id="' + id + '"]');
    var style = w ? w.getAttribute('style') : '';
    var mk = c.shot.mock ? $('.mock-store .mock[data-for="' + id + '"]') : null;
    var shot = mk ? '<div class="case-shot case-mock">' + mk.outerHTML + '</div>' : c.shot.web
      ? '<div class="case-shot"><div class="chrome"><i></i><i></i><i></i><b>' + esc(c.shot.host) + '</b></div><img src="' + c.shot.web + '" alt="Screen from the live ' + esc(c.name) + ' product" width="800" height="450"></div>'
      : '<div class="case-shot phones2">' + c.shot.phones.map(function (s) { return '<img src="' + s + '" alt="Store screenshot of the ' + esc(c.name) + ' app" width="420" height="746">'; }).join('') + '</div>';
    return '' +
      '<button class="case-x" type="button" aria-label="Close case study"><svg><use href="#i-close"/></svg></button>' +
      '<header class="case-hero" style="' + esc(style) + '">' +
        '<div class="case-kick">' + c.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<h2 id="caseTitle">' + esc(c.name) + '</h2>' +
        '<p class="lede">' + esc(c.lede) + '</p>' + shot +
      '</header>' +
      '<div class="case-body">' +
        '<dl class="case-meta"><div><dt>My role</dt><dd>' + esc(c.role) + '</dd></div><div><dt>Platform</dt><dd>' + esc(c.platform) + '</dd></div><div><dt>Stack</dt><dd>' + esc(c.stack) + '</dd></div></dl>' +
        '<div class="case-cols">' +
          '<section class="case-blk"><h3>Challenge</h3><p>' + esc(c.challenge) + '</p></section>' +
          '<section class="case-blk"><h3>Solution</h3><ul>' + c.solution.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>' +
        '</div>' +
        '<section class="case-blk"><h3>Architecture</h3><ol class="flow">' + c.flow.map(function (f, i) {
          return '<li style="--n:' + i + '"><div class="fn" style="transition-delay:' + (120 + i * 110) + 'ms"><span class="k">' + String(i + 1).padStart(2, '0') + ' · ' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b><small>' + esc(f[2]) + '</small></div></li>';
        }).join('') + '</ol></section>' +
        (c.graph ? '<section class="case-blk"><h3>' + esc(c.graph) + '</h3><div class="case-graph">' + graphSVG(id) + '</div></section>' : '') +
        '<section class="case-blk"><h3>Results</h3><div class="case-res">' + c.results.map(function (r) { return '<div><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>'; }).join('') + '</div></section>' +
        '<div class="case-links">' + c.links.map(function (l, i) {
          return '<a class="btn ' + (i ? 'btn-o' : 'btn-p') + '" href="' + esc(l[0]) + '" target="_blank" rel="noopener"><span>' + esc(l[1]) + '</span><svg><use href="#i-ext"/></svg></a>';
        }).join('') + '<span class="case-note">' + esc(c.note) + '</span></div>' +
      '</div>';
  }

  var dlg = $('#case'), dlgIn = $('#caseIn'), opener = null, flowTimer = null;
  function openCase(id, from) {
    if (!dlg || !CASES[id]) return;
    opener = from || document.activeElement;
    dlgIn.innerHTML = caseHTML(id);
    dlgIn.scrollTop = 0;
    dlgIn.setAttribute('data-lenis-prevent', '');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    if (lenis) lenis.stop();
    raf(function () { raf(function () { dlg.classList.add('show'); }); });
    var x = $('.case-x', dlgIn); if (x) { x.addEventListener('click', closeCase); x.focus(); }
    var items = $$('.flow li', dlgIn), k = 0;
    clearInterval(flowTimer);
    if (!RM && items.length) flowTimer = setInterval(function () {
      items.forEach(function (li, i) { li.classList.toggle('hot', i === k); });
      k = (k + 1) % items.length;
    }, 900);
  }
  function closeCase() {
    if (!dlg || !dlg.open) return;
    dlg.classList.remove('show');
    clearInterval(flowTimer);
    setTimeout(function () {
      if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
      if (lenis) lenis.start();
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }, RM ? 0 : 380);
  }
  $$('.cs-btn, .pc-case').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); openCase(b.getAttribute('data-open'), b); });
  });
  if (dlg) {
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); closeCase(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeCase(); });
  }

  /* ---------------- timeline fill ---------------- */
  var tl = $('#tl'), tlFill = $('#tlFill');
  if (tl && tlFill && !RM) {
    if (HAS_GSAP) {
      G.to(tlFill, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 65%', end: 'bottom 65%', scrub: 0.6 } });
    } else {
      window.addEventListener('scroll', function () {
        var r = tl.getBoundingClientRect(), p = (innerHeight * 0.65 - r.top) / r.height;
        tlFill.style.transform = 'scaleY(' + Math.max(0, Math.min(1, p)) + ')';
      }, { passive: true });
    }
  }

  /* ---------------- skills ecosystem ---------------- */
  (function eco() {
    var tabs = $$('.eco-tabs [role="tab"]'), panes = $$('.eco-panes [role="tabpanel"]');
    var nodesWrap = $('.eco-nodes'), linesG = $('.eco-lines');
    if (!tabs.length) return;
    var nodes = [], lines = [];
    tabs.forEach(function (t, i) {
      var a = (-90 + i * (360 / tabs.length)) * Math.PI / 180, R = 37.5;
      var x = 50 + R * Math.cos(a), y = 50 + R * Math.sin(a);
      if (nodesWrap) {
        var n = document.createElement('div');
        n.className = 'eco-node'; n.style.left = x + '%'; n.style.top = y + '%';
        var count = $$('li', document.getElementById(t.getAttribute('aria-controls'))).length;
        n.innerHTML = '<span class="en-ic">' + t.querySelector('svg').outerHTML + '</span><span class="en-l">' + t.textContent.trim() + ' · ' + count + '</span>';
        n.addEventListener('click', function () { select(i, true); });
        nodesWrap.appendChild(n); nodes.push(n);
      }
      if (linesG) {
        var l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        l.setAttribute('x1', 200); l.setAttribute('y1', 200);
        l.setAttribute('x2', (x * 4).toFixed(1)); l.setAttribute('y2', (y * 4).toFixed(1));
        linesG.appendChild(l); lines.push(l);
      }
    });
    function select(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (nodes[k]) nodes[k].classList.toggle('on', on);
        if (lines[k]) lines[k].classList.toggle('on', on);
      });
      panes.forEach(function (p, k) {
        var on = k === i; p.hidden = !on;
        if (on) {
          $$('li', p).forEach(function (li, j) { li.style.setProperty('--i', j); });
          p.classList.remove('anim'); void p.offsetWidth; if (!RM) p.classList.add('anim');
        }
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
        else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        else if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
    select(0);
  })();

  /* ---------------- accordion with height animation ---------------- */
  $$('.acc-i').forEach(function (d) {
    var s = $('summary', d), b = $('.acc-b', d), anim = null;
    if (RM || !b.animate) return;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (anim) anim.cancel();
      if (d.open) {
        anim = b.animate({ height: [b.offsetHeight + 'px', '0px'], opacity: [1, 0] }, { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' });
        anim.onfinish = function () { d.open = false; anim = null; if (HAS_GSAP) ST.refresh(); };
      } else {
        d.open = true;
        var h = b.offsetHeight;
        anim = b.animate({ height: ['0px', h + 'px'], opacity: [0, 1] }, { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
        anim.onfinish = function () { anim = null; if (HAS_GSAP) ST.refresh(); };
      }
    });
  });

  /* ---------------- GSAP: parallax + horizontal process ---------------- */
  if (HAS_GSAP && !RM) {
    $$('[data-speed]').forEach(function (el) {
      var sp = parseFloat(el.getAttribute('data-speed')) || 0;
      var sec = el.closest('section') || el.parentNode;
      G.fromTo(el, { y: -sp * 160 }, { y: sp * 160, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    var pimg = $('.par-img');
    if (pimg) G.fromTo(pimg, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: pimg.closest('.portrait'), start: 'top bottom', end: 'bottom top', scrub: true } });

    // hero content drifts up and fades as you leave it
    G.to('.hero-in', { y: -80, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    var mm = G.matchMedia();
    mm.add('(min-width: 1024px)', function () {
      var sec = $('#process'), trk = $('#procTrack');
      if (!sec || !trk) return;
      sec.classList.add('hscroll');
      function dist() { return Math.max(0, trk.scrollWidth - innerWidth); }
      var tw = G.to(trk, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 }
      });
      return function () {
        tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); sec.classList.remove('hscroll'); G.set(trk, { clearProps: 'transform' });
      };
    });
    if (ST.sort) ST.sort();

    var refresh = function () { ST.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);
  }

  /* ---------------- magnetic buttons ---------------- */
  if (FINE && !RM) $$('.mag').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      b.style.translate = (x * 0.22).toFixed(1) + 'px ' + (y * 0.32).toFixed(1) + 'px';
    });
    b.addEventListener('pointerleave', function () { b.style.translate = '0 0'; });
  });

  /* ---------------- custom cursor (fine pointers only) ---------------- */
  if (FINE && !RM) {
    var cur = $('.cursor'), cd = $('.cursor-dot'), cr = $('.cursor-ring');
    if (cur) {
      doc.classList.add('has-cursor');
      var cx = -100, cy = -100, rx = -100, ry = -100, crid = null;
      function loop() {
        rx += (cx - rx) * 0.18; ry += (cy - ry) * 0.18;
        cd.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
        cr.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
        if (Math.abs(cx - rx) > 0.1 || Math.abs(cy - ry) > 0.1) crid = raf(loop); else crid = null;
      }
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        cx = e.clientX; cy = e.clientY; cur.classList.remove('is-hidden');
        if (!crid) crid = raf(loop);
      }, { passive: true });
      document.addEventListener('pointerover', function (e) {
        var t = e.target;
        var inCase = t.closest && t.closest('.case');
        var view = !inCase && t.closest && t.closest('.pcard') && !t.closest('a,button');
        cur.classList.toggle('is-view', !!view);
        cur.classList.toggle('is-link', !view && !!(t.closest && t.closest('a,button,summary,[role="tab"],.eco-node')));
      });
      document.addEventListener('pointerleave', function () { cur.classList.add('is-hidden'); });
      window.addEventListener('blur', function () { cur.classList.add('is-hidden'); });
    }
  }

  /* ---------------- email: open mail app and copy as a fallback ---------------- */
  var toast = $('#toast'), tTimer = null;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(tTimer); tTimer = setTimeout(function () { toast.classList.remove('on'); }, 2600);
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return Promise.reject();
  }
  $$('[data-mail]').forEach(function (a) {
    a.addEventListener('click', function () {
      var addr = a.getAttribute('data-mail');
      copy(addr).then(function () { say(addr + ' copied'); }, function () { say(addr); });
    });
  });
})();

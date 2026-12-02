/* JKumar Lab — site behaviour (menu, lightbox, publication filters, reveal) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* header shadow on scroll */
  var header = $('.site-header');
  var onScroll = function () { if (header) header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu */
  var toggle = $('.nav-toggle'), nav = $('#site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
    });
  }

  /* "More" dropdown */
  var more = $('.has-more'), moreBtn = $('.more-btn');
  if (more && moreBtn) {
    var setMore = function (open) { more.classList.toggle('open', open); moreBtn.setAttribute('aria-expanded', String(open)); };
    moreBtn.addEventListener('click', function (e) { e.stopPropagation(); setMore(!more.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!more.contains(e.target)) setMore(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMore(false); });
  }

  /* lightbox */
  var triggers = $$('[data-lightbox]');
  if (triggers.length) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    box.innerHTML = '<button class="lb-btn lb-close" aria-label="Close">&times;</button>' +
      '<button class="lb-btn lb-prev" aria-label="Previous image">&#8249;</button>' +
      '<img alt="">' +
      '<button class="lb-btn lb-next" aria-label="Next image">&#8250;</button>';
    document.body.appendChild(box);
    var img = $('img', box), idx = 0, last = null;
    var show = function (i) {
      idx = (i + triggers.length) % triggers.length;
      var t = triggers[idx];
      img.src = t.getAttribute('data-lightbox');
      var inner = $('img', t); img.alt = inner ? inner.alt : '';
    };
    var open = function (i) { last = document.activeElement; show(i); box.classList.add('open'); document.body.style.overflow = 'hidden'; $('.lb-close', box).focus(); };
    var close = function () { box.classList.remove('open'); document.body.style.overflow = ''; if (last) last.focus(); };
    triggers.forEach(function (t, i) { t.addEventListener('click', function () { open(i); }); });
    $('.lb-close', box).addEventListener('click', close);
    $('.lb-prev', box).addEventListener('click', function () { show(idx - 1); });
    $('.lb-next', box).addEventListener('click', function () { show(idx + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    if (triggers.length < 2) { $('.lb-prev', box).hidden = true; $('.lb-next', box).hidden = true; }
  }

  /* home: hero slideshow (changes every 1.5 s) */
  var show = $('.slideshow');
  if (show) {
    var slides = $$('.slide', show), dots = $$('.dot', show), cur = 0, timer = null;
    var go = function (i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-on', k === cur); s.setAttribute('aria-hidden', String(k !== cur)); s.tabIndex = k === cur ? 0 : -1; });
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === cur); d.setAttribute('aria-current', String(k === cur)); });
    };
    var start = function () { clearInterval(timer); timer = setInterval(function () { if (!document.hidden && !document.body.style.overflow) go(cur + 1); }, 1500); };
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); start(); }); });
    slides.forEach(function (s) { var im = $('img', s); if (im) im.loading = 'eager'; });
    go(0); start();
  }

  /* team: expandable bios */
  $$('.member').forEach(function (card) {
    var bio = $('.member-bio', card);
    if (!bio) return;
    requestAnimationFrame(function () {
      if (bio.scrollHeight - bio.clientHeight < 4) return;
      var b = document.createElement('button');
      b.className = 'bio-toggle'; b.type = 'button'; b.textContent = 'Read more';
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () {
        var ex = card.classList.toggle('expanded');
        b.textContent = ex ? 'Show less' : 'Read more';
        b.setAttribute('aria-expanded', String(ex));
      });
      bio.insertAdjacentElement('afterend', b);
    });
  });

  /* publications: filter + search */
  var search = $('#pub-search');
  if (search) {
    var pubs = $$('.pub'), sections = $$('.pub-section'), empty = $('.pub-empty');
    var kind = 'all';
    pubs.forEach(function (p) { var b = $('.pub-body p', p); b.setAttribute('data-html', b.innerHTML); });
    var escRe = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var apply = function () {
      var q = search.value.trim().toLowerCase(), shown = 0;
      pubs.forEach(function (p) {
        var b = $('.pub-body p', p);
        var okKind = kind === 'all' || p.getAttribute('data-kind') === kind;
        var okText = !q || p.textContent.toLowerCase().indexOf(q) !== -1;
        p.hidden = !(okKind && okText);
        b.innerHTML = b.getAttribute('data-html');
        if (q && !p.hidden) {
          var re = new RegExp('(' + escRe(q) + ')(?![^<]*>)', 'gi');
          b.innerHTML = b.innerHTML.replace(re, '<mark>$1</mark>');
        }
        if (!p.hidden) shown++;
      });
      sections.forEach(function (s) { s.hidden = !$$('.pub', s).some(function (p) { return !p.hidden; }); });
      if (empty) empty.hidden = shown !== 0;
    };
    $$('.filter').forEach(function (f) {
      f.addEventListener('click', function () {
        $$('.filter').forEach(function (x) { x.classList.toggle('is-on', x === f); });
        kind = f.getAttribute('data-filter'); apply();
      });
    });
    search.addEventListener('input', apply);
  }

  /* news: filter by type */
  var newsItems = $$('.news-item');
  if (newsItems.length) {
    $$('.news-tools .filter').forEach(function (f) {
      f.addEventListener('click', function () {
        var k = f.getAttribute('data-filter');
        $$('.news-tools .filter').forEach(function (x) { x.classList.toggle('is-on', x === f); });
        newsItems.forEach(function (n) { n.hidden = k !== 'all' && n.getAttribute('data-kind') !== k; });
        $$('.news-year').forEach(function (y) { y.hidden = !$$('.news-item', y).some(function (n) { return !n.hidden; }); });
      });
    });
  }

  /* reveal on scroll */
  var targets = $$('.outcome, .feature, .facility, .member, .pub-section, .alum, .event, .table-wrap, .stat, .office-card, .pi-card');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) { t.classList.add('reveal'); io.observe(t); });
  }
})();

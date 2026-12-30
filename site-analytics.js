(function () {
  'use strict';
  const script = document.currentScript;
  const page = script.dataset.page;
  const site = script.dataset.site;
  if (!page || !site) return;
  const seen = new Set();
  const emit = (name, params = {}) => {
    if (typeof window.gtag === 'function')
      window.gtag('event', name, {site_id: site, page_id: page, ...params});
  };
  const once = (key, name, params) => {
    if (seen.has(key)) return;
    seen.add(key);
    emit(name, params);
  };
  window.siteAnalytics = {emit};
  const slug = s => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 70);
  const sectionSelectors = 'header.hero, .home-hero, .preorder-hero, .read-hero, .wholesale-hero, .thank-you-hero, main section, body > section, #books, #about, #authors, #contact, #true-story, #reader-reactions, #becoming-details';
  const sections = [...new Set(document.querySelectorAll(sectionSelectors))];
  const cards = [...document.querySelectorAll('.option-card, .edition-card, .bundle-card, .kindle-card, .sale-edition')];
  function cardId(card) {
    if (card.dataset.edition) return card.dataset.edition;
    const known = ['harlow-paperback-option','standard-paperback-option','harlow-hardcover-option','standard-hardcover-option','kindle-option'];
    const cls = known.find(c => card.classList.contains(c));
    if (cls) return cls.replace(/-option$/, '').replace(/-/g, '_');
    const title = card.querySelector('h2,h3,h4');
    return slug(title && title.textContent) || 'edition_' + (cards.indexOf(card) + 1);
  }
  const targets = new Map();
  sections.forEach((section, i) => {
    const heading = section.querySelector('h1,h2,h3');
    const id = section.id || slug(heading && heading.textContent) || 'section_' + (i + 1);
    // Observe the heading for tall sections such as the chapter.
    const target = heading || section;
    if (!targets.has(target)) targets.set(target, {section_id: id});
  });
  cards.forEach(card => {
    const edition = cardId(card);
    const params = {section_id: 'edition', edition};
    if (site === 'ajb') params.cover_version = page === 'original' ? 'original' : 'current';
    targets.set(card, params);
    let timer = null, method;
    const start = m => {
      if (timer !== null || seen.has('edition:' + edition)) return;
      method = m;
      timer = setTimeout(() => {
        once('edition:' + edition, 'edition_engagement', {...params, interaction_method: method});
      }, 1000);
    };
    const stop = () => { clearTimeout(timer); timer = null; };
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') start('hover'); });
    card.addEventListener('pointerleave', stop);
    card.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) start('keyboard_focus'); });
    card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget)) stop(); });
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.15 || document.hidden) return;
      const p = targets.get(entry.target);
      once('view:' + p.section_id + ':' + (p.edition || ''), 'section_view', p);
      observer.unobserve(entry.target);
    }), {threshold: 0.15});
    targets.forEach((_, el) => observer.observe(el));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) targets.forEach((p, el) => {
        if (!seen.has('view:' + p.section_id + ':' + (p.edition || ''))) {
          observer.unobserve(el); observer.observe(el);
        }
      });
    });
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('a[href],button');
    if (!el || el.matches('.nav-toggle,[type="submit"],[type="reset"]')) return;
    const href = el.getAttribute('href');
    let url;
    try { url = href ? new URL(href, location.href) : null; } catch (_) { return; }
    const card = el.closest('.option-card,.edition-card,.bundle-card,.kindle-card,.sale-edition');
    if (url && ['buy.stripe.com','checkout.stripe.com'].includes(url.hostname)) {
      emit('begin_checkout', {edition: card ? cardId(card) : el.dataset.analyticsId || 'unknown',
        ...(site === 'ajb' ? {cover_version: page === 'original' ? 'original' : 'current'} : {}),
        transport_type: 'beacon'});
      return;
    }
    const id = el.dataset.analyticsId || slug(el.getAttribute('aria-label') || el.textContent) || (url && slug(url.pathname)) || 'button';
    emit('cta_click', {element_id: id, destination: url ? (url.origin === location.origin ? (url.pathname + url.hash) : url.hostname) : 'button', transport_type: 'beacon'});
  }, true);
  document.addEventListener('submit', e => {
    if (e.target.matches('form')) emit('form_submit', {form_id: e.target.id || 'contact', transport_type: 'beacon'});
  }, true);
  if (page === 'thank_you') emit('thank_you_view');
  if (page === 'read') {
    const chapter = document.querySelector('#chapter-one');
    if (chapter) {
      const progress = () => {
        const rect = chapter.getBoundingClientRect();
        const pct = Math.min(100, Math.max(0, (innerHeight - rect.top) / Math.max(1, rect.height) * 100));
        [25,50,75,90].forEach(n => {
          if (pct >= n) once('chapter:' + n, 'section_view', {section_id:'chapter_progress', progress_percent:n});
        });
      };
      window.addEventListener('scroll', progress, {passive:true});
      window.addEventListener('load', progress);
      progress();
    }
  }
  const milestones = [8,15,30,60];
  let elapsed = 0, started = null, timer = null;
  function pause() {
    if (started !== null) elapsed += performance.now() - started;
    started = null; clearTimeout(timer);
  }
  function tick() {
    const total = elapsed + (started === null ? 0 : performance.now() - started);
    milestones.forEach(n => {
      if (total >= n * 1000) once('time:' + n, page + '_stayed_' + n + '_seconds', {seconds:n});
    });
    const next = milestones.find(n => !seen.has('time:' + n));
    if (next && started !== null) timer = setTimeout(tick, Math.max(10, next * 1000 - total));
  }
  function resume() {
    if (document.hidden || started !== null) return;
    started = performance.now(); tick();
  }
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  resume();
})();

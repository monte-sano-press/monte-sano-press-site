(function () {
  'use strict';
  const {site, page: rawPage} = document.currentScript.dataset;
  const page = site === 'msp' ? 'msp_home' : ({index:'home', thank_you:'thankyou', not_found:'notfound'}[rawPage] || rawPage);
  if (!site || !rawPage || window.__descriptiveAnalyticsV2) return;
  window.__descriptiveAnalyticsV2 = true;
  const seen = new Set();
  function emit(name, params = {}) {
    if (typeof window.gtag === 'function') window.gtag('event', name, {transport_type:'beacon', ...params});
  }
  function once(name, params) {
    if (!name || seen.has(name)) return;
    seen.add(name); emit(name, params);
  }
  window.siteAnalytics = {emit};
  const full = suffix => page + '_' + suffix;
  once(full('arrived'));
  const targets = new Map();
  function watch(el, suffix) {
    if (!el || targets.has(el)) return;
    targets.set(el, full(suffix));
  }
  function select(selector, suffix) { document.querySelectorAll(selector).forEach(el => watch(el, suffix)); }
  function heading(selector, suffix) {
    document.querySelectorAll(selector).forEach(el => watch(el.querySelector('h1,h2,h3') || el, suffix));
  }
  function namedHeading(selector, names) {
    document.querySelectorAll(selector).forEach(el => {
      const key = el.textContent.trim().replace(/\s+/g,' ').toLowerCase();
      if (names[key]) watch(el, 'view_' + names[key]);
    });
  }
  function card(selector, suffix) {
    document.querySelectorAll(selector).forEach(el => {
      watch(el, 'view_' + suffix);
      let timer = null, pointer = false, focused = false;
      function stop() { clearTimeout(timer); timer = null; }
      function start() {
        if (timer !== null || seen.has(full('engage_' + suffix)) || document.hidden) return;
        timer = setTimeout(() => {
          timer = null;
          if (!document.hidden && (pointer || focused)) once(full('engage_' + suffix));
        }, 1000);
      }
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pointer = true; start(); } });
      el.addEventListener('pointerleave', () => { pointer = false; if (!focused) stop(); });
      el.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { focused = true; start(); } });
      el.addEventListener('focusout', e => { if (!el.contains(e.relatedTarget)) { focused = false; if (!pointer) stop(); } });
      document.addEventListener('visibilitychange', () => { if (document.hidden) { pointer = false; focused = false; stop(); } });
    });
  }
  const maps = {
    home: {order_becoming_hero:'click_order_hero',read_chapter_hero:'click_read_hero',join_list_hero:'click_updates_hero',becoming_order_card:'click_order_becoming',becoming_kindle_card:'click_kindle_becoming',read_chapter_bookcard:'click_read_becoming',goodreads_becoming:'click_goodreads_becoming',rebuilding_join_list:'click_updates_rebuilding',rebuilding_book_one:'click_book_one_rebuilding',becoming_spotify_playlist_about:'click_spotify',instagram:'click_instagram_contact'},
    order: {amazon_physical:'click_amazon_print',kindle_order_amazon:'click_kindle',read_chapter_order_midpage:'click_read_mid',contact_form_order_questions:'click_contact',instagram_order_questions:'click_instagram_questions',wholesale_from_order_page:'click_wholesale',order_details_bottom:'click_options_bottom',read_chapter_order_details:'click_read_bottom'},
    bookclub: {bookclub_shop_top:'click_editions_top',bookclub_organizer_top:'click_organizer_top',bookclub_read_sample_mid:'click_read_mid',bookclub_apply_organizer:'click_signup',bookclub_apply_bottom:'click_signup_bottom',bookclub_shop_bottom:'click_editions_bottom',bookclub_read_sample_bottom:'click_read_bottom'},
    wholesale: {wholesale_pricing_top:'click_options_top',about_book_top:'click_story_top',custom_quantity:'click_custom_quantity',wholesale_contact_form:'click_contact',wholesale_instagram_contact:'click_instagram'},
    read: {start_reading_top:'click_start_reading',order_read_top:'click_order_top',order_after_chapter:'click_order_after',join_list_after_chapter:'click_updates_after'},
    original: {hero_shop:'click_shop_hero',story_shop:'click_shop_story'},
    thankyou: {home_thank_you_button:'click_home',instagram_thank_you_questions:'click_instagram'},
    msp_home: {hero_books:'click_books_hero',hero_contact:'click_contact_hero',becoming_author_site:'click_author_site_becoming',becoming_msp_contact:'click_contact_becoming',ajbeckett_site:'click_visit_ajb'}
  };
  const views = {
    home: {'.home-hero':'hero','#books .section-heading':'books','#true-story h2':'true_story','#reader-reactions h2':'reader_reactions','#becoming-details .info-card':'becoming_details','#contact h2':'contact','#about h2':'about'},
    order: {'.preorder-hero':'hero','#order-options .section-heading':'order_options','#order-collectible h2':'character_cards','#read-chapter-one h2':'read_prompt','.preorder-reactions h2':'reader_reactions','.s-band h2':'ordering_info','.s-band h4':'',},
    bookclub: {'.bookclub-hero':'hero','#edition-options h2':'editions','#about-becoming h2':'about_becoming','#club-experience h2':'club_experience','#organizers h2':'organizers','#how-it-works h2':'how_it_works','#bookclub-cta h2':'cta'},
    wholesale: {'.wholesale-hero':'hero','#wholesale-story h2':'story','#bookstore-value h2':'bookstore_value','#wholesale-bundles h2':'bundles','#wholesale-contact h2':'contact'},
    read: {'.read-hero':'hero','.chapter-intro h2':'chapter','.next-chapter-tease h3':'after_chapter'},
    original: {'.sale-hero':'hero','#shop h2':'shop','#true-story h2':'true_story'},
    thankyou: {'.thank-you-hero h1':'confirmation','.thank-you-hero h2':'share'},
    notfound: {'h1':'error'},
    msp_home: {'.hero h1':'hero','#about h2':'about','#about .panel h3':'press_values','#books .section-heading h2':'books','#authors h2':'authors','#contact h2':'contact'}
  };
  Object.entries(views[page] || {}).forEach(([sel,id]) => { if (id) select(sel,'view_' + id); });
  if (page === 'home') {
    document.querySelectorAll('#books .book-card').forEach(el => {
      const h = el.querySelector('h3'); const id = h && h.textContent.trim().toLowerCase();
      if (['becoming','rebuilding'].includes(id)) card('#books .book-card' + (id === 'becoming' ? '#becoming-book' : ':not(#becoming-book)'), id);
    });
    // Register each book once even if the markup uses a different ID.
  }
  if (page === 'msp_home') {
    select('#authors .imprint-card','view_aj_beckett');
    document.querySelectorAll('#books h3').forEach(h => {
      const id = h.textContent.trim().toLowerCase();
      if (['becoming','rebuilding'].includes(id)) {
        const el = h.closest('.featured-book,.forthcoming-mini,.book-card,.panel') || h;
        // The heading is the view target; the surrounding book is the engagement target.
        watch(h,'view_' + id);
        let timer = null, mouse = false, focus = false;
        const stop = () => { clearTimeout(timer); timer = null; };
        const start = () => { if (timer === null && !seen.has(full('engage_' + id))) timer = setTimeout(() => {timer = null; if (!document.hidden && (mouse || focus)) once(full('engage_' + id));},1000); };
        el.addEventListener('pointerenter', e => {if(e.pointerType === 'mouse'){mouse=true;start();}});
        el.addEventListener('pointerleave', () => {mouse=false;if(!focus)stop();});
        el.addEventListener('focusin', e => {if(e.target.matches(':focus-visible')){focus=true;start();}});
        el.addEventListener('focusout', e => {if(!el.contains(e.relatedTarget)){focus=false;if(!mouse)stop();}});
        document.addEventListener('visibilitychange', () => {if(document.hidden){mouse=false;focus=false;stop();}});
      }
    });
  }
  if (page === 'order') {
    namedHeading('.format-heading h3', {'paperback':'paperback','hardcover':'hardcover'});
    ['harlow_paperback','standard_paperback','harlow_hardcover','standard_hardcover'].forEach(id => card('.' + id.replace(/_/g,'-') + '-option',id));
    card('.kindle-option','kindle');
    namedHeading('.s-band h4', {'shipping':'shipping','harlow editions':'harlow_info','amazon & kindle':'amazon_kindle_info','questions':'questions','booksellers':'booksellers'});
    select('.direct-first-note h3','view_direct_support');
    select('.amazon-fallback h3','view_amazon');
  }
  if (page === 'bookclub') {
    card('.edition-card.featured','harlow_paperback');
    card('.edition-card:not(.featured)','bookclub_paperback');
    namedHeading('.benefit-card h3', {'club discount':'club_discount','discussion guide':'discussion_guide','behind-the-book q&a':'author_qa','optional virtual visit':'virtual_visit','signed editions':'signed_editions','harlow edition extras':'harlow_extras'});
    document.querySelectorAll('.process-card h3').forEach((h,i) => watch(h,'view_step_' + ['club_details','club_code','share','discuss'][i]));
  }
  if (page === 'wholesale') {
    card('.edition-card.featured','harlow_edition');
    card('.edition-card:not(.featured)','bookstore_edition');
    document.querySelectorAll('.bundle-card').forEach((bundle,i) => {
      const quantity = [5,10,15][i];
      if (!quantity) return;
      bundle.querySelectorAll('.bundle-edition').forEach((el,j) => cardForElement(el, (j ? 'standard_' : 'harlow_') + quantity));
    });
  }
  function cardForElement(el, suffix) {
    // Give the existing bundle element a stable selector without changing the layout.
    el.dataset.trackingCard = suffix;
    card('[data-tracking-card="' + suffix + '"]',suffix);
  }
  if (page === 'original') ['harlow_paperback','signed_paperback','harlow_hardcover','signed_hardcover'].forEach(id => card('.sale-edition[data-edition="' + id + '"]',id));
  if (page === 'thankyou') {
    select('.support-box h2','view_share');
    select('.small-note','view_questions');
    // Share controls are tracked separately from their result.
    namedHeading('h2,h3', {'questions':'questions'});
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (document.hidden || !entry.isIntersecting) return;
        const needed = Math.min(100, entry.boundingClientRect.height * .25);
        if (entry.intersectionRect.height >= needed && entry.intersectionRect.width > 0) {
          once(targets.get(entry.target)); observer.unobserve(entry.target);
        }
      });
    }, {threshold:[0,.01,.05,.1,.15,.2,.25,.5,1]});
    targets.forEach((_,el) => observer.observe(el));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) targets.forEach((name,el) => {if(!seen.has(name)){observer.unobserve(el);observer.observe(el);}});
    });
  }
  const nav = {books_quick_nav:'books_quick',instagram_quick_nav:'instagram_quick',home_menu_nav:'home',books_menu_nav:'books',order_menu_nav:'order',read_chapter_menu_nav:'read',bookclub_menu_nav:'bookclub',updates_menu_nav:'updates',instagram_menu_nav:'instagram',wholesale_menu_nav:'wholesale'};
  document.addEventListener('click', e => {
    const el = e.target.closest('a[href],button');
    if (!el || el.matches('[type="submit"],[type="reset"]')) return;
    const id = el.dataset.analyticsId || '';
    if (el.closest('nav,.site-nav,.site-header') && (el.matches('.brand') || /brand/.test(id))) { emit(full('click_brand')); return; }
    if (el.matches('.nav-toggle')) { emit(full('click_nav_toggle')); return; }
    if (el.closest('nav') && !id && !el.matches('.brand')) {
      const label = (el.getAttribute('aria-label') || el.textContent).trim().toLowerCase();
      const dest = el.getAttribute('href') || '';
      const navName = label.includes('instagram') || dest.includes('instagram.com') ? 'instagram' :
        ({home:'home',books:el.closest('.nav-quick-links') ? 'books_quick' : 'books','order becoming':'order','read chapter one':'read','book clubs':'bookclub','get updates':'updates',wholesale:'wholesale'})[label];
      if (navName) { emit(full('click_nav_' + navName)); return; }
    }
    if (nav[id]) { emit(full('click_nav_' + nav[id])); return; }
    let url;
    try { url = new URL(el.getAttribute('href') || location.href,location.href); } catch (_) { return; }
    if (['buy.stripe.com','checkout.stripe.com'].includes(url.hostname)) {
      if (page === 'wholesale') {
        const m = /^(harlow|bookstore)_(5|10|15)_copy_bundle$/.exec(id);
        if (m) emit(full('checkout_' + (m[1] === 'bookstore' ? 'standard' : 'harlow') + '_' + m[2]));
        return;
      }
      const edition = id.replace(/^bookclub_/, '') || (el.closest('.sale-edition') || {}).dataset?.edition;
      const valid = ['harlow_paperback','standard_paperback','harlow_hardcover','standard_hardcover','signed_paperback','signed_hardcover'];
      if (page === 'bookclub' && id === 'bookclub_paperback') emit(full('checkout_bookclub_paperback'));
      else if (valid.includes(edition)) emit(full('checkout_' + edition));
      return;
    }
    const mapped = (maps[page] || {})[id];
    if (mapped) { emit(full(mapped)); return; }
    if (page === 'msp_home' && el.closest('nav')) {
      const label = el.textContent.trim().toLowerCase();
      if (['about','books','author','contact'].includes(label)) emit(full('click_nav_' + label));
      return;
    }
    if (el.matches('.brand')) { emit(full('click_brand')); return; }
    if (page === 'home' && el.closest('#true-story')) {
      emit(full(url.pathname === '/read' ? 'click_read_true_story' : 'click_order_true_story')); return;
    }
    if (page === 'home' && el.closest('.status-box') && url.pathname === '/order') {emit(full('click_order_details'));return;}
    if (page === 'home' && url.hostname.includes('montesano-press.com')) {emit(full('click_msp'));return;}
    if (url.hostname.endsWith('instagram.com')) {
      if (page === 'home') {emit(full('click_instagram_contact'));return;}
      if (page === 'order' && el.closest('.harlow-info-box')) {emit(full('click_instagram_personalization'));return;}
    }
    if (['bookclub','read','wholesale','original','thankyou'].includes(page) && url.hostname.includes('montesano-press.com')) emit(full('click_msp'));
    if (page === 'order' && url.hostname.includes('montesano-press.com')) emit(full('click_msp'));
    if (page === 'thankyou' && el.id === 'share-becoming-button') emit(full('click_share'));
    if (page === 'notfound' && el.tagName === 'A') emit(full('click_home'));
  }, true);
  document.addEventListener('submit', e => {
    if (e.target.matches('form.contact-form') && !e.defaultPrevented) emit(full('contact_attempt'));
  });
  if (page === 'notfound') return;
  const milestones = [8,15,30,60];
  let elapsed = 0, started = null, timer = null;
  function pause() { if (started !== null) elapsed += performance.now() - started; started = null; clearTimeout(timer); }
  function tick() {
    const total = elapsed + (started === null ? 0 : performance.now() - started);
    milestones.forEach(n => {if(total >= n*1000) once(full('stayed_' + n + '_seconds'));});
    const next = milestones.find(n => !seen.has(full('stayed_' + n + '_seconds')));
    if (next && started !== null) timer = setTimeout(tick,Math.max(10,next*1000-total));
  }
  function resume() { if (!document.hidden && started === null) {started=performance.now();tick();} }
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',resume);
  resume();
  const chapter = page === 'read' && document.querySelector('.chapter-text');
  const chapterParagraphs = chapter && chapter.querySelectorAll(':scope > p');
  function chapterProgress() {
    if (!chapter) return 0;
    if (!chapterParagraphs.length) return 0;
    const first = chapterParagraphs[0].getBoundingClientRect();
    const last = chapterParagraphs[chapterParagraphs.length-1].getBoundingClientRect();
    return Math.min(100,Math.max(0,(innerHeight-first.top)/Math.max(1,last.bottom-first.top)*100));
  }
  const initialChapter = chapterProgress();
  function scroll() {
    if (document.hidden || window.scrollY <= 0) return;
    if (page !== 'read') {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max > 0) [25,50,75,90].forEach(n => {if(window.scrollY/max*100 >= n) once(full('scroll_' + n));});
    } else {
      const pct = chapterProgress();
      [25,50,75,90].forEach(n => {if(initialChapter < n && pct >= n) once(full('chapter_' + n));});
    }
  }
  window.addEventListener('scroll',scroll,{passive:true});
})();

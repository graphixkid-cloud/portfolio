/* Scroll motion for rickhollandsworth.com (GSAP + ScrollTrigger, self-hosted in assets/js/vendor/).
 *
 * Rules this file keeps:
 *  - Content never depends on it. With JavaScript off, GSAP missing, or "reduce motion" turned on,
 *    every page is the plain, fully visible layout.
 *  - Only transform and opacity are animated (no layout properties), so nothing reflows.
 *  - Native scrolling is never hijacked: no smooth-scroll library, no pinning.
 *  - Reveals play once and stay revealed; scrolling back up never hides text again.
 *  - Hidden-until-revealed content uses opacity only (never visibility:hidden), so it stays in the
 *    accessibility tree and find-in-page; keyboard focus inside an unrevealed block reveals it at once.
 *  - ScrollTrigger.refresh() is never run while the page is scrolling: it restores the old scroll
 *    position and would cancel a smooth in-page jump (that was the Work/About/Contact nav bug).
 *
 *  - Timing comes from the motion tokens in the page's :root (--motion-duration-*, --motion-easing-*).
 *  - The hero intro is CSS (html.hero-in in the <head>); this file only adds the hero's scroll drift.
 *  - Reveals play once per page per browser session: window.__seen (set in the <head>) skips them on a
 *    return visit or a link to a #section, and the content is simply there.
 */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function release() { root.classList.remove('motion'); window.__motion = 'off'; }

  if (reduce || !window.gsap || !window.ScrollTrigger) { release(); return; }

  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  // ScrollTrigger re-measures on "load" by itself, which would cancel a smooth jump the visitor
  // started before the page finished loading. Leave "load" out; refresh() below handles it safely.
  ST.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
  window.__motion = 'on';

  // If anything below throws, show everything rather than leave content faded out.
  try { setup(); } catch (err) {
    gsap.set('.m-anim', { clearProps: 'transform,opacity,visibility' });
    release();
    if (window.console) console.warn('motion.js disabled:', err);
  }

  function setup() {

  // Motion tokens from :root, so the script and the CSS share one source of truth.
  var css = getComputedStyle(root);
  function token(name, fallback) { var v = css.getPropertyValue(name).trim(); return v || fallback; }
  function seconds(name, fallback) { var v = parseFloat(token(name, '')); return (isNaN(v) ? fallback : v) / 1000; }
  // A cubic-bezier() token as a GSAP ease function.
  function bezier(str) {
    var n = (str.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (n.length !== 4) return 'power3.out';
    var x1 = n[0], y1 = n[1], x2 = n[2], y2 = n[3];
    function at(t, a, b) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; }
    return function (x) {
      if (x <= 0 || x >= 1) return x;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (at(t, x1, x2) < x) lo = t; else hi = t; }
      return at(t, y1, y2);
    };
  }
  var SLOW = seconds('--motion-duration-slow', 400);
  var EASE = bezier(token('--motion-easing-enter', 'cubic-bezier(0.23,1,0.32,1)'));
  var RISE = 16, STAGGER = 0.04;
  var seen = !!window.__seen;
  var $ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  // Mark everything we touch so print styles can force it visible.
  function mark(els) { els.forEach(function (el) { el.classList.add('m-anim'); }); return els; }

  /* Reveal a group of elements when the first of them scrolls into view: slow + enter, at most a
     16px rise, 40ms apart. Skipped on a return visit. CSS transitions are paused while GSAP runs (.m-run). */
  function reveal(els, opts) {
    if (seen) return;
    els = mark(els.filter(Boolean));
    if (!els.length) return;
    opts = opts || {};
    els.forEach(function (el) { el.classList.add('m-run'); });
    gsap.from(els, {
      opacity: 0,
      y: Math.min(opts.y == null ? RISE : opts.y, RISE),
      duration: SLOW,
      ease: EASE,
      stagger: Math.min(opts.stagger == null ? STAGGER : opts.stagger, STAGGER),
      clearProps: 'transform,opacity',
      onComplete: function () { els.forEach(function (el) { el.classList.remove('m-run'); }); },
      scrollTrigger: { trigger: opts.trigger || els[0], start: opts.start || 'top 85%', once: true }
    });
  }

  /* Image eases from slightly zoomed to rest as it travels through the viewport. */
  function settle(img, from) {
    if (!img) return;
    mark([img]);
    gsap.fromTo(img, { scale: from || 1.08 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: img.closest('.shot') || img, start: 'top bottom', end: 'center 45%', scrub: 0.6 }
    });
  }

  /* ---------- Hero (home page) ---------- */
  // The intro itself is CSS (see html.hero-in); the stats arrive as final numbers, never counted up.
  root.classList.remove('motion');
  var hero = document.querySelector('.hero .wrap');
  if (hero) {
    // As the hero scrolls away its content drifts up and dims a little (scrubbed to the scrollbar).
    gsap.to(hero, {
      y: -60, opacity: 0.35, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.5 }
    });
  }

  /* ---------- Client logos ---------- */
  reveal($('.clients .label, .clients img'), { y: 14, stagger: 0.06, start: 'top 92%' });

  /* ---------- Section heads ---------- */
  $('.section-head').forEach(function (head) { reveal($(':scope > *', head), { y: 24, stagger: 0.1 }); });

  /* ---------- Case studies (home cards and case pages) ---------- */
  $('.case').forEach(function (cs) {
    var summary = cs.querySelector('.case-summary');
    if (summary) reveal($(':scope > *', summary), { y: 28, stagger: 0.09 });
    var heroShot = cs.querySelector('.case-hero .shot');
    if (heroShot) {
      reveal([heroShot], { start: 'top 90%' });
      settle(heroShot.querySelector('img, video'), 1.1);
    }
    reveal($('.meta > div', cs), { y: 20, stagger: 0.07 });
    $('.case-block', cs).forEach(function (block) {
      var items = $('.decisions > li', block);
      reveal($(':scope > h4, :scope > p', block), { y: 24 });
      if (items.length) reveal(items, { y: 30, stagger: 0.07, trigger: items[0] });
    });
    $('.case-strip .shot', cs).forEach(function (shot) {
      reveal([shot], { y: 40, start: 'top 90%' });
      settle(shot.querySelector('img, video'), 1.06);
    });
    var links = cs.querySelector('.case-links');
    if (links) reveal([links], { y: 16 });
  });

  /* ---------- Earlier work, about, recommendations, contact ---------- */
  reveal($('.earlier > div, .earlier li'), { y: 20, stagger: 0.06 });

  var portrait = document.querySelector('.about > img');
  if (portrait) {
    reveal([portrait]);
    reveal($('.about .bio > p'), { y: 24, stagger: 0.1, trigger: portrait });
    reveal($('.about .facts > div'), { y: 20, stagger: 0.08 });
  }

  // Recommendations come in a row at a time as they reach the viewport.
  // The ones inside "Show more" (<details>) fade in when it opens instead.
  var recs = mark($('.rec').filter(function (r) { return !r.closest('details'); }));
  $('details.recs-expand').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) {
        var inner = mark($('.rec', d));
        gsap.fromTo(inner, { opacity: 0, y: RISE }, { opacity: 1, y: 0, duration: SLOW, ease: EASE, stagger: STAGGER, clearProps: 'transform,opacity' });
      }
      refresh(); // the page got taller or shorter; re-measure everything below
    });
  });
  if (recs.length && !seen) {
    gsap.set(recs, { opacity: 0, y: RISE });
    ST.batch(recs, {
      start: 'top 90%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: SLOW, ease: EASE, stagger: STAGGER, clearProps: 'transform,opacity' });
      }
    });
  }

  var contact = document.querySelector('.contact .wrap');
  if (contact) reveal($(':scope > h2, :scope > .sub, :scope > dl > div', contact), { y: 30, stagger: 0.08 });

  /* ---------- Reading progress (case-study and resource pages) ---------- */
  if (document.querySelector('main article.case') && !document.querySelector('.hero')) {
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    gsap.fromTo(bar, { scaleX: 0 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 }
    });
  }

  // Images and fonts change page height after load; re-measure so triggers fire in the right place.
  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

  // Keyboard users: tabbing into a block that hasn't scrolled into its reveal yet shows it at once,
  // so a focused link is never invisible.
  document.addEventListener('focusin', function (e) {
    for (var el = e.target; el && el !== document.body; el = el.parentElement) {
      if (!el.classList || !el.classList.contains('m-anim')) continue;
      gsap.getTweensOf(el).forEach(function (t) { if (!t.scrollTrigger || !t.scrollTrigger.vars.scrub) t.progress(1); });
      if (parseFloat(getComputedStyle(el).opacity) < 1 && !el.closest('.hero')) gsap.set(el, { clearProps: 'transform,opacity' });
    }
  });
  }

  // Re-measure, but never mid-scroll: refresh() puts the scroll position back where it started,
  // which cancels a smooth jump to #work, #about or #contact. Wait until scrolling settles.
  var lastScroll = 0;
  window.addEventListener('scroll', function () { lastScroll = Date.now(); }, { passive: true });
  function refresh() {
    if (Date.now() - lastScroll < 200) { setTimeout(refresh, 250); return; }
    ST.refresh();
    realign();
  }

  // Opened from a direct link (rickhollandsworth.com/#about): fonts and images arriving can shift the
  // section after the browser has jumped to it. Until the visitor scrolls, clicks or types themselves,
  // keep the linked section lined up under the header.
  var userMoved = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, function () { userMoved = true; }, { passive: true, once: true });
  });
  function realign() {
    if (userMoved || location.hash.length < 2) return;
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
})();

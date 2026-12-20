// Motion layer. Content never depends on this file: without it, or with reduced motion,
// every element is already in its finished state. The 3D globe lives in js/globe.js.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  // 1. Reveal on first view; items that enter together are staggered.
  var reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.transitionDelay = (n++ * 90) + 'ms';
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  // 2. Project motion graphics only play while on screen (CSS and the SVG's own animations).
  var vizzes = document.querySelectorAll('[data-viz]');
  function setPlaying(el, on) {
    el.classList.toggle('is-playing', on && !reduce.matches);
    el.querySelectorAll('svg').forEach(function (svg) {
      if (!svg.pauseAnimations) return;
      if (on && !reduce.matches) svg.unpauseAnimations(); else svg.pauseAnimations();
    });
  }
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { setPlaying(e.target, e.isIntersecting); });
    }, { threshold: 0.2 });
    vizzes.forEach(function (el) { setPlaying(el, false); vio.observe(el); });
  }

  // 3. Cards lean toward the pointer (desktop mouse only).
  vizzes.forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      if (!fine.matches || reduce.matches) return;
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg) scale(1.015)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  });

  // 4. Header: transparent over the hero, solid after it; hides on the way down.
  var header = document.querySelector('.site-header');
  var hero = document.querySelector('.hero');
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      if (header) {
        header.classList.toggle('is-solid', y > 40);
        var down = y > lastY && y > 400 && !header.contains(document.activeElement);
        header.classList.toggle('is-hidden', down);
      }
      if (hero && !reduce.matches && y < window.innerHeight * 1.2) hero.style.setProperty('--scroll', y.toFixed(0));
      lastY = y;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  onScroll();
})();

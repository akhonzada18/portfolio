// Small, dependency-free motion layer. Content never depends on this file:
// without it (or with reduced motion) every element is already in its final state.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 1. Reveal each section's one animation the first time it is on screen.
  var targets = document.querySelectorAll('[data-motion]');
  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.15 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  }

  // 2. Header hides while scrolling down and returns on the way up.
  var header = document.querySelector('.site-header');
  var lastY = window.scrollY;

  // 3. Live streaming: the playhead follows the scroll through the section.
  var playback = document.querySelector('[data-motion="playback"]');
  var stages = playback ? playback.querySelectorAll('.stages li') : [];

  function setPlayhead() {
    if (!playback) return;
    if (reduce.matches) {
      playback.style.setProperty('--p', 1);
      stages.forEach(function (li) { li.classList.add('is-on'); });
      return;
    }
    var line = playback.querySelector('.playhead') || playback;
    var top = line.getBoundingClientRect().top;
    var vh = window.innerHeight;
    // 0 when the playhead line enters at 90% of the viewport, 1 when it reaches 40%.
    var p = (vh * 0.9 - top) / (vh * 0.5);
    p = Math.min(1, Math.max(0, p));
    playback.style.setProperty('--p', p.toFixed(3));
    stages.forEach(function (li, i) { li.classList.toggle('is-on', p >= i / stages.length + 0.02 || p === 1); });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      if (header) {
        var down = y > lastY && y > 160;
        var focusInside = header.contains(document.activeElement);
        header.classList.toggle('is-hidden', down && !focusInside);
      }
      lastY = y;
      setPlayhead();
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', setPlayhead);
  if (reduce.addEventListener) reduce.addEventListener('change', setPlayhead);
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  setPlayhead();
})();

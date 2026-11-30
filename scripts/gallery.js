// Full-width photo strip: drifts on its own, loops seamlessly, and can be
// dragged, swiped, scrolled or stepped with the arrow buttons.
(function () {
  var gallery = document.querySelector('.gallery');
  if (!gallery) return;
  var view = gallery.querySelector('.gallery-viewport');
  var set = view.querySelector('.gallery-set');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Two copies of the photos so the strip can wrap without a visible seam.
  var originals = Array.prototype.slice.call(set.children);
  originals.forEach(function (li) {
    var copy = li.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelector('img').alt = '';
    set.appendChild(copy);
  });

  function loopWidth() { return set.scrollWidth / 2; }
  function wrap() {
    var w = loopWidth();
    if (w <= 0) return;
    if (view.scrollLeft >= w) view.scrollLeft -= w;
    else if (view.scrollLeft <= 0) view.scrollLeft += w;
  }

  var paused = false, resumeAt = 0, pos = 0, last = 0, speed = 40; // px per second
  function hold(ms) { resumeAt = performance.now() + ms; }

  function tick(now) {
    if (last && !paused && now > resumeAt && !reduce) {
      // Track position as a float: browsers round scrollLeft, which would
      // swallow sub-pixel steps and stall the drift.
      if (Math.abs(view.scrollLeft - pos) > 2) pos = view.scrollLeft;
      pos += speed * Math.min(now - last, 100) / 1000;
      var w = loopWidth();
      if (w > 0 && pos >= w) pos -= w;
      view.scrollLeft = pos;
    }
    last = now;
    requestAnimationFrame(tick);
  }

  view.addEventListener('scroll', wrap, { passive: true });
  gallery.addEventListener('mouseenter', function () { paused = true; });
  gallery.addEventListener('mouseleave', function () { paused = false; });
  view.addEventListener('touchstart', function () { hold(4000); }, { passive: true });
  view.addEventListener('wheel', function () { hold(3000); }, { passive: true });

  // Mouse drag
  var dragging = false, startX = 0, startLeft = 0;
  view.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse') return;
    dragging = true; startX = e.clientX; startLeft = view.scrollLeft;
    view.classList.add('dragging');
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    view.scrollLeft = startLeft - (e.clientX - startX);
  });
  function endDrag() { dragging = false; view.classList.remove('dragging'); hold(2000); }
  view.addEventListener('pointerup', endDrag);
  view.addEventListener('pointercancel', endDrag);

  function step(dir) {
    hold(3000);
    view.scrollBy({ left: dir * view.clientWidth * 0.6, behavior: reduce ? 'auto' : 'smooth' });
  }
  gallery.querySelector('.gallery-prev').addEventListener('click', function () { step(-1); });
  gallery.querySelector('.gallery-next').addEventListener('click', function () { step(1); });
  view.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  window.addEventListener('load', function () {
    view.scrollLeft = pos = 1; // start inside the loop so leftward browsing works at once
    requestAnimationFrame(tick);
  });
})();

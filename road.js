// The car rolls in, then moves along the road as the page scrolls
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cars = [].slice.call(document.querySelectorAll('.car')).map(function (car) {
    return { car: car, scene: car.closest('.scene'), wheels: car.querySelectorAll('.wheel'), x: null };
  });
  function place(item) {
    var box = item.scene.getBoundingClientRect();
    var wide = item.car.offsetWidth;
    var edge = innerWidth > 860 ? 40 : 20;
    // From the left edge when the scene is at rest to the right one when it has gone by
    var gone = item.scene.classList.contains('night')
      ? (innerHeight - box.top) / Math.min(box.height, innerHeight) - 0.35
      : -box.top / (box.height * 0.8);
    gone = still ? 0.08 : Math.max(0, Math.min(1, gone));
    return edge + gone * (box.width - 2 * edge - wide);
  }
  function show(item, x) {
    item.x = x;
    item.car.style.transform = 'translateX(' + x + 'px)';
    var turn = x / (Math.PI * item.car.offsetWidth * 0.144) * 360;
    item.wheels.forEach(function (wheel) { wheel.style.transform = 'rotate(' + turn + 'deg)'; });
  }
  var running = false;
  var last = 0;
  function step(now) {
    var moving = false;
    // The same speed on every screen, however often it draws
    var part = 1 - Math.exp(-Math.min(last ? now - last : 16, 1000) / 230);
    last = now;
    cars.forEach(function (item) {
      var aim = place(item);
      var next = item.x + (aim - item.x) * part;
      if (Math.abs(aim - next) < 0.4) next = aim; else moving = true;
      show(item, next);
    });
    running = moving;
    if (moving) requestAnimationFrame(step);
  }
  function start() { if (!running) { running = true; last = 0; requestAnimationFrame(step); } }
  cars.forEach(function (item) { show(item, still ? place(item) : -item.car.offsetWidth - 40); });
  start();
  if (!still) addEventListener('scroll', start, { passive: true });
  addEventListener('resize', start);
})();

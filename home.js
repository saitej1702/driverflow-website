var $ = function (id) { return document.getElementById(id); };
var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
var clamp = function (n) { return Math.max(0, Math.min(1, n)); };

// The drive across the city, with what it adds up to
(function () {
  var routes = Array.prototype.slice.call(document.querySelectorAll('.route'));
  function draw(at) {
    routes.forEach(function (route) {
      if (!route.getClientRects().length) return;
      var line = route.querySelector('.line'), length = line.getTotalLength(), point = line.getPointAtLength(length * at);
      route.querySelectorAll('path').forEach(function (path) { path.style.strokeDasharray = length * at + ' ' + length; });
      route.querySelector('.car').setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
    });
    var seconds = Math.round(780 * at), miles = 8.6 * at;
    $('miles').textContent = miles.toFixed(1);
    $('time').textContent = Math.floor(seconds / 60) + ':' + ('0' + seconds % 60).slice(-2);
    $('worth').textContent = '$' + (miles * 0.76).toFixed(2);
  }
  var done = calm;
  draw(calm ? 1 : 0);
  addEventListener('resize', function () { if (done) draw(1); });
  if (calm) return;
  var from;
  requestAnimationFrame(function step(now) {
    from = from || now + 500;
    var at = clamp((now - from) / 9000);
    draw(at < 0.5 ? 2 * at * at : 1 - 2 * (1 - at) * (1 - at));
    if (at < 1) requestAnimationFrame(step); else done = true;
  });
})();

// A year's earnings lose their costs, once, when they come into view
(function () {
  var year = $('year'), bar = $('bar'), earned = 54646.72;
  if (calm || !('IntersectionObserver' in window)) return;
  var costs = [
    { key: '.fees', amount: 9975.75, start: 700, takes: 1000, name: 'After app fees' },
    { key: '.vehicle', amount: 15003.62, start: 2000, takes: 1200, name: 'After the vehicle' },
    { key: '.other', amount: 972.7, start: 3500, takes: 600, name: 'Kept' }
  ];
  function draw(time) {
    var left = earned, name = 'Earned';
    costs.forEach(function (cost) {
      var part = clamp((time - cost.start) / cost.takes);
      left -= cost.amount * (part < 0.5 ? 4 * part * part * part : 1 - Math.pow(2 - 2 * part, 3) / 2);
      if (part > 0) year.querySelector(cost.key).classList.add('out');
      if (part > 0) name = cost.name;
    });
    if (time >= 4100) year.querySelector('.kept').classList.add('out');
    var parts = left.toFixed(2).split('.');
    bar.style.setProperty('--left', left / earned);
    $('stage').textContent = name;
    $('sum').firstChild.data = '$' + Number(parts[0]).toLocaleString('en-US');
    $('sum').lastChild.textContent = '.' + parts[1];
  }
  year.classList.add('moves');
  draw(0);
  var seen = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    seen.disconnect();
    var from;
    requestAnimationFrame(function step(now) {
      from = from || now;
      draw(now - from);
      if (now - from < 4200) requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  seen.observe(bar);
})();

// The phone shows the screen of the step in the middle of the page
(function () {
  var steps = Array.prototype.slice.call(document.querySelectorAll('.day li')), stage = document.querySelector('.stage');
  function show(step) {
    var chosen = steps.indexOf(step);
    steps.forEach(function (other) { other.classList.toggle('on', other === step); });
    stage.querySelectorAll('.phone img').forEach(function (screen, i) { screen.classList.toggle('on', i === chosen); });
    stage.classList.toggle('first', chosen === 0);
  }
  show(steps[0]);
  if (!('IntersectionObserver' in window)) return;
  var middle = new IntersectionObserver(function (seen) {
    seen.forEach(function (entry) { if (entry.isIntersecting) show(entry.target); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  steps.forEach(function (step) { middle.observe(step); });
})();

// United States or Canada
(function () {
  var zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  var buttons = document.querySelectorAll('[data-country]');
  function choose(country) {
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.country === country)); });
    document.querySelectorAll('[data-for]').forEach(function (part) { part.hidden = part.dataset.for !== country; });
  }
  buttons.forEach(function (button) { button.addEventListener('click', function () { choose(button.dataset.country); }); });
  if (/-CA$/.test(navigator.language) || /Toronto|Montreal|Vancouver|Edmonton|Calgary|Winnipeg|Regina|Halifax|Moncton|St_Johns|Whitehorse|Yellowknife/.test(zone)) choose('CA');
})();

// The drawings move once, when they come into view
(function () {
  var section = document.querySelector('.also');
  if (calm || !('IntersectionObserver' in window)) return;
  section.classList.add('moves');
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('seen');
      seen.unobserve(entry.target);
    });
  }, { threshold: 0.5 });
  section.querySelectorAll('.kit li').forEach(function (item) { seen.observe(item); });
})();

// On phones the day and the drawings are swiped, with a mark for each step
document.querySelectorAll('.day ol, .kit').forEach(function (list) {
  var steps = document.createElement('div'), items = Array.prototype.slice.call(list.children), stops = [];
  steps.className = 'steps';
  list.before(steps);
  function mark() {
    var end = list.scrollWidth - list.clientWidth, now = 0;
    stops.forEach(function (stop, i) { if (Math.abs(stop - list.scrollLeft) < Math.abs(stops[now] - list.scrollLeft)) now = i; });
    if (list.scrollLeft >= end - 2) now = stops.length - 1;
    Array.prototype.forEach.call(steps.children, function (button, i) { if (i === now) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current'); });
  }
  function lay() {
    steps.textContent = '';
    stops = [];
    steps.hidden = list.scrollWidth <= list.clientWidth + 2 || getComputedStyle(list).overflowX !== 'auto';
    if (steps.hidden) return;
    items.forEach(function (item) {
      var stop = item.offsetLeft - items[0].offsetLeft;
      if (stops.indexOf(stop) >= 0) return;
      stops.push(stop);
      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', item.querySelector('h3').textContent);
      button.addEventListener('click', function () { list.scrollTo({ left: stop, behavior: calm ? 'auto' : 'smooth' }); });
      steps.append(button);
    });
    mark();
  }
  lay();
  addEventListener('resize', lay);
  list.addEventListener('scroll', mark, { passive: true });
  // The next pictures are ready before the first swipe
  if ('IntersectionObserver' in window) new IntersectionObserver(function (seen, near) {
    if (!seen[0].isIntersecting) return;
    near.disconnect();
    if (!steps.hidden) list.querySelectorAll('img').forEach(function (image) { image.loading = 'eager'; });
  }, { rootMargin: '600px' }).observe(list);
});

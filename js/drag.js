// Only in the phone that computers show the demo in (phone.html): the mouse works like a finger. Drag to scroll the page, a row or a
// drawer, let go to glide on. js/phone.js loads this. A real phone scrolls by itself and never gets here.
(() => {
  const html = document.documentElement;
  const START = 6; // px: less than this is a click
  const FLICK = 300; // px per second: slower than this counts as letting go, and the nearest stop wins (as in demo.js)
  const GLIDE = 0.325; // seconds: how long a free glide keeps its speed
  const PULL = 20; // how hard a stop pulls, per second (as in demo.js)
  let press = null; // the mouse button is down
  let glide = null; // something is still moving
  let dragged = false; // the click that follows a drag does not count

  // What moves: the nearest thing around the pointer that scrolls this way, else the page. Nothing behind an open drawer.
  const scrollerAt = (target, axis) => {
    const [size, room, flow] = axis === 'x' ? ['scrollWidth', 'clientWidth', 'overflowX'] : ['scrollHeight', 'clientHeight', 'overflowY'];
    for (let element = target; element && element !== document.body && element !== html; element = element.parentElement) {
      if (element[size] - element[room] > 2 && /auto|scroll/.test(getComputedStyle(element)[flow])) return element;
      if (element.matches('dialog')) return null;
    }
    return axis === 'y' && !document.querySelector('dialog[open]') ? html : null;
  };
  const placeOf = ({ box, axis }) => (axis === 'x' ? box.scrollLeft : box.scrollTop);
  const moveTo = ({ box, axis }, place) => box.scrollTo({ [axis === 'x' ? 'left' : 'top']: place, behavior: 'instant' });
  const snap = ({ box }, yes) => (box.style.scrollSnapType = yes ? '' : 'none');

  // Whether this moves along with the box. What lies still beside or above it does not: the bottom bar, the header, a drawer's close button.
  const movesWith = (target, { box }) => {
    let element = target;
    while (element && element !== box && !/fixed|sticky/.test(getComputedStyle(element).position)) element = element.parentElement;
    return element === box;
  };

  // Where it comes to rest. The browser knows its own stops: try a place, and see where it puts the page. Nobody sees this, it
  // all happens between two pictures.
  const findRest = (move, speed) => {
    const from = placeOf(move);
    const way = Math.abs(speed) < FLICK ? 0 : Math.sign(speed);
    const far = way ? Math.abs(speed) * GLIDE : 0;
    const room = move.axis === 'x' ? move.box.clientWidth : move.box.clientHeight;
    snap(move, true);
    const stops = getComputedStyle(move.box).scrollSnapType !== 'none';
    const tryAt = (place) => {
      moveTo(move, place);
      return placeOf(move);
    };
    let rest = tryAt(from + way * far);
    let held = stops; // by a stop, not just out of speed
    if (stops && way) { // the next stop, however hard the flick; between stops, where the page is free, as far as the flick goes
      let free = null;
      for (let step = 24; step < Math.max(far, room * 1.5); step += 24) {
        const place = tryAt(from + way * step);
        if (way * (place - from) < 1) continue; // still held by the stop behind
        if (Math.abs(place - (from + way * step)) > 1) { // a stop ahead
          rest = place;
          free = null;
          break;
        }
        if (step > far) break;
        free = place;
      }
      rest = free ?? rest;
      held = free === null;
    }
    snap(move, false);
    moveTo(move, from);
    return { rest, held };
  };

  const stop = () => {
    if (!glide) return;
    cancelAnimationFrame(glide.frame);
    snap(glide, true);
    glide = null;
  };
  const letGlide = (move, speed) => {
    const { rest, held } = findRest(move, speed);
    const away = placeOf(move) - rest;
    if (!away && !speed) return snap(move, true); // it is there already: nothing to glide, and below this would be 0 / 0
    const pull = held ? PULL : Math.min(PULL, Math.max(1 / GLIDE, Math.abs(speed / away))); // near the end of a drawer or a page it slows down sooner
    let push = speed + pull * away; // a spring that never swings past
    if (push * away < 0) push = 0;
    const began = performance.now();
    glide = move;
    const step = (now) => {
      const time = Math.max(0, now - began) / 1000;
      const left = (away + push * time) * Math.exp(-pull * time);
      const arrived = Math.abs(left) < 1;
      move.left = left;
      moveTo(move, arrived ? rest : rest + left);
      if (arrived) stop();
      else glide.frame = requestAnimationFrame(step);
    };
    glide.frame = requestAnimationFrame(step);
  };

  addEventListener('pointerdown', (event) => {
    dragged = false;
    if (event.pointerType !== 'mouse' || event.button || event.target.closest('select, textarea, input:not([type="radio"], [type="checkbox"])')) return;
    press = { target: event.target, x: event.clientX, y: event.clientY, caught: glide };
    if (!glide) return;
    cancelAnimationFrame(glide.frame);
    dragged = Math.abs(glide.left) > 8 && movesWith(event.target, glide); // a hand on something that moves holds it, and does not press what is under it. The last few px do not count.
    glide = null;
  }, true);

  addEventListener('pointermove', (event) => {
    if (!press || event.pointerType !== 'mouse') return;
    if (!event.buttons) return letGo(event);
    const by = { x: event.clientX - press.x, y: event.clientY - press.y };
    if (!press.axis) {
      if (Math.hypot(by.x, by.y) < START) return;
      press.axis = Math.abs(by.x) > Math.abs(by.y) ? 'x' : 'y';
      press.box = scrollerAt(press.target, press.axis);
      if (press.caught && press.caught.box !== press.box) snap(press.caught, true);
      dragged = true;
      html.setPointerCapture(event.pointerId); // also outside the phone
      if (!press.box) return;
      snap(press, false);
      press.from = placeOf(press);
      press.start = by[press.axis]; // no jump by the first few px
      press.path = [];
    }
    if (!press.box) return;
    moveTo(press, press.from - (by[press.axis] - press.start));
    press.path.push([event.timeStamp, event[press.axis === 'x' ? 'clientX' : 'clientY']]);
  }, true);

  const letGo = (event) => {
    if (!press) return;
    const { box, axis, path, caught } = press;
    press = null;
    if (!axis) return caught && letGlide(caught, 0);
    if (!box) return;
    // The speed over the last 100ms, unless the mouse had come to rest
    const last = path.at(-1);
    const first = last && path.find(([when]) => last[0] - when < 100);
    const speed = !last || first === last || event.timeStamp - last[0] > 100 ? 0 : (-(last[1] - first[1]) / (last[0] - first[0])) * 1000;
    letGlide({ box, axis }, Number.isFinite(speed) ? speed : 0);
  };
  addEventListener('pointerup', letGo, true);
  addEventListener('pointercancel', letGo, true);
  addEventListener('wheel', stop, { capture: true, passive: true });
  addEventListener('keydown', stop, true);
  addEventListener('dragstart', (event) => event.preventDefault(), true); // no picture or link hangs on the pointer
  addEventListener('click', (event) => { // detail 0: pressed with the keyboard
    if (!dragged || !event.detail) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
})();

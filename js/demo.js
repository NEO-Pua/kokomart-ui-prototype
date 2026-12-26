// Small behaviours for the demo, on every page. Nothing is sent; only the cart is kept, in this browser.
const $ = (selector) => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The focus ring is for whoever uses the keyboard: none until a key is pressed, and none again after a tap or a click (parts.css)
const touched = (yes) => document.documentElement.classList.toggle('is-touched', yes);
touched(true);
addEventListener('pointerdown', () => touched(true), true);
addEventListener('keydown', () => touched(false), true);

// What Safari on iPhone takes the colour behind its address bar from (parts.css)
[document.body, $('#cart')].forEach((place) => place?.append(Object.assign(document.createElement('div'), { className: 'ground' })));

// Header: once the page is underneath, tuck the logo row away (phones) or add a shadow (tablets)
const header = $('.header');
const bar = $('.bar'); // checkout, login and sign-up have this in place of the header
const sheet = $('.sheet'); // cart, checkout and the like have none: there the logo row simply scrolls away
const pageReachedHeader = () => (sheet ? sheet.getBoundingClientRect().top <= 60 : scrollY > Math.max(4, header.offsetHeight - 60));
const dockHeader = () => {
  bar?.classList.toggle('is-docked', scrollY > 4);
  if (!header) return;
  header.classList.toggle('is-docked', pageReachedHeader());
  if (!sheet) return;
  // The sheet's shadow grows while it rises over the banner: 0 at the top of the page, 1 where it meets the header
  const rise = Math.min(1, Math.max(0, scrollY / (sheet.offsetTop - header.offsetHeight)));
  sheet.style.setProperty('--rise', rise.toFixed(3));
};
// Who is logged in sees that in the header of every page. frame.js does this for the pages in pages/, and here it is for index.html.
const login = $('.header__login[href$="login.html"]');
try {
  if (login && localStorage.getItem('kokomart-demo-login')) {
    login.href = login.href.replace('login.html', 'account.html');
    login.ariaLabel = login.lastElementChild.textContent = 'マイページ';
    document.querySelectorAll('#menu .member-link').forEach((link) => (link.hidden = !link.hidden)); // the customer in place of the way to log in
  }
} catch {}
addEventListener('scroll', dockHeader, { passive: true });
dockHeader();

// Hero: swiped by hand, and moves on by itself every 5 seconds while it can be seen.
// A product's photos (.gallery) swipe in the same way, but only when somebody swipes them.
const track = $('.hero__track');
const dots = [...document.querySelectorAll('.hero__dots i')];
const currentSlide = () => Math.round(track.scrollLeft / track.clientWidth);
track?.addEventListener('scroll', () => dots.forEach((dot, i) => dot.classList.toggle('is-on', i === currentSlide())), { passive: true });

let timer;
const restartTimer = () => {
  clearInterval(timer);
  timer = setInterval(() => {
    if (document.hidden || pageReachedHeader() || $('.drawer[open]') || track.matches(':hover, :focus-within')) return;
    track.scrollTo({ left: ((currentSlide() + 1) % dots.length) * track.clientWidth, behavior: 'smooth' });
  }, 5000);
};
if (track && !track.matches('.gallery') && !reducedMotion) {
  restartTimer();
  track.addEventListener('touchstart', restartTimer, { passive: true });
}

// Rows that swipe. A mouse gets arrows, which move on by as many cards as fit.
// Products move four at a time, and get dots below that tell which four are showing.
const swipeTo = (row, left) => row.scrollTo({ left, behavior: reducedMotion ? 'instant' : 'smooth' });
const cardStep = (row) => { // to the next card beside the first; in two rows the second card is the one below
  const [first, ...others] = row.children;
  return others.find((card) => card.offsetLeft > first.offsetLeft).offsetLeft - first.offsetLeft;
};
const atEnd = (row) => row.scrollLeft >= row.scrollWidth - row.clientWidth - 2;
document.querySelectorAll('.swipe__track').forEach((row) => {
  const [back, next] = ['back', 'next'].map((way) => {
    const button = document.createElement('button');
    button.className = `swipe__arrow swipe__arrow--${way} float`;
    button.innerHTML = '<i class="icon icon-arrow"></i>';
    button.tabIndex = -1; // a keyboard moves through the cards themselves
    button.setAttribute('aria-hidden', 'true');
    button.addEventListener('click', () => {
      const cards = Math.max(1, Math.floor(row.clientWidth / cardStep(row)));
      swipeTo(row, (Math.round(row.scrollLeft / cardStep(row)) + (way === 'next' ? cards : -cards)) * cardStep(row));
    });
    return button;
  });
  const marks = document.createElement('div');
  marks.className = 'swipe__dots';
  marks.setAttribute('aria-hidden', 'true');
  if (row.matches('.products') && row.children.length > 4) marks.innerHTML = '<i></i>'.repeat(Math.ceil(row.children.length / 4));
  const update = () => {
    back.disabled = row.scrollLeft < 2;
    next.disabled = atEnd(row);
    if (!marks.children.length) return;
    const fourth = row.children[4].offsetLeft - row.children[0].offsetLeft; // from one four to the next
    const showing = back.disabled ? 0 : next.disabled ? marks.children.length - 1 : Math.round(row.scrollLeft / fourth);
    [...marks.children].forEach((dot, i) => dot.classList.toggle('is-on', i === showing));
  };
  row.after(back, next);
  if (marks.children.length) row.parentElement.append(marks);
  row.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(row);
});

// Packages: a tap on a card that only peeks in brings it forward
const packages = $('.packages__track');
packages?.addEventListener('click', (event) => {
  const card = event.target.closest('.package');
  if (!card) return;
  const [row, box] = [packages, card].map((each) => each.getBoundingClientRect());
  if (Math.min(row.right, box.right) - Math.max(row.left, box.left) > box.width / 2) return;
  event.preventDefault();
  event.stopPropagation();
  swipeTo(packages, [...packages.children].indexOf(card) * cardStep(packages));
});

// Brands: a mark leads to its brand, and every brand that is in view has a ring around its mark.
const brandRow = $('.brands');
if (brandRow) {
  const brands = [...brandRow.children];
  const marks = [...document.querySelectorAll('.mark')];
  marks.forEach((mark, i) => mark.addEventListener('click', () => swipeTo(brandRow, i * cardStep(brandRow))));
  const follow = () => {
    const { left, right } = brandRow.getBoundingClientRect();
    brands.forEach((brand, i) => {
      const box = brand.getBoundingClientRect();
      const middle = (box.left + box.right) / 2;
      const showing = middle > left && middle < right;
      brand.classList.toggle('is-open', showing);
      marks[i].setAttribute('aria-pressed', showing);
    });
    const first = marks.find((mark) => mark.matches('[aria-pressed="true"]')); // on the narrowest phones the marks themselves do not all fit
    if (first) first.parentElement.scrollLeft = first.offsetLeft - first.offsetWidth;
  };
  brandRow.addEventListener('scroll', follow, { passive: true });
  new ResizeObserver(follow).observe(brandRow);
}

// Recommendations: the button shows the second half, then makes way for a link to all products.
// (A product list has only the button; products.js takes care of that one.)
const [more, allProducts] = document.querySelectorAll('.feed__more');
if (allProducts) more.addEventListener('click', () => {
  const rest = more.parentElement.querySelectorAll('.products > [hidden]');
  rest.forEach((product) => (product.hidden = false));
  more.hidden = true;
  allProducts.hidden = false;
  rest[0].querySelector('a').focus({ preventScroll: true }); // keyboard users carry on from the first new one
});

// Drawers, dialogs and search: the browser keeps the page behind them out of reach, and closes them on Escape or Android's back button.
// A click beside one closes it too, but only if it began there: whoever marks the words in a field often lets go outside.
let pressed;
addEventListener('pointerdown', (event) => (pressed = event.target));
// The menu and the cart push the page aside. From the moment one opens until the page has slid back, the assisted scrolling stays off
// (parts.css): it would follow the sections as they move. "close" would be too late to begin, the browser has gone to a stop by then.
let slidBack;
document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.addEventListener('click', (event) => ((event.target === dialog && pressed === dialog) || event.target.closest('[data-close]')) && dialog.close());
  if (dialog.matches('.drawer--menu, .drawer--cart')) dialog.addEventListener('close', () => {
    slidBack = setTimeout(() => document.documentElement.classList.remove('is-aside'), 500); // a little longer than --slide
  });
});

// Assisted scrolling at the Shop app's speed, on the home page only. parts.css sets where the page stops; the browser's own way there takes about
// 0.6 seconds and cannot be set. So the page follows the finger as always, and from the moment it lets go this moves the
// page to its stop, in about 0.3 seconds. Only where it is tested, in Chromium browsers; others keep the browser's own.
// The product list at the end is left to the browser, because it scrolls freely.
if ($('.sheet__cards') && navigator.userAgentData && matchMedia('(pointer: coarse)').matches) {
  const html = document.documentElement;
  const PULL = 20; // how hard the stop pulls, per second: a spring that never swings past
  const FLICK = 300; // px per second: slower than this counts as letting go, and the nearest stop wins
  let touch = null; // the finger that is moving the page
  let settling = 0;
  let bound = -1; // the stop the page is on its way to

  // Where the page can rest: at the top, or on a section. One taller than the room for it can rest anywhere from its heading to its end.
  const findStops = () => {
    const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(html);
    const roomTop = parseFloat(scrollPaddingTop);
    const roomEnd = innerHeight - parseFloat(scrollPaddingBottom);
    const sections = [...document.querySelectorAll('.sheet__cards > *')].filter((section) => section.offsetHeight);
    return [{ from: 0, to: 0 }, ...sections.map((section) => {
      const { top, bottom } = section.getBoundingClientRect();
      const heading = scrollY + top - roomTop;
      const end = scrollY + bottom - roomEnd;
      if (section.matches('.sheet__feed')) return { from: heading - parseFloat(getComputedStyle(section).scrollMarginTop), to: Infinity };
      return end > heading ? { from: heading, to: end } : { from: (heading + end) / 2, to: (heading + end) / 2 };
    })];
  };
  const within = ({ from, to }, y) => Math.min(to, Math.max(from, y));
  const nearest = (stops, y) => stops.reduce((best, stop, i) => (Math.abs(within(stop, y) - y) < Math.abs(within(stops[best], y) - y) ? i : best), 0);

  const letBrowserSnap = (yes) => (html.style.scrollSnapType = yes ? '' : 'none');
  const settle = (goal, speed) => { // goal is asked again on every frame: the address bar can still be coming or going
    let y = scrollY;
    let then = performance.now();
    let frames = 0;
    letBrowserSnap(false);
    html.style.overflowY = 'hidden'; // for two frames: ends the browser's own glide, which would go on underneath
    const step = (now) => {
      const time = Math.max(0, now - then) / 1000;
      then = now;
      if (++frames === 3) html.style.overflowY = '';
      if (frames < 4 && (scrollY - y) * speed > 0) y = scrollY; // the glide was already further on: never pull back
      const target = goal();
      const away = y - target;
      const push = speed + PULL * away;
      const left = Math.exp(-PULL * time);
      y = target + (away + push * time) * left;
      speed = (push - PULL * (away + push * time)) * left;
      const arrived = Math.abs(y - target) < 0.5 && Math.abs(speed) < 20;
      scrollTo({ top: arrived ? target : y, behavior: 'instant' });
      if (arrived) {
        bound = -1;
        letBrowserSnap(true);
      } else settling = requestAnimationFrame(step);
    };
    settling = requestAnimationFrame(step);
  };

  addEventListener('touchstart', (event) => {
    cancelAnimationFrame(settling);
    html.style.overflowY = '';
    letBrowserSnap(true);
    touch = null;
    const headedFor = bound;
    bound = -1;
    if (event.touches.length > 1 || visualViewport.scale > 1.01 || getComputedStyle(html).scrollSnapType === 'none') return;
    const stops = findStops();
    const list = stops.at(-1).from;
    if (scrollY > list + 1) return;
    const { clientX: x, clientY: y } = event.touches[0];
    touch = { x, y, time: event.timeStamp, start: scrollY, at: headedFor < 0 ? nearest(stops, scrollY) : headedFor, list, path: [] };
    if (scrollY < list - 1) letBrowserSnap(false);
  }, { passive: true });

  addEventListener('scroll', () => {
    if (!touch) return;
    touch.path.push([performance.now(), scrollY]);
    if (touch.start < touch.list - 1) return;
    if (scrollY > touch.list + 1) touch = null; // on into the product list
    else if (scrollY < touch.list - 1) letBrowserSnap(false); // back out of it
  }, { passive: true });

  const letGo = (event) => {
    if (!touch || event.touches.length) return;
    const { x, y, time, start, at, path } = touch;
    touch = null;
    // The page's speed over its last 100ms, unless it had come to rest under the finger. Slow frames leave few readings, so the one before counts too.
    const last = path.at(-1);
    const rested = !last || performance.now() - last[0] > 100;
    const first = path.find(([when]) => last && when < last[0] && last[0] - when < 100) ?? path.at(-2);
    let speed = rested || !first ? 0 : ((last[1] - first[1]) / (last[0] - first[0])) * 1000;
    // A short flick can be spent on the address bar, before the page has moved: then the finger itself tells the speed
    const finger = event.changedTouches[0];
    const up = y - finger.clientY;
    const lasted = event.timeStamp - time;
    if (event.type === 'touchend' && Math.abs(speed) < FLICK && lasted < 250 && Math.abs(up) > 12 && Math.abs(up) > 2 * Math.abs(x - finger.clientX)) speed = (up / lasted) * 1000;

    const stops = findStops();
    const way = Math.abs(speed) < FLICK ? 0 : Math.sign(speed);
    let next = nearest(stops, scrollY);
    if (way) { // one section on, however hard the flick; two only if the finger itself took the page past a whole one
      const section = stops[2].from - stops[1].from;
      next = Math.min(stops.length - 1, Math.max(0, at + way));
      if (Math.abs(scrollY - start) > section) next = Math.min(stops.length - 1, Math.max(0, next + way));
    }
    if (way > 0 && next === at) return; // into the product list
    const rest = way ? null : within(stops[next], scrollY); // let go inside a tall section: stay there
    if (!way && Math.abs(rest - scrollY) < 1) return letBrowserSnap(true); // it is there already
    const goal = () => {
      const stop = findStops()[next];
      return Math.min(html.scrollHeight - innerHeight, way ? stop.from : within(stop, rest));
    };
    bound = next;
    settle(goal, (goal() - scrollY) * speed > 0 ? speed : 0);
  };
  addEventListener('touchend', letGo, { passive: true });
  addEventListener('touchcancel', letGo, { passive: true });
}

// Message at the bottom of the screen; screen readers hear it too
const toast = $('.toast');
let toastTimer;
const say = (message, { show = true } = {}) => {
  const place = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body; // an open one lies over everything outside it; the list for later over the cart
  if (toast.parentNode !== place) place.append(toast);
  toast.textContent = message;
  toast.classList.toggle('is-visible', show);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
};

// A − 1 + counter: one on the page, which moves from product to product, and one on each line in the cart
const makeCounter = (change) => {
  const element = document.createElement('div');
  element.className = 'quantity';
  element.setAttribute('role', 'group');
  element.innerHTML = '<button><i class="icon"></i></button><span></span><button><i class="icon icon-plus"></i></button>';
  const [minus, amount, plus] = element.children;
  minus.addEventListener('click', () => change(-1));
  plus.addEventListener('click', () => change(1));
  const show = ({ name, quantity, stock }) => {
    element.ariaLabel = `${name}の数量`;
    minus.ariaLabel = quantity > 1 ? `${name}の数量を減らす` : `${name}をカートから削除`;
    minus.firstChild.className = `icon icon-${quantity > 1 ? 'minus' : 'trash'}`;
    amount.textContent = quantity;
    plus.ariaLabel = `${name}の数量を増やす`;
    plus.ariaDisabled = quantity === stock;
  };
  return { element, plus, show };
};

// Cart: kept only in this browser, so that it stays the same from page to page. A product can be in two lists; its link
// tells that it is the same one. A larger pack of a product (option) is a line of its own.
const STORED = 'kokomart-demo-cart';
const FILES = new URL('..', document.currentScript.src); // the demo's folder: index.html and the pages in pages/ look from different places
const inCart = new Map(); // key → product
const keyOf = ({ id, option }) => (option ? `${id} ${option}` : id);
const idOf = (button) => new URL(button.closest('.product').querySelector('.product__name a').href).searchParams.get('id');
const productOf = (button) => {
  const card = button.closest('.product');
  const number = (selector) => Number(card.querySelector(selector)?.textContent.replace(/\D/g, ''));
  const id = idOf(button);
  return inCart.get(id) ?? {
    id,
    photo: card.querySelector('.tile img').getAttribute('src').replace(/^.*images\//, ''),
    name: card.querySelector('.product__name').textContent,
    price: number('.price'),
    was: number('.price-was'),
    stock: number('.badge--low') || Infinity, // あと2点: 2 at most
    frozen: Boolean(card.querySelector('.badge--cold')),
    quantity: 0,
  };
};

const parcels = [...document.querySelectorAll('.parcel')];
const parcelOf = (product) => parcels.find((parcel) => parcel.matches('.parcel--frozen') === Boolean(product.frozen));

const makeLine = (product) => {
  const line = $('#cart-line').content.firstElementChild.cloneNode(true);
  line.querySelector('img').src = new URL(`images/${product.photo}`, FILES);
  line.querySelector('a').href = new URL(`pages/${product.set ? 'package.html?set=' : 'product.html?id='}${product.id}`, FILES);
  line.querySelector('a').textContent = product.name;
  if (product.option) line.querySelector('.line__name').insertAdjacentHTML('beforeend', `<small>${product.option}</small>`);
  line.querySelector('.line__low').textContent = product.stock < Infinity ? `あと${product.stock}点` : '';
  product.counter = makeCounter((by) => changeQuantity(product, by));
  line.querySelector('.line__move').ariaLabel = `${product.name}をあとで買う`;
  line.querySelector('.line__move').after(product.counter.element);
  return line;
};
const drawParcel = (parcel) => {
  const goods = [...inCart.values()].filter((product) => parcelOf(product) === parcel);
  const total = goods.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
  const frozen = parcel.matches('.parcel--frozen');
  const reached = frozen ? `基本送料無料・クール便 ${yenOf(COOL)}` : '送料無料';
  parcel.hidden = !goods.length;
  parcel.classList.toggle('is-free', total >= FREE_AT);
  parcel.querySelector('.parcel__status').innerHTML = total >= FREE_AT ? reached : `あと<b>${yenOf(FREE_AT - total)}</b>で${frozen ? '基本' : ''}送料無料`;
  parcel.querySelector('.ring circle + circle').style.strokeDasharray = `${Math.min(1, total / FREE_AT) * 100} 100`;
};

const keepCart = () => {
  try {
    localStorage.setItem(STORED, JSON.stringify([...inCart.values()], ['id', 'option', 'set', 'photo', 'name', 'price', 'was', 'stock', 'frozen', 'quantity']));
  } catch {} // private windows may refuse: then the cart lasts as long as the page
};

const changeQuantity = (product, by) => {
  const quantity = product.quantity + by;
  if (quantity > product.stock) return;
  product.quantity = quantity;
  const { name } = product;
  const key = keyOf(product);

  // Its buttons on the page
  document.querySelectorAll('.round--add').forEach((button) => {
    if (idOf(button) !== key) return;
    button.classList.toggle('is-added', quantity > 0);
    button.innerHTML = quantity || '<i class="icon icon-cart"></i>';
    button.ariaLabel = quantity ? `${name}の数量（${quantity}）を変更` : `${name}をカートに追加`;
  });
  counter.show(product);

  // Its line in the cart, on every page that has one
  if (quantity) {
    inCart.set(key, product);
    if (!product.line) parcelOf(product)?.querySelector('ul').append((product.line = makeLine(product)));
    product.counter?.show(product);
  } else {
    inCart.delete(key);
    if (product.line?.contains(document.activeElement)) $('#cart .cart__close')?.focus();
    product.line?.remove();
    product.line = undefined;
  }
  keepCart();
  const total = showTotals();
  if (by) say(`${by > 0 ? 'カートに追加しました' : 'カートから1点削除しました'}。合計${total}点`, { show: false });
};

// The way to free delivery, and the numbers on the cart buttons
const showTotals = () => {
  parcels.forEach(drawParcel);
  const total = [...inCart.values()].reduce((sum, { quantity }) => sum + quantity, 0);
  document.querySelectorAll('.count').forEach((count) => (count.textContent = total || ''));
  $('.tabbar__cart')?.classList.toggle('is-empty', !total);
  if ($('#cart')) {
    $('#cart .cart__empty').hidden = total > 0;
    $('#cart .drawer__foot').hidden = !total;
  }
  document.dispatchEvent(new Event('cartchange')); // the drawer (cart.js), the product page and the checkout do the sums
  return total;
};

// On the page, the first tap on a cart button adds one and opens the counter over it. A tap anywhere else closes the
// counter and leaves the number on the button, as on the live store.
let counting = null; // the cart button under the open counter
const counter = makeCounter((by) => {
  const product = productOf(counting);
  changeQuantity(product, by);
  if (!product.quantity) closeCounter();
});
const closeCounter = () => {
  if (!counting) return;
  const button = counting;
  const hadFocus = counter.element.contains(document.activeElement);
  counting = null;
  counter.element.remove();
  if (hadFocus) button.focus({ preventScroll: true });
};
document.addEventListener('pointerdown', (event) => !counter.element.contains(event.target) && closeCounter());
// Keyboard: Escape closes it, and so does moving on to something else
counter.element.addEventListener('keydown', (event) => event.key === 'Escape' && closeCounter());
counter.element.addEventListener('focusout', (event) => event.relatedTarget && !counter.element.contains(event.relatedTarget) && closeCounter());

const openUp = (dialog) => {
  const page = document.documentElement;
  if (dialog.matches('.drawer--menu, .drawer--cart')) {
    clearTimeout(slidBack);
    page.classList.add('is-aside');
    page.style.setProperty('--strip', `${innerWidth - page.clientWidth}px`); // for the scrollbar, on computers; it is grey as well and counts as part of the gap beside the cart
  }
  dialog.showModal();
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('.round--add');
  if (button) {
    const product = productOf(button);
    counting = button;
    changeQuantity(product, product.quantity ? 0 : 1);
    button.after(counter.element);
    counter.plus.focus({ preventScroll: true });
    return;
  }
  const opener = event.target.closest('[data-drawer], [data-dialog], [data-screen]');
  if (opener) {
    const { drawer, dialog, screen, words = '' } = opener.dataset;
    openUp(document.getElementById(drawer ?? dialog ?? screen));
    if (screen === 'search') startSearch(words);
    return;
  }
  // Heart, restock bell: on and off, with a word about it
  const toggle = event.target.closest('[data-on]');
  if (toggle) {
    const on = toggle.ariaPressed !== 'true';
    toggle.ariaPressed = on;
    say(on ? toggle.dataset.on : toggle.dataset.off);
    return;
  }
  // Back to the page before; the link's own address counts only when there is none
  const back = event.target.closest('[data-back]');
  if (back && history.length > 1) {
    event.preventDefault();
    history.back();
    return;
  }
  // Links to pages that are not built yet
  if (event.target.closest('a[href="#"], button[data-soon]')) {
    event.preventDefault();
    say('このデモではまだ準備中です');
  }
});

// Search knows all the goods. The home page does without them (data.js) until then, so what is missing is fetched when search first opens.
const fetchScript = (name) => new Promise((done) => {
  if ($(`script[src$="${name}.js"]`)) return done();
  document.body.append(Object.assign(document.createElement('script'), { src: new URL(`js/${name}.js`, FILES), onload: done }));
});
const startSearch = async (words) => {
  const field = $('#search input');
  field.value = words;
  for (const name of ['data', 'parts', 'search']) await fetchScript(name);
  field.dispatchEvent(new Event('input')); // search.js shows what belongs to the words
};

// The demo starts with one product in the cart, the first one on sale, so that the cart has something to show.
// From then on the cart is what this browser has kept, also after coming back to a page that was left open.
const FIRST = [{ id: 'taro-milk-tea', photo: 'products/taro-milk-tea.webp', name: '香飄飄 タロイモミルクティー', price: 196, was: 218, quantity: 1 }];
const readCart = () => {
  let kept = null;
  try {
    kept = JSON.parse(localStorage.getItem(STORED));
  } catch {}
  const products = new Map((kept ?? FIRST).map((product) => [keyOf(product), { ...product, stock: product.stock ?? Infinity }]));
  [...inCart.values()].filter((product) => !products.has(keyOf(product))).forEach((product) => changeQuantity(product, -product.quantity));
  products.forEach((product, key) => {
    const known = inCart.get(key) ?? { ...product, quantity: 0 };
    changeQuantity(known, product.quantity - known.quantity);
  });
  if (!products.size) showTotals();
  toast.textContent = ''; // nobody added anything just now, so nothing to announce
};
readCart();
// The cart's own address, pages/cart.html, leads to the home page with the drawer open. The address is used up by that: a reload
// or the way back shows the page as it is.
if (location.hash === '#cart') {
  history.replaceState(history.state, '', location.pathname + location.search);
  openUp($('#cart'));
}
// The browser's back button finds a page as it was left. Its drawer or dialog led on to the other page, so that one closes.
addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  readCart();
  document.querySelectorAll(':is(.drawer, .dialog)[open]').forEach((each) => each.close());
});

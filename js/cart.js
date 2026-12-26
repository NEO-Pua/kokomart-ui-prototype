// The cart: what an order costs, on every page, and what the cart drawer shows besides the goods. demo.js fills in the goods.
// The full sum stands only in the checkout; the drawer has one total.
const yenOf = (amount) => `¥${amount.toLocaleString('ja-JP')}`;

// The live store's delivery prices
const DELIVERY = 900;
const FREE_AT = 4980; // each parcel by itself
const COOL = 330; // frozen goods always pay for the cool transport

// What an order costs. Each parcel pays its own way, as on the live store.
const costOf = (products) => {
  const add = (list, each) => list.reduce((sum, product) => sum + each(product) * product.quantity, 0);
  const parcels = [false, true].map((frozen) => {
    const goods = products.filter((product) => Boolean(product.frozen) === frozen);
    const total = add(goods, ({ price }) => price);
    return { frozen, goods, total, fee: total < FREE_AT ? DELIVERY : 0, cool: frozen ? COOL : 0 };
  }).filter(({ goods }) => goods.length);
  const goods = add(products, ({ price }) => price);
  const full = add(products, ({ price, was }) => was || price);
  return { parcels, pieces: add(products, () => 1), full, saved: full - goods, goods, total: goods + add(parcels.map((parcel) => ({ ...parcel, quantity: 1 })), ({ fee, cool }) => fee + cool) };
};
const costRows = ({ parcels, pieces, full, saved }) => [
  [`商品小計（${pieces}点）`, yenOf(full)],
  saved && ['商品割引', `−${yenOf(saved)}`, 'cost--saved'],
  ...parcels.flatMap(({ frozen, fee, cool }) => [
    [`送料（${frozen ? '冷凍便' : '常温便'}）`, fee ? yenOf(fee) : '無料', fee ? '' : 'cost--free'],
    cool && ['クール便料金', yenOf(cool)],
  ]),
].filter(Boolean).map(([title, amount, look = '']) => `<div class="${look}"><dt>${title}</dt><dd>${amount}</dd></div>`).join('');

// The drawer is the only cart: the goods and what they cost with delivery. What is kept for later waits behind one button, in a
// dialog of its own. Checkout, login and sign-up have neither.
(() => {
  const cart = document.querySelector('#cart');
  if (!cart) return;
  const part = (selector) => cart.querySelector(selector);
  const list = document.querySelector('#later');

  const LATER = 'kokomart-demo-later';
  const readLater = () => {
    try {
      return JSON.parse(localStorage.getItem(LATER)) ?? [];
    } catch {
      return [];
    }
  };
  const keepLater = (products) => {
    try {
      localStorage.setItem(LATER, JSON.stringify(products));
    } catch {}
  };

  // What all pieces of a product cost, and below that what one costs
  const priceOf = ({ price, was, quantity }) => `<b>${yenOf(price * quantity)}</b>${was ? `<s class="price-was">${yenOf(was * quantity)}</s>` : ''}${quantity > 1 ? `<small>${yenOf(price)} × ${quantity}</small>` : ''}`;
  const photoOf = ({ photo }, badge = '') => `<span class="tile"><img src="${new URL(`images/${photo}`, FILES)}" alt="" width="560" height="560" />${badge}</span>`;

  const draw = () => {
    const products = [...inCart.values()];
    const { goods, total } = costOf(products);
    products.forEach((product) => (product.line.querySelector('.line__price').innerHTML = priceOf(product)));
    // One total, with delivery, so that the checkout begins with the same amount
    const delivery = total - goods;
    part('.cart__sum dd').textContent = yenOf(total);
    part('.cart__sum small').textContent = `税込・${delivery ? `送料${yenOf(delivery)}込み` : '送料無料'}`;
    part('.cart__sum small').classList.toggle('is-free', !delivery);

    const later = readLater();
    part('.cart__later').hidden = !later.length;
    if (later.length) document.querySelector('.tabbar__cart')?.classList.remove('is-empty'); // the way to them, even with nothing in the cart
    part('.cart__later').innerHTML = `<span class="cart__photos">${later.slice(0, 3).map((product) => photoOf(product)).join('')}</span>あとで買う<span class="muted">${later.reduce((sum, { quantity }) => sum + quantity, 0)}点</span><i class="icon icon-arrow"></i>`;
    list.querySelector('ul').innerHTML = later.map((product) => {
      const { id, set, option, name, frozen, liked = false } = product;
      return `<li class="line">
        ${photoOf(product, frozen ? '<span class="line__cold" role="img" aria-label="冷凍便"><i class="icon icon-snow"></i></span>' : '')}
        <p class="line__name"><a href="${new URL(`pages/${set ? 'package.html?set=' : 'product.html?id='}${id}`, FILES)}">${name}</a>${option ? `<small>${option}</small>` : ''}</p>
        <p class="line__price">${priceOf(product)}</p>
        <div class="line__tools">
          <button aria-pressed="${liked}" data-on="お気に入りに追加しました" data-off="お気に入りから削除しました" aria-label="${name}をお気に入りに追加"><i class="icon icon-heart when-off"></i><i class="icon icon-heart-fill when-on"></i></button>
          <button class="line__drop" aria-label="${name}を「あとで買う」から削除"><i class="icon icon-trash"></i></button>
        </div>
        <button class="button button--round line__move" aria-label="${name}をカートに戻す">カートに戻す</button>
      </li>`;
    }).join('');
    list.querySelector('.dialog__body > .muted').hidden = later.length > 0;
  };
  document.addEventListener('cartchange', draw);

  // The head of a parcel stays at the top while its goods scroll. Once it has left its own place there are goods below it, and
  // it becomes a floating pill.
  part('.drawer__body').addEventListener('scroll', () => {
    cart.querySelectorAll('.parcel__head').forEach((head) => {
      const moved = head.getBoundingClientRect().top - head.parentNode.getBoundingClientRect().top - parseFloat(getComputedStyle(head).marginTop);
      head.classList.toggle('is-over', moved > 1);
    });
  }, { passive: true });

  // Both lists are kept first and then the cart changes, because that draws them. What was pressed is gone by then, so the focus
  // goes where the product went, or stays near. The next product moves up into its place, so the second click of a double click
  // would hit that one: it does nothing.
  const isSecond = (event) => event.detail > 1 && (event.preventDefault(), true);
  cart.addEventListener('click', (event) => {
    const move = event.target.closest('.line__move');
    if (isSecond(event) || !move) return;
    const { line, counter, ...product } = [...inCart.values()].find((each) => each.line === move.closest('.line'));
    keepLater([product, ...readLater().filter((each) => keyOf(each) !== keyOf(product))]);
    changeQuantity(inCart.get(keyOf(product)), -product.quantity);
    part('.cart__later').focus();
    say('あとで買うに移動しました');
  });
  list.addEventListener('click', (event) => {
    const button = event.target.closest('.line button');
    const heart = button?.matches('[data-on]');
    if ((!heart && isSecond(event)) || !button) return;
    const products = readLater();
    const i = [...list.querySelectorAll('.line')].indexOf(button.closest('.line'));
    if (heart) { // demo.js switches it, here it is kept with the product
      products[i].liked = button.ariaPressed !== 'true';
      keepLater(products);
      return;
    }
    const back = button.matches('.line__move');
    const [product] = products.splice(i, 1);
    keepLater(products);
    if (back) {
      const known = inCart.get(keyOf(product));
      const stock = product.stock ?? Infinity; // no limit is not a number that can be stored
      changeQuantity(known ?? { ...product, stock, quantity: 0 }, Math.min(product.quantity, stock - (known?.quantity ?? 0)));
    } else draw();
    if (products.length) list.querySelector('[data-close]').focus();
    else {
      list.close(); // nothing left to choose from
      if (cart.open) [...cart.querySelectorAll('.drawer__foot a, .cart__empty button, .cart__close')].find((each) => each.checkVisibility()).focus();
    }
    say(back ? 'カートに戻しました' : '「あとで買う」から削除しました', { show: !products.length }); // in the small dialog it would cover the others
  });
})();

// Pieces that several of the pages in pages/ draw from data.js: product cards, rows of four, search.
const get = (selector, inside = document) => inside.querySelector(selector);
const find = (id) => PRODUCTS.find((product) => product.id === id);
const priceOf = ({ price, from }) => `${yenOf(price)}${from ? '〜' : ''}`;
const percentOff = ({ price, was }) => Math.round((1 - price / was) * 100);
const categoryOf = (id) => CATEGORIES.find((category) => category.id === id);
const NEW_SINCE = '2026-12-14'; // younger products carry the NEW label
const safe = (text) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`); // for words that a visitor has typed

// One label at most on a photo: what is special about the product
const labelOf = (product) => {
  if (product.was) return ['sale', `${percentOff(product)}%OFF`];
  if (product.label) return [{ NEW: 'new', スタッフおすすめ: 'pick' }[product.label] ?? 'sale', product.label];
  return product.added >= NEW_SINCE ? ['new', 'NEW'] : null;
};

// A name breaks only between words. word-break: auto-phrase does that too, but iPhones do not know it, so the places are marked here:
// not before a particle, an ending or a closing bracket, not after an opening one or a number, and not next to a very short piece.
const splitter = window.Intl?.Segmenter && new Intl.Segmenter('ja', { granularity: 'word' });
const KANA = /^[ァ-ヶー]+$/, KANJI = /^[一-龠々]+$/, STAYS = /^([ぁ-ん]{1,2}|[風味用製産付入り]{1,2}|[^\p{L}\p{N}（「『【]+)$/u;
const breakable = (name) => {
  let last = '';
  return splitter ? name.split(/(（[^（）]{1,10}）)/).flatMap((part) => (/^（.*）$/.test(part) ? part : [...splitter.segment(part)].map(({ segment }) => segment))).map((segment) => {
    const together = !last || STAYS.test(segment) || /[（「『【\d]$/.test(last)
      || (KANJI.test(last + segment) && Math.min(last.length, segment.length) === 1)
      || (KANA.test(last + segment) && Math.min(last.length, segment.length) < 3);
    last = segment;
    return (together ? '' : '<wbr>') + segment;
  }).join('') : name;
};
// The brand stands in a small line of its own, inside the same link, so that the cart and screen readers still get the whole name
const nameOf = ({ name, brand }) => (brand && name.startsWith(`${brand} `) ? `<span class="product__brand">${brand}</span> ${breakable(name.slice(brand.length + 1))}` : breakable(name));

// How many reviews a product has, on its card and on its page (reviews.js). SAMPLE numbers: eight where the live store has a rating, else three to seven.
const reviewCountOf = (product) => (product.stars ? 8 : 3 + (PRODUCTS.indexOf(product) % 5));
// Always five full ones: every rated product has 5.0 at the moment
const starsOf = (product) => `<span class="product__stars" role="img" aria-label="評価${(product.stars ?? 5).toFixed(1)}、レビュー${reviewCountOf(product)}件">${'<i class="icon icon-star"></i>'.repeat(5)}<span>(${reviewCountOf(product)})</span></span>`;
// The same card as on the home page. What is sold out has a bell in place of the cart button.
const productCard = (product, label = labelOf(product)) => {
  const { id, name, copy, was, stock, frozen, sold } = product;
  const chips = [
    frozen && '<span class="badge badge--cold">冷凍</span>',
    stock > 0 && `<span class="badge badge--low">あと${stock}点</span>`,
    stock === 0 && '<span class="badge">在庫切れ</span>',
  ].filter(Boolean).join('');
  const facts = starsOf(product) + (sold ? `<span>月${sold}点以上販売</span>` : '');
  return `<li class="product${stock === 0 ? ' is-sold-out' : ''}">
    <div class="tile">
      <img src="../images/products/${id}.webp" alt="" width="560" height="560" loading="lazy" />
      ${label ? `<span class="pill pill--${label[0]}">${label[1]}</span>` : ''}
      ${chips ? `<p class="product__chips">${chips}</p>` : ''}
      ${stock === 0
        ? `<button class="round round--bell" aria-pressed="false" data-on="再入荷の通知を設定しました" data-off="再入荷の通知を解除しました" aria-label="${name}の再入荷通知を受け取る"><i class="icon icon-bell"></i></button>`
        : `<button class="round round--add" aria-label="${name}をカートに追加"><i class="icon icon-cart"></i></button>`}
    </div>
    <div class="product__text">
      <div>
        <h3 class="product__name"><a href="product.html?id=${id}">${nameOf(product)}</a></h3>
        ${copy ? `<p class="product__copy">${copy}</p>` : ''}
      </div>
      <p class="product__price"><span class="price${was ? ' price--sale' : ''}">${priceOf(product)}</span>${was ? `<s class="price-was">${yenOf(was)}</s>` : ''}</p>
      <p class="product__facts">${facts}</p>
    </div>
  </li>`;
};

// A coloured card among the products: a category or a brand, with four photos. What comes in look and style gives it its colour.
const feedCard = ({ href, name, count, goods, look, style = '' }) => `<li class="category category--feed ${look}"${style && ` style="${style}"`}>
    <h3 class="category__name"><a href="${href}">${name.replace('・', '・<wbr />')}</a></h3>
    <p class="category__count">${count}点の商品</p>
    <span class="round"><i class="icon icon-arrow"></i></span>
    <div class="category__photos">${goods.map(({ id }) => `<img src="../images/products/${id}.webp" alt="" width="560" height="560" loading="lazy" />`).join('')}</div>
  </li>`;
// A brand's colours: its own if it is on the home page, otherwise those of the category
const brandLook = (name, category) => {
  const own = BRANDS.find((brand) => brand.name === name);
  return own
    ? { look: 'category--brand', style: `--tint: ${own.tone}; --on: ${own.on ?? '#fff'}; --title: ${own.title ?? own.on ?? '#fff'}` }
    : { look: `category--brand category--${category}` };
};

// A few products under a title, straight on the page: two side by side on phones, four from 600px. Give it a multiple of four.
const shelf = ({ title, href, products }) => `<section class="shelf">
    <h2><a class="shelf__head" href="${href}">${title}<i class="icon icon-arrow"></i></a></h2>
    <ul class="products products--grid">${products.map((product) => productCard(product)).join('')}</ul>
  </section>`;
// Small rows with a cart button each, for the products of an article
const alongRow = (product) => `<li class="product">
    <div class="tile"><img src="../images/products/${product.id}.webp" alt="" width="560" height="560" loading="lazy" /></div>
    <h3 class="product__name"><a href="product.html?id=${product.id}">${product.name}</a></h3>
    <p class="product__price"><span class="price${product.was ? ' price--sale' : ''}">${priceOf(product)}</span>${product.was ? `<s class="price-was">${yenOf(product.was)}</s>` : ''}${product.frozen ? '<span class="badge badge--cold">冷凍</span>' : ''}${product.stock ? `<span class="badge badge--low">あと${product.stock}点</span>` : ''}</p>
    <button class="round round--add" aria-label="${product.name}をカートに追加"><i class="icon icon-cart"></i></button>
  </li>`;

// ---------- Pieces of a product page and of a set's page ----------

// Name, wish and share
const nameRow = (name) => `<div class="detail__name">
    <h1>${name}</h1>
    <button class="detail__tool" aria-pressed="false" data-on="お気に入りに追加しました" data-off="お気に入りから削除しました" aria-label="お気に入り"><i class="icon icon-heart when-off"></i><i class="icon icon-heart-fill when-on"></i></button>
    <button class="detail__tool" data-soon aria-label="シェア"><i class="icon icon-share"></i></button>
  </div>`;
// The parcel it travels in, and how far that one is from free delivery
const wayRow = (frozen) => `<button class="way" data-drawer="cart" aria-haspopup="dialog"><span class="ring"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5" /><circle cx="22" cy="22" r="20.5" pathLength="100" /></svg><i class="icon icon-${frozen ? 'snow' : 'truck'}"></i></span><span class="way__words"></span><i class="icon icon-arrow"></i></button>`;
const buyBox = (options = '') => `<div class="buy">
    ${options}
    <div class="buy__row">
      <p class="buy__stock"></p>
      <div class="quantity" role="group" aria-label="数量"><button data-step="-1" aria-label="数量を減らす"><i class="icon icon-minus"></i></button><span>1</span><button data-step="1" aria-label="数量を増やす"><i class="icon icon-plus"></i></button></div>
    </div>
    <div class="buy__buttons">
      <button class="button button--round button--sale buy__add">カートに追加</button>
      <button class="button button--round buy__now">今すぐ購入</button>
    </div>
  </div>`;
// Makes these work. chosen() says what would go into the cart right now; price, stock and buttons follow it.
const setUpBuying = (chosen) => {
  let amount = 1;
  const show = () => {
    const now = chosen();
    const cart = typeof inCart === 'undefined' ? new Map() : inCart; // demo.js brings the cart a moment later
    const known = cart.get(cart.size ? keyOf(now) : '');
    const left = now.stock - (known?.quantity ?? 0);
    amount = Math.max(1, Math.min(amount, left));
    get('.detail__price .price').textContent = yenOf(now.price);
    document.querySelectorAll('.detail__price :is(.price-was, b)').forEach((part) => (part.hidden = !now.was));
    get('.buy .quantity span').textContent = amount;
    get('[data-step="-1"]').ariaDisabled = amount <= 1;
    get('[data-step="1"]').ariaDisabled = amount >= left;
    get('.buy__add').disabled = left < 1;
    get('.buy__stock').innerHTML = `${now.stock < Infinity ? `<span class="badge badge--low">あと${now.stock}点</span>` : '<span class="badge badge--new">在庫あり</span>'}${known ? `<span class="muted">カートに${known.quantity}点</span>` : ''}`;

    // What is in this parcel already, and what it comes to with this product
    const total = [...cart.values()].filter((each) => Boolean(each.frozen) === now.frozen).reduce((sum, { price, quantity }) => sum + price * quantity, 0);
    const [parcel, free] = now.frozen ? ['冷凍便', '基本送料無料'] : ['常温便', '送料無料'];
    const enough = total + now.price * amount >= FREE_AT;
    get('.way').classList.toggle('is-free', enough);
    get('.way circle + circle').style.strokeDasharray = `${enough ? 100 : (total / FREE_AT) * 100} 100`;
    get('.way__words').innerHTML = total >= FREE_AT ? `<b>${parcel}は${free}です</b><small>この商品も一緒にお届けします</small>`
      : enough ? `<b>この商品を入れると${free}</b><small>${parcel}の合計が4,980円以上になります</small>`
      : `<b>${total ? `あと${yenOf(FREE_AT - total)}で` : '4,980円以上で'}${free}</b><small>${parcel}でお届けする商品の合計</small>`;
  };
  const add = () => {
    const now = chosen();
    changeQuantity(inCart.get(keyOf(now)) ?? now, amount);
    amount = 1;
    show();
  };
  get('.buy').addEventListener('change', () => {
    amount = 1;
    show();
  });
  get('.buy').addEventListener('click', (event) => {
    const step = event.target.closest('[data-step]');
    if (step && step.ariaDisabled !== 'true') {
      amount += Number(step.dataset.step);
      show();
    }
    if (event.target.closest('.buy__add')) {
      add();
      say('カートに追加しました');
    }
    if (event.target.closest('.buy__now')) {
      if (!inCart.has(keyOf(chosen()))) add();
      location.href = 'checkout.html';
    }
  });
  show();
  document.addEventListener('cartchange', show);
};

// Folds: a line, a title, and the rest on a tap
const fold = (title, body, { open = false, id = '' } = {}) => `<details class="fold"${id ? ` id="${id}"` : ''}${open ? ' open' : ''}><summary><h2>${title}</h2><i class="icon icon-caret"></i></summary><div class="fold__body">${body}</div></details>`;
const deliveryFold = (frozen, { open = true } = {}) => fold('配送・返品', `<ul class="info">${[
    ['pin', 'お届け先 150-0002', '東京都渋谷区'],
    [frozen ? 'snow' : 'truck', frozen ? '冷凍便でお届け' : '常温便でお届け', `送料 ${yenOf(DELIVERY)}${frozen ? `＋クール便料金 ${yenOf(COOL)}` : ''}・4,980円以上で${frozen ? '基本' : ''}送料無料`],
    ['package', '3営業日以内に発送', 'お支払い確認後、梱包して発送します'],
    ['return', '破損補償', '破損・不良品は交換または返金します'],
    ['shield', '正規品保証', 'KokoMartが仕入れ・検品しています'],
  ].map(([sign, title, more]) => `<li><i class="icon icon-${sign}"></i><p><b>${title}</b><small>${more}</small></p></li>`).join('')}</ul>
  <div class="fold__pair"><button class="button button--round button--quiet" data-soon>送料・配送</button><button class="button button--round button--quiet" data-soon>返品・交換</button></div>`, { open });
// A set in a list of rows
const setRow = ({ id, name, photo, price, was }) => `<li><img class="rows__wide" src="../images/banners/${photo}.webp" alt="" loading="lazy" /><a href="package.html?set=${id}">${name}<small><b>${yenOf(price)}</b> <s>${yenOf(was)}</s></small></a><i class="icon icon-arrow"></i></li>`;

// Search: the same word in other spellings counts too, and hiragana, katakana, capitals and spaces make no difference
const SAME = [['麻辣湯', '麻辣烫', 'マーラータン'], ['餃子', 'ギョーザ', '水餃'], ['ラー油', '辣油', 'ラージャン'], ['ラーティアオ', '辣条', '面筋'], ['ミルクティー', '奶茶'], ['即席麺', 'インスタントラーメン', 'カップ麺', '拉麺'], ['春雨', '粉絲', 'はるさめ'], ['豆腐干', '干し豆腐', '豆干', '厚豆干'], ['ひまわりの種', '瓜子'], ['腸詰', 'ソーセージ', '腊肠'], ['お茶', '茶']];
const plain = (text) => text.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 96)).replace(/[\s・（）()]/g, '');
const searchable = new Map(PRODUCTS.map((product) => [product, {
  name: plain(product.name),
  all: plain([product.name, product.brand, product.copy, product.words, ...product.in.map((id) => categoryOf(id).name)].join('|')),
}]));
const search = (query) => {
  const words = query.normalize('NFKC').trim().split(/\s+/).filter(Boolean).map((word) => [word, ...(SAME.find((group) => group.some((each) => plain(each) === plain(word))) ?? [])].map(plain));
  if (!words.length) return [];
  const hits = PRODUCTS.filter((product) => words.every((spellings) => spellings.some((word) => searchable.get(product).all.includes(word))));
  const named = (product) => words.every((spellings) => spellings.some((word) => searchable.get(product).name.includes(word)));
  return [...hits.filter(named), ...hits.filter((product) => !named(product))].sort((a, b) => (a.stock === 0) - (b.stock === 0));
};

// The last searches, kept in this browser like the cart. The demo starts with three, so that there is something to see.
const SEARCHES = 'kokomart-demo-searches';
const recentSearches = () => {
  try {
    return JSON.parse(localStorage.getItem(SEARCHES)) ?? ['火鍋の素', '水餃子', 'ひまわりの種'];
  } catch {
    return [];
  }
};
const keepSearches = (searches) => {
  try {
    localStorage.setItem(SEARCHES, JSON.stringify(searches.slice(0, 6)));
  } catch {}
};

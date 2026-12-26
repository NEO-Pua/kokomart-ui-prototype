// Product page:  product.html?id=taro-milk-tea
(() => {
  const product = find(new URLSearchParams(location.search).get('id'));
  const main = get('.detail');
  if (!product) {
    document.title = '商品が見つかりません | Kokomart デザインデモ';
    main.innerHTML = `<div class="list__empty">
        <img src="../images/empty-states/no-products.webp" alt="" width="480" height="480" />
        <h1 class="list__empty-title">商品が見つかりませんでした</h1>
        <a class="button button--round button--large button--quiet" href="products.html">すべての商品を見る</a>
      </div>`;
    return;
  }
  const { id, name, brand, copy, was, stock, frozen, sold, stars, options, text = [], jan, photos = 1 } = product;
  const category = categoryOf(product.in.find((id) => id !== 'hotpot') ?? 'hotpot'); // many things go into a hotpot, so any other category says more
  const reviews = reviewsFor(product).length;
  const label = was ? null : labelOf(product); // what a sale saves stands beside the price
  // All badges in one row. Only the stock is not among them: it changes with the size and stands beside the quantity.
  const badges = [
    label && `<span class="pill pill--${label[0]}">${label[1]}</span>`,
    frozen && '<span class="badge badge--cold">冷凍</span>',
    sold && `<span class="badge">月${sold}点以上販売</span>`,
  ].filter(Boolean).join('');
  document.title = `${name} | Kokomart デザインデモ`;

  // Who makes it: the way to the rest of the brand, or of the category
  const maker = brand
    ? { name: brand, href: `products.html?brand=${encodeURIComponent(brand)}`, goods: PRODUCTS.filter((other) => other.brand === brand && other.stock !== 0) }
    : { name: category.name, href: `products.html?category=${category.id}`, goods: PRODUCTS.filter((other) => other.in.includes(category.id)) };

  // Sizes: what one piece costs and what the larger pack saves
  const each = options?.[0].price;
  const optionCard = ({ name, price, n, stock }, i) => {
    const saves = n && Math.round((1 - price / n / each) * 100);
    return `<label class="option">
        <input type="radio" name="option" value="${i}"${i ? '' : ' checked'}${stock === 0 ? ' disabled' : ''} />
        <span class="option__card"><b>${name}</b><span>${stock === 0 ? '在庫切れ' : `${yenOf(price)}${n ? `<small>1個 ${yenOf(Math.round(price / n))}</small>` : ''}`}</span>${saves > 0 && stock !== 0 ? `<span class="badge badge--new">${saves}%お得</span>` : ''}</span>
      </label>`;
  };
  const buy = stock === 0
    ? `<div class="buy">
        <p class="buy__stock"><span class="badge">在庫切れ</span><span class="muted">現在、在庫がありません</span></p>
        <button class="button button--round button--sale" aria-pressed="false" data-on="再入荷の通知を設定しました" data-off="再入荷の通知を解除しました"><span class="when-off"><i class="icon icon-bell"></i>再入荷の通知を受け取る</span><span class="when-on"><i class="icon icon-check"></i>再入荷したらお知らせします</span></button>
      </div>`
    : wayRow(frozen) + buyBox(options ? `<fieldset class="options"><legend>サイズ・入数</legend>${options.map(optionCard).join('')}</fieldset>` : '');

  const size = name.normalize('NFKC').match(/\d+(\.\d+)?\s?(kg|g|ml|L)(?:[×✕*]\d+\S)?/i)?.[0];
  const facts = [
    ['ブランド', brand && `<a href="${maker.href}">${brand}</a>`],
    ['カテゴリー', product.in.map((id) => `<a href="products.html?category=${id}">${categoryOf(id).name}</a>`).join('、')],
    ['内容量', size],
    ['温度帯', frozen ? '冷凍' : '常温'],
    ['税区分', '軽減税率8%'],
    ['JANコード', jan],
  ].filter(([, value]) => value);

  const words = text.length ? text : [copy].filter(Boolean);

  // One grid of recommendations: what people buy along with it, then more of the brand, then of the category.
  // The live store's own list comes first (along in data.js). Without one: two of the brand, and best sellers that go with it, one of each brand.
  const PAIRS = { noodles: 'seasoning', seasoning: 'noodles', frozen: 'seasoning', snacks: 'drinks', pantry: 'seasoning', drinks: 'drinks', 'bar-snacks': 'drinks', tofu: 'seasoning', breakfast: 'drinks' };
  const popular = (id) => PRODUCTS.filter((other) => other !== product && other.stock !== 0 && other.in.includes(id));
  const sameBrand = PRODUCTS.filter((other) => brand && other !== product && other.stock !== 0 && other.brand === brand);
  const goesWith = (product.in.includes('hotpot') ? popular('hotpot').filter((other) => !other.in.includes(category.id)) : popular(PAIRS[category.id]))
    .filter((other, i, all) => other.brand !== brand && all.findIndex((each) => (each.brand ?? each.id) === (other.brand ?? other.id)) === i);
  const along = product.along?.map(find) ?? [...sameBrand.slice(0, 2), ...goesWith.slice(0, 3)];
  const recommended = [...new Set([...along, ...sameBrand.slice(0, 6), ...popular(category.id)])];
  const first = recommended.slice(0, 11); // with the category's card: twelve places, so full rows of two and of four
  const later = recommended.slice(11, 23);
  later.length -= later.length % 4;
  const goods = [...popular(category.id).filter((other) => !first.includes(other)), ...popular(category.id)].slice(0, 4);
  const categoryCard = feedCard({ href: `products.html?category=${category.id}`, name: category.name, count: PRODUCTS.filter((other) => other.in.includes(category.id)).length, goods, look: `category--${category.id}` });
  const cards = [...first.map((each) => productCard(each)), ...later.map((each) => productCard(each).replace('<li ', '<li hidden '))];
  cards.splice(3, 0, categoryCard);

  main.innerHTML = `
    <div class="maker category--${category.id}">
      <span><img src="../images/${brand ? `products/${maker.goods[0]?.id ?? id}` : `categories/${category.id}`}.webp" alt="" width="560" height="560" /></span>
      <a href="${maker.href}"><b>${maker.name}</b><small>${maker.goods.length}点の商品</small></a>
      <i class="icon icon-arrow"></i>
    </div>
    <section class="photos" aria-label="商品の写真">
      <div class="hero__track gallery">${Array.from({ length: photos }, (_, i) => `<div class="gallery__photo"><img src="../images/products/${id}${i ? `-${i + 1}` : ''}.webp" alt="${i ? `${name}（写真${i + 1}）` : name}" /></div>`).join('')}</div>
      ${photos > 1 ? `<div class="hero__dots"><i class="is-on"></i>${'<i></i>'.repeat(photos - 1)}</div>` : ''}
    </section>
    <section class="detail__info">
      <div>
        ${nameRow(name)}
        ${reviews ? `<p class="product__facts detail__facts"><button data-drawer="reviews-all" aria-haspopup="dialog"><span class="review__stars" role="img" aria-label="5段階中${stars ?? 5}">${'<i class="icon icon-star"></i>'.repeat(5)}</span><u>${reviews}件のレビュー</u></button></p>` : ''}
        ${badges ? `<p class="detail__badges">${badges}</p>` : ''}
      </div>
      <p class="detail__price"><span class="price${was ? ' price--sale' : ''}">${yenOf(product.price)}</span>${was ? `<s class="price-was">${yenOf(was)}</s><b>${percentOff(product)}%OFF</b>` : ''}<small>税込</small></p>
      ${buy}
    </section>
    <div class="folds">
      ${words.length ? fold('商品説明', words.map((each) => `<p>${each}</p>`).join(''), { open: true }) : ''}
      ${fold('商品仕様', `<dl class="facts">${facts.map(([title, value]) => `<div><dt>${title}</dt><dd>${value}</dd></div>`).join('')}</dl>`, { open: !words.length })}
      ${reviews ? fold('レビュー', reviewsOf(product), { open: true, id: 'reviews' }) : NO_REVIEWS}
      ${deliveryFold(frozen, { open: false })}
    </div>
    <section class="shelf">
      <h2>こちらもおすすめ</h2>
      <ul class="products products--grid">${cards.join('')}</ul>
      ${later.length ? '<button class="feed__more float">もっと見る</button>' : ''}
      <a class="feed__more float" href="products.html?category=${category.id}"${later.length ? ' hidden' : ''}>${category.name}をすべて見る<i class="icon icon-arrow"></i></a>
    </section>`;

  if (stock === 0) return;

  setUpBuying(() => {
    const i = Number(get('.option :checked')?.value ?? 0);
    const option = options?.[i];
    // the first size is what a tap on a product card puts into the cart, so both must be the same line there
    return { id, option: i ? option.name : undefined, photo: `products/${id}.webp`, name, price: option?.price ?? product.price, was: i ? undefined : was, stock: (option ? option.stock ?? (i ? undefined : stock) : stock) ?? Infinity, frozen: Boolean(frozen), quantity: 0 };
  });
})();

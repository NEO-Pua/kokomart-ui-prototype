// Product list. One page for a category, a brand, sale, ranking, new arrivals, the results of a search, or everything.
// The address says which:  ?category=snacks  ?brand=衛龍  ?list=sale|ranking|new  ?q=麻辣湯  (nothing: all products)
// The filter is a form in a drawer. What is ticked there also goes into the address, so that coming back shows the same list.
(() => {
  const address = new URLSearchParams(location.search);
  const [list, category, brand, query] = ['list', 'category', 'brand', 'q'].map((name) => address.get(name));
  const AT_ONCE = 24;
  const PRICES = { '0-299': '¥299以下', '300-499': '¥300〜¥499', '500-999': '¥500〜¥999', '1000-': '¥1,000以上' };
  const SORTS = { popular: '人気順', new: '新着順', cheap: '価格の安い順', dear: '価格の高い順' };
  const newestFirst = (a, b) => b.added.localeCompare(a.added);
  const group = (items, nameOf) => items.reduce((groups, item) => ({ ...groups, [nameOf(item)]: [...(groups[nameOf(item)] ?? []), item] }), {}); // Object.groupBy is too new for some phones

  // What this list is about: its name, its colour, and its products
  const LISTS = {
    sale: { name: 'セール', look: 'lead--red', products: () => PRODUCTS.filter((product) => product.was) },
    ranking: { name: 'ランキング', look: 'lead--yellow', products: () => PRODUCTS.slice(0, 100) },
    new: { name: '新着商品', look: 'lead--apricot', products: () => [...PRODUCTS].filter((product) => product.stock !== 0).sort(newestFirst).slice(0, 60), sort: 'new' },
  };
  const inStock = (test) => PRODUCTS.filter((product) => product.stock !== 0 && test(product));
  const own = BRANDS.find(({ name }) => name === brand);
  const about = LISTS[list]
    ?? (brand && { name: brand, ...brandLook(brand, PRODUCTS.find((product) => product.brand === brand)?.in[0]), line: own?.line, products: () => inStock((product) => product.brand === brand) })
    ?? (query && { name: query, products: () => search(query) })
    ?? (category && { name: categoryOf(category).name, look: `category--${category}`, products: () => PRODUCTS })
    ?? { name: 'すべての商品', products: () => PRODUCTS };
  const everything = about.products();
  const products = category ? everything.filter((product) => product.in.includes(category)) : everything;
  const rank = list === 'ranking' && new Map(products.map((product, i) => [product, i + 1]));

  document.title = `${about.name} | Kokomart デザインデモ`;
  const lead = get('.lead');
  get('h1', lead).textContent = about.name;
  if (query) { // the words stay in the search field, ready to be changed
    get('.header__words').textContent = query;
    get('.header__search').dataset.words = query;
    get('.header__search').setAttribute('aria-label', `検索する言葉を変える: ${query}`);
    keepSearches([query, ...recentSearches().filter((each) => each !== query)]);
  }

  // The list's own card: its name, how many there are and in what order, on its own colour.
  // What was searched for has no colour.
  if (about.look) lead.classList.add(...about.look.split(' '));
  if (about.style) lead.style.cssText = about.style;
  if (about.line) get('h1', lead).insertAdjacentHTML('afterend', `<p class="lead__line">${about.line}</p>`);

  // Coloured cards among the products, at the 6th and the 15th place: the category's two largest brands, with four products
  // or more. Among all products it is two categories. Their photos are of products that come later in the list.
  const PLACES = [5, 14];
  const shop = !list && !brand && !query; // one of the shop's categories, or everything
  const cards = !shop ? [] : category
    ? Object.entries(group(inStock((product) => product.brand && product.in.includes(category)), (product) => product.brand))
      .filter(([, goods]) => goods.length >= 4).sort(([, a], [, b]) => b.length - a.length).slice(0, 2)
      .map(([name, goods]) => feedCard({ href: `products.html?brand=${encodeURIComponent(name)}`, name, count: inStock((product) => product.brand === name).length, goods: goods.slice(-4), ...brandLook(name, category) }))
    : ['snacks', 'noodles'].map((id) => feedCard({ href: `products.html?category=${id}`, name: categoryOf(id).name, count: PRODUCTS.filter((product) => product.in.includes(id)).length, goods: inStock((product) => product.in.includes(id)).slice(12, 16), look: `category--${id}` }));

  // Categories, to look at another one or at one part of this list
  const link = (id) => {
    const to = String(new URLSearchParams(Object.entries({ list, brand, q: query, category: id }).filter(([, value]) => value)));
    return `products.html${to && `?${to}`}`;
  };
  const here = (id) => (id === category ? ' aria-current="true"' : '');
  const inside = CATEGORIES.filter(({ id }) => everything.some((product) => product.in.includes(id)));
  get('.chips').hidden = inside.length < 2;
  get('.chips').innerHTML = `<a class="chip" href="${link()}"${here(null)}>すべて</a>
    ${inside.map(({ id, name, short }) => `<a class="chip" href="${link(id)}"${here(id)}>${short ?? name}</a>`).join('')}`;
  get('.chips [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (!products.length) { // a search that finds nothing: no filter helps, so other ways on
    get('.chips').hidden = get('.lead__tools').hidden = get('.tabbar__beside').hidden = true;
    get('.list__empty .muted').textContent = '別のキーワードでお試しください。';
    get('.list__empty .button').outerHTML = '<a class="button button--round button--large button--quiet" href="products.html">すべての商品を見る</a>';
    get('.list').insertAdjacentHTML('beforeend', shelf({ title: 'ランキング', href: 'products.html?list=ranking', products: PRODUCTS.slice(0, 8) }));
  }

  // The filter: only what makes a difference in this list
  const form = get('#filter form');
  const brands = Object.entries(group(products.filter((product) => product.brand), (product) => product.brand)).sort(([, a], [, b]) => b.length - a.length);
  const choices = (title, type, name, options) => (options.length > 1 ? `<fieldset class="choices"><legend>${title}</legend>
      ${options.map(([value, label], i) => `<label class="choice"${i > 9 ? ' hidden' : ''}><input type="${type}" name="${name}" value="${value}" /><span>${label}</span></label>`).join('')}
      ${options.length > 10 ? `<button type="button" class="choice choice--more"><span>すべて表示（${options.length}）</span></button>` : ''}
    </fieldset>` : '');
  const toggle = (name, label) => `<label class="switch">${label}<input type="checkbox" role="switch" name="${name}" value="1" /></label>`;
  form.innerHTML = [
    choices('並び替え', 'radio', 'sort', list === 'ranking' ? [] : Object.entries(SORTS)),
    `<div class="switches">${toggle('stock', '在庫あり商品のみ')}${list === 'sale' ? '' : toggle('sale', 'セール商品のみ')}</div>`,
    choices('価格', 'checkbox', 'price', Object.entries(PRICES).filter(([range]) => products.some((product) => within(product, range)))),
    choices('温度帯', 'checkbox', 'kept', [['normal', '常温'], ['frozen', '冷凍']].filter(([kept]) => products.some((product) => (kept === 'frozen') === Boolean(product.frozen)))),
    choices('ブランド', 'checkbox', 'brands', brands.map(([name, goods]) => [name, `${name}<small>${goods.length}</small>`])),
  ].join('');
  function within({ price }, range) {
    const [from, to] = range.split('-').map(Number);
    return price >= from && price <= (to || Infinity);
  }
  form.addEventListener('click', (event) => {
    const more = event.target.closest('.choice--more');
    if (!more) return;
    more.parentElement.querySelectorAll('[hidden]').forEach((choice) => (choice.hidden = false));
    more.previousElementSibling.querySelector('input').focus({ preventScroll: true });
    more.remove();
  });

  // Tick what the address says, or start from the list's own order
  const usual = about.sort ?? 'popular';
  form.querySelectorAll('input').forEach((input) => (input.checked = (address.get(input.name) ?? (input.name === 'sort' ? usual : '')).split(',').includes(input.value)));
  form.querySelectorAll('.choice[hidden]:has(:checked)').forEach((choice) => (choice.hidden = false));

  // The order can also be changed right above the list
  const order = get('.sort select');
  get('.sort').hidden = list === 'ranking';
  if (list === 'ranking') get('#filter h2').textContent = '絞り込み'; // its order is fixed
  order.innerHTML = Object.entries(SORTS).map(([value, name]) => `<option value="${value}">${name}</option>`).join('');
  order.addEventListener('change', () => {
    get(`[name="sort"][value="${order.value}"]`, form).checked = true;
    form.dispatchEvent(new Event('change'));
  });

  let pages = history.state?.pages ?? 1;
  const grid = get('.products--grid');
  grid.classList.toggle('products--one-brand', Boolean(brand));
  const draw = () => {
    const ticked = group([...form.querySelectorAll(':checked')], (input) => input.name);
    const values = (name) => ticked[name]?.map((input) => input.value);
    const sort = values('sort')?.[0] ?? usual;
    const fits = products.filter((product) => (!ticked.stock || product.stock !== 0)
      && (!ticked.sale || product.was)
      && (!ticked.price || values('price').some((range) => within(product, range)))
      && (!ticked.kept || values('kept').includes(product.frozen ? 'frozen' : 'normal'))
      && (!ticked.brands || values('brands').includes(product.brand)));
    if (sort !== usual) fits.sort({ new: newestFirst, cheap: (a, b) => a.price - b.price, dear: (a, b) => b.price - a.price, popular: (a, b) => PRODUCTS.indexOf(a) - PRODUCTS.indexOf(b) }[sort]);
    fits.sort((a, b) => (a.stock === 0) - (b.stock === 0)); // what is sold out comes last

    const filters = [...form.querySelectorAll('[type="checkbox"]:checked')];
    const usualView = sort === usual && !filters.length;
    const between = usualView ? cards : [];
    const shown = pages * AT_ONCE - between.length; // with the coloured cards whole rows of two and of four
    get('p[aria-live]', lead).textContent = `${fits.length}点の商品`;
    order.value = sort;
    get('.sort span').textContent = SORTS[sort];

    const best = usualView && shop;
    const items = fits.slice(0, shown).map((product, i) => productCard(product, rank ? ['rank', `${rank.get(product)}位`] : best && i < 3 ? ['rank', `${i + 1}位`] : list === 'new' && !product.was ? null : undefined)); // among the new arrivals nothing needs the NEW label
    between.forEach((card, i) => items.splice(PLACES[i], 0, card));
    grid.querySelectorAll(':scope > :not(.lead)').forEach((each) => each.remove());
    grid.insertAdjacentHTML('beforeend', items.join(''));
    get('.list__empty').hidden = fits.length > 0;
    get('.list__more').hidden = fits.length <= AT_ONCE - between.length;
    get('.list__shown').textContent = shown < fits.length ? `${fits.length}点中 ${shown}点を表示` : 'すべての商品を表示しました';
    get('.list__more button').hidden = shown >= fits.length;

    // What is ticked: on the filter button, as chips to take away again, on the drawer's red button, and in the address
    document.querySelectorAll('.filter__count').forEach((count) => (count.textContent = filters.length || ''));
    const labels = { stock: '在庫あり', sale: 'セール' };
    const removable = [
      ...(sort === usual ? [] : [['sort', sort, SORTS[sort]]]),
      ...filters.map((input) => [input.name, input.value, labels[input.name] ?? input.nextElementSibling.firstChild.data]),
    ];
    get('.list__filters').hidden = !removable.length;
    get('.list__filters').innerHTML = `${removable.map(([name, value, label]) => `<button class="chip chip--on" data-name="${name}" data-value="${value}" aria-label="${label}を解除">${label}<i class="icon icon-close"></i></button>`).join('')}<button class="chip chip--clear">すべて解除</button>`;
    get('#filter .button--sale').textContent = fits.length ? `${fits.length}件を見る` : '該当する商品がありません';
    get('#filter .filter__clear').disabled = !removable.length;

    const to = String(new URLSearchParams(Object.entries({ list, category, brand, q: query, sort: sort === usual ? '' : sort, stock: values('stock'), sale: values('sale'), price: values('price'), kept: values('kept'), brands: values('brands') }).filter(([, value]) => value?.length)));
    history.replaceState({ pages }, '', to ? `?${to}` : location.pathname);
  };
  const redraw = () => {
    draw();
    readCart(); // the new cards show what is in the cart already
  };
  const clear = () => {
    form.querySelectorAll('[type="checkbox"]').forEach((input) => (input.checked = false));
    const first = form.querySelector(`[name="sort"][value="${usual}"]`);
    if (first) first.checked = true;
    pages = 1;
    redraw();
  };
  form.addEventListener('change', () => {
    pages = 1;
    redraw();
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest('.filter__clear, .chip--clear, .list__empty button')) return clear();
    const chip = event.target.closest('.chip--on');
    if (chip) {
      const { name, value } = chip.dataset;
      if (name === 'sort') form.querySelector(`[name="sort"][value="${usual}"]`).checked = true;
      else form.querySelector(`[name="${name}"][value="${CSS.escape(value)}"]`).checked = false;
      pages = 1;
      redraw();
    }
    if (event.target.closest('.list__more button')) {
      const first = grid.querySelectorAll('.product').length;
      pages += 1;
      redraw();
      grid.querySelectorAll('.product__name a')[first]?.focus({ preventScroll: true }); // keyboard users carry on from the first new one
    }
  });
  draw();
})();

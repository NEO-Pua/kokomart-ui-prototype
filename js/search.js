// Search, over the whole screen: ways to start before anything is typed, suggestions while typing. The results are a product list (products.js).
// demo.js fetches this file when search first opens, and says so with an input event each time it opens.
(() => {
  const shop = new URL('..', document.currentScript.src).href; // the home page and the pages in pages/ look from different places
  const page = (name) => `${shop}pages/${name}`;
  const photo = (name) => `${shop}images/${name}.webp`;
  const field = get('.search__field input');
  const body = get('#search .screen__body');
  const start = get('.search__start');
  const found = get('.search__found');
  const POPULAR = ['麻辣湯', 'ラーティアオ', '火鍋の素', '水餃子', 'ミルクティー', 'こんにゃくスナック', 'ラー油', '春雨'];
  const results = (words) => page(`products.html?q=${encodeURIComponent(words)}`);

  const drawStart = () => {
    const recent = recentSearches();
    start.innerHTML = `
      <section${recent.length ? '' : ' hidden'}>
        <h2>最近の検索</h2>
        <ul class="rows">${recent.map((words, i) => `<li><i class="icon icon-recent"></i><a href="${results(words)}">${safe(words)}</a><button data-forget="${i}" aria-label="「${safe(words)}」を検索履歴から削除"><i class="icon icon-close"></i></button></li>`).join('')}</ul>
      </section>
      <section>
        <h2>おすすめの検索</h2>
        <div class="wrap">${POPULAR.map((words) => `<a class="chip" href="${results(words)}">${words}</a>`).join('')}</div>
      </section>
      <section>
        <h2>カテゴリーから探す</h2>
        <ul class="categories">${CATEGORIES.map(({ id, name, art }) => `<li class="category category--${id}">
          <img class="category__art" src="${photo(`products/${art}`)}" alt="" width="560" height="560" loading="lazy" />
          <h3 class="category__name"><a href="${page(`products.html?category=${id}`)}">${name}</a></h3>
          <p class="category__count">${PRODUCTS.filter((product) => product.in.includes(id)).length}点の商品</p>
        </li>`).join('')}</ul>
      </section>`;
  };

  // Suggestions: the words as typed, then categories and brands, then products
  const brands = [...new Set(PRODUCTS.map((product) => product.brand).filter(Boolean))];
  const bold = (text, words) => { // the part that was typed, in bold
    const at = text.toLowerCase().indexOf(words.toLowerCase());
    return at < 0 ? text : `${text.slice(0, at)}<mark>${text.slice(at, at + words.length)}</mark>${text.slice(at + words.length)}`;
  };
  const drawFound = (words) => {
    const hits = search(words);
    const has = (text) => plain(text).includes(plain(words));
    found.innerHTML = `<ul class="rows">
      ${hits.length ? `<li><i class="icon icon-search"></i><a href="${results(words)}"><mark>${safe(words)}</mark> で検索<small>${hits.length}点の商品</small></a><i class="icon icon-arrow"></i></li>` : ''}
      ${CATEGORIES.filter(({ name }) => has(name)).map(({ id, name }) => `<li class="category--${id}"><img src="${photo(`categories/${id}`)}" alt="" width="200" height="200" /><a href="${page(`products.html?category=${id}`)}">${bold(name, words)}<small>カテゴリー</small></a><i class="icon icon-arrow"></i></li>`).join('')}
      ${brands.filter(has).slice(0, 3).map((name) => `<li><i class="icon icon-tag"></i><a href="${page(`products.html?brand=${encodeURIComponent(name)}`)}">${bold(name, words)}<small>ブランド</small></a><i class="icon icon-arrow"></i></li>`).join('')}
      ${hits.slice(0, 6).map((product) => `<li><span class="tile"><img src="${photo(`products/${product.id}`)}" alt="" width="560" height="560" /></span><a href="${page(`product.html?id=${product.id}`)}">${bold(product.name, words)}<small>${product.stock === 0 ? '在庫切れ' : [product.brand, product.frozen && '冷凍'].filter(Boolean).join('・')}</small></a><span class="price${product.was ? ' price--sale' : ''}">${priceOf(product)}</span></li>`).join('')}
    </ul>
    ${hits.length ? '' : `<div class="list__empty"><img src="${photo('empty-states/no-products')}" alt="" width="480" height="480" /><p class="list__empty-title">「${safe(words)}」に一致する候補がありません</p><p class="muted">別のキーワードでお試しください。</p></div>`}`;
  };

  const draw = () => {
    const words = field.value.trim();
    start.hidden = Boolean(words);
    found.hidden = !words;
    if (words) drawFound(words);
    else drawStart();
    body.scrollTop = 0;
  };
  field.addEventListener('input', draw);
  field.form.addEventListener('reset', () => setTimeout(() => {
    draw();
    field.focus();
  }));
  start.addEventListener('click', (event) => {
    const forget = event.target.closest('[data-forget]');
    if (!forget) return;
    keepSearches(recentSearches().filter((_, i) => i !== Number(forget.dataset.forget)));
    drawStart();
  });
  // On a phone the keyboard covers half of the list, so it goes away as soon as somebody scrolls
  body.addEventListener('touchmove', () => field.blur(), { passive: true });
})();

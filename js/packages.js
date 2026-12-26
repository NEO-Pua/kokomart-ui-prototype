// Package sets: all of them (packages.html), or one (package.html?set=students)
(() => {
  const saves = ({ price, was }) => `${Math.floor((1 - price / was) * 100)}%お得`;
  const pieces = ({ goods }) => goods.map(([id, price, name]) => ({ id, price, name: name ?? find(id).name, href: name ? '' : `product.html?id=${id}` }));
  const tile = ({ id }) => `<span class="tile"><img src="../images/products/${id}.webp" alt="" width="560" height="560" loading="lazy" /></span>`;

  const list = get('.sets');
  if (list) {
    list.innerHTML = SETS.map((set) => {
      const goods = pieces(set);
      const shown = goods.length > 5 ? 4 : goods.length;
      return `<li class="set" style="--tone: ${set.tone}">
        <img class="set__photo" src="../images/banners/${set.photo}.webp" alt="" />
        <div class="set__text">
          <h2><a href="package.html?set=${set.id}">${set.name}</a></h2>
          <p><span class="price">${yenOf(set.price)}</span><s>${yenOf(set.was)}</s><b>${saves(set)}</b></p>
          <div class="set__goods">${goods.slice(0, shown).map(tile).join('')}${goods.length > shown ? `<span class="tile set__more">+${goods.length - shown}</span>` : ''}</div>
        </div>
      </li>`;
    }).join('');
    return;
  }

  const set = SETS.find(({ id }) => id === new URLSearchParams(location.search).get('set')) ?? SETS[0];
  const { id, name, photo, tone, price, was, text } = set;
  const goods = pieces(set);
  const AT_ONCE = 5;
  const row = (piece, i) => `<li${i < AT_ONCE ? '' : ' hidden'}>${tile(piece)}${piece.href ? `<a href="${piece.href}">${piece.name}<small>単品 ${yenOf(piece.price)}</small></a><i class="icon icon-arrow"></i>` : `<p>${piece.name}<small>単品 ${yenOf(piece.price)}</small></p>`}</li>`;
  document.title = `${name} | Kokomart デザインデモ`;
  get('.detail').innerHTML = `
    <section class="photos photos--set" style="--tone: ${tone}">
      <img src="../images/banners/${photo}.webp" alt="${name}" />
    </section>
    <section class="detail__info">
      <div>
        ${nameRow(name)}
        <p class="product__facts detail__facts"><span>パッケージセット・${goods.length}点入り</span></p>
      </div>
      <p class="detail__price"><span class="price price--sale">${yenOf(price)}</span><s class="price-was">${yenOf(was)}</s><b>${saves(set)}</b><small>税込</small></p>
      ${wayRow(false)}
      ${buyBox()}
    </section>
    <section class="card block contents">
      <h2>セット内容<span class="muted">${goods.length}点</span></h2>
      <ul class="rows">${goods.map(row).join('')}</ul>
      ${goods.length > AT_ONCE ? `<button class="button button--round button--quiet contents__more">残り${goods.length - AT_ONCE}点も見る</button>` : ''}
      <dl class="contents__sum">
        <div><dt>単品合計</dt><dd><s>${yenOf(was)}</s></dd></div>
        <div><dt>セット価格</dt><dd><b>${yenOf(price)}</b><span class="badge badge--new">${yenOf(was - price)}お得</span></dd></div>
      </dl>
    </section>
    <div class="folds">
      ${fold('セットについて', text.map((each) => `<p>${each}</p>`).join(''), { open: true })}
      ${deliveryFold(false)}
    </div>
    <section class="others">
      <h2>ほかのセット</h2>
      <ul class="rows">${SETS.filter((other) => other !== set).map(setRow).join('')}</ul>
    </section>`;
  get('.contents__more')?.addEventListener('click', ({ currentTarget }) => {
    document.querySelectorAll('.contents [hidden]').forEach((line) => (line.hidden = false));
    get(`.contents li:nth-child(${AT_ONCE + 1}) a`)?.focus({ preventScroll: true });
    currentTarget.remove();
  });
  setUpBuying(() => ({ id, set: true, photo: `banners/${photo}.webp`, name, price, was, stock: Infinity, frozen: false, quantity: 0 }));
})();

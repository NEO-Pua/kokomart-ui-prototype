// Account home of the made-up customer: points, orders, short cuts, and what was bought before
(() => {
  const goodsOf = ({ goods }) => Object.entries(goods).map(([id, quantity]) => ({ ...find(id), frozen: Boolean(find(id).frozen), quantity }));
  const STEPS = ['注文受付', '発送準備', '配送中', '配送完了'];
  const orderCard = (order) => {
    const goods = goodsOf(order);
    const cost = costOf(goods);
    const done = order.step === STEPS.length;
    return `<li class="card block order">
      <div class="order__head"><i class="icon icon-${done ? 'check' : 'truck'}${done ? ' is-done' : ''}"></i><div><h3>${STEPS[order.step - 1]}</h3><p>${order.when}${done ? 'にお届けしました' : 'にお届け予定'}</p></div></div>
      ${done ? '' : `<ol class="steps" aria-label="配送状況: ${STEPS[order.step - 1]}">${STEPS.map((step, i) => `<li class="${i < order.step - 1 ? 'is-done' : i === order.step - 1 ? 'is-now' : ''}">${step}</li>`).join('')}</ol>`}
      <div class="goods__photos">${goods.map(({ id, name }) => `<a class="tile" href="product.html?id=${id}" aria-label="${name}"><img src="../images/products/${id}.webp" alt="" width="560" height="560" /></a>`).join('')}</div>
      <p class="order__sum"><b>${cost.pieces}点・${yenOf(cost.total)}</b><small>${order.placed} 注文番号 ${order.number}</small></p>
      <div class="fold__pair">${done
        ? `<button class="button button--round button--quiet" data-again="${order.number}">もう一度購入</button><button class="button button--round button--quiet" data-soon>レビューを書く</button>`
        : '<button class="button button--round button--quiet" data-soon>配送状況を追跡</button><button class="button button--round button--quiet" data-soon>詳細を見る</button>'}</div>
    </li>`;
  };
  const expected = Math.floor(costOf(goodsOf(ORDERS[0])).goods / 100); // a sample: one point for every 100 yen
  const shortcuts = [['orders', '注文履歴', 'orders', '#'], ['favorites', 'お気に入り', 'heart', '#'], ['later', 'あとで買う', 'cart', ''], ['points', 'ポイント履歴', 'points', '#']];
  const again = [...new Set([...ORDERS].reverse().flatMap(({ goods }) => Object.keys(goods)))].map(find).filter(({ stock }) => stock !== 0).slice(0, 4);

  get('.account').insertAdjacentHTML('beforeend', `
    <section class="member">
      <div class="member__who"><span class="member__sign">${CUSTOMER.name[0]}</span><p><b>${CUSTOMER.name} 様</b><small>${CUSTOMER.email}</small></p></div>
      <p class="member__points"><small>保有ポイント</small><b>${CUSTOMER.points}<span>pt</span></b><small>＋${expected}pt 獲得予定</small></p>
      <div class="fold__pair"><button class="button button--round" data-soon><i class="icon icon-member"></i>会員証</button><button class="button button--round" data-soon><i class="icon icon-coupon"></i>クーポン ${CUSTOMER.coupons.length}枚</button></div>
    </section>
    <section>
      <h2>最近の注文</h2>
      <ul class="stack orders">${ORDERS.map(orderCard).join('')}</ul>
    </section>
    <ul class="shortcuts">${shortcuts.map(([id, name, sign, href]) => `<li class="shortcut shortcut--${id}">${href ? `<a href="${href}">${name}</a>` : `<button data-dialog="later" aria-haspopup="dialog">${name}</button>`}<i class="icon icon-${sign}"></i></li>`).join('')}</ul>
    ${shelf({ title: 'もう一度購入', href: '#', products: again })}
    <section class="card block">
      <ul class="account__rows">
        <li><a href="#">友達紹介<span>+300pt</span></a></li>
        <li><a href="#">お届け先<span>${CUSTOMER.postal}</span></a></li>
        <li><a href="#">アカウント設定</a></li>
        <li><a href="#">ヘルプセンター</a></li>
        <li><a href="login.html?out">ログアウト</a></li>
      </ul>
    </section>`);

  try {
    localStorage.setItem('kokomart-demo-login', '1'); // whoever opens this page sees it as the customer
  } catch {}
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-again]');
    if (!button) return;
    const goods = goodsOf(ORDERS.find(({ number }) => number === button.dataset.again));
    goods.forEach(({ id, name, price, was, stock = Infinity, frozen, quantity }) => {
      const known = inCart.get(id);
      const more = Math.min(quantity, stock - (known?.quantity ?? 0));
      if (more > 0) changeQuantity(known ?? { id, photo: `products/${id}.webp`, name, price, was, stock, frozen, quantity: 0 }, more);
    });
    say(`${goods.length}種類の商品をカートに追加しました`);
  });
  if (new URLSearchParams(location.search).has('welcome')) {
    addEventListener('load', () => say('会員登録が完了しました。10%OFFクーポンをお届けしました'));
    history.replaceState(null, '', 'account.html');
  }
})();

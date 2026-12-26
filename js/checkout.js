// Checkout with the made-up customer from data.js. It stops before payment: nothing is sent, and nothing is ordered.
(() => {
  const address = { ...CUSTOMER };
  const SLOTS = ['指定なし', '午前中', '14〜16時', '16〜18時', '18〜20時', '19〜21時'];
  const REGIONS = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');

  // Where to: the address, and the form that changes it
  const placeOf = ({ region, city, street, building }) => safe(`${region}${city}${street} ${building}`);
  const drawAddress = () => {
    get('.info').innerHTML = `<li><i class="icon icon-pin"></i><p><b>${safe(address.name)} 様</b>〒${safe(address.postal)}<br />${placeOf(address)}<br />${safe(address.phone)}</p></li>
      <li><i class="icon icon-mail"></i><p>${safe(address.email)}<small>注文確認メールをお送りします</small></p></li>`;
  };
  const field = (title, name, more = 'required', hint = '') => `<label class="field">${title}<input name="${name}" value="${safe(address[name])}" ${more} />${hint && `<small>${hint}</small>`}</label>`;
  get('#address-form').innerHTML = `${field('お名前', 'name')}
    <div class="form__pair">
      ${field('郵便番号', 'postal', 'required inputmode="numeric" pattern="[0-9]{3}-?[0-9]{4}"')}
      <label class="field">都道府県<select name="region">${REGIONS.map((region) => `<option${region === address.region ? ' selected' : ''}>${region}</option>`).join('')}</select></label>
    </div>
    <div class="form__pair form__pair--wide">
      ${field('市区町村', 'city')}
      ${field('町名・番地', 'street')}
    </div>
    ${field('建物名・部屋番号（任意）', 'building', '', 'マンション・アパート・会社宛ての場合は必ず入力してください。')}
    <div class="form__pair form__pair--wide">
      ${field('電話番号', 'phone', 'required type="tel"', '配達当日のご連絡に使用します。')}
      ${field('メールアドレス', 'email', 'required type="email"')}
    </div>`;
  get('#address-form').addEventListener('submit', (event) => {
    event.preventDefault();
    Object.assign(address, Object.fromEntries(new FormData(event.target)));
    drawAddress();
    get('#address').close();
    say('お届け先を変更しました');
  });
  get('.choices').insertAdjacentHTML('beforeend', SLOTS.map((slot, i) => `<label class="choice"><input type="radio" name="slot" value="${slot}"${i ? '' : ' checked'} /><span>${slot}</span></label>`).join(''));

  // Coupons and points
  get('#coupons .dialog__body').innerHTML = `<div role="radiogroup" aria-label="クーポン">
      ${CUSTOMER.coupons.map(({ id, name, offer, until }) => `<label class="pick"><input type="radio" name="coupon" value="${id}" /><span><b>${offer}</b><small>${name}・${until}まで</small></span><span class="pick__more saved"></span></label>`).join('')}
      <label class="pick"><input type="radio" name="coupon" value="" checked /><b>クーポンを使わない</b></label>
    </div>`;
  get('.switch-row').innerHTML = `<i class="icon icon-points"></i><span><b>ポイントを使う</b><small>${CUSTOMER.points}pt 保有・1pt = ¥1</small></span><span class="switch"><input type="checkbox" name="points" role="switch" /></span>`;
  const savingOf = ({ percent, delivery }, { goods, parcels }) => (percent ? Math.floor((goods * percent) / 100) : parcels.some(({ fee }) => fee) ? delivery : 0);

  // What it comes to
  const draw = () => {
    const products = [...inCart.values()];
    const cost = costOf(products);
    const coupon = CUSTOMER.coupons.find(({ id }) => id === get('[name="coupon"]:checked').value);
    const saving = coupon ? savingOf(coupon, cost) : 0;
    const points = get('[name="points"]').checked ? Math.min(CUSTOMER.points, cost.total - saving) : 0;
    const due = cost.total - saving - points;
    const delivery = cost.total - cost.goods - (coupon?.delivery ? saving : 0);
    const food = cost.goods - (coupon?.percent ? saving : 0);

    get('.checkout__coupon').innerHTML = `<i class="icon icon-coupon"></i><span><b>クーポン</b><small>${saving ? `${coupon.name}（${coupon.offer}）` : `${CUSTOMER.coupons.length}枚使えます`}</small></span><span class="pick__more${saving ? ' saved' : ''}">${saving ? `−${yenOf(saving)}` : '選ぶ'}<i class="icon icon-arrow"></i></span>`;
    CUSTOMER.coupons.forEach((each) => {
      const input = get(`[name="coupon"][value="${each.id}"]`);
      const amount = savingOf(each, cost);
      input.disabled = !amount;
      get('.pick__more', input.closest('.pick')).textContent = amount ? `−${yenOf(amount)}` : '適用不可';
    });

    get('.checkout__pieces').textContent = `${cost.pieces}点`;
    const photo = ({ photo }) => `<span class="tile"><img src="../images/${photo}" alt="" width="560" height="560" /></span>`;
    const row = (product) => `<li>${photo(product)}<a href="${product.set ? 'package.html?set=' : 'product.html?id='}${product.id}">${product.name}<small>${product.option ? `${product.option}・` : ''}数量 ${product.quantity}</small></a><b>${yenOf(product.price * product.quantity)}</b></li>`;
    get('.goods').innerHTML = `<summary><span class="goods__photos">${products.map(photo).join('')}</span><span class="goods__more"><span>すべて見る</span><span>閉じる</span><i class="icon icon-caret"></i></span></summary>
      ${cost.parcels.map(({ frozen, goods }) => `<h3><i class="icon icon-${frozen ? 'snow' : 'truck'}"></i>${frozen ? '冷凍便' : '常温便'}<span class="muted">3営業日以内に発送</span></h3><ul class="rows">${goods.map(row).join('')}</ul>`).join('')}`;

    get('.costs dl').innerHTML = `${costRows(cost)}
      ${saving ? `<div class="cost--saved"><dt>クーポン（${coupon.offer}）</dt><dd>−${yenOf(saving)}</dd></div>` : ''}
      ${points ? `<div class="cost--saved"><dt>ポイント利用（${points}pt）</dt><dd>−${yenOf(points)}</dd></div>` : ''}
      <div class="cost--total"><dt>合計<small>税込</small></dt><dd>${yenOf(due)}</dd></div>
      <div class="cost__tax"><dt>8%対象 ${yenOf(food)}</dt><dd>うち消費税 ${yenOf(Math.floor((food * 8) / 108))}</dd></div>
      ${delivery ? `<div class="cost__tax"><dt>10%対象 ${yenOf(delivery)}</dt><dd>うち消費税 ${yenOf(Math.floor((delivery * 10) / 110))}</dd></div>` : ''}`;
    get('.paybar .amount').textContent = yenOf(due);

    get('#end .dialog__body').innerHTML = `<div class="end">
        <span class="end__sign"><i class="icon icon-check"></i></span>
        <h2>デモはここまでです</h2>
        <p class="muted">実際のお店では、このあとお支払いページに進みます。注文もお支払いも発生していません。</p>
        <dl class="facts">
          <div><dt>お支払い金額</dt><dd><b>${yenOf(due)}</b></dd></div>
          <div><dt>お支払い方法</dt><dd>${get('[name="payment"]:checked').value}</dd></div>
          <div><dt>お届け先</dt><dd>${safe(address.name)} 様<br />〒${safe(address.postal)} ${placeOf(address)}</dd></div>
          <div><dt>お届け時間帯</dt><dd>${get('[name="slot"]:checked').value}</dd></div>
        </dl>
      </div>`;

    // Nothing in the cart: nothing to pay for
    if (!products.length) {
      get('.paybar')?.remove();
      get('.checkout').innerHTML = `<div class="cart__empty">
          <img src="../images/empty-states/cart-empty.webp" alt="" width="480" height="480" />
          <h1 class="cart__empty-title">カートが空です</h1>
          <p class="muted">購入手続きに進む前に、商品をカートに追加してください。</p>
          <a class="button button--round button--large" href="products.html">商品を見る</a>
        </div>`;
    }
  };

  drawAddress();
  document.addEventListener('cartchange', () => get('.costs') && draw());
  document.addEventListener('change', (event) => ['slot', 'payment', 'coupon', 'points'].includes(event.target.name) && draw());
  document.addEventListener('submit', () => draw());

  // The whole demo from the start: forget the cart, what was kept for later, the searches and the login
  get('[data-restart]').addEventListener('click', () => {
    try {
      Object.keys(localStorage).filter((key) => key.startsWith('kokomart-demo-')).forEach((key) => localStorage.removeItem(key));
    } catch {}
    location.href = '../index.html';
  });
})();

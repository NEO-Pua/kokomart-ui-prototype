// What the pages in pages/ have around their own content: header, footer, bottom bar, menu, cart and search.
// index.html has its own copy of these in its HTML, so a change here belongs there too.
//   <body data-here="categories">  which button of the bottom bar is the current one
//   <body data-title="読みもの">    the page's name, above its content
//   <body data-beside="filter">    what stands left of the bottom bar: a list has its filter there,
//   <body data-beside="back">      and a product and a package set have the way back. Other pages have nothing there.
//   <body data-parent="…">         where the way back leads when there is no page before this one
//   <body data-frame="plain">      only the logo and the way back: checkout, login and sign-up
// As on the live store, the header is the same on every page. Only the bottom bar changes.
(() => {
  const { here, title, beside, frame = 'shop', parent = 'products.html' } = document.body.dataset;
  let loggedIn = here === 'account'; // login.html and account.html keep this in the browser
  try {
    loggedIn ||= Boolean(localStorage.getItem('kokomart-demo-login'));
  } catch {}
  const icon = (name) => `<i class="icon icon-${name}"></i>`;
  const logo = '<img src="../images/brand/logo-live.webp" alt="Kokomart" width="480" height="110" />';
  const soon = 'href="#"'; // demo.js says that such a page is not ready
  const backLink = (classes) => `<a class="${classes}" href="${parent}" data-back aria-label="前のページに戻る">${icon('back')}</a>`;

  // The same header as on the home page
  const homeLink = (classes) => `<a class="${classes}" href="../index.html">${logo.replace('Kokomart', 'Kokomart ホーム')}</a>`;
  const header = frame === 'plain'
    ? `<header class="bar">${backLink('float')}${homeLink('bar__logo')}</header>`
    : `<header class="header">
        <div class="header__start">
          <button class="header__menu float" data-drawer="menu" aria-haspopup="dialog" aria-label="メニューを開く">${icon('menu')}</button>
          ${homeLink('header__logo')}
        </div>
        <button class="header__language" data-soon aria-label="言語を切り替える">${icon('language')}${icon('caret')}</button>
        <button class="header__search float" data-screen="search" aria-haspopup="dialog" aria-label="商品・ブランドを検索">${icon('search')}<span class="header__words">麻辣湯</span><span class="header__submit">${icon('search')}</span></button>
        <div class="header__end">
          ${loggedIn
            ? `<a class="header__login float" href="account.html" aria-label="マイページ">${icon('user')}<span>マイページ</span></a>`
            : `<a class="header__login float" href="login.html" aria-label="ログイン / 会員登録">${icon('user')}<span>ログイン</span></a>`}
          <div class="header__links">
            <a ${soon} aria-label="お気に入り" title="お気に入り">${icon('heart')}</a>
            <button class="header__cart" data-drawer="cart" aria-haspopup="dialog" aria-label="カート" title="カート">${icon('cart')}<span class="count"></span></button>
          </div>
        </div>
      </header>`;

  // First in the menu: the customer, or the way to become one. The same row for both.
  const [whoLink, whoSign, who, what] = loggedIn
    ? ['account.html', CUSTOMER.name[0], `${CUSTOMER.name} 様`, `${CUSTOMER.points}pt・クーポン${CUSTOMER.coupons.length}枚`]
    : ['login.html', icon('user'), 'ログイン・新規登録', '新規登録で<em>10%OFF</em>クーポン'];
  const menuLinks = [
    ['パッケージセット', 'package', 'packages.html'],
    ['ランキング', 'trend', 'products.html?list=ranking'],
    ['新着商品', 'ai', 'products.html?list=new'],
    ['ブランド', 'tag', '#'],
    ['読みもの', 'reading', 'articles.html'],
  ];

  const column = (title, links) => `<nav aria-label="${title}">
      <p class="footer__title">${title}</p>
      <ul>${links.map(([name, href = '#']) => `<li><a href="${href}">${name}</a></li>`).join('')}</ul>
    </nav>`;
  const legal = `<div class="footer__legal">
        <nav aria-label="規約"><a ${soon}>特定商取引法に基づく表記</a><a ${soon}>利用規約</a><a ${soon}>プライバシーポリシー</a></nav>
        <p>© 2026 KokoMart（ココマート）。無断転載を禁じます。</p>
      </div>`;
  const footer = `<footer class="footer">
      <div class="footer__card card">
        <div class="footer__about">
          ${logo}
          <button class="detail__tool" data-soon aria-label="このサイトをシェア" title="このサイトをシェア">${icon('share')}</button>
          <p class="muted">中華食材・アジア食品を日本全国のご自宅へお届けするオンラインストアです。表示価格はすべて税込です。</p>
        </div>
        ${column('サポート', [['注文を照会する'], ['お問い合わせ'], ['送料・配送について'], ['返品・交換について']])}
        ${column('会社情報', [['会社概要'], ['読みもの', 'articles.html'], ['お知らせ']])}
      </div>
      ${legal}
    </footer>`;

  // Bottom bar, as on the home page. What stands left of it depends on the page, as on the live store.
  const besides = {
    filter: `<button class="tabbar__beside" data-drawer="filter" aria-haspopup="dialog" aria-label="絞り込み・並び替え">${icon('filter')}<span class="filter__count"></span></button>`,
    back: backLink('tabbar__beside tabbar__beside--back'),
  };
  const tab = (name, label, href, sign = name) => `<a href="${href}" aria-label="${label}"${here === name ? ' aria-current="page"' : ''}>${icon(sign)}</a>`;
  const tabbar = `<nav class="tabbar" aria-label="メインメニュー">
      ${besides[beside] ?? ''}
      <div class="tabbar__pill">
        ${tab('home', 'ホーム', '../index.html')}
        ${tab('categories', 'カテゴリ', 'products.html')}
        ${tab('reading', '読みもの', 'articles.html')}
        <a class="tabbar__ai" ${soon} aria-label="ココAIに相談">${icon('ai')}</a>
      </div>
      <button class="tabbar__cart is-empty" data-drawer="cart" aria-haspopup="dialog" aria-label="カートを開く">${icon('cart-fill')}<span class="count"></span></button>
    </nav>`;

  const menu = `<dialog class="drawer drawer--menu" id="menu" aria-label="メニュー">
      <div class="drawer__head">
        ${logo}
        <button class="float" data-close aria-label="メニューを閉じる">${icon('close')}</button>
      </div>
      <div class="drawer__body">
        <a class="card member-link" href="${whoLink}"><span class="member__sign">${whoSign}</span><p><b>${who}</b><small>${what}</small></p>${icon('arrow')}</a>
        <nav aria-label="見つける">
          <a class="card card--red menu__sale" href="products.html?list=sale">
            <p><b>セール</b><small>${PRODUCTS.filter(({ was }) => was).length}点の商品</small></p>
            ${['taro-milk-tea', 'lao-gan-ma-peanut-chili-oil'].map((id) => `<span class="tile"><img src="../images/products/${id}.webp" alt="" width="560" height="560" /></span>`).join('')}
          </a>
          <ul class="menu__links">${menuLinks.map(([name, sign, href]) => `<li><a href="${href}">${icon(sign)}${name}</a></li>`).join('')}</ul>
        </nav>
        <nav class="menu__foot" aria-label="設定とヘルプ">
          <a class="button button--round button--large button--quiet" ${soon} aria-label="お届け先 150-0002">${icon('pin')}150-0002</a>
          <a class="button button--round button--large button--quiet" ${soon} aria-label="言語 日本語">${icon('language')}日本語</a>
          <p><a ${soon}>ヘルプ・お問い合わせ</a><a ${soon}>会社概要</a></p>
        </nav>
      </div>
    </dialog>`;

  // The cart, the only one. Two parcels: goods that travel at room temperature and frozen goods. cart.js and demo.js fill it in.
  const parcel = (kind, name, sign) => `<section class="parcel${kind}" hidden>
      <header class="parcel__head">
        <span class="ring"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5" /><circle cx="22" cy="22" r="20.5" pathLength="100" /></svg>${icon(sign)}</span>
        <h3>${name}</h3>
        <p class="parcel__status"></p>
      </header>
      <ul></ul>
    </section>`;
  const line = `<template id="cart-line">
      <li class="line">
        <div class="tile"><img alt="" width="560" height="560" /></div>
        <p class="line__name"><a href="#"></a></p>
        <p class="line__price"></p>
        <p class="line__low"></p>
        <button class="button button--round line__move">あとで買う</button>
      </li>
    </template>`;
  const cart = `<dialog class="drawer drawer--cart" id="cart" aria-label="カート">
      <div class="cart__card">
        <div class="drawer__body">
          ${parcel('', '常温便', 'truck') + parcel(' parcel--frozen', '冷凍便', 'snow')}
          <div class="cart__empty">
            <img src="../images/empty-states/cart-empty.webp" alt="" width="480" height="480" />
            <p class="cart__empty-title">カートは空です</p>
            <p class="muted">気になる商品を追加してから購入手続きへ進めます。</p>
            <button class="button button--round button--large" data-close>商品を見る</button>
          </div>
        </div>
        <div class="drawer__foot" hidden>
          <dl class="cart__sum"><dt>合計<small></small></dt><dd></dd></dl>
          <a class="button button--round button--sale" href="checkout.html">購入手続きへ</a>
        </div>
      </div>
      <button class="cart__later" data-dialog="later" aria-haspopup="dialog" hidden></button>
      <button class="float cart__close" data-close aria-label="カートを閉じる">${icon('close')}</button>
    </dialog>`;
  // What is kept for later. It opens over the cart, and by itself from the account page.
  const later = `<dialog class="dialog" id="later" aria-label="あとで買う">
      <div class="dialog__head"><h2>あとで買う</h2><button class="float" data-close aria-label="あとで買うを閉じる">${icon('close')}</button></div>
      <div class="dialog__body">
        <ul></ul>
        <p class="muted">まだ何もありません。カートの商品の「あとで買う」を押すと、ここに移ります。</p>
      </div>
    </dialog>`;

  // Over the whole screen; search.js fills it
  const search = `<dialog class="screen" id="search" aria-label="商品を検索">
      <div class="screen__head">
        <form class="search__field float" action="products.html" role="search">
          ${icon('search')}
          <input type="search" name="q" placeholder="商品・ブランドを検索" aria-label="商品・ブランドを検索" autocomplete="off" enterkeyhint="search" required />
          <button type="reset" aria-label="入力を消す">${icon('close')}</button>
        </form>
        <button class="float" data-close aria-label="検索を閉じる">${icon('close')}</button>
      </div>
      <div class="screen__body">
        <div class="search__start"></div>
        <div class="search__found" aria-live="polite" hidden></div>
      </div>
    </dialog>`;

  document.body.insertAdjacentHTML('afterbegin', header);
  if (title !== undefined) document.querySelector('main').insertAdjacentHTML('afterbegin', `<h1 class="title">${title}</h1>`);
  document.querySelector('.shop').insertAdjacentHTML('afterend', {
    shop: footer + tabbar + menu + cart + later + search + line,
    plain: `<footer class="footer">${legal}</footer>`,
  }[frame]);
  document.body.insertAdjacentHTML('beforeend', '<p class="toast" role="status"></p>');
})();

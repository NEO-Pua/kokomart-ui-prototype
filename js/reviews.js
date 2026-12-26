// Reviews on a product page, and all of them in a drawer.
// SAMPLES: these texts are made up to show the design. They are not from customers.
// The page does not say so (the owner's choice for this demo): never take them over into the real store.
// The stars on a product come from the live store; there every rated product has 5.0 at the moment, so the samples have five.
// helpful = votes, not shown: they only set the order "関連度順", and are mixed so that it differs from "新しい順" on every product.
const REVIEWS = [
  { date: '2026-12-18', helpful: 3, text: '懐かしい味で、届いたその日にいただきました。次はまとめて注文しようと思います。' },
  { date: '2026-12-12', helpful: 6, text: '近所のスーパーではなかなか見かけないので、ここで買えて助かっています。家族にも好評でした。' },
  { date: '2026-12-05', helpful: 1, text: '梱包がていねいで、つぶれもなくきれいな状態で届きました。賞味期限にも余裕があって安心です。' },
  { date: '2026-11-29', helpful: 5, text: '中国の友人にすすめられて購入。期待していたとおりの味で、リピート決定です。' },
  { date: '2026-11-21', helpful: 2, text: '香りがよく、量もちょうどいいです。常備しておきたい一品になりました。' },
  { date: '2026-11-14', helpful: 8, text: 'はじめて買いましたが、思ったよりクセがなくておいしかったです。' },
  { date: '2026-11-03', helpful: 4, text: '注文から3日で届きました。ほかの味も試してみたいです。' },
  { date: '2026-10-26', helpful: 7, text: 'お土産にしたら喜ばれました。自分用にもう一つ買い足しました。' },
];
const byHelpful = (a, b) => b.helpful - a.helpful;
// Which of them a product gets: all eight where the live store has a rating, else three to seven, each product starting with another one
const reviewsFor = (product) => {
  if (product.stars) return REVIEWS.slice(0, reviewCountOf(product)).sort(byHelpful);
  const i = PRODUCTS.indexOf(product);
  return Array.from({ length: reviewCountOf(product) }, (_, n) => REVIEWS[(i + n) % REVIEWS.length]).sort(byHelpful);
};
const reviewCard = ({ date, text }) => {
  const [year, month, day] = date.split('-').map(Number);
  return `<li class="review">
    <div class="review__head">
      <p class="review__stars" role="img" aria-label="5段階中5">${'<i class="icon icon-star"></i>'.repeat(5)}</p>
      <time datetime="${date}">${year}年${month}月${day}日</time>
      <button class="review__more" data-soon aria-label="このレビューのメニュー"><i class="icon icon-dots"></i></button>
    </div>
    <p class="review__text">${text}</p>
    <div class="review__foot">
      <p>購入者さん<span class="badge">購入済み</span></p>
      <button class="review__helpful" aria-pressed="false" data-on="参考になったと伝えました" data-off="取り消しました"><i class="icon icon-thumb"></i>参考になった</button>
    </div>
  </li>`;
};
const scoreOf = ({ stars = 5 }, reviews) => `<div class="score">
    <p class="score__number">${stars.toFixed(1)}</p>
    <div><p class="review__stars">${'<i class="icon icon-star"></i>'.repeat(5)}</p><p class="muted">${reviews.length}件のレビュー</p></div>
    <dl class="score__bars">${[5, 4, 3, 2, 1].map((star) => `<div><dt>${star}</dt><dd style="--part: ${star === 5 ? 100 : 0}%"></dd></div>`).join('')}</dl>
  </div>`;

// For a product without any: one line among the folds says so. In the demo every product has some, in the real store most have none yet.
const NO_REVIEWS = '<section class="fold fold--none" id="reviews"><h2>レビュー</h2><span class="muted">まだありません</span><button data-soon aria-label="レビューを書く">書く</button></section>';
const reviewsOf = (product) => {
  const reviews = reviewsFor(product);
  get('#reviews-all .drawer__body').innerHTML = `${scoreOf(product, reviews)}
    <button class="button button--round button--quiet reviews__button" data-soon>レビューを書く</button>
    <fieldset class="choices"><legend class="visually-hidden">並び替え</legend>${[['helpful', '関連度順'], ['newest', '新しい順']].map(([value, name], i) => `<label class="choice"><input type="radio" name="order" value="${value}"${i ? '' : ' checked'} /><span>${name}</span></label>`).join('')}</fieldset>
    <ul class="reviews__list">${reviews.map(reviewCard).join('')}</ul>`;
  get('#reviews-all').addEventListener('change', (event) => {
    const orders = { helpful: byHelpful, newest: (a, b) => b.date.localeCompare(a.date) };
    get('#reviews-all .reviews__list').innerHTML = [...reviews].sort(orders[event.target.value]).map(reviewCard).join('');
  });
  return `${scoreOf(product, reviews)}
    <ul class="reviews__list">${reviews.slice(0, 2).map(reviewCard).join('')}</ul>
    <button class="button button--round button--quiet reviews__button" data-drawer="reviews-all" aria-haspopup="dialog">すべてのレビューを見る</button>`;
};

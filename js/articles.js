// 読みもの: all articles (articles.html), and what stands below the one that can be read here (article.html)
(() => {
  // Only the first article has a page of its own. The others say that they are not ready.
  const hrefOf = (article) => (article === ARTICLES[0] ? 'article.html' : '#');
  const photoOf = ({ id }) => `<img src="../images/articles/${id}.webp" alt="" loading="lazy" />`;
  const row = (article) => `<li class="story">${photoOf(article)}<div><h3><a href="${hrefOf(article)}">${article.title}</a></h3><p class="muted">${[article.topic, article.date].filter(Boolean).join('・')}</p></div></li>`;

  const list = get('.stories');
  if (list) {
    const topics = [...new Set(ARTICLES.map(({ topic }) => topic))];
    get('.chips').innerHTML = ['すべて', ...topics].map((topic, i) => `<button class="chip" value="${i ? topic : ''}">${topic}</button>`).join('');
    const draw = (chosen) => {
      get('.chips').querySelectorAll('button').forEach((chip) => (chip.ariaPressed = chip.value === chosen));
      const [first, ...rest] = ARTICLES.filter(({ topic }) => !chosen || topic === chosen);
      list.innerHTML = `<article class="story story--lead">
          ${photoOf(first)}
          <p class="badge badge--new">${first === ARTICLES[0] ? '今日の注目' : first.topic}</p>
          <h2><a href="${hrefOf(first)}">${first.title}</a></h2>
          ${first.lead ? `<p class="muted">${first.lead}</p>` : first.date ? `<p class="muted">${first.date}</p>` : ''}
        </article>
        <ul class="stories__rows">${rest.map(row).join('')}</ul>`;
    };
    get('.chips').addEventListener('click', (event) => {
      const chip = event.target.closest('button');
      if (chip) draw(chip.value);
    });
    draw('');
    return;
  }

  const goods = ARTICLES[0].goods.map(find);
  get('.along').innerHTML = `<h2>この記事の商品</h2>
    <ul>${goods.map(alongRow).join('')}</ul>
    <button class="button button--round button--sale along__all">まとめてカートに追加<span class="amount">${yenOf(goods.reduce((sum, { price }) => sum + price, 0))}</span></button>`;
  get('.along__all').addEventListener('click', () => {
    const buttons = [...document.querySelectorAll('.along .round--add')].filter((button) => !inCart.has(idOf(button)));
    buttons.forEach((button) => changeQuantity(productOf(button), 1));
    say(buttons.length ? `${buttons.length}点をカートに追加しました` : 'すべてカートに入っています');
  });
  get('.others ul').innerHTML = ARTICLES.slice(1, 4).map(row).join('');
})();

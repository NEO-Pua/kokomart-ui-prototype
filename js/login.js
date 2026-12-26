// Login and sign-up, samples both: nothing that is typed is sent, read or kept. The browser only remembers
// that the demo's customer is logged in, so that the other pages can show it.
(() => {
  const logIn = (to) => {
    try {
      localStorage.setItem('kokomart-demo-login', '1');
    } catch {}
    location.replace(to); // so that the way back does not lead through the login
  };
  if (new URLSearchParams(location.search).has('out')) {
    try {
      localStorage.removeItem('kokomart-demo-login');
    } catch {}
    addEventListener('load', () => say('ログアウトしました'));
    history.replaceState(null, '', 'login.html');
  }

  const steps = [...document.querySelectorAll('.step')];
  const mark = (now) => document.querySelectorAll('.steps li').forEach((step, i) => {
    step.className = i < now ? 'is-done' : i === now ? 'is-now' : '';
    step.ariaCurrent = i === now ? 'step' : null;
  });
  if (steps.length) mark(0);
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    const now = steps.indexOf(event.target);
    const next = steps[now + 1];
    if (!next) return logIn(steps.length ? 'account.html?welcome' : 'account.html');
    event.target.hidden = true;
    next.hidden = false;
    mark(now + 1);
    scrollTo({ top: 0, behavior: 'instant' });
    get('h1', next).focus();
  });
})();

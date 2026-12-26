// The demo is designed for phones, and there is no desktop layout for now. On a screen from 960px wide, phone.html shows the
// page inside a phone. Every page loads this first, so that nothing else is seen on the way there.
(() => {
  const demo = new URL('..', document.currentScript.src).href; // the demo's folder
  if (self === top) {
    const wide = matchMedia('(min-width: 960px)');
    const move = () => wide.matches && location.replace(`${demo}phone.html#${location.href.slice(demo.length)}`);
    wide.addEventListener('change', move);
    move();
    return;
  }
  // Inside the phone: tell phone.html which page this is, so that its address leads back here, and whether the cart is open
  document.documentElement.classList.add('is-framed');
  document.head.append(Object.assign(document.createElement('script'), { src: `${demo}js/drag.js` })); // the mouse works like a finger
  const tell = () => setTimeout(() => parent.postMessage({ page: location.href, title: document.title, cart: Boolean(document.querySelector('.drawer--cart[open]')) }, '*')); // "*": a page opened as a file has no address of its own to name
  ['pageshow', 'click', 'change', 'close'].forEach((event) => addEventListener(event, tell, true)); // a list's filter changes its address too
})();

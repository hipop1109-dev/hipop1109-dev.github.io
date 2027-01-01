// Keep deep links to the same section when the reader changes language.
(() => {
  'use strict';
  const link = document.querySelector('.language a');
  if (!link) return;
  const update = () => { link.hash = window.location.hash; };
  update();
  window.addEventListener('hashchange', update);
})();

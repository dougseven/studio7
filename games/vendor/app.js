/* Neon Arcade: turn on the offline cache (games/sw.js) on the live site */
(function () {
  var base = new URL('..', document.currentScript.src);
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  addEventListener('load', function () {
    navigator.serviceWorker.register(new URL('sw.js', base), { scope: base.pathname }).catch(function () {});
  });
})();

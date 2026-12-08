/* Preview site only: no purchases. Blocks add to cart, checkout and cart updates, and shows a toast. */
(function () {
  var toast = document.querySelector('.preview-toast');
  var timer;
  function show() {
    if (!toast) return;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(function () { toast.hidden = true; }, 2600);
  }
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f && f.tagName === 'FORM') {
      e.preventDefault();
      e.stopImmediatePropagation();
      show();
    }
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button[type=submit], .cart__remove') : null;
    if (t) { e.preventDefault(); e.stopImmediatePropagation(); show(); }
  }, true);
})();

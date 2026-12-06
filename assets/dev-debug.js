/* dev-debug.js — PROTOTYPE ONLY, do not ship to Shopify.
   Shows a small badge with the viewport width, the current root font-size
   (1rem) and how many columns the product grid has. Hide it with ?nodebug. */
(function () {
  if (/[?&]nodebug\b/.test(location.search)) return;
  var box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset-block-end:12px;inset-inline-start:12px;z-index:99999;' +
    'font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#111;color:#fff;padding:6px 10px;' +
    'border-radius:6px;pointer-events:none;opacity:.88;white-space:pre';
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(box); update(); });

  function update() {
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    var grid = document.querySelector('.lum-pgrid');
    var cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : '–';
    box.textContent = 'viewport ' + innerWidth + 'px   1rem = ' + rem.toFixed(1) + 'px   grid cols ' + cols;
  }
  addEventListener('resize', function () { requestAnimationFrame(update); });
})();

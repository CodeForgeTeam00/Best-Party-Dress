/* ==========================================================================
   global.js — FLumera behaviours, rewritten so they survive Shopify.

   Why the change: FLumera ran each component once on page load
   (document.querySelectorAll(...).forEach). In the Shopify theme editor a
   section is re-rendered every time a merchant changes a setting, and the new
   HTML would come back with no JavaScript attached.

   Pattern used here:
     - Click/keyboard behaviours use ONE listener on document (event delegation),
       so they work for any HTML, now or later.
     - Behaviours that need per-element setup are registered with
       Lum.register(selector, initFn). Lum.init(root) runs them inside `root`,
       on page load and again on `shopify:section:load` for the new section.
       Each element is set up only once.
   Add a new component the same way:
       Lum.register('[data-my-thing]', function (el) { ... });
   ========================================================================== */
(function () {
  'use strict';

  var Lum = (window.Lum = window.Lum || {});
  var registry = [];

  Lum.register = function (selector, init) {
    registry.push({ selector: selector, init: init });
    if (document.readyState !== 'loading') run(document, selector, init);
  };

  function run(root, selector, init) {
    var list = root.querySelectorAll(selector);
    if (root.matches && root.matches(selector)) list = [root].concat(Array.prototype.slice.call(list));
    Array.prototype.forEach.call(list, function (el) {
      el.__lumDone = el.__lumDone || {};
      if (el.__lumDone[selector]) return;
      el.__lumDone[selector] = true;
      try { init(el); } catch (err) { console.error('[Lum]', selector, err); }
    });
  }

  Lum.init = function (root) {
    root = root || document;
    registry.forEach(function (r) { run(root, r.selector, r.init); });
  };

  document.addEventListener('DOMContentLoaded', function () { Lum.init(document); });
  document.addEventListener('shopify:section:load', function (e) { Lum.init(e.target); });

  /* lock page scroll while any overlay (drawer / modal) is open */
  Lum.syncScrollLock = function () {
    var open = document.querySelector('[data-filter-drawer][data-open], .lum-modal[data-open]');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
})();

/* ---------- show more text ---------- */
Lum.register('.lum-showmore', function (el) {
  var btn = el.querySelector('[data-toggle]');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var open = el.toggleAttribute('data-expanded');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
});

/* ---------- dual price range ---------- */
Lum.register('[data-range]', function (root) {
  var MIN = +root.dataset.min, MAX = +root.dataset.max;
  var sMin = root.querySelector('[data-range-min]');
  var sMax = root.querySelector('[data-range-max]');
  var fFrom = root.querySelector('[data-range-from]');
  var fTo = root.querySelector('[data-range-to]');
  var fill = root.querySelector('[data-range-fill]');
  if (!sMin || !sMax) return;

  function pct(v) { return ((v - MIN) / (MAX - MIN)) * 100; }
  function draw() {
    var lo = +sMin.value, hi = +sMax.value;
    if (fill) {
      fill.style.insetInlineStart = pct(lo) + '%';
      fill.style.inlineSize = (pct(hi) - pct(lo)) + '%';
    }
  }
  function fromSliders(e) {
    var lo = +sMin.value, hi = +sMax.value;
    if (lo > hi) {
      if (e && e.target === sMin) { lo = hi; sMin.value = lo; } else { hi = lo; sMax.value = hi; }
    }
    if (fFrom) fFrom.value = lo;
    if (fTo) fTo.value = hi;
    draw();
  }
  function fromFields() {
    var lo = Math.max(MIN, Math.min(+fFrom.value || MIN, MAX));
    var hi = Math.max(MIN, Math.min(+fTo.value || MAX, MAX));
    if (lo > hi) lo = hi;
    sMin.value = lo; sMax.value = hi; draw();
  }
  sMin.addEventListener('input', fromSliders);
  sMax.addEventListener('input', fromSliders);
  if (fFrom) fFrom.addEventListener('change', fromFields);
  if (fTo) fTo.addEventListener('change', fromFields);
  draw();
});

/* ---------- colour swatches (single select) ---------- */
Lum.register('.lum-swatches', function (group) {
  group.addEventListener('click', function (e) {
    var btn = e.target.closest('.lum-swatch');
    if (!btn || btn.disabled || btn.classList.contains('disabled')) return;
    group.querySelectorAll('.lum-swatch').forEach(function (s) {
      var chip = s.querySelector('.lum-swatch__chip');
      if (chip) chip.classList.toggle('is-selected', s === btn);
      s.setAttribute('aria-pressed', s === btn ? 'true' : 'false');
    });
  });
});

/* ---------- live filter for a list (e.g. brands in the filter drawer) ---------- */
Lum.register('[data-fsearch]', function (group) {
  var input = group.querySelector('[data-fsearch-input]');
  if (!input) return;
  var items = Array.prototype.slice.call(group.querySelectorAll('[data-fsearch-item]'));
  var empty = group.querySelector('[data-fsearch-empty]');
  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase();
    var shown = 0;
    items.forEach(function (item) {
      var match = item.textContent.trim().toLowerCase().indexOf(q) !== -1;
      item.hidden = !match;
      if (match) shown++;
    });
    if (empty) empty.hidden = shown !== 0;
  });
});

/* ---------- OTP inputs ---------- */
Lum.register('[data-otp]', function (group) {
  var inputs = Array.prototype.slice.call(group.querySelectorAll('input'));
  function onlyDigits(str) { return (str || '').replace(/\D/g, ''); }
  inputs.forEach(function (input, i) {
    input.addEventListener('input', function () {
      input.value = onlyDigits(input.value).slice(-1);
      if (input.value && i < inputs.length - 1) inputs[i + 1].focus();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace' && !input.value && i > 0) { inputs[i - 1].focus(); inputs[i - 1].value = ''; e.preventDefault(); }
      if (e.key === 'ArrowLeft' && i > 0) { inputs[i - 1].focus(); e.preventDefault(); }
      if (e.key === 'ArrowRight' && i < inputs.length - 1) { inputs[i + 1].focus(); e.preventDefault(); }
    });
    input.addEventListener('paste', function (e) {
      e.preventDefault();
      var digits = onlyDigits((e.clipboardData || window.clipboardData).getData('text'));
      if (!digits) return;
      inputs.forEach(function (inp, k) { inp.value = digits[k] || ''; });
      var next = inputs.findIndex(function (inp) { return !inp.value; });
      (next === -1 ? inputs[inputs.length - 1] : inputs[next]).focus();
    });
  });
});

/* ---------- product swiper (only if Swiper is loaded on the page) ---------- */
Lum.register('[data-pswiper]', function (el) {
  if (!window.Swiper) return;
  new window.Swiper(el.querySelector('.swiper'), {
    slidesPerView: 1.15,
    spaceBetween: 12,
    watchOverflow: true,
    navigation: {
      prevEl: el.querySelector('.lum-pswiper__arrow--prev'),
      nextEl: el.querySelector('.lum-pswiper__arrow--next'),
    },
    breakpoints: {
      520: { slidesPerView: 1.6 },
      768: { slidesPerView: 2.1 },
      1024: { slidesPerView: 1.6 },
      1280: { slidesPerView: 1.8 },
    },
  });
});

/* ---------- delegated: accordion, drawer, modal, steps, copy ---------- */
(function () {
  'use strict';

  function openDrawer(btn) {
    var drawer = document.getElementById(btn.getAttribute('aria-controls'));
    if (!drawer) return;
    drawer.setAttribute('data-open', '');
    drawer.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
    Lum.syncScrollLock();
    var focusable = drawer.querySelector('[data-filter-close], button, input');
    if (focusable) focusable.focus();
  }
  function closeDrawer(drawer) {
    if (!drawer) return;
    drawer.removeAttribute('data-open');
    drawer.setAttribute('aria-hidden', 'true');
    var btn = document.querySelector('[data-filter-open][aria-controls="' + drawer.id + '"]');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    Lum.syncScrollLock();
  }
  function openModal(id) {
    var modal = document.getElementById('modal-' + id);
    if (!modal) return;
    modal.setAttribute('data-open', '');
    Lum.syncScrollLock();
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.removeAttribute('data-open');
    Lum.syncScrollLock();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    var el;

    if ((el = t.closest('[data-accordion-toggle]'))) {
      var item = el.closest('[data-accordion-item]');
      if (item) el.setAttribute('aria-expanded', item.toggleAttribute('data-open') ? 'true' : 'false');
      return;
    }
    if ((el = t.closest('[data-filter-open]'))) { openDrawer(el); return; }
    if ((el = t.closest('[data-filter-close]'))) { closeDrawer(el.closest('[data-filter-drawer]')); return; }
    if ((el = t.closest('[data-modal-open]'))) { openModal(el.getAttribute('data-modal-open')); return; }
    if ((el = t.closest('[data-modal-close]'))) { closeModal(el.closest('.lum-modal')); return; }

    if ((el = t.closest('[data-step-next], [data-step-back]'))) {
      var modal = el.closest('.lum-modal');
      var n = el.getAttribute(el.hasAttribute('data-step-next') ? 'data-step-next' : 'data-step-back');
      if (modal) modal.querySelectorAll('.lum-step').forEach(function (s) {
        s.classList.toggle('is-active', s.getAttribute('data-step') === n);
      });
      return;
    }

    if ((el = t.closest('[data-copy]'))) {
      e.preventDefault();
      var src = document.querySelector(el.getAttribute('data-copy'));
      var text = src ? (src.value || src.textContent).trim() : '';
      if (!text || !navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        el.classList.add('is-copied');
        setTimeout(function () { el.classList.remove('is-copied'); }, 1500);
      });
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('[data-filter-drawer][data-open]').forEach(closeDrawer);
    document.querySelectorAll('.lum-modal[data-open]').forEach(closeModal);
  });

  /* theme editor: close overlays when their section is unloaded */
  document.addEventListener('shopify:section:unload', function () {
    document.documentElement.style.overflow = '';
  });
})();

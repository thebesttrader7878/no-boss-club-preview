/* No Boss Club theme scripts: variant picker, quantity, sort, drawer, reveal. */
(function () {
  document.documentElement.classList.add('js');

  // Header height for the mobile drawer
  var header = document.querySelector('[data-header]');
  function setHeaderBottom() {
    if (!header) return;
    var r = header.getBoundingClientRect();
    document.documentElement.style.setProperty('--header-bottom', r.bottom + 'px');
  }
  setHeaderBottom();
  window.addEventListener('resize', setHeaderBottom);
  var drawer = document.querySelector('[data-drawer]');
  if (drawer) {
    drawer.addEventListener('toggle', function () {
      setHeaderBottom();
      document.body.style.overflow = drawer.open ? 'hidden' : '';
    });
  }

  // Reveal on scroll
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Collection sorting
  var sort = document.querySelector('[data-sort]');
  if (sort) {
    sort.addEventListener('change', function () {
      var url = new URL(window.location.href);
      url.searchParams.set('sort_by', sort.value);
      url.searchParams.delete('page');
      window.location.href = url.toString();
    });
  }

  // Quantity buttons
  document.querySelectorAll('[data-qty]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = btn.parentElement.querySelector('input');
      var v = parseInt(input.value, 10) || 1;
      input.value = Math.max(1, v + parseInt(btn.getAttribute('data-qty'), 10));
    });
  });

  // Variant picker
  document.querySelectorAll('[data-product]').forEach(function (root) {
    var jsonEl = root.querySelector('[data-product-json]');
    var form = root.querySelector('[data-product-form]');
    if (!jsonEl || !form) return;
    var product = JSON.parse(jsonEl.textContent);
    var idInput = form.querySelector('[data-variant-id]');
    var priceEl = root.querySelector('[data-price]');
    var addBtn = form.querySelector('[data-add]');
    var addLabel = form.querySelector('[data-add-label]');
    var tile = root.querySelector('[data-tile]');
    var designTile = root.querySelector('[data-design-tile]');
    var fieldsets = form.querySelectorAll('[data-option-index]');
    var labels = window.NBC_STRINGS || {};
    var money = function (cents) {
      try {
        return new Intl.NumberFormat(document.documentElement.lang || 'en', { style: 'currency', currency: (window.Shopify && Shopify.currency && Shopify.currency.active) || 'USD' }).format(cents / 100);
      } catch (e) { return '$' + (cents / 100).toFixed(2); }
    };

    function selected() {
      return Array.prototype.map.call(fieldsets, function (fs) {
        var c = fs.querySelector('input:checked');
        return c ? c.value : null;
      });
    }
    function findVariant(opts) {
      return product.variants.find(function (v) {
        return v.options.every(function (o, i) { return o === opts[i]; });
      });
    }
    function markAvailability(opts) {
      fieldsets.forEach(function (fs, idx) {
        fs.querySelectorAll('input').forEach(function (input) {
          var test = opts.slice(); test[idx] = input.value;
          var v = findVariant(test);
          var pill = input.nextElementSibling;
          if (pill) pill.classList.toggle('is-unavailable', !v || !v.available);
        });
      });
    }
    function update() {
      var opts = selected();
      var v = findVariant(opts);
      fieldsets.forEach(function (fs, i) {
        var l = fs.querySelector('[data-selected-label]');
        if (l) l.textContent = opts[i] || '';
      });
      markAvailability(opts);
      if (!v) {
        addBtn.disabled = true;
        addLabel.textContent = addBtn.getAttribute('data-unavailable') || 'Unavailable';
        return;
      }
      idInput.value = v.id;
      if (priceEl) priceEl.textContent = money(v.price);
      addBtn.disabled = !v.available;
      addLabel.textContent = v.available ? (addBtn.getAttribute('data-label-add') || 'Add to cart') : (addBtn.getAttribute('data-label-sold') || 'Sold out');
      if (tile) {
        var color = (product.options.indexOf('Color') > -1 ? opts[product.options.indexOf('Color')] : '') || '';
        color = color.toLowerCase();
        tile.classList.remove('tile--white', 'tile--black', 'tile--grey');
        tile.classList.add(color.indexOf('black') > -1 ? 'tile--black' : (color.indexOf('grey') > -1 || color.indexOf('gray') > -1) ? 'tile--grey' : 'tile--white');
      }
      if (designTile) {
        var ci = product.options.indexOf('Color');
        var isWhite = ci > -1 && (opts[ci] || '').toLowerCase().indexOf('white') > -1;
        designTile.classList.toggle('tile--white', isWhite);
        designTile.classList.toggle('tile--black', !isWhite);
        designTile.querySelector('.tile__design--black').hidden = isWhite;
        designTile.querySelector('.tile__design--white').hidden = !isWhite;
      }
      if (window.history && window.history.replaceState) {
        var url = new URL(window.location.href);
        url.searchParams.set('variant', v.id);
        window.history.replaceState({}, '', url.toString());
      }
    }
    form.addEventListener('change', function (e) {
      if (e.target.matches('.picker__input')) update();
    });
    update();
  });
})();

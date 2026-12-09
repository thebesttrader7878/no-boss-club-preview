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

  // Dialogs (size chart)
  document.querySelectorAll('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (d && d.showModal) d.showModal();
    });
  });
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-close-dialog]')) d.close();
    });
  });

  // Gallery: swipe track + thumbs
  function initGallery(root) {
    var track = root.querySelector('[data-gallery-track]');
    if (!track) return null;
    var thumbs = root.querySelectorAll('[data-thumb]');
    function slides() { return track.children; }
    function go(i, smooth) {
      var s = slides()[i];
      if (!s) return;
      track.scrollTo({ left: s.offsetLeft - track.offsetLeft, behavior: smooth === false ? 'auto' : 'smooth' });
      setActive(i);
    }
    function setActive(i) {
      thumbs.forEach(function (t, n) { t.classList.toggle('is-active', n === i); });
    }
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () { go(parseInt(t.getAttribute('data-thumb'), 10)); });
    });
    var raf;
    track.addEventListener('scroll', function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        setActive(i);
      });
    }, { passive: true });
    return {
      goToMedia: function (id) {
        var list = slides();
        for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-media-id') == String(id)) return go(i);
      },
      goToColor: function (color) {
        var list = slides();
        for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-color') === color) return go(i);
      }
    };
  }

  // Product form: variant picker (option names and order can be anything), sticky add to cart
  document.querySelectorAll('[data-product]').forEach(function (root) {
    var jsonEl = root.querySelector('[data-product-json]');
    var form = root.querySelector('[data-product-form]');
    var gallery = initGallery(root);
    if (!jsonEl || !form) return;
    var product = JSON.parse(jsonEl.textContent);
    var idInput = form.querySelector('[data-variant-id]');
    var priceEls = root.querySelectorAll('[data-price]');
    var compareEl = root.querySelector('[data-compare]');
    var addBtn = form.querySelector('[data-add]');
    var addLabel = form.querySelector('[data-add-label]');
    var sticky = root.querySelector('[data-sticky-buy]');
    var stickyBtn = root.querySelector('[data-sticky-add]');
    var stickyVariant = root.querySelector('[data-sticky-variant]');
    var fieldsets = form.querySelectorAll('[data-option-index]');
    var optionCount = (product.options || []).length;
    var money = function (cents) {
      try {
        return new Intl.NumberFormat(document.documentElement.lang || 'en', { style: 'currency', currency: (window.Shopify && Shopify.currency && Shopify.currency.active) || 'USD' }).format(cents / 100);
      } catch (e) { return '$' + (cents / 100).toFixed(2); }
    };
    function handle(str) { return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

    function selected() {
      var opts = [];
      for (var i = 0; i < optionCount; i++) opts.push(null);
      fieldsets.forEach(function (fs) {
        var c = fs.querySelector('input:checked');
        opts[parseInt(fs.getAttribute('data-option-index'), 10)] = c ? c.value : null;
      });
      return opts;
    }
    function findVariant(opts) {
      return product.variants.find(function (v) {
        var vo = v.options || [v.option1, v.option2, v.option3].slice(0, optionCount);
        return opts.every(function (o, i) { return o === null || o === vo[i]; });
      });
    }
    function markAvailability(opts) {
      fieldsets.forEach(function (fs) {
        var idx = parseInt(fs.getAttribute('data-option-index'), 10);
        fs.querySelectorAll('input').forEach(function (input) {
          var test = opts.slice(); test[idx] = input.value;
          var v = findVariant(test);
          var label = input.nextElementSibling;
          if (label) label.classList.toggle('is-unavailable', !v || !v.available);
        });
      });
    }
    function setButtons(disabled, text) {
      addBtn.disabled = disabled;
      addLabel.textContent = text;
      if (stickyBtn) { stickyBtn.disabled = disabled; stickyBtn.textContent = text; }
    }
    function update(fromColor) {
      var opts = selected();
      var v = findVariant(opts);
      fieldsets.forEach(function (fs) {
        var l = fs.querySelector('[data-selected-label]');
        if (l) l.textContent = opts[parseInt(fs.getAttribute('data-option-index'), 10)] || '';
      });
      markAvailability(opts);
      if (!v) { setButtons(true, addBtn.getAttribute('data-unavailable') || 'Unavailable'); return; }
      idInput.value = v.id;
      priceEls.forEach(function (el) { el.textContent = money(v.price); });
      if (compareEl) {
        compareEl.hidden = !(v.compare_at_price > v.price);
        if (v.compare_at_price) compareEl.textContent = money(v.compare_at_price);
      }
      if (stickyVariant) stickyVariant.textContent = v.title;
      setButtons(!v.available, v.available ? (addBtn.getAttribute('data-label-add') || 'Add to cart') : (addBtn.getAttribute('data-label-sold') || 'Sold out'));
      if (gallery) {
        if (v.featured_media && v.featured_media.id) gallery.goToMedia(v.featured_media.id);
        else if (fromColor) gallery.goToColor(handle(fromColor));
      }
      if (window.history && window.history.replaceState && location.protocol !== 'file:') {
        var url = new URL(window.location.href);
        url.searchParams.set('variant', v.id);
        window.history.replaceState({}, '', url.toString());
      }
    }
    form.addEventListener('change', function (e) {
      if (!e.target.matches('.picker__input')) return;
      var fs = e.target.closest('[data-option-kind]');
      update(fs && fs.getAttribute('data-option-kind') === 'color' ? e.target.value : null);
    });
    update(null);

    if (sticky && stickyBtn) {
      stickyBtn.addEventListener('click', function () {
        if (form.requestSubmit) form.requestSubmit(addBtn); else addBtn.click();
      });
      var stickyRaf;
      var checkSticky = function () {
        var show = addBtn.getBoundingClientRect().bottom < 0;
        if (show === sticky.classList.contains('is-visible')) return;
        sticky.classList.toggle('is-visible', show);
        sticky.setAttribute('aria-hidden', show ? 'false' : 'true');
        stickyBtn.tabIndex = show ? 0 : -1;
      };
      window.addEventListener('scroll', function () {
        cancelAnimationFrame(stickyRaf);
        stickyRaf = requestAnimationFrame(checkSticky);
      }, { passive: true });
      checkSticky();
    }
  });
})();

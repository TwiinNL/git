/*
 * Module: version-picker
 * Upgrades Scroll's own version picker (<theme-select name="version">, in the header
 * and in the mobile drawer). Scroll only lists the versions of the current space;
 * this lists all of them:
 *   - normatief versions on top (hover: Twiin orange)
 *   - a line, then the other categories (e.g. uitgefaseerd) in grey
 *   - the version of the page you are on is selected, also when you arrived directly
 * Only inside a version (a page under one of the configured hrefs).
 * Choosing a version opens the same page in that version; if that page doesn't exist
 * there, it opens the version's start page (as Scroll itself does):
 *   - versions Scroll already lists (same space): Scroll's own address, used directly
 *   - other versions (e.g. normatief <-> uitgefaseerd): the same page is checked first
 *
 * Uses the version list of the versions module (loader.js SITES.<site>.settings.versions
 * .categories). Optional per version: label (default: last part of href, e.g. 'TA150').
 * Styles: modules/version-picker.css.
 */
(function () {
  'use strict';
  if (window.__twiinVersionPicker) return;
  window.__twiinVersionPicker = true;

  var cfg = (window.TwiinAddons && window.TwiinAddons.settings('versions')) || {};
  var categories = cfg.categories || {};

  // Normatief first, then the other categories in their configured order.
  var groups = [];
  if (categories.normatief) groups.push({ key: 'normatief', items: categories.normatief });
  Object.keys(categories).forEach(function (key) {
    if (key !== 'normatief') groups.push({ key: key, items: categories[key] || [] });
  });
  var all = [];
  groups.forEach(function (g) { g.items.forEach(function (v) { all.push(v); }); });
  if (!all.length) return;

  function trimSlash(s) { return String(s || '').replace(/\/+$/, ''); }
  function labelOf(v) { return v.label || trimSlash(v.href).split('/').pop().toUpperCase(); }

  // The version this page belongs to: the longest href that the path starts with.
  function currentVersion() {
    var path = trimSlash(location.pathname) + '/';
    var best = null;
    all.forEach(function (v) {
      var base = trimSlash(v.href) + '/';
      if (path.indexOf(base) === 0 && (!best || base.length > best.base.length)) best = { v: v, base: base };
    });
    return best;
  }

  // Same page in another version if it exists, otherwise that version's start page.
  function go(url, root) {
    if (!url || url === root) { location.assign(root); return; }
    fetch(url, { method: 'HEAD', credentials: 'same-origin' })
      .then(function (r) { location.assign(r.ok ? url : root); })
      .catch(function () { location.assign(root); });
  }

  var counter = 0;
  function enhance(select) {
    if (select.__twiinVersionPicker) return;
    var listbox = select.querySelector('theme-listbox');
    var model = listbox && listbox.querySelector('theme-option');
    if (!model) return;
    select.__twiinVersionPicker = true;
    model = model.cloneNode(true);

    var current = currentVersion();
    if (!current) return;                       // not inside a version: leave Scroll's picker alone
    var rest = location.pathname.slice(current.base.length - 1);   // '/3-visie' or ''
    if (rest === '/') rest = '';

    // Scroll's own addresses per version (same page, or the version's start page if missing).
    var scrollUrls = {};
    var own = listbox.querySelectorAll('theme-option');
    for (var k = 0; k < own.length; k++) {
      var value = own[k].getAttribute('value') || '';
      var m = value.match(/^(\/[^\/?#]+\/[^\/?#]+)/);   // '/normatief/ta141'
      if (m) scrollUrls[m[1].toLowerCase()] = value;
    }

    listbox.textContent = '';
    groups.forEach(function (group, gi) {
      if (!group.items.length) return;
      if (gi > 0) {
        var sep = document.createElement('div');
        sep.className = 'twiin-vp-sep';
        sep.setAttribute('role', 'separator');
        listbox.appendChild(sep);
      }
      group.items.forEach(function (v) {
        var root = trimSlash(v.href) || '/';
        var known = scrollUrls[root.toLowerCase()];
        var opt = model.cloneNode(true);
        opt.removeAttribute('selected');
        opt.removeAttribute('data-highlighted');
        opt.id = 'twiin-vp-option-' + (++counter);
        opt.setAttribute('value', known || root + rest);
        opt.setAttribute('data-twiin-root', root);
        if (known) opt.setAttribute('data-twiin-direct', '');
        opt.className = 'twiin-vp-' + group.key + (group.key === 'normatief' ? '' : ' twiin-vp-below');
        if (v.title) opt.setAttribute('title', v.title);
        var label = opt.querySelector('[data-select-label]');
        if (label) { label.removeAttribute('id'); label.textContent = labelOf(v); }
        if (current && v === current.v) opt.setAttribute('selected', '');
        listbox.appendChild(opt);
      });
    });

    // Show the current version on the button, also when the page was opened directly.
    var buttonLabel = select.querySelector('button [data-select-label]');
    if (current && buttonLabel) buttonLabel.textContent = labelOf(current.v);

    // Navigate ourselves (Scroll's inline onchange would go to the page without checking).
    select.removeAttribute('onchange');
    select.onchange = null;
    select.addEventListener('change', function () {
      var value = select.value;
      var opts = listbox.querySelectorAll('theme-option');
      for (var i = 0; i < opts.length; i++) {
        if (opts[i].getAttribute('value') !== value) continue;
        if (opts[i].hasAttribute('data-twiin-direct')) location.assign(value);   // Scroll's own address
        else go(value, opts[i].getAttribute('data-twiin-root'));
        return;
      }
      if (value) location.assign(value);
    });
  }

  function start() {
    var selects = document.querySelectorAll('theme-select[name="version"]');
    for (var i = 0; i < selects.length; i++) enhance(selects[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

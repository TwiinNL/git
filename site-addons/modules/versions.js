/*
 * Module: versions
 * 1. Version tiles on the home page: fills the "Normatief" section and adds one
 *    section per other category (e.g. "Uitgefaseerd") from the list in the settings.
 * 2. Deprecated releases: on pages under deprecatedPrefix, shows a warning banner
 *    and sets class "is-uitgefaseerd" on <html> (dims the page, see versions.css).
 *
 * Settings (loader.js SITES.<site>.settings.versions):
 *   deprecatedPrefix: path prefix of deprecated releases, e.g. '/uitgefaseerd'
 *   currentUrl:       link to the current normative version, shown in the banner
 *   categories:       { '<category>': [ { title, href }, ... ], ... }
 *                     'normatief' fills the existing Normatief section; every other
 *                     category becomes a section after it, in this order, titled
 *                     with the category name (first letter capitalised).
 */
(function () {
  'use strict';
  if (window.__twiinVersions) return;
  window.__twiinVersions = true;

  var cfg = (window.TwiinAddons && window.TwiinAddons.settings('versions')) || {};
  var DEPRECATED_PREFIX = cfg.deprecatedPrefix || '/uitgefaseerd';
  var CURRENT_URL = cfg.currentUrl || '';
  var CATEGORIES = cfg.categories || {};

  var BANNER_ID = 'uitgefaseerd-announcement-banner';
  var INJECTED_ID = 'ta-versions-injected';

  // ── Deprecated releases ────────────────────────────────────────────

  function isDeprecatedPath() {
    return location.pathname.indexOf(DEPRECATED_PREFIX) === 0;
  }

  function syncDeprecatedClass() {
    document.documentElement.classList.toggle('is-uitgefaseerd', isDeprecatedPath());
  }

  function createBanner() {
    var banner = document.createElement('theme-announcement-banner');
    banner.id = BANNER_ID;
    banner.className = 'notice';
    banner.setAttribute('data-component', 'announcement-banner');
    banner.setAttribute('data-appearance', 'warning');
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Announcement');

    var message = document.createElement('div');
    message.className = 'notice-message';
    message.appendChild(document.createTextNode('Deze release is uitgefaseerd. '));
    if (CURRENT_URL) {
      message.appendChild(document.createTextNode('De actuele normatieve versie is te vinden via '));
      var a = document.createElement('a');
      a.href = CURRENT_URL;
      a.textContent = CURRENT_URL;
      message.appendChild(a);
    }
    var body = document.createElement('div');
    body.className = 'notice-body';
    body.appendChild(message);
    banner.appendChild(body);
    return banner;
  }

  function syncBanner() {
    var existing = document.getElementById(BANNER_ID);
    if (isDeprecatedPath()) {
      if (!existing) document.body.insertBefore(createBanner(), document.body.firstChild);
    } else if (existing) {
      existing.remove();
    }
  }

  // ── Version tiles ──────────────────────────────────────────────────

  function capitalise(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function findSectionByHeading(heading) {
    var sections = document.querySelectorAll('section.spaces');
    for (var i = 0; i < sections.length; i++) {
      var h2 = sections[i].querySelector('h2');
      if (h2 && h2.textContent.trim() === heading) return sections[i];
    }
    return null;
  }

  function fillTiles(tilesList, templateTile, versions) {
    tilesList.innerHTML = '';
    versions.forEach(function (v) {
      var tile = templateTile.cloneNode(true);
      var link = tile.querySelector('.tile-title a');
      if (link) {
        link.textContent = v.title;
        link.setAttribute('href', v.href);
      }
      tilesList.appendChild(tile);
    });
  }

  function injectVersionSections() {
    if (document.getElementById(INJECTED_ID)) return;
    var normatief = findSectionByHeading('Normatief');
    if (!normatief) return; // not the home page

    var tilesList = normatief.querySelector('ul.items.tiles');
    var templateTile = tilesList && tilesList.querySelector('li');
    if (!tilesList || !templateTile) return;
    templateTile = templateTile.cloneNode(true);

    if (CATEGORIES.normatief) fillTiles(tilesList, templateTile, CATEGORIES.normatief);

    var insertAfter = normatief;
    Object.keys(CATEGORIES).forEach(function (key) {
      if (key === 'normatief') return;
      var heading = capitalise(key);
      var existing = findSectionByHeading(heading);
      // Clone the existing section if there is one (keeps its icon), else the Normatief section.
      var section = (existing || normatief).cloneNode(true);
      if (existing) existing.remove();

      section.querySelector('h2').textContent = heading;
      var list = section.querySelector('ul.items.tiles');
      var tpl = (list && list.querySelector('li')) || templateTile;
      if (list) fillTiles(list, tpl.cloneNode(true), CATEGORIES[key]);

      insertAfter.insertAdjacentElement('afterend', section);
      insertAfter = section;
    });

    var marker = document.createElement('span');
    marker.id = INJECTED_ID;
    marker.hidden = true;
    document.body.appendChild(marker);
  }

  // ── Start ──────────────────────────────────────────────────────────

  syncDeprecatedClass();
  window.addEventListener('popstate', function () {
    syncDeprecatedClass();
    syncBanner();
  });

  function start() {
    syncBanner();
    injectVersionSections();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/*
 * Module: versions
 * 1. Version tiles on the home page: fills the "Normatief" section and adds one
 *    section per other category (e.g. "Uitgefaseerd") from the list in the settings.
 * 2. Deprecated releases: on pages under deprecatedPrefix, shows a warning banner
 *    and sets class "is-uitgefaseerd" on <html> (dims the page, see versions.css).
 * 3. Previous normative release (voorlaatste): on pages under previousPrefix, shows
 *    a banner pointing to the current version. The page is not dimmed.
 *
 * Settings (loader.js SITES.<site>.settings.versions):
 *   deprecatedPrefix: path prefix of deprecated releases, e.g. '/uitgefaseerd'
 *   previousPrefix:   path of the previous normative release, e.g. '/normatief/ta150'
 *                     (optional; leave out or comment out to switch the banner off)
 *   previousAppearance: banner style for the previous release: 'warning' (default) or 'info'
 *   currentUrl:       link to the current normative version, shown in both banners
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
  var PREVIOUS_PREFIX = cfg.previousPrefix || '';
  var PREVIOUS_APPEARANCE = cfg.previousAppearance || 'warning';
  var CURRENT_URL = cfg.currentUrl || '';
  var CATEGORIES = cfg.categories || {};

  var BANNER_ID = 'uitgefaseerd-announcement-banner';
  var PREVIOUS_BANNER_ID = 'voorlaatste-announcement-banner';
  var INJECTED_ID = 'ta-versions-injected';

  // ── Deprecated releases ────────────────────────────────────────────

  function isDeprecatedPath() {
    return location.pathname.indexOf(DEPRECATED_PREFIX) === 0;
  }

  function syncDeprecatedClass() {
    document.documentElement.classList.toggle('is-uitgefaseerd', isDeprecatedPath());
  }

  // Is the page under this path? Whole path segments only: '/normatief/ta150' does not
  // match '/normatief/ta1500'.
  function under(prefix) {
    if (!prefix) return false;
    var base = prefix.replace(/\/+$/, '');
    var path = location.pathname.replace(/\/+$/, '');
    return path === base || path.indexOf(base + '/') === 0;
  }

  function createBanner(id, appearance, intro) {
    var banner = document.createElement('theme-announcement-banner');
    banner.id = id;
    banner.className = 'notice';
    banner.setAttribute('data-component', 'announcement-banner');
    banner.setAttribute('data-appearance', appearance);
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Announcement');

    var message = document.createElement('div');
    message.className = 'notice-message';
    message.appendChild(document.createTextNode(intro + ' '));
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

  // Show a banner while show is true, remove it otherwise.
  function syncOne(id, show, appearance, intro) {
    var existing = document.getElementById(id);
    if (show) {
      if (!existing) document.body.insertBefore(createBanner(id, appearance, intro), document.body.firstChild);
    } else if (existing) {
      existing.remove();
    }
  }

  function syncBanner() {
    syncOne(BANNER_ID, isDeprecatedPath(), 'warning', 'Deze release is uitgefaseerd.');
    syncOne(PREVIOUS_BANNER_ID, under(PREVIOUS_PREFIX), PREVIOUS_APPEARANCE,
            'Dit is de voorlaatste versie van het Twiin Afsprakenstelsel.');
  }

  // ── Version tiles ──────────────────────────────────────────────────

  function capitalise(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /*
   * Find a category block on the home page. Scroll renders a block as
   *   <section class="spaces"><h2>Normatief</h2><ul class="items tiles">...</ul></section>
   * but sometimes splits it: the heading in one section and the list in a separate
   * section that only refers to it with aria-labelledby. Both layouts are handled.
   */
  function findCategory(heading) {
    var headings = document.querySelectorAll('section.spaces h2');
    for (var i = 0; i < headings.length; i++) {
      var h2 = headings[i];
      if (h2.textContent.trim() !== heading) continue;
      var section = h2.closest('section.spaces');
      var list = section.querySelector('ul.items.tiles') ||
                 (h2.id && document.querySelector('ul.items.tiles[aria-labelledby="' + h2.id + '"]')) || null;
      return { section: section, h2: h2, list: list, listSection: list ? list.closest('section.spaces') : null };
    }
    return null;
  }

  // Remove a category block (heading section and, if separate, its list section).
  function removeCategory(cat) {
    if (cat.listSection && cat.listSection !== cat.section) cat.listSection.remove();
    cat.section.remove();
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

  // A complete block: one section with heading and tile list, built from the Normatief block.
  function buildSection(modelSection, modelH2, heading, id, templateTile, versions) {
    var section = document.createElement('section');
    section.className = modelSection.className;
    var h2 = modelH2.cloneNode(false);
    h2.id = id;
    h2.textContent = heading;
    var list = document.createElement('ul');
    list.className = 'items tiles';
    list.setAttribute('aria-labelledby', id);
    fillTiles(list, templateTile, versions);
    section.appendChild(h2);
    section.appendChild(list);
    return section;
  }

  function injectVersionSections() {
    if (document.getElementById(INJECTED_ID)) return;
    var normatief = findCategory('Normatief');
    if (!normatief || !normatief.list) return; // not the home page
    var normTile = normatief.list.querySelector('li');
    if (!normTile) return;
    normTile = normTile.cloneNode(true);

    // Normatief: rebuild as one section in place of the existing block.
    var normSection = buildSection(normatief.section, normatief.h2, 'Normatief', normatief.h2.id || 'twiin-versions-normatief',
                                   normTile, CATEGORIES.normatief || []);
    normatief.section.parentNode.insertBefore(normSection, normatief.section);
    if (CATEGORIES.normatief) {
      removeCategory(normatief);
    } else {
      normSection.remove();          // no list configured: leave the theme's block as it is
      normSection = normatief.listSection || normatief.section;
    }

    var insertAfter = normSection;
    Object.keys(CATEGORIES).forEach(function (key) {
      if (key === 'normatief') return;
      var heading = capitalise(key);
      var existing = findCategory(heading);
      // Use the category's own tile as template if there is one (keeps its cover image).
      var tpl = (existing && existing.list && existing.list.querySelector('li')) || normTile;
      var id = (existing && existing.h2.id) || 'twiin-versions-' + key;
      var section = buildSection(normatief.section, normatief.h2, heading, id, tpl.cloneNode(true), CATEGORIES[key]);
      if (existing) removeCategory(existing);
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

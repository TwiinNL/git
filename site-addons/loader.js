/*
 * Twiin site add-ons - loader
 *
 * One shared source for the custom JS/CSS of all Twiin Scroll Sites.
 * Each Scroll site only contains the small snippet from scroll-sites-snippet.js,
 * which loads this file. This file decides, per site, which modules to load.
 *
 * Add a module:   put modules/<name>.js and/or modules/<name>.css next to this file,
 *                 add it to MODULE_FILES, and to COMMON_MODULES (all sites) or to
 *                 the sites that need it in SITES below.
 * Change a site:  edit its entry in SITES. No change in Scroll Sites is needed.
 *
 * Test switches (add to any page URL):
 *   ?disable-addons          load nothing from this loader
 *   ?addons=a,b              load only these modules (for testing)
 *   ?addons-debug            log what is loaded to the browser console
 *   ?addons-site=consultatie use another site's configuration (for testing)
 */
(function () {
  'use strict';
  if (window.TwiinAddons) return;

  // Bump this after every change, so browsers fetch the new module files.
  var VERSION = '2026-12-03.6';

  // Base URL = the folder this loader is served from. No host is hard-coded.
  var me = document.currentScript ||
           document.querySelector('script[src*="/site-addons/loader.js"]');
  var BASE = me ? me.src.replace(/[^\/]*(\?.*)?$/, '') : '';

  /*
   * Modules for every site, loaded first and in this order.
   * A site can switch one off with  without: ['<module>']  (e.g. begrippen-tooltip).
   *   base               hides theme features we don't use (AI actions, ...)
   *   tags               coloured Status-macro badges (one shared label list)
   *   begrippen-tooltip  definitions on hover for begrip links (optional per site)
   */
  var COMMON_MODULES = ['base', 'tags', 'begrippen-tooltip'];

  /*
   * Per-site configuration. The key is the first part of the host name:
   * consultatie.twiin.nl -> "consultatie". A host that starts with a key also
   * matches it (consultatie-test.twiin.nl -> "consultatie"). Every other host
   * gets the configuration named in FALLBACK_SITE (see below): 'default'.
   *
   * modules:  loaded after COMMON_MODULES, in this order. "name" loads modules/name.css
   *           and modules/name.js (whichever exists in MODULE_FILES). A full https:// URL
   *           loads that script as is.
   * without:  common modules to leave out on this site (optional).
   * settings: passed to modules through TwiinAddons.settings('<module>').
   */
  var SITES = {
    consultatie: {
      modules: [
        // 'feedback'   // off between consultation rounds; uncomment to switch it on
      ],
      settings: {
        feedback: { collectorId: '43cf9a4d' }
      }
    },

    ontwikkelsupplement: {
      modules: ['feedback',
        'https://register.twiin.nl/inject.js'   // register widget, runs only on its own page
      ],
      settings: {
        feedback: { collectorId: '46197cfc' }
      }
    },

    afsprakenstelsel: {
      modules: ['info-button', 'versions'],
      settings: {
        tags: {
          shape: 'square',                         // as before on this site; remove for round pills
          colours: { 'Via programma': 'Purple' }   // differs from the shared list (Grey)
        },
        versions: {
          deprecatedPrefix: '/uitgefaseerd',
          currentUrl: 'https://afsprakenstelsel.twiin.nl/normatief',
          categories: {
            normatief: [
              { title: 'Twiin Afsprakenstelsel 1.5.0', href: '/normatief/ta150' },
              { title: 'Twiin Afsprakenstelsel 1.4.1', href: '/normatief/ta141' }
            ],
            uitgefaseerd: [
              { title: 'Twiin Afsprakenstelsel 1.4.0', href: '/uitgefaseerd/ta140' },
              { title: 'Twiin Afsprakenstelsel 1.3.1', href: '/uitgefaseerd/ta131' },
              { title: 'Twiin Afsprakenstelsel 1.3.0', href: '/uitgefaseerd/ta130' },
              { title: 'Twiin Afsprakenstelsel 1.2.1', href: '/uitgefaseerd/ta121' },
              { title: 'Twiin Afsprakenstelsel 1.2.0', href: '/uitgefaseerd/ta120' }
            ]
          }
        }
      }
    },

    // Every other address: internal, test and preview versions.
    'default': {
      modules: ['info-button'],
      settings: {}
    }
  };

  /*
   * Escape route for every other address: internal, test or preview versions
   * (for example another Scroll Sites domain) get this site's configuration.
   * Set to null to load nothing on unknown addresses.
   */
  var FALLBACK_SITE = 'default';

  // Which files exist per module. Avoids requests for files that are not there.
  var MODULE_FILES = {
    'base':              ['css'],
    'begrippen-tooltip': ['css', 'js'],
    'tags':              ['css', 'js'],
    'feedback':          ['css', 'js'],
    'info-button':       ['css', 'js'],
    'versions':          ['css', 'js']
  };

  var params = new URLSearchParams(location.search);
  var debug = params.has('addons-debug');
  function log() { if (debug) console.log.apply(console, ['[twiin-addons]'].concat([].slice.call(arguments))); }

  // Pick the site configuration: URL override, exact match, prefix match, fallback.
  function findSite(host) {
    var first = host.split('.')[0];
    if (SITES[first]) return { key: first, how: 'exact' };
    var keys = Object.keys(SITES);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] === FALLBACK_SITE) continue;
      if (first.indexOf(keys[i]) === 0) return { key: keys[i], how: 'prefix' };
    }
    if (FALLBACK_SITE && SITES[FALLBACK_SITE]) return { key: FALLBACK_SITE, how: 'fallback' };
    return null;
  }
  var forced = params.get('addons-site');
  var match = forced && SITES[forced] ? { key: forced, how: 'url' } : findSite(location.hostname);
  var siteKey = match ? match.key : '';
  var site = match ? SITES[siteKey] : null;
  log('host', location.hostname, '-> site', siteKey || '(none)', match ? '(' + match.how + ')' : '');

  window.TwiinAddons = {
    version: VERSION,
    base: BASE,
    site: siteKey,
    matchedBy: match ? match.how : null,   // 'exact' | 'prefix' | 'fallback' | 'url'
    settings: function (module) {
      return (site && site.settings && site.settings[module]) || {};
    }
  };

  if (params.has('disable-addons')) { log('disabled by URL'); return; }
  if (!site) { log('no configuration for host', location.hostname); return; }

  var modules = COMMON_MODULES.filter(function (m) {
    return !(site.without && site.without.indexOf(m) >= 0);
  }).concat(site.modules || []);
  if (params.get('addons')) {
    modules = params.get('addons').split(',').map(function (s) { return s.trim(); });
  }

  function addCss(href) {
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.dataset.twiinAddon = '';
    document.head.appendChild(l);
    log('css', href);
  }
  function addJs(src) {
    var s = document.createElement('script');
    s.src = src;
    s.async = false;      // keep the order from SITES
    s.charset = 'utf-8';
    s.dataset.twiinAddon = '';
    document.head.appendChild(s);
    log('js', src);
  }

  modules.forEach(function (name) {
    if (/^https?:\/\//.test(name)) { addJs(name); return; }
    var files = MODULE_FILES[name];
    if (!files) { console.warn('[twiin-addons] unknown module', name); return; }
    var q = '?v=' + encodeURIComponent(VERSION);
    if (files.indexOf('css') >= 0) addCss(BASE + 'modules/' + name + '.css' + q);
    if (files.indexOf('js') >= 0) addJs(BASE + 'modules/' + name + '.js' + q);
  });
})();

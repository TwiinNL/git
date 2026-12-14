/*
 * Twiin site add-ons - loader
 *
 * One shared source for the custom JS/CSS of all Twiin Scroll Sites.
 * Each Scroll site only contains the small snippet from scroll-sites-snippet.js,
 * which loads this file. This file decides, per site, which modules to load.
 *
 * Add a module:   put modules/<name>.js and/or modules/<name>.css next to this file,
 *                 add it to MODULE_FILES (and a CSS file to all.css), and to COMMON_MODULES (all sites) or to
 *                 the sites that need it in SITES below.
 * Change a site:  edit its entry in SITES. No change in Scroll Sites is needed.
 *
 * Early CSS: each Scroll site's Custom CSS field holds one line,
 *   @import url("https://git.twiin.nl/site-addons/all.css");
 * so all module styles apply before the page is first drawn. When that import is
 * present, this loader doesn't add the module CSS again (only the JS).
 *
 * Site-local settings: the snippet in a Scroll site can define
 *   window.TwiinAddonsConfig = { site: '...', settings: {...}, modules: [...], without: [...] }
 * site (optional) picks a configuration from SITES regardless of the host name.
 * before it loads this file. Its settings are merged over the ones in SITES (per
 * module, key by key), its modules are added and its 'without' modules left out.
 * Values that belong to one site and shouldn't live in this repo, such as the
 * Jira collector id for feedback, are set there. See scroll-sites-snippet.js.
 *
 * Test switches (add to any page URL):
 *   ?disable-addons          load nothing from this loader
 *   ?addons=a,b              load only these modules (for testing)
 *   ?addons-debug            log what is loaded to the browser console
 *   ?addons-site=consultatie use another site's configuration (for testing)
 */
(function () {
  'use strict';
  // Run once per page, also if this file is requested more than once.
  if (window.TwiinAddons || window.__twiinAddonsLoader) return;
  window.__twiinAddonsLoader = true;

  // Bump this after every change, so browsers fetch the new module files.
  var VERSION = '2026-12-14.3';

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
    // feedback: only active when the Scroll site sets its collector id (see REQUIRED_SETTINGS).
    consultatie: {
      modules: ['feedback'],
      settings: {}
    },

    ontwikkelsupplement: {
      modules: ['feedback',
        'https://register.twiin.nl/inject.js'   // register widget, runs only on its own page
      ],
      settings: {}
    },

    afsprakenstelsel: {
      modules: ['info-button', 'versions'],
      settings: {
        // tags: { shape: 'square' },   // optional: square badges instead of round pills
        versions: {
          deprecatedPrefix: '/uitgefaseerd',
          previousPrefix: '/normatief/ta150',   // voorlaatste release: banner, no fade (comment out = off)
          // previousAppearance: 'info',        // optional: blue info banner instead of orange warning
          currentUrl: 'https://afsprakenstelsel.twiin.nl/normatief',
          categories: {
            normatief: [
              { title: 'Twiin Afsprakenstelsel 2.0.0', href: '/normatief/ta200' },
              { title: 'Twiin Afsprakenstelsel 1.5.0', href: '/normatief/ta150' }
            ],
            uitgefaseerd: [
              { title: 'Twiin Afsprakenstelsel 1.4.1', href: '/uitgefaseerd/ta141' },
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

    // twiin-inzage.scroll.site (semi-internal, token-protected): afsprakenstelsel setup
    // with its own version list, to try out the version shift (2.0.0 normatief).
    inzage: {
      modules: ['info-button', 'versions'],
      settings: {
        // tags: { shape: 'square' },   // optional: square badges instead of round pills
        versions: {
          deprecatedPrefix: '/uitgefaseerd',
          currentUrl: 'https://twiin-inzage.scroll.site/normatief',
          categories: {
            normatief: [
              { title: 'Twiin Afsprakenstelsel 2.0.0', href: '/normatief/ta200' },
              { title: 'Twiin Afsprakenstelsel 1.5.0', href: '/normatief/ta150' }
            ],
            uitgefaseerd: [
              { title: 'Twiin Afsprakenstelsel 1.4.1', href: '/uitgefaseerd/ta141' },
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

  /*
   * Other host names that use one of the configurations above. The key is the first
   * part of the host name (twiin-inzage.scroll.site -> 'twiin-inzage'); the value is
   * a key in SITES. Use this for extra sites, such as the token-protected Scroll sites.
   */
  var ALIASES = {
    'twiin-inzage': 'inzage',             // semi-internal, own version list (see SITES.inzage)
    'twiin-playground': 'default'         // semi-internal test site, base setup
  };

  // Which files exist per module. Avoids requests for files that are not there.
  var MODULE_FILES = {
    'base':              ['css'],
    'begrippen-tooltip': ['css', 'js'],
    'tags':              ['css', 'js'],
    'feedback':          ['css', 'js'],
    'info-button':       ['css', 'js'],
    'versions':          ['css', 'js'],
    'version-picker':    ['css', 'js']
  };

  /*
   * Modules that are skipped unless these settings are present (from SITES or from the
   * Scroll site's TwiinAddonsConfig). Feedback stays off until a site gives its collector id,
   * so it is switched on and off in Scroll Sites itself.
   */
  var REQUIRED_SETTINGS = {
    'feedback': ['collectorId']
  };

  var params = new URLSearchParams(location.search);
  var debug = params.has('addons-debug');
  function log() { if (debug) console.log.apply(console, ['[twiin-addons]'].concat([].slice.call(arguments))); }

  // Pick the site configuration: URL override, exact match, prefix match, fallback.
  // Order: ?addons-site= in the URL, site: in the Scroll snippet, alias, exact, prefix, fallback.
  function findSite(host) {
    var first = host.split('.')[0];
    if (ALIASES[first] && SITES[ALIASES[first]]) return { key: ALIASES[first], how: 'alias ' + first };
    if (SITES[first]) return { key: first, how: 'exact' };
    var keys = Object.keys(SITES);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] === FALLBACK_SITE) continue;
      if (first.indexOf(keys[i]) === 0) return { key: keys[i], how: 'prefix' };
    }
    if (FALLBACK_SITE && SITES[FALLBACK_SITE]) return { key: FALLBACK_SITE, how: 'fallback' };
    return null;
  }
  // Site-local configuration from the Scroll site's snippet (optional).
  var local = window.TwiinAddonsConfig || {};
  var localSettings = local.settings || {};

  var forced = params.get('addons-site');
  var match = forced && SITES[forced] ? { key: forced, how: 'url' }
            : local.site && SITES[local.site] ? { key: local.site, how: 'snippet' }
            : findSite(location.hostname);
  var siteKey = match ? match.key : '';
  var site = match ? SITES[siteKey] : null;
  log('host', location.hostname, '-> site', siteKey || '(none)', match ? '(' + match.how + ')' : '');

  // Settings for one module: SITES first, then the Scroll site's own values on top.
  function settingsFor(module) {
    var merged = {};
    var a = (site && site.settings && site.settings[module]) || {};
    var b = localSettings[module] || {};
    Object.keys(a).forEach(function (k) { merged[k] = a[k]; });
    Object.keys(b).forEach(function (k) { merged[k] = b[k]; });
    return merged;
  }

  window.TwiinAddons = {
    version: VERSION,
    base: BASE,
    site: siteKey,
    matchedBy: match ? match.how : null,   // 'exact' | 'prefix' | 'fallback' | 'url'
    settings: settingsFor,
    log: log
  };

  if (params.has('disable-addons')) { log('disabled by URL'); return; }
  if (!site) { log('no configuration for host', location.hostname); return; }

  var without = (site.without || []).concat(local.without || []);
  var modules = COMMON_MODULES.concat(site.modules || [], local.modules || [])
    .filter(function (m, i, all) { return all.indexOf(m) === i; })        // no duplicates
    .filter(function (m) { return without.indexOf(m) < 0; });
  if (params.get('addons')) {
    modules = params.get('addons').split(',').map(function (s) { return s.trim(); });
  }
  modules = modules.filter(function (m) {
    var missing = (REQUIRED_SETTINGS[m] || []).filter(function (k) { return !settingsFor(m)[k]; });
    if (missing.length) log('skip', m, '- not set by this site:', missing.join(', '));
    return !missing.length;
  });
  if (window.TwiinAddonsConfig) log('site-local config from Scroll Sites:', JSON.stringify(local));

  // Is all.css already imported via the Scroll site's Custom CSS field?
  function cssBundleImported() {
    function scan(sheet, depth) {
      if (!sheet || depth > 3) return false;
      if (sheet.href && sheet.href.indexOf('/site-addons/all.css') >= 0) return true;
      var rules;
      try { rules = sheet.cssRules; } catch (e) { return false; } // other origin: can't read
      for (var i = 0; rules && i < rules.length; i++) {
        var r = rules[i];
        if (r.type !== 3) break;                                  // @import rules come first
        if (r.href && r.href.indexOf('site-addons/all.css') >= 0) return true;
        if (scan(r.styleSheet, depth + 1)) return true;
      }
      return false;
    }
    var sheets = document.styleSheets || [];
    for (var i = 0; i < sheets.length; i++) {
      if (scan(sheets[i], 0)) return true;
    }
    return false;
  }
  var cssEarly = cssBundleImported();
  log(cssEarly ? 'css: all.css already imported by the Scroll site, module CSS not added'
               : 'css: no all.css import found, adding module CSS');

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
    if (files.indexOf('css') >= 0 && !cssEarly) addCss(BASE + 'modules/' + name + '.css' + q);
    if (files.indexOf('js') >= 0) addJs(BASE + 'modules/' + name + '.js' + q);
  });
})();

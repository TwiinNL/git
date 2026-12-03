/*
 * Twiin site add-ons - loader
 *
 * One shared source for the custom JS/CSS of all Twiin Scroll Sites.
 * Each Scroll site only contains the small snippet from scroll-sites-snippet.js,
 * which loads this file. This file decides, per site, which modules to load.
 *
 * Add a module:   put modules/<name>.js and/or modules/<name>.css next to this file
 *                 and add <name> to the sites that need it in SITES below.
 * Change a site:  edit its entry in SITES. No change in Scroll Sites is needed.
 *
 * Test switches (add to any page URL):
 *   ?disable-addons          load nothing from this loader
 *   ?addons=a,b              load only these modules (for testing)
 *   ?addons-debug            log what is loaded to the browser console
 */
(function () {
  'use strict';
  if (window.TwiinAddons) return;

  // Bump this after every change, so browsers fetch the new module files.
  var VERSION = '2026-12-03.1';

  // Base URL = the folder this loader is served from. No host is hard-coded.
  var me = document.currentScript ||
           document.querySelector('script[src*="/site-addons/loader.js"]');
  var BASE = me ? me.src.replace(/[^\/]*(\?.*)?$/, '') : '';

  /*
   * Per-site configuration. The key is the first part of the host name:
   * consultatie.twiin.nl -> "consultatie".
   *
   * modules:  loaded in this order. "name" loads modules/name.css and modules/name.js
   *           (whichever exists in MODULE_FILES). A full https:// URL loads that script as is.
   * settings: passed to modules through TwiinAddons.settings('<module>').
   */
  var SITES = {
    consultatie: {
      modules: ['base', 'begrippen-tooltip'
        // 'feedback'  // consultatie gesloten; uncomment to switch feedback on again
      ],
      settings: {
        feedback: { collectorId: '43cf9a4d' }
      }
    },

    ontwikkelsupplement: {
      modules: ['base', 'begrippen-tooltip', 'tags', 'feedback',
        'https://register.twiin.nl/inject.js'   // register widget, runs only on its own page
      ],
      settings: {
        feedback: { collectorId: '46197cfc' }
      }
    },

    // TODO: check which modules this site uses today and fill in its collector id.
    afsprakenstelsel: {
      modules: ['base', 'begrippen-tooltip'],
      settings: {}
    }
  };

  // Which files exist per module. Avoids requests for files that are not there.
  var MODULE_FILES = {
    'base':              ['css'],
    'begrippen-tooltip': ['css', 'js'],
    'tags':              ['css', 'js'],
    'feedback':          ['css', 'js']
  };

  var params = new URLSearchParams(location.search);
  var debug = params.has('addons-debug');
  function log() { if (debug) console.log.apply(console, ['[twiin-addons]'].concat([].slice.call(arguments))); }

  var siteKey = location.hostname.split('.')[0];
  var site = SITES[siteKey];

  window.TwiinAddons = {
    version: VERSION,
    base: BASE,
    site: siteKey,
    settings: function (module) {
      return (site && site.settings && site.settings[module]) || {};
    }
  };

  if (params.has('disable-addons')) { log('disabled by URL'); return; }
  if (!site) { log('no configuration for site', siteKey); return; }

  var modules = site.modules;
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

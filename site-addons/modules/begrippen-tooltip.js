/*
 * Module: begrippen-tooltip
 * Loaded by loader.js. Hovering over (or tabbing to) a link to a begrip page
 * inside the main page content shows that begrip's content in a dark tooltip,
 * with its formatting: bold, italic, links, lists and info panels.
 * Links in the page tree, breadcrumbs and search are ignored.
 *
 * Settings (optional, in loader.js SITES.<site>.settings['begrippen-tooltip']):
 *   contentSelector  main content container (default '.article-body')
 *   pathPattern      RegExp source for begrip pages (default '/begrip-[^/?#]+/?$')
 */
(function () {
  'use strict';
  if (window.__twiinBegrippenTooltip) return;
  window.__twiinBegrippenTooltip = true;

  var cfg = (window.TwiinAddons && window.TwiinAddons.settings('begrippen-tooltip')) || {};
  var CONTENT_SELECTOR = cfg.contentSelector || '.article-body';   // main page content only
  var BEGRIP_PATH = new RegExp(cfg.pathPattern || '/begrip-[^/?#]+/?$'); // e.g. /prepublicatie/tc2026nj/begrip-autorisator
  var HIDE_DELAY = 250;                              // ms, time to move the mouse into the tooltip

  // Elements kept from the begrip page; everything else is unwrapped or removed.
  var ALLOWED = {
    P: 1, BR: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, S: 1, CODE: 1, SUB: 1, SUP: 1,
    A: 1, UL: 1, OL: 1, LI: 1, DIV: 1, SPAN: 1, BLOCKQUOTE: 1,
    TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TH: 1, TD: 1
  };
  var REMOVE = 'script, style, noscript, iframe, object, embed, form, input, button, svg, img, video, audio';
  var KEEP_ATTRS = { href: 1, 'data-component': 1, 'data-appearance': 1, role: 1, colspan: 1, rowspan: 1 };

  var cache = {};       // url -> Promise<DocumentFragment|null>
  var tip = null;
  var currentLink = null;
  var hideTimer = null;

  function findBegripLink(target) {
    if (!target || !target.closest) return null;
    var link = target.closest('a[href]');
    if (!link || !link.closest(CONTENT_SELECTOR)) return null;
    if (link.hostname !== location.hostname) return null;
    if (!BEGRIP_PATH.test(link.pathname)) return null;
    if (link.pathname === location.pathname) return null; // link to the page you're on
    return link;
  }

  function getTip() {
    // Re-create the tooltip if the theme replaced the page body.
    if (!tip || !document.body.contains(tip)) {
      tip = document.createElement('div');
      tip.className = 'begrip-tooltip';
      tip.id = 'begrip-tooltip';
      tip.setAttribute('role', 'tooltip');
      tip.hidden = true;
      tip.addEventListener('mouseenter', cancelHide);
      tip.addEventListener('mouseleave', scheduleHide);
      document.body.appendChild(tip);
    }
    return tip;
  }

  // Copy only safe, useful markup from the begrip page.
  function clean(node, doc) {
    if (node.nodeType === 3) return doc.createTextNode(node.nodeValue);
    if (node.nodeType !== 1) return null;
    var out;
    if (ALLOWED[node.tagName]) {
      out = document.createElement(node.tagName);
      for (var i = 0; i < node.attributes.length; i++) {
        var a = node.attributes[i];
        if (KEEP_ATTRS[a.name]) out.setAttribute(a.name, a.value);
      }
      if (node.className === 'panel-content') out.className = 'panel-content';
      if (out.tagName === 'A') {
        var href = out.getAttribute('href') || '';
        if (/^\s*javascript:/i.test(href)) out.removeAttribute('href');
      }
    } else {
      out = document.createDocumentFragment(); // unwrap unknown elements, keep their text
    }
    for (var c = node.firstChild; c; c = c.nextSibling) {
      var cc = clean(c, doc);
      if (cc) out.appendChild(cc);
    }
    return out;
  }

  function loadDefinition(url) {
    if (!cache[url]) {
      cache[url] = fetch(url, { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var body = doc.querySelector(CONTENT_SELECTOR);
          if (body) {
            body.querySelectorAll(REMOVE).forEach(function (el) { el.remove(); });
            // Drop empty paragraphs such as <p><br></p>.
            body.querySelectorAll('p').forEach(function (p) {
              if (!p.textContent.replace(/ /g, ' ').trim()) p.remove();
            });
            if (body.textContent.trim()) {
              var frag = document.createDocumentFragment();
              for (var c = body.firstChild; c; c = c.nextSibling) {
                var cc = clean(c, document);
                if (cc) frag.appendChild(cc);
              }
              return frag;
            }
          }
          // Fallback: plain text from the meta description.
          var meta = doc.querySelector('meta[name="description"]');
          var text = meta ? (meta.getAttribute('content') || '').trim() : '';
          if (!text) return null;
          var p = document.createElement('p');
          p.textContent = text;
          var f = document.createDocumentFragment();
          f.appendChild(p);
          return f;
        })
        .catch(function () { return null; });
    }
    return cache[url];
  }

  function position(link) {
    var t = getTip();
    var r = link.getBoundingClientRect();
    var top = window.scrollY + r.bottom + 8;
    // Flip above the link when there is no room below.
    if (r.bottom + 8 + t.offsetHeight > window.innerHeight && r.top - 8 - t.offsetHeight > 0) {
      top = window.scrollY + r.top - 8 - t.offsetHeight;
    }
    var maxLeft = window.scrollX + document.documentElement.clientWidth - t.offsetWidth - 12;
    var left = Math.max(window.scrollX + 12, Math.min(window.scrollX + r.left, maxLeft));
    t.style.top = top + 'px';
    t.style.left = left + 'px';
  }

  function show(link) {
    cancelHide();
    if (currentLink && currentLink !== link) currentLink.removeAttribute('aria-describedby');
    currentLink = link;
    var url = link.origin + link.pathname;
    loadDefinition(url).then(function (frag) {
      if (currentLink !== link || !frag) return;
      var t = getTip();
      t.textContent = '';
      var title = document.createElement('a');
      title.className = 'begrip-tooltip__title';
      title.href = url;
      title.textContent = (link.textContent || '').replace(/^Begrip:\s*/i, '').trim();
      var body = document.createElement('div');
      body.className = 'begrip-tooltip__body';
      body.appendChild(frag.cloneNode(true)); // clone: the cached copy stays intact
      t.appendChild(title);
      t.appendChild(body);
      t.scrollTop = 0;
      t.hidden = false;
      link.setAttribute('aria-describedby', t.id);
      position(link);
    });
  }

  function hide() {
    cancelHide();
    if (currentLink) currentLink.removeAttribute('aria-describedby');
    currentLink = null;
    if (tip) tip.hidden = true;
  }
  function scheduleHide() {
    cancelHide();
    hideTimer = setTimeout(hide, HIDE_DELAY);
  }
  function cancelHide() {
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
  }

  // Listeners sit on the document, so they keep working when the theme swaps content.
  document.addEventListener('mouseover', function (e) {
    var link = findBegripLink(e.target);
    if (link && link !== currentLink) show(link);
    else if (link) cancelHide();
  });
  document.addEventListener('mouseout', function (e) {
    var link = findBegripLink(e.target);
    if (link && !link.contains(e.relatedTarget)) scheduleHide();
  });
  document.addEventListener('focusin', function (e) {
    if (tip && tip.contains(e.target)) return;   // tabbing through links in the tooltip
    var link = findBegripLink(e.target);
    if (link) show(link); else if (currentLink) hide();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') hide();
  });
  document.addEventListener('click', function (e) {
    if (tip && tip.contains(e.target)) return;   // let links in the tooltip work
    hide();
  });
  window.addEventListener('scroll', function () {
    if (currentLink && tip && !tip.hidden) position(currentLink);
  }, { passive: true });
})();

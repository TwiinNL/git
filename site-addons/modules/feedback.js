/*
 * Module: feedback  ("Feedback indienen" button -> Jira issue collector)
 * Loaded by loader.js on the sites that list 'feedback'.
 * The Jira collector id is set per Scroll site in its snippet:
 *   window.TwiinAddonsConfig = { settings: { feedback: { collectorId: '...' } } }
 * Without it the loader doesn't load this module at all.
 * Styles: modules/feedback.css (button and panel).
 */
(function () {
  'use strict';
  if (window.__twiinFeedback) return;
  window.__twiinFeedback = true;

  var FEEDBACK = (window.TwiinAddons && window.TwiinAddons.settings('feedback')) || {};
  if (!FEEDBACK.collectorId) return; // loaded without a collector id (e.g. ?addons=feedback): stay off

  function start() {
    // ── Feedback-injectie (from the former Scroll Sites Custom JS; the collector
    //    id now comes from the site settings, the panel CSS lives in feedback.css) ──
    (function () {
      'use strict';

      var COLLECTOR_ACTION_URL =
        'https://vzvz.atlassian.net/rest/collectors/1.0/template/custom/' + FEEDBACK.collectorId;
      var JIRA_PID = '10972'; /* internal Jira project id for TW — stable, safe to hardcode */

      var selectedText = '';
      var selectedKind = ''; /* 'tabel' | 'rij' | 'cel' | 'afbeelding' | '' */
      var selectedExtra = ''; /* extra regel voor Jira (bv. de bron-URL van een afbeelding) */
      var selectedRange = null; /* Range van de selectie/keuze — voor kop en selectielink */

      // iOS/Safari (en de meeste mobiele browsers) wissen de actieve
      // tekstselectie zodra je ergens tikt — óók op onze eigen knoppen, en
      // vóór de click-handler draait. Daardoor is window.getSelection() op
      // het moment van klikken op iOS vaak al leeg, terwijl dit op desktop
      // wel werkt. Deze listener houdt continu de laatst bekende (niet-lege)
      // selectie bij, zodat grabNativeSelection()/grabTextSelectionNow() die
      // nog kunnen gebruiken als de live selectie er al niet meer is.
      var lastLiveSelection = '';
      var lastLiveRange = null; /* idem, voor de laatste (iOS-gecachte) selectie */
      document.addEventListener('selectionchange', function () {
        var s = window.getSelection();
        if (!s || s.rangeCount === 0) {
          return;
        }
        var node = s.anchorNode;
        if (node && node.nodeType === 3) {
          node = node.parentNode;
        } /* text node -> element */
        if (isUI(node)) {
          return;
        } /* selection inside ons eigen paneel (titel, labels, banner) telt niet mee — alleen paginatekst */
        var t = s.toString().trim();
        if (t.length > 1) {
          lastLiveSelection = t;
          lastLiveRange = s.getRangeAt(0).cloneRange();
        }
      });

      // ── Limieten ──────────────────────────────────────────────────────
      // Jira: description en tekstvelden (custom fields) max 32767 tekens,
      // summary max 255. De uiteindelijke description bestaat uit opmerking +
      // geselecteerde tekst + pagina-URL + browser; die delen worden begrensd
      // en buildDescription() knipt als vangnet nooit boven JIRA_TEXT_MAX uit.
      var JIRA_TEXT_MAX = 32767;
      var MAX_COMMENT_CHARS = 25000; // "Jouw opmerking" (gaat in description)
      var MAX_SOLUTION_CHARS = 25000; // "Voorstel" (eigen Jira-veld)
      var MAX_SELECTION_CHARS = 5000; // geselecteerde tekst / gekozen element (past o.a. een grote tabel)
      var MAX_URL_CHARS = 1500;
      var MAX_UA_CHARS = 500;
      var MAX_HEADING_CHARS = 200; // kop boven de selectie
      var MAX_FRAGMENT_CHARS = 900; // #:~:text= deel van de selectielink
      var MAX_CONTEXT_WORDS = 8; // max. woorden context voor/na de selectie in die link

      // ── Element-kiezer: alleen paginabrede blokken weigeren ───────────
      // Geweigerd wordt een element dat: (1) een structurele pagina-tag is,
      // (2) een bekende pagina-wrapper-klasse heeft, of (3) meer dan
      // MAX_SELECTION_CHARS tekst bevat. Daaronder mag alles: alinea, kop,
      // lijst, tabelcel, hele tabel, een blok met meerdere alinea's, enz.
      var BLOCKED_PICK_TAGS = {
        HTML: 1,
        BODY: 1,
        MAIN: 1,
        ARTICLE: 1,
        HEADER: 1,
        FOOTER: 1,
        NAV: 1,
        ASIDE: 1
      };
      var BLOCKED_PICK_CLASSES = [
        'article-pagebody',
        'article-body',
        'article-page',
        'fb-layout-body',
        'fb-layout-container',
        'main-content'
      ];

      // Knop-plaatjes
      var ICON_MINUS =
        '<svg viewBox="0 0 36 36" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
        '<path d="M29.52,22.52,18,10.6,6.48,22.52a1.7,1.7,0,0,0,2.45,2.36L18,15.49l9.08,9.39a1.7,1.7,0,0,0,2.45-2.36Z" fill="currentColor" transform="rotate(180 18 18)"/>' +
        '</svg>';
      var ICON_BLOCK =
        '<svg viewBox="0 0 36 36" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
        '<path d="M29.52,22.52,18,10.6,6.48,22.52a1.7,1.7,0,0,0,2.45,2.36L18,15.49l9.08,9.39a1.7,1.7,0,0,0,2.45-2.36Z" fill="currentColor"/>' +
        '</svg>';
      var ICON_CLOSE =
        '<svg viewBox="0 0 36 36" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
        '<path d="M19.41,18l8.29-8.29a1,1,0,0,0-1.41-1.41L18,16.59,9.71,8.29A1,1,0,0,0,8.29,9.71L16.59,18,8.29,26.29a1,1,0,1,0,1.41,1.41L18,19.41l8.29,8.29a1,1,0,0,0,1.41-1.41Z" fill="currentColor"/>' +
        '</svg>';

      // Knop
      if (!document.getElementById('myCustomTrigger')) {
        var btn = document.createElement('button');
        btn.id = 'myCustomTrigger';
        btn.type = 'button';
        btn.textContent = 'Feedback indienen';
        document.body.appendChild(btn);
      }

      // Een paneel
      if (!document.getElementById('jic-panel')) {
        var panel = document.createElement('div');
        panel.id = 'jic-panel';
        panel.style.display = 'none';
        panel.innerHTML =
          '<div id="jic-ph">' +
          '<span>Feedback indienen</span>' +
          '<div id="jic-ph-actions">' +
          '<button id="jic-ph-resize" type="button" title="Verklein paneel (halve hoogte)" aria-label="Verklein paneel naar halve hoogte">' +
          ICON_MINUS +
          '</button>' +
          '<button id="jic-ph-close" type="button" title="Sluiten" aria-label="Sluiten">' +
          ICON_CLOSE +
          '</button>' +
          '</div>' +
          '</div>' +
          // Banner van atlassian — buiten #jic-body (eigen rij tussen header en
          // scrollbare inhoud), zodat hij altijd zichtbaar is: bij halve hoogte
          // en ongeacht de scrollpositie van #jic-body.
          '<theme-announcement-banner id="feedback-banner" class="notice jic-hidden" data-component="announcement-banner" data-appearance="success" role="region">' +
          '<div class="notice-body">' +
          '<div class="notice-message">Hartelijk dank voor je feedback</div>' +
          '</div>' +
          '</theme-announcement-banner>' +
          '<div id="jic-body">' +
          '<div id="jic-fields">' +
          '<p>Selecteer waarover je feedback geeft:</p>' +
          '<div class="jic-btns">' +
          '<button id="jic-btn-el"  type="button">Kies element</button>' +
          '<button id="jic-btn-txt" type="button">Geselecteerde tekst</button>' +
          '<a id="jic-btn-clr" href="#" class="jic-link">Wis selectie</a>' +
          '</div>' +
          '<div id="jic-sel-display" class="empty">Niets geselecteerd</div>' +
          '<div class="jic-field">' +
          '<label for="jic-f-summary">Korte titel <span class="jic-req">*</span></label>' +
          '<input type="text" id="jic-f-summary" maxlength="255" placeholder="Geef een korte titel voor jouw opmerking">' +
          '</div>' +
          '<div class="jic-field">' +
          '<label for="jic-f-description">Jouw opmerking <span class="jic-req">*</span></label>' +
          '<textarea id="jic-f-description" rows="4" maxlength="' +
          MAX_COMMENT_CHARS +
          '" placeholder="Wat is jouw opmerking, vraag of onduidelijkheid? Geef hierbij ook een onderbouwing"></textarea>' +
          '<div class="jic-counter" id="jic-c-description" style="display:none"></div>' +
          '</div>' +
          '<div class="jic-field">' +
          '<label for="jic-f-solution">Voorstel <span class="jic-req">*</span></label>' +
          '<textarea id="jic-f-solution" rows="3" maxlength="' +
          MAX_SOLUTION_CHARS +
          '" placeholder="Wat is je beoogde verbetervoorstel?"></textarea>' +
          '<div class="jic-counter" id="jic-c-solution" style="display:none"></div>' +
          '</div>' +
          '<div class="jic-field jic-field-row">' +
          '<div>' +
          '<label for="jic-f-org">Organisatie <span class="jic-req">*</span></label>' +
          '<input type="text" id="jic-f-org" maxlength="254" placeholder="Vanuit welke organisatie dien je dit in">' +
          '</div>' +
          '<div>' +
          '<label for="jic-f-name">Naam <span class="jic-req">*</span></label>' +
          '<input type="text" id="jic-f-name" maxlength="255" placeholder="Voor- en achternaam">' +
          '</div>' +
          '</div>' +
          '<div class="jic-field">' +
          '<label for="jic-f-email">E-mailadres</label>' +
          '<input type="email" id="jic-f-email" maxlength="254" placeholder="jij@voorbeeld.nl">' +
          '</div>' +
          '<div class="jic-remember-field">' +
          '<label for="jic-f-remember" class="jic-checkbox-label">' +
          '<input type="checkbox" id="jic-f-remember" checked>' +
          'Bewaar Organisatie, Naam en E-mailadres' +
          '</label>' +
          '</div>' +
          '<div id="jic-error" class="jic-error" style="display:none"></div>' +
          '</div>' +
          '</div>' +
          '<div id="jic-footer">' +
          '<button id="jic-btn-skip" type="button">Annuleren</button>' +
          '<button id="jic-btn-open" type="button">Verzenden</button>' +
          '</div>';
        document.body.appendChild(panel);
      }

      // Styling: modules/feedback.css

      // Helpers
      function el(id) {
        return document.getElementById(id);
      }

      function flattenText(text) {
        return text.replace(/\s+/g, ' ').trim();
      }

      function truncate(text, max) {
        return text.length > max ? text.slice(0, Math.max(0, max - 1)) + '…' : text;
      }

      // ── Locatie van de selectie ───────────────────────────────────────
      // Als een pagina meerdere gelijkende stukken tekst heeft, is de tekst
      // alleen niet genoeg. Daarom sturen we mee: de dichtstbijzijnde kop
      // erboven, en (bij tekst) een link die de
      // tekst op de pagina markeert (#:~:text=, werkt in Chrome/Edge/Safari/Firefox).
      function elementOf(node) {
        if (node && node.nodeType === 3) {
          node = node.parentNode;
        }
        return node && node.nodeType === 1 ? node : null;
      }

      function nearestHeading(node) {
        node = elementOf(node);
        var isHeading = /^H[1-6]$/;
        for (var n = node; n && n !== document.body; n = n.parentElement) {
          for (var sib = n.previousElementSibling; sib; sib = sib.previousElementSibling) {
            if (isHeading.test(sib.tagName)) {
              return flattenText(sib.textContent);
            }
            var hs = sib.querySelectorAll ? sib.querySelectorAll('h1,h2,h3,h4,h5,h6') : [];
            if (hs.length) {
              return flattenText(hs[hs.length - 1].textContent);
            }
          }
        }
        return '';
      }

      // Het dichtstbijzijnde blok-element (alles behalve inline) rond een tekstnode
      function blockOf(textNode) {
        var e = textNode.parentElement;
        while (e && e !== document.body) {
          var d = window.getComputedStyle(e).display;
          if (d !== 'inline' && d !== 'contents') {
            return e;
          }
          e = e.parentElement;
        }
        return document.body;
      }

      // Tekst van de pagina rond een Range, zonder ons eigen paneel:
      // { before, inside, after, full } — elk met samengevouwen witruimte.
      function docTextAround(range) {
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
          acceptNode: function (n) {
            var p = n.parentNode;
            if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.nodeName) || isUI(p)) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        });
        var before = [],
          inside = [],
          after = [],
          n;
        // Tekst binnen de selectie, gegroepeerd per blok (p, li, td, ...): een
        // #:~:text= term mag NIET over een blokgrens heen lopen.
        var blocks = [],
          curBlock = null,
          curParts = [];
        var pushBlock = function () {
          var txt = flattenText(curParts.join(' '));
          if (txt) {
            blocks.push(txt);
          }
          curParts = [];
        };
        var noteInside = function (node, txt) {
          if (!txt || !txt.trim()) {
            return;
          }
          var el0 = node.parentElement;
          if (!el0) {
            return;
          }
          try {
            if (el0.checkVisibility && !el0.checkVisibility({ visibilityProperty: true })) {
              return;
            } /* verborgen tekst telt niet */
          } catch (err) {
            /* oudere browser */
          }
          var b = blockOf(node);
          if (b !== curBlock) {
            if (curBlock) {
              pushBlock();
            }
            curBlock = b;
          }
          curParts.push(txt);
        };
        var s0 = range.startContainer,
          e0 = range.endContainer;
        while ((n = walker.nextNode())) {
          var t = n.nodeValue;
          if (n === s0 || n === e0) {
            var a = n === s0 ? range.startOffset : 0;
            var b = n === e0 ? range.endOffset : t.length;
            before.push(t.slice(0, a));
            inside.push(t.slice(a, b));
            after.push(t.slice(b));
            if (n === s0 && n !== e0) {
              /* rest van deze node is 'inside'; 'after' blijft leeg tot e0 */ after.pop();
            }
            if (n === e0 && n !== s0) {
              before.pop();
            }
            noteInside(n, t.slice(a, b));
          } else {
            var c = range.comparePoint(n, 0); /* -1 = ervoor, 0 = erin, 1 = erna */
            (c < 0 ? before : c > 0 ? after : inside).push(t);
            if (c === 0) {
              noteInside(n, t);
            }
          }
        }
        if (curBlock) {
          pushBlock();
        }
        var f = function (arr) {
          return flattenText(arr.join(' '));
        };
        var r = { before: f(before), inside: f(inside), after: f(after) };
        r.full = flattenText(r.before + ' ' + r.inside + ' ' + r.after);
        r.insideBlocks = blocks;
        return r;
      }

      // Bouwt de #:~:text= link. Komt dezelfde tekst vaker voor op de pagina,
      // dan voegen we woorden vóór (prefix) en/of ná (suffix) de selectie toe,
      // tot de combinatie maar één keer voorkomt. Zo wijst de link naar de
      // juiste plek en niet naar de eerste treffer.
      // De zoektermen voor #:~:text=: een term mag niet over een blokgrens lopen.
      //  - één blok, ≤10 woorden: één term met de hele tekst;
      //  - één blok, langer: eerste 5 en laatste 5 woorden;
      //  - meerdere blokken: eerste ≤5 woorden van het eerste blok, laatste ≤5 van het laatste.
      function termsOf(segs) {
        if (segs.length === 1) {
          var w1 = segs[0].split(' ');
          if (w1.length <= 10) {
            return { start: segs[0], end: '' };
          }
          return { start: w1.slice(0, 5).join(' '), end: w1.slice(-5).join(' ') };
        }
        return {
          start: segs[0].split(' ').slice(0, 5).join(' '),
          end: segs[segs.length - 1].split(' ').slice(-5).join(' ')
        };
      }

      function textFragmentUrl(text, range) {
        var enc = function (x) {
          return encodeURIComponent(x).replace(/-/g, '%2D');
        };
        var words = flattenText(text).split(' ').filter(Boolean);
        var prefixWords = [],
          suffixWords = [],
          blocks = null;

        if (range) {
          try {
            // Begint/eindigt de selectie midden in een woord? #:~:text= matcht alleen
            // op woordgrenzen, dus breid de selectie uit tot hele woorden.
            var wordCh = /[0-9A-Za-z\u00C0-\u024F]/;
            var sc = range.startContainer,
              ec = range.endContainer,
              expanded = false,
              o;
            range = range.cloneRange();
            if (
              sc.nodeType === 3 &&
              range.startOffset > 0 &&
              wordCh.test(sc.nodeValue.charAt(range.startOffset - 1)) &&
              wordCh.test(sc.nodeValue.charAt(range.startOffset))
            ) {
              o = range.startOffset;
              while (o > 0 && wordCh.test(sc.nodeValue.charAt(o - 1))) {
                o--;
              }
              range.setStart(sc, o);
              expanded = true;
            }
            if (
              ec.nodeType === 3 &&
              range.endOffset > 0 &&
              range.endOffset < ec.nodeValue.length &&
              wordCh.test(ec.nodeValue.charAt(range.endOffset - 1)) &&
              wordCh.test(ec.nodeValue.charAt(range.endOffset))
            ) {
              o = range.endOffset;
              while (o < ec.nodeValue.length && wordCh.test(ec.nodeValue.charAt(o))) {
                o++;
              }
              range.setEnd(ec, o);
              expanded = true;
            }
            if (expanded) {
              words = flattenText(range.toString()).split(' ').filter(Boolean);
            }

            var ctx = docTextAround(range);
            blocks = ctx.insideBlocks;
            var lc = ctx.full.toLowerCase();
            var startIdx = ctx.before
              ? ctx.before.length + 1
              : 0; /* plek van de selectie in ctx.full */
            var endIdx = startIdx + ctx.inside.length;
            var T = termsOf(blocks && blocks.length ? blocks : [words.join(' ')]);

            // Een #:~:text= link markeert de EERSTE plek waar de term(en) voorkomen.
            // Staat "The status ready" ook eerder op de pagina, dan zou de link daar
            // beginnen. We voegen daarom woorden vóór (prefix) / ná (suffix) toe, tot de
            // eerste treffer precies onze selectie is.
            var joinCtx = function (pre, term, suf) {
              return (
                (pre.length ? pre.join(' ') + ' ' : '') +
                term +
                (suf.length ? ' ' + suf.join(' ') : '')
              ).toLowerCase();
            };
            var okStart = function () {
              var q = joinCtx(prefixWords, T.start, T.end ? [] : suffixWords);
              var expected = startIdx - (prefixWords.length ? prefixWords.join(' ').length + 1 : 0);
              return lc.indexOf(q) === expected;
            };
            var okEnd = function () {
              /* alleen bij begin+eind-term: eerste eind-term NA het begin */
              if (!T.end) {
                return true;
              }
              var q = joinCtx([], T.end, suffixWords);
              return lc.indexOf(q, startIdx + T.start.length) === endIdx - T.end.length;
            };
            var baseFound = lc.indexOf(joinCtx([], T.start, [])) !== -1;
            if (baseFound && (!okStart() || !okEnd())) {
              var beforeWords = ctx.before.split(' ').filter(Boolean);
              var afterWords = ctx.after.split(' ').filter(Boolean);
              var k;
              for (k = 1; k <= MAX_CONTEXT_WORDS && k <= beforeWords.length && !okStart(); k++) {
                prefixWords = beforeWords.slice(-k);
              }
              for (
                k = 1;
                k <= MAX_CONTEXT_WORDS && k <= afterWords.length && (T.end ? !okEnd() : !okStart());
                k++
              ) {
                suffixWords = afterWords.slice(0, k);
              }
            }
          } catch (err) {
            prefixWords = [];
            suffixWords = [];
          }
        }

        var build = function () {
          var T = termsOf(blocks && blocks.length ? blocks : [words.join(' ')]);
          var parts = [];
          if (prefixWords.length) {
            parts.push(enc(prefixWords.join(' ')) + '-');
          }
          parts.push(enc(T.start));
          if (T.end) {
            parts.push(enc(T.end));
          }
          if (suffixWords.length) {
            parts.push('-' + enc(suffixWords.join(' ')));
          }
          return parts.join(',');
        };
        var frag = build();
        if (frag.length > MAX_FRAGMENT_CHARS) {
          suffixWords = [];
          frag = build();
        }
        if (frag.length > MAX_FRAGMENT_CHARS) {
          prefixWords = [];
          frag = build();
        }
        if (frag.length > MAX_FRAGMENT_CHARS) {
          return '';
        }
        return window.location.href.split('#')[0] + '#:~:text=' + frag;
      }

      // De Range van de huidige tekstselectie (live, of de iOS-cache)
      function selectionRange() {
        var s = window.getSelection();
        var r = s && s.rangeCount && s.toString().trim() ? s.getRangeAt(0) : lastLiveRange;
        return r ? r.cloneRange() : null;
      }

      // Bouwt de Jira-description op en garandeert dat het resultaat nooit
      // boven JIRA_TEXT_MAX uitkomt: eerst worden selectie/URL/browser
      // begrensd, en past de opmerking dan nog niet, dan wordt alleen de
      // opmerking ingekort (de metadata blijft altijd compleet).
      function buildDescription(selection, ownText, range, kind, extra) {
        var tail = [];
        if (selection) {
          tail.push(
            'Geselecteerd' +
              (kind ? ' (' + kind + ')' : '') +
              ': _' +
              truncate(flattenText(selection), MAX_SELECTION_CHARS) +
              '_'
          );
        }
        if (extra) {
          tail.push(truncate(extra, MAX_URL_CHARS + 20));
        }
        var heading = range ? nearestHeading(range.startContainer) : '';
        if (heading) {
          tail.push('Onder kop: ' + truncate(heading, MAX_HEADING_CHARS));
        }
        var link = selection && kind !== 'afbeelding' ? textFragmentUrl(selection, range) : '';
        if (link) {
          tail.push('Link naar selectie: ' + link);
        }
        tail.push('Pagina: ' + truncate(window.location.href, MAX_URL_CHARS));
        tail.push('Browser: ' + truncate(navigator.userAgent, MAX_UA_CHARS));
        var tailText = tail.join('\n\n');
        if (!ownText) {
          return truncate(tailText, JIRA_TEXT_MAX);
        }
        var prefix = 'Opmerking: ';
        var room = JIRA_TEXT_MAX - tailText.length - 2 - prefix.length; // 2 = '\n\n'
        return prefix + truncate(flattenText(ownText), Math.max(0, room)) + '\n\n' + tailText;
      }

      function showSelection() {
        var d = el('jic-sel-display');
        if (!d) {
          return;
        }
        if (pickMode) {
          /* kiezer staat aan: uitleg tonen i.p.v. de selectie */
          d.textContent = PICK_HINT;
          d.classList.add('empty');
          return;
        }
        if (selectedText) {
          var flat = flattenText(selectedText);
          var label = selectedKind
            ? selectedKind.charAt(0).toUpperCase() + selectedKind.slice(1) + ': '
            : '';
          flat = label + flat;
          d.textContent = flat.length > 80 ? flat.slice(0, 77) + '...' : flat;
          d.classList.remove('empty');
        } else {
          d.textContent = 'Nog niets geselecteerd';
          d.classList.add('empty');
        }
      }

      function clearElementHighlight() {
        document.querySelectorAll('.jic-sel').forEach(function (n) {
          n.classList.remove('jic-sel');
        });
      }

      function setTriggerDisabled(v) {
        var t = el('myCustomTrigger');
        if (t) {
          t.disabled = v;
        }
      }

      // Tijdelijke melding in het selectievak (valt na 4s terug op de selectie)
      var noticeTimer = null;
      function showSelectionNotice(msg) {
        var d = el('jic-sel-display');
        if (!d) {
          return;
        }
        d.textContent = msg;
        d.classList.add('empty');
        if (noticeTimer) {
          clearTimeout(noticeTimer);
        }
        noticeTimer = setTimeout(showSelection, 4000);
      }

      function selectionTooLargeMsg() {
        return (
          'Selectie is te groot (max ' +
          MAX_SELECTION_CHARS +
          ' tekens). Selecteer een kleiner stuk.'
        );
      }

      function grabNativeSelection() {
        var s = window.getSelection();
        var text = s ? s.toString().trim() : '';
        if (!text && lastLiveSelection) {
          text = lastLiveSelection;
        } /* iOS: tik had de live selectie al gewist */
        if (text.length > MAX_SELECTION_CHARS) {
          showSelectionNotice(selectionTooLargeMsg());
          return false;
        }
        if (text.length > 1) {
          selectedText = text;
          selectedRange = selectionRange();
          selectedKind = '';
          selectedExtra = '';
          clearElementHighlight();
          showSelection();
          return true;
        }
        return false;
      }

      function showError(msg) {
        var e = el('jic-error');
        if (!e) {
          return;
        }
        if (msg) {
          e.textContent = msg;
          e.style.display = 'block';
        } else {
          e.style.display = 'none';
        }
      }

      function setSubmitting(v) {
        var b = el('jic-btn-open');
        if (b) {
          b.disabled = v;
          b.textContent = v ? 'Bezig...' : 'Verzenden';
        }
      }

      // Tekenteller onder de twee tekstvelden: pas zichtbaar vanaf 80% van het maximum
      function updateCounter(fieldId, counterId, max) {
        var f = el(fieldId),
          c = el(counterId);
        if (!f || !c) {
          return;
        }
        var n = f.value.length;
        if (n >= max * 0.8) {
          c.textContent = n + ' / ' + max + ' tekens';
          c.style.display = 'block';
          c.classList.toggle('jic-counter-full', n >= max);
        } else {
          c.style.display = 'none';
        }
      }

      function updateCounters() {
        updateCounter('jic-f-description', 'jic-c-description', MAX_COMMENT_CHARS);
        updateCounter('jic-f-solution', 'jic-c-solution', MAX_SOLUTION_CHARS);
      }

      // Cookie-helpers (bewaar Organisatie/Naam/E-mailadres)
      var REMEMBER_COOKIE = 'jic_remember_fields';
      var REMEMBER_COOKIE_DAYS = 365; /* blijft bewaard tot de checkbox uit gaat */

      function setCookie(name, value, days) {
        var expires = '';
        if (days) {
          var date = new Date();
          date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
          expires = '; expires=' + date.toUTCString();
        }
        document.cookie =
          name + '=' + encodeURIComponent(value) + expires + '; path=/; SameSite=Lax; Secure';
      }

      function getCookie(name) {
        var escaped = name.replace(/([.$?*|{}()\[\]\\\/+^])/g, '\\$1');
        var match = document.cookie.match(new RegExp('(?:^|; )' + escaped + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]) : null;
      }

      function deleteCookie(name) {
        document.cookie =
          name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax; Secure';
      }

      function saveRememberedFields() {
        var data = {
          org: (el('jic-f-org').value || '').trim(),
          name: (el('jic-f-name').value || '').trim(),
          email: (el('jic-f-email').value || '').trim()
        };
        setCookie(REMEMBER_COOKIE, JSON.stringify(data), REMEMBER_COOKIE_DAYS);
      }

      function loadRememberedFields() {
        var raw = getCookie(REMEMBER_COOKIE);
        if (!raw) {
          return;
        }
        try {
          var data = JSON.parse(raw);
          if (data.org) {
            el('jic-f-org').value = data.org;
          }
          if (data.name) {
            el('jic-f-name').value = data.name;
          }
          if (data.email) {
            el('jic-f-email').value = data.email;
          }
        } catch (e) {
          /* corrupte cookie-waarde — negeren */
        }
      }

      // Paneel
      function openPanel() {
        grabNativeSelection();
        showSelection();
        showError(null);
        /* 'flex', not 'block' — #jic-panel is a flex column (header pinned
       top, #jic-body scrolling, footer pinned bottom); an inline style
       always beats the stylesheet's display:flex rule, so setting the
       wrong value here silently breaks the whole pinned layout and the
       body's scrollbar along with it. */
        el('jic-panel').style.display = 'flex';
        setTriggerDisabled(true);
        resetPanelHeight();
        loadRememberedFields();
        var rememberBox = el('jic-f-remember');
        if (rememberBox) {
          rememberBox.checked = true;
        } /* default = aan */
      }

      function closePanel(resetFields) {
        el('jic-panel').style.display = 'none';
        stopPick();
        selectedText = '';
        selectedRange = null;
        selectedKind = '';
        selectedExtra = '';
        lastLiveSelection = '';
        lastLiveRange = null;
        clearElementHighlight();
        showSelection();
        setTriggerDisabled(false);
        hideSuccessBanner();
        if (resetFields) {
          [
            'jic-f-summary',
            'jic-f-description',
            'jic-f-solution',
            'jic-f-org',
            'jic-f-name',
            'jic-f-email'
          ].forEach(function (id) {
            var f = el(id);
            if (f) {
              f.value = '';
            }
          });
          updateCounters();
          showError(null);
          setSubmitting(false);
        }
      }

      var panelExpanded = true;

      function updatePanelHeightIcon() {
        var b = el('jic-ph-resize');
        if (!b) {
          return;
        }
        if (panelExpanded) {
          b.innerHTML = ICON_MINUS;
          b.title = 'Verklein paneel (halve hoogte)';
          b.setAttribute('aria-label', 'Verklein paneel naar halve hoogte');
        } else {
          b.innerHTML = ICON_BLOCK;
          b.title = 'Vergroot paneel (volledige hoogte)';
          b.setAttribute('aria-label', 'Vergroot paneel naar volledige hoogte');
        }
      }

      function togglePanelHeight() {
        panelExpanded = !panelExpanded;
        var panel = el('jic-panel');
        if (panel) {
          panel.classList.toggle('jic-half-height', !panelExpanded);
        }
        updatePanelHeightIcon();
      }

      // Compacte weergave: het thema toont het hamburgermenu (drawer) i.p.v. de
      // zijnavigatie (Help Center: onder 1024px). We volgen het thema zelf; als
      // de knop er niet is, valt dit terug op dezelfde breedtegrens.
      function isCompactNav() {
        var toggle = document.querySelector('.header-nav-toggle');
        if (toggle) {
          return getComputedStyle(toggle).display !== 'none' && toggle.getClientRects().length > 0;
        }
        return !!(window.matchMedia && window.matchMedia('(max-width: 1023px)').matches);
      }

      // Bij openen: halve hoogte op mobiel/smalle schermen, anders volledige hoogte.
      function resetPanelHeight() {
        panelExpanded = !isCompactNav();
        var panel = el('jic-panel');
        if (panel) {
          panel.classList.toggle('jic-half-height', !panelExpanded);
        }
        updatePanelHeightIcon();
      }

      // Element-picker
      var hoveredEl = null;
      var pickMode = null;

      function isUI(node) {
        return !!(node && (node.closest('#jic-panel') || node.id === 'myCustomTrigger'));
      }

      // Geeft de reden terug waarom een element te breed is om te kiezen,
      // of '' als het gekozen mag worden (zie limieten bovenaan).
      function pickRejectReason(node) {
        if (!node || node.nodeType !== 1) {
          return 'geen element';
        }
        if (BLOCKED_PICK_TAGS[node.tagName]) {
          return 'structuurelement';
        }
        var cls = typeof node.className === 'string' ? node.className : '';
        var tokens = cls.split(/\s+/);
        for (var i = 0; i < BLOCKED_PICK_CLASSES.length; i++) {
          if (tokens.indexOf(BLOCKED_PICK_CLASSES[i]) !== -1) {
            return 'paginablok';
          }
        }
        var text = (node.innerText || node.textContent || '').trim();
        if (text.length > MAX_SELECTION_CHARS) {
          return 'te veel tekst';
        }
        return '';
      }

      function clearHover() {
        if (hoveredEl) {
          hoveredEl.classList.remove('jic-hover');
          hoveredEl = null;
        }
        hoverTarget = null;
      }

      // Welk element hoort bij de plek waar de muis/vinger staat?
      //  - in een tabelcel: de hele cel (td/th), ongeacht wat je binnen de cel raakt;
      //  - op de rand van een tabel (tabel/thead/tbody/tfoot/tr zelf is het doel,
      //    of de aanwijzer staat binnen TABLE_EDGE_PX van de buitenrand): de hele tabel;
      //  - anders het element zelf.
      // Een kleiner stuk binnen een cel kies je met "Geselecteerde tekst".
      var TABLE_EDGE_PX = 6,
        TABLE_EDGE_PX_TOUCH = 12;
      var PICK_HINT =
        'Klik op een onderdeel. In een tabel: klik in een cel, of op de rand van de tabel voor de hele tabel.';

      function nearTableEdge(table, e) {
        if (!e || typeof e.clientX !== 'number') {
          return false;
        }
        var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        var edge = coarse ? TABLE_EDGE_PX_TOUCH : TABLE_EDGE_PX;
        var r = table.getBoundingClientRect();
        return (
          e.clientX - r.left < edge ||
          r.right - e.clientX < edge ||
          e.clientY - r.top < edge ||
          r.bottom - e.clientY < edge
        );
      }

      function resolvePick(node, e) {
        if (!node || node.nodeType !== 1) {
          return null;
        }
        var media = mediaOf(node);
        if (media) {
          return media;
        }
        var table = node.closest('table');
        if (!table) {
          return node;
        }
        if (/^(TABLE|THEAD|TBODY|TFOOT|TR)$/.test(node.tagName)) {
          return table;
        }
        var cell = node.closest('td,th');
        if (!cell) {
          return node;
        } /* bv. <caption> */
        return nearTableEdge(table, e) ? table : cell;
      }

      var hoverTarget = null; /* laatst berekend doel (ook als het niet kiesbaar was) */
      function onHover(e) {
        if (isUI(e.target)) {
          return;
        }
        var t = resolvePick(e.target, e);
        if (t === hoverTarget) {
          return;
        } /* mousemove: alleen herberekenen bij een ander doel */
        hoverTarget = t;
        if (hoveredEl) {
          hoveredEl.classList.remove('jic-hover');
          hoveredEl = null;
        }
        if (t && !pickRejectReason(t)) {
          /* niet-kiesbare delen krijgen geen markering */
          hoveredEl = t;
          hoveredEl.classList.add('jic-hover');
        }
      }

      function onElClick(e) {
        if (isUI(e.target)) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        var t = resolvePick(e.target, e);
        if (!t || pickRejectReason(t)) {
          // Te breed: niets kiezen, kiezer blijft actief zodat men opnieuw kan klikken
          showSelectionNotice(
            'Dit blok is te groot om te kiezen (max ' +
              MAX_SELECTION_CHARS +
              ' tekens). Klik op een kleiner onderdeel.'
          );
          return;
        }
        clearHover();
        applyPickedElement(t);
        stopPick();
      }

      // ── Afbeeldingen ──────────────────────────────────────────────────
      var MEDIA_SELECTOR = 'img,picture,svg,canvas,video';

      // Zoek de afbeelding bij dit element: de afbeelding zelf, een element
      // erbinnen/eromheen (bv. <svg><path>), of een tekstloze wrapper die precies
      // één afbeelding bevat.
      function mediaOf(node) {
        if (!node || node.nodeType !== 1) {
          return null;
        }
        var m = node.closest(MEDIA_SELECTOR);
        if (m) {
          return m;
        }
        // Tekstloze overlay of wrapper (bv. een lightbox-knop over een <img>): kijk
        // een paar niveaus omhoog naar een tekstloos blok met precies één afbeelding.
        for (var p = node, i = 0; p && p !== document.body && i < 4; p = p.parentElement, i++) {
          if ((p.textContent || '').trim()) {
            break;
          }
          var found = p.querySelectorAll(MEDIA_SELECTOR);
          if (found.length === 1) {
            return found[0];
          }
          if (found.length > 1) {
            break;
          }
        }
        return null;
      }

      // Omschrijving van een afbeelding: alt / aria-label / title / <title>,
      // anders de bestandsnaam; plus de bron-URL (zonder cache-parameter).
      function mediaInfo(node) {
        var tag = node.tagName.toLowerCase();
        var label =
          node.getAttribute('alt') ||
          node.getAttribute('aria-label') ||
          node.getAttribute('title') ||
          '';
        var src = '';
        var img = tag === 'picture' ? node.querySelector('img') : tag === 'img' ? node : null;
        if (img) {
          src = img.currentSrc || img.src || '';
          label = label || img.getAttribute('alt') || '';
        } else if (tag === 'video') {
          src = node.currentSrc || node.src || '';
        } else if (tag === 'svg' && !label) {
          var t = node.querySelector('title');
          label = t ? t.textContent : '';
        }
        if (!label && src) {
          try {
            label = decodeURIComponent(src.split('?')[0].split('/').pop() || '');
          } catch (err) {
            label = '';
          }
        }
        src = src.replace(/([?&])cb=[0-9a-f]+&?/, '$1').replace(/[?&]$/, '');
        return { label: flattenText(label) || '(zonder beschrijving)', src: src };
      }

      function kindOfElement(node) {
        var t = node.tagName;
        if (/^(IMG|PICTURE|SVG|CANVAS|VIDEO)$/i.test(t)) {
          return 'afbeelding';
        }
        if (t === 'TABLE') {
          return 'tabel';
        }
        if (t === 'TR') {
          return 'rij';
        }
        if (t === 'TD' || t === 'TH') {
          return 'cel';
        }
        return '';
      }

      // Zet een element als huidige keuze (gebruikt door klik én door '↑ Groter')
      function applyPickedElement(node) {
        var isMedia = kindOfElement(node) === 'afbeelding';
        var info = isMedia ? mediaInfo(node) : null;
        var text = isMedia ? info.label : (node.innerText || node.textContent || '').trim();
        clearElementHighlight();
        if (text) {
          selectedText = text;
          selectedKind = kindOfElement(node);
          selectedExtra =
            isMedia && info.src ? 'Afbeelding-bron: ' + truncate(info.src, MAX_URL_CHARS) : '';
          selectedRange = document.createRange();
          selectedRange.selectNodeContents(node);
          node.classList.add('jic-sel');
        }
        showSelection();
      }

      // Pak geselecteerde tekst
      function grabTextSelectionNow() {
        var s = window.getSelection();
        var text = s ? s.toString().trim() : '';
        if (!text && lastLiveSelection) {
          text = lastLiveSelection;
        } /* iOS: tik had de live selectie al gewist */
        if (text.length > MAX_SELECTION_CHARS) {
          showSelectionNotice(selectionTooLargeMsg());
        } else if (text.length > 1) {
          selectedText = text;
          selectedRange = selectionRange();
          selectedKind = '';
          selectedExtra = '';
          clearElementHighlight();
          showSelection();
        } else {
          var d = el('jic-sel-display');
          if (d) {
            d.textContent = 'Selecteer eerst tekst op de pagina, klik dan nogmaals.';
            d.classList.add('empty');
          }
        }
      }

      function stopPick() {
        if (pickMode === 'el') {
          document.body.classList.remove('jic-picking');
          clearHover();
          document.removeEventListener('mousemove', onHover);
          document.removeEventListener('click', onElClick, true);
        }
        pickMode = null;
        var b = el('jic-btn-el');
        if (b) {
          b.classList.remove('active');
        }
        showSelection();
      }

      // Post zonder i-frame
      var IFRAME_ID = 'jic-submit-target';

      function ensureHiddenIframe() {
        var f = document.getElementById(IFRAME_ID);
        if (!f) {
          f = document.createElement('iframe');
          f.id = IFRAME_ID;
          f.name = IFRAME_ID;
          f.style.cssText =
            'position:absolute;width:0;height:0;border:0;opacity:0;pointer-events:none;';
          document.body.appendChild(f);
        }
        return f;
      }

      function addHiddenField(form, name, value) {
        var input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value == null ? '' : value;
        form.appendChild(input);
      }

      var REQUIRED_FIELDS = [
        { id: 'jic-f-summary', label: 'Korte titel' },
        { id: 'jic-f-description', label: 'Jouw opmerking' },
        { id: 'jic-f-solution', label: 'Voorstel' },
        { id: 'jic-f-org', label: 'Organisatie' },
        { id: 'jic-f-name', label: 'Naam' }
      ];

      function collectFormValues() {
        return {
          summary: (el('jic-f-summary').value || '').trim(),
          description: (el('jic-f-description').value || '').trim(),
          solution: (el('jic-f-solution').value || '').trim(),
          org: (el('jic-f-org').value || '').trim(),
          name: (el('jic-f-name').value || '').trim(),
          email: (el('jic-f-email').value || '').trim()
        };
      }

      // Velden
      function findFirstEmptyRequiredField() {
        for (var i = 0; i < REQUIRED_FIELDS.length; i++) {
          var f = el(REQUIRED_FIELDS[i].id);
          if (f && !f.value.trim()) {
            return f;
          }
        }
        return null;
      }

      function submitForm() {
        var values = collectFormValues();
        var firstEmpty = findFirstEmptyRequiredField();

        if (firstEmpty) {
          showError('Vul alle velden in.');
          firstEmpty.focus();
          return;
        }

        if (values.email) {
          var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
          if (!emailOk) {
            showError('Vul een geldig e-mailadres in, of laat het veld leeg.');
            el('jic-f-email').focus();
            return;
          }
        }
        showError(null);

        // Bewaar/verwijder Organisatie, Naam en E-mailadres o.b.v. de checkbox
        var rememberBox = el('jic-f-remember');
        if (rememberBox && rememberBox.checked) {
          saveRememberedFields();
        } else {
          deleteCookie(REMEMBER_COOKIE);
        }

        if (!selectedText) {
          grabNativeSelection();
        }
        var capturedSelection = selectedText;
        var capturedRange = selectedRange;
        var capturedKind = selectedKind;
        var capturedExtra = selectedExtra;

        setSubmitting(true);
        ensureHiddenIframe();

        var form = document.createElement('form');
        form.method = 'POST';
        form.action = COLLECTOR_ACTION_URL;
        form.target = IFRAME_ID;
        form.style.display = 'none';

        addHiddenField(form, 'pid', JIRA_PID);
        // atl_token voor nu niet meegepakt: geen validatie

        addHiddenField(form, 'summary', values.summary);
        addHiddenField(
          form,
          'description',
          buildDescription(
            capturedSelection,
            values.description,
            capturedRange,
            capturedKind,
            capturedExtra
          )
        );
        addHiddenField(form, 'customfield_10170', values.solution);
        addHiddenField(form, 'customfield_10388', values.org);
        addHiddenField(form, 'fullname', values.name);
        addHiddenField(form, 'email', values.email);

        addHiddenField(form, 'recordWebInfo', '1');
        addHiddenField(
          form,
          'webInfo',
          'Browser: ' + navigator.userAgent + '\nPagina: ' + window.location.href
        );

        document.body.appendChild(form);
        form.submit();
        form.remove();

        setSubmitting(false);
        showSuccessBanner();
      }

      var AUTO_CLOSE_AFTER_SUCCESS_MS = 2000;
      var autoCloseTimer = null;

      function showSuccessBanner() {
        var banner = el('feedback-banner');
        var fields = el('jic-fields');
        var footer = el('jic-footer');
        if (banner) {
          banner.classList.remove('jic-hidden');
        }
        if (fields) {
          fields.classList.add('jic-dimmed');
        }
        if (footer) {
          footer.style.display = 'none';
        }
        if (autoCloseTimer) {
          clearTimeout(autoCloseTimer);
        }
        autoCloseTimer = setTimeout(function () {
          closePanel(true);
        }, AUTO_CLOSE_AFTER_SUCCESS_MS);
      }

      function hideSuccessBanner() {
        var banner = el('feedback-banner');
        var fields = el('jic-fields');
        var footer = el('jic-footer');
        if (banner) {
          banner.classList.add('jic-hidden');
        }
        if (fields) {
          fields.classList.remove('jic-dimmed');
        }
        if (footer) {
          footer.style.display = '';
        }
        if (autoCloseTimer) {
          clearTimeout(autoCloseTimer);
          autoCloseTimer = null;
        }
      }

      // Knoppen
      el('jic-ph-resize').addEventListener('click', togglePanelHeight);
      el('myCustomTrigger').addEventListener('click', function (e) {
        e.preventDefault();
        openPanel();
      });
      el('jic-ph-close').addEventListener('click', function () {
        closePanel(false);
      });
      el('jic-btn-skip').addEventListener('click', function () {
        closePanel(false);
      });
      el('jic-btn-open').addEventListener('click', submitForm);

      el('jic-f-description').addEventListener('input', updateCounters);
      el('jic-f-solution').addEventListener('input', updateCounters);

      el('jic-f-remember').addEventListener('change', function () {
        if (!this.checked) {
          deleteCookie(REMEMBER_COOKIE);
        }
      });

      function startPick() {
        if (pickMode === 'el') {
          stopPick();
          return;
        }
        stopPick();
        pickMode = 'el';
        el('jic-btn-el').classList.add('active');
        document.body.classList.add('jic-picking');
        document.addEventListener('mousemove', onHover);
        document.addEventListener('click', onElClick, true);
        showSelection(); /* toont de uitleg (PICK_HINT) */
      }
      el('jic-btn-el').addEventListener('click', startPick);

      // Escape stopt de kiezer
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && pickMode) {
          stopPick();
        }
      });

      el('jic-btn-txt').addEventListener('click', function () {
        stopPick(); /* leave element-pick mode if it was active */
        grabTextSelectionNow();
      });

      el('jic-btn-clr').addEventListener('click', function (e) {
        e.preventDefault(); /* it's an <a href="#">, don't let it jump the page */
        stopPick();
        selectedText = '';
        selectedRange = null;
        selectedKind = '';
        selectedExtra = '';
        lastLiveSelection = '';
        lastLiveRange = null;
        clearElementHighlight();
        if (window.getSelection) {
          window.getSelection().removeAllRanges();
        }
        showSelection();
      });
    })();
  }

  // The code adds elements to <body>, so wait until it exists.
  if (document.body) {
    start();
  } else {
    document.addEventListener('DOMContentLoaded', start);
  }
})();

/*
 * Module: info-button  ("Nieuw bij Twiin? Kijk hier eerst!")
 * A fixed button bottom-right that opens the Twiin starting page in a new tab.
 * Styles: modules/info-button.css. Do not combine with 'feedback' on one site:
 * both buttons sit in the same corner.
 *
 * Settings (loader.js SITES.<site>.settings['info-button']), all optional:
 *   label: button text   (default 'Nieuw bij Twiin? Kijk hier eerst!')
 *   url:   page to open  (default 'https://www.twiin.nl/over-twiin#Twiin-begrijpelijk')
 */
(function () {
  'use strict';
  if (window.__twiinInfoButton) return;
  window.__twiinInfoButton = true;

  var cfg = (window.TwiinAddons && window.TwiinAddons.settings('info-button')) || {};
  var LABEL = cfg.label || 'Nieuw bij Twiin? Kijk hier eerst!';
  var URL = cfg.url || 'https://www.twiin.nl/over-twiin#Twiin-begrijpelijk';

  function start() {
    if (document.getElementById('infoButton')) return;
    var btn = document.createElement('button');
    btn.id = 'infoButton';
    btn.type = 'button';
    btn.textContent = LABEL;
    btn.addEventListener('click', function () {
      window.open(URL, '_blank', 'noopener');
    });
    document.body.appendChild(btn);
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();

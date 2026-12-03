/*
 * The ONLY code in each Scroll site:
 * Site Settings > Look and feel > Customize theme > Code > JS
 * Same snippet on consultatie, ontwikkelsupplement and afsprakenstelsel.
 * Leave the CSS field empty: all styles come from the shared source.
 *
 * Replace the URL with where you host the twiin-site-addons folder.
 */
(function () {
  var s = document.createElement('script');
  s.src = 'https://git.twiin.nl/site-addons/loader.js';
  s.charset = 'utf-8';
  document.head.appendChild(s);
})();

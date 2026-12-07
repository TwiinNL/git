/*
 * The code in each Scroll site: Site Settings > Look and feel > Customize theme > Code
 *
 * CSS field - this one line only (loads all add-on styles before the page is drawn):
 *   @import url("https://git.twiin.nl/site-addons/all.css");
 *
 * JS field - the snippet below. Paste it ONLY into Scroll Sites, never into loader.js.
 *
 * TwiinAddonsConfig holds what belongs to this site only and isn't kept in the repo.
 * Everything in it is optional; an empty settings object is fine.
 *   settings: per-module settings, merged over loader.js, e.g. the feedback collector
 *   modules:  extra modules for this site, e.g. ['feedback']
 *   without:  modules to leave out on this site, e.g. ['begrippen-tooltip']
 *
 * Feedback is on only while settings.feedback.collectorId is set. To switch it off
 * (e.g. between consultation rounds), comment out or remove that line and publish.
 * Use one collector id per site: never copy another site's line.
 */
(function () {
  // Guard: request the loader only once per page, even if this code runs again
  // (e.g. when loader.js is accidentally replaced by this snippet). Without it,
  // that mistake makes every page load the loader in an endless loop.
  if (window.__twiinAddonsSnippet) return;
  window.__twiinAddonsSnippet = true;

  window.TwiinAddonsConfig = {
    settings: {
      // feedback: { collectorId: 'xxxxxxxx' }   // Jira issue collector id for this site
    }
  };

  var s = document.createElement('script');
  s.src = 'https://git.twiin.nl/site-addons/loader.js';
  s.charset = 'utf-8';
  document.head.appendChild(s);
})();

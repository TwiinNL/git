/*
 * The code in each Scroll site: Site Settings > Look and feel > Customize theme > Code
 *
 * CSS field - this one line only (loads all add-on styles before the page is drawn):
 *   @import url("https://git.twiin.nl/site-addons/all.css");
 *
 * JS field - the snippet below:
 *
 * TwiinAddonsConfig holds what belongs to this site only and isn't kept in the repo.
 * Everything in it is optional; an empty object is fine.
 *   settings: per-module settings, merged over loader.js, e.g. the feedback collector
 *   modules:  extra modules for this site, e.g. ['feedback']
 *   without:  modules to leave out on this site, e.g. ['begrippen-tooltip']
 *
 * Feedback is on only while settings.feedback.collectorId is set. To switch it off
 * (e.g. between consultation rounds), comment out or remove that line and publish.
 */
window.TwiinAddonsConfig = {
  settings: {
    // feedback: { collectorId: 'xxxxxxxx' }   // Jira issue collector id for this site
  }
};

(function () {
  var s = document.createElement('script');
  s.src = 'https://git.twiin.nl/site-addons/loader.js';
  s.charset = 'utf-8';
  document.head.appendChild(s);
})();

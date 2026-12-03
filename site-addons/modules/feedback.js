/*
 * Module: feedback  ("Feedback indienen" button -> Jira issue collector)
 * Loaded by loader.js on the sites that list 'feedback'.
 *
 * MIGRATION - do this once:
 * 1. Copy the "Feedback-injectie" block from the current Custom JS of
 *    ontwikkelsupplement (the (function () { 'use strict'; ... })(); block that
 *    starts with var COLLECTOR_ACTION_URL) and paste it below, replacing the
 *    placeholder block.
 * 2. Replace the hard-coded collector line
 *        var COLLECTOR_ACTION_URL = 'https://vzvz.atlassian.net/rest/collectors/1.0/template/custom/46197cfc';
 *    with the two lines below, so each site uses its own collector from loader.js:
 *
 *        var FEEDBACK = (window.TwiinAddons && window.TwiinAddons.settings('feedback')) || {};
 *        var COLLECTOR_ACTION_URL = 'https://vzvz.atlassian.net/rest/collectors/1.0/template/custom/' + FEEDBACK.collectorId;
 *
 *    (consultatie uses 43cf9a4d, ontwikkelsupplement 46197cfc; see SITES in loader.js)
 * 3. Delete the code from the Custom JS fields of the Scroll sites.
 */
(function () {
  'use strict';
  if (window.__twiinFeedback) return;
  window.__twiinFeedback = true;

  var FEEDBACK = (window.TwiinAddons && window.TwiinAddons.settings('feedback')) || {};
  if (!FEEDBACK.collectorId) {
    console.warn('[twiin-addons] feedback: no collectorId for this site');
    return;
  }

  // >>> paste the feedback code here (see MIGRATION above) <<<
})();

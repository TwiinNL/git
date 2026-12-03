/*
 * Module: tags
 * Colours Confluence Status macros (span[data-component="status"]) by their label.
 * Labels are matched case-insensitively. Labels that are not listed stay untouched.
 * The badge shape is in modules/tags.css.
 *
 * Settings (loader.js SITES.<site>.settings.tags), all optional:
 *   shape:   'pill' (default, round ends) or 'square' (3px corners)
 *   colours: { '<label>': '<colour name>' } to override or add labels for one site
 */
(function () {
  'use strict';
  if (window.__twiinTags) return;
  window.__twiinTags = true;

  var cfg = (window.TwiinAddons && window.TwiinAddons.settings('tags')) || {};

  // Colour palette: name -> { bg, color }. Edit the hex values here to restyle a colour.
  var COLOURS = {
    Amber: { bg: '#FFF0B3', color: '#7A4F00' },
    Blue: { bg: '#DEEBFF', color: '#0052CC' },
    Coral: { bg: '#FFD5CC', color: '#AE2E24' },
    Dark: { bg: '#42526E', color: '#FFFFFF' },
    Green: { bg: '#E3FCEF', color: '#006644' },
    Grey: { bg: '#DFE1E6', color: '#42526E' },
    Lime: { bg: '#B3DF72', color: '#172B4D' },
    Navy: { bg: '#0747A6', color: '#FFFFFF' },
    Orange: { bg: '#FCA700', color: '#172B4D' },
    Pink: { bg: '#F797D2', color: '#FFFFFF' },
    Purple: { bg: '#EAE6FF', color: '#403294' },
    Red: { bg: '#FFEBE6', color: '#DE350B' },
    Sky: { bg: '#B3F5FF', color: '#206B74' },
    Teal: { bg: '#E6FCFF', color: '#505F79' },
    Yellow: { bg: '#FFFAE6', color: '#974F0C' }
  };

  // Label -> colour name (shared by all sites; case-insensitive).
  var TAG_COLOURS = {
    // Ja/nee
    'Ja': 'Green',
    'Nee': 'Yellow',
    // Status
    'Draft': 'Teal',
    'Trial': 'Yellow',
    'Candidate': 'Purple',
    'Normatief': 'Green',
    'Uitgefaseerd': 'Red',
    'Informative': 'Grey',
    'Vervallen': 'Dark',
    // Soort
    'Eis': 'Green',
    'Specificatie': 'Amber',
    'Richtlijn': 'Pink',
    'Afspraak': 'Lime',
    // Verplichting
    'Moet': 'Lime',
    'Zou moeten': 'Teal',
    'Mag niet': 'Red',
    'Zou niet moeten': 'Dark',
    'Mag': 'Yellow',
    // Generieke functies
    'Identificatie': 'Blue',
    'Authenticatie': 'Navy',
    'Autorisatie': 'Teal',
    'Behandelrelatie': 'Green',
    'Toestemming': 'Grey',
    'Logging': 'Red',
    'Adressering': 'Yellow',
    'Localisatie': 'Orange',
    'Transparantie': 'Pink',
    'Netwerkbeveiliging': 'Red',
    'Routering': 'Coral',
    // Communicatiepatronen
    'Notified Pull': 'Orange',
    'Pull': 'Yellow',
    'Indexed Pull': 'Coral',
    'Push': 'Pink',
    // Rollen
    'GTK': 'Blue',
    'GTK Beheerder': 'Navy',
    'GTK Leverancier': 'Purple',
    'Twiin Organisatie': 'Green',
    'Twiin Deelnemer': 'Pink',
    'Twiin Dienstverlener': 'Purple',
    'GTK Ontvanger': 'Lime',
    'GTK Verzender': 'Blue',
    'GTK Vrager': 'Orange',
    'GTK Antwoorder': 'Sky',
    'EPD Ontvanger': 'Green',
    'EPD Verzender': 'Purple',
    'Nieuwe behandelaar': 'Pink',
    'Verwijzer': 'Purple',
    'Dossierhouder': 'Navy',
    // Gegevens
    'BgZ': 'Purple',
    'Beelden': 'Lime',
    'Correspondentie': 'Teal',
    // Reikwijdte en herkomst
    'Specifiek': 'Purple',
    'Generiek': 'Orange',
    'Landelijk': 'Navy',
    'Via Twiin': 'Teal',
    'Geen': 'Grey',
    'Via programma': 'Grey',
    'Via (kwaliteits)richtlijn': 'Amber',
    'Via Nictiz': 'Blue',
    'Via NTV': 'Coral',
    // Validatie
    'Technisch': 'Amber',
    'Functioneel': 'Pink',
    'Zelfverklaring': 'Teal',
    '(Keten)test': 'Coral',
    'Externe verklaring': 'Grey'
  };

  // Uppercased label -> { bg, color }, with this site's overrides applied last.
  var TAG_INDEX = {};
  function addColours(map) {
    Object.keys(map || {}).forEach(function (label) {
      var colour = COLOURS[map[label]];
      if (colour) TAG_INDEX[label.toUpperCase()] = colour;
      else console.warn('[twiin-addons] tags: unknown colour "' + map[label] + '" for "' + label + '"');
    });
  }
  addColours(TAG_COLOURS);
  addColours(cfg.colours);

  if (cfg.shape === 'square') document.documentElement.setAttribute('data-tag-shape', 'square');

  function rewriteStatusMacros() {
    document.querySelectorAll('span[data-component="status"]').forEach(function (el) {
      var text = el.textContent.trim();
      var tag = TAG_INDEX[text.toUpperCase()];
      if (!tag) return; // not listed: leave untouched
      el.setAttribute('data-tag', text); // activates the badge shape in tags.css
      el.style.background = tag.bg;
      el.style.color = tag.color;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', rewriteStatusMacros);
  } else {
    rewriteStatusMacros();
  }
})();

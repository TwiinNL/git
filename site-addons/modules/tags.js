/*
 * Module: tags  (colours Confluence Status macros: span[data-component="status"])
 * Loaded by loader.js on the sites that list 'tags'.
 * Shape of the badges: modules/tags.css. Colours per label: TAG_COLOURS below.
 */
if (!window.__twiinTags) {
  window.__twiinTags = true;

// ── Tag-injectie (moved unchanged from the Scroll Sites Custom JS) ──
(function () {
  'use strict';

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
    Teal: { bg: '#E6FCFF', color: '#505F79' },
    Yellow: { bg: '#FFFAE6', color: '#974F0C' },
	Sky: { bg: '#B3F5FF', color: '#206B74' },
  };

  // Tag-opties

  var TAG_COLOURS = {
    'Ja': 'Green',
    'Nee': 'Yellow',
    'Draft': 'Teal',
    'Trial': 'Yellow',
    'Candidate': 'Purple',
    'Normatief': 'Green',
    'Uitgefaseerd': 'Red',
    'Informative': 'Grey',
    'Vervallen': 'Dark',
    'Eis': 'Green',
    'Specificatie': 'Amber',
    'Richtlijn': 'Pink',
    'Afspraak': 'Lime',
    'Moet': 'Lime',
    'Zou moeten': 'Teal',
    'Mag niet': 'Red',
    'Zou niet moeten': 'Dark',
    'Mag': 'Yellow',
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
    'Notified Pull': 'Orange',
    'Pull': 'Yellow',
    'Indexed Pull': 'Coral',
    'Push': 'Pink',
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
    'BgZ': 'Purple',
    'Beelden': 'Lime',
    'Correspondentie': 'Teal',
    'Specifiek': 'Purple',
    'Generiek': 'Orange',
    'Landelijk': 'Navy',
    'Via Twiin': 'Teal',
    'Geen': 'Grey',
    'Via programma': 'Grey',
    'Via (kwaliteits)richtlijn': 'Amber',
    'Via Nictiz': 'Blue',
    'Via NTV': 'Coral',
    'Technisch': 'Amber',
    'Functioneel': 'Pink',
    'Zelfverklaring': 'Teal',
    '(Keten)test': 'Coral',
    'Externe verklaring': 'Grey',
  };

  /* TAG_INDEX resolves each tag label (uppercased, for a case-insensitive
     lookup) straight to its {bg, color} object — built once here from
     TAG_COLOURS (label -> colour name) + COLOURS (colour name -> {bg,
     color}), since rewriteStatusMacros() below expects that direct
     mapping rather than having to chase two lookups itself. */
  var TAG_INDEX = {};
  Object.keys(TAG_COLOURS).forEach(function (key) {
    var colour = COLOURS[TAG_COLOURS[key]];
    if (colour) { TAG_INDEX[key.toUpperCase()] = colour; }
  });

  function rewriteStatusMacros() {
    document.querySelectorAll('span[data-component="status"]').forEach(function (el) {
      var text = el.textContent.trim();
      var tag  = TAG_INDEX[text.toUpperCase()];

      if (!tag) return;

      // Pil-vorm
      el.setAttribute('data-tag', text);

      // Toepassen kleuren
      el.style.background = tag.bg;
      el.style.color      = tag.color;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', rewriteStatusMacros);
  } else {
    rewriteStatusMacros();
  }

}());
}

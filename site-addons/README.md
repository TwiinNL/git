# Twiin site add-ons

One shared source for the custom JavaScript and CSS of the Twiin Scroll Sites
(consultatie, ontwikkelsupplement, afsprakenstelsel). It works the same way as the
Register Landelijke afspraken: each site loads a single external script.

## How it works

```
Scroll site Custom JS (same tiny snippet on every site)
        │  <script src="https://git.twiin.nl/site-addons/loader.js">
        ▼
loader.js  ── looks at the host name (consultatie / ontwikkelsupplement / …)
        │     and loads the modules configured for that site
        ▼
modules/base.css
modules/begrippen-tooltip.css + .js
modules/tags.css + .js
modules/feedback.css + .js            (settings per site, e.g. Jira collector id)
https://register.twiin.nl/inject.js   (external module, checks its own page)
```

## Files

| File | Purpose |
|---|---|
| `scroll-sites-snippet.js` | The only code in each Scroll site (Custom JS). Custom CSS stays empty. |
| `loader.js` | Site configuration (`SITES`) and the module loader. |
| `modules/base.css` | General tweaks for all sites (hides `ai-actions`). |
| `modules/begrippen-tooltip.*` | Hover definitions for begrip links in the page content. |
| `modules/feedback.*` | Feedback button and panel, sends to a Jira collector (id per site in `loader.js`). |
| `modules/tags.*` | Coloured badges for Status macros and `<span class="tag">` (also the register's labels), plus `.conf-badge` / `.title-tag`. Picks up content added later; widgets can call `TwiinTags.apply(el)`. Per site: `shape`, extra `colours`. New labels: add them to `TAG_COLOURS` in `tags.js`. |
| `modules/info-button.*` | "Nieuw bij Twiin? Kijk hier eerst!" button. Not together with `feedback` (same corner). |
| `modules/versions.*` | Version tiles on the home page and the banner/dimming for deprecated releases. Versions list in `loader.js`. |

## Sites

Every site loads the common modules (`COMMON_MODULES` in `loader.js`):
**base**, **tags** and **begrippen-tooltip**. On top of that:

| Site | Extra modules |
|---|---|
| consultatie | none for now (feedback is off between consultation rounds; uncomment it in `loader.js`) |
| ontwikkelsupplement | feedback, register widget |
| afsprakenstelsel (and `afsprakenstelsel-*`) | info-button, versions |
| default (every other address) | info-button |

To leave a common module out on one site, add `without: ['begrippen-tooltip']` to that site.
Tags are round pills on every site; `settings: { tags: { shape: 'square' } }` gives one site square badges.
To hide more theme features everywhere, add CSS rules to `modules/base.css`.

**New release of the afsprakenstelsel:** edit `SITES.afsprakenstelsel.settings.versions.categories`
in `loader.js` (move the old version to `uitgefaseerd`), bump `VERSION`, push.

## Hosting

This folder lives in the GitHub repository `TwiinNL/git`, which GitHub Pages publishes at
`https://git.twiin.nl/`. The loader is therefore served from
`https://git.twiin.nl/site-addons/loader.js`. A push to `main` is live within a minute or two.
The loader works out its own base URL, so the folder can be moved without code changes
(only the snippet in Scroll Sites would need the new address).

## Which configuration a site gets

`loader.js` picks one entry from `SITES` per address, in this order:

1. `?addons-site=<name>` in the URL (for testing)
2. **Exact:** the first part of the host name, e.g. `consultatie.twiin.nl` → `consultatie`
3. **Prefix:** a host that starts with a name, e.g. `afsprakenstelsel-acc.twiin.nl` → `afsprakenstelsel`
4. **Fallback:** any other address (internal, test or preview versions) → `FALLBACK_SITE`,
   set to `default`. Set it to `null` to load nothing on unknown addresses.

With `?addons-debug` the console shows which entry was chosen and why.

## Making changes

- **Change code or styles:** edit the module file, bump `VERSION` in `loader.js`, deploy.
  No change in Scroll Sites is needed.
- **Switch a module on/off for a site:** edit `SITES` in `loader.js`.
- **Add a module:** add `modules/<name>.js` and/or `.css`, add it to `MODULE_FILES`, and
  list it in `SITES`.

Browsers can cache `loader.js` itself for a few minutes (GitHub Pages sends
`max-age=600`), so a change can take up to about 10 minutes to show everywhere.

## Testing

Add to any page URL:

- `?addons-debug`: list loaded files in the browser console
- `?addons=begrippen-tooltip`: load only the named modules
- `?addons-site=consultatie`: use another site's configuration
- `?disable-addons`: load nothing from the shared source
- `?disable-custom-overrides=true`: Scroll Sites' own switch; skips the snippet too

## Migration

1. Merge this folder into `main` of `TwiinNL/git` (published at git.twiin.nl).
2. Per site: replace the Custom JS with the snippet, empty the Custom CSS, publish.
3. Test each site with `?addons-debug`.

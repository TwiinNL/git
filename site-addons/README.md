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
| `modules/feedback.*` | Feedback button and Jira collector. **To be filled in** (see the file). |
| `modules/tags.*` | Coloured Status-macro badges. **To be filled in** (see the file). |

## Hosting

This folder lives in the GitHub repository `TwiinNL/git`, which GitHub Pages publishes at
`https://git.twiin.nl/`. The loader is therefore served from
`https://git.twiin.nl/site-addons/loader.js`. A push to `main` is live within a minute or two.
The loader works out its own base URL, so the folder can be moved without code changes
(only the snippet in Scroll Sites would need the new address).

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
- `?disable-addons`: load nothing from the shared source
- `?disable-custom-overrides=true`: Scroll Sites' own switch; skips the snippet too

## Migration

1. Merge this folder into `main` of `TwiinNL/git` (published at git.twiin.nl).
2. Fill in `modules/feedback.*` and `modules/tags.*` from the current Custom JS/CSS of
   ontwikkelsupplement (instructions at the top of each file).
3. Check the `afsprakenstelsel` entry in `SITES`.
4. Per site: replace the Custom JS with the snippet, empty the Custom CSS, publish.
5. Test each site with `?addons-debug`.

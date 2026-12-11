/*
 * Module: feedback - styles
 * The "Feedback indienen" button. The panel itself is styled by feedback.js
 * (inline <style id="jic-inline-style">).
 */

/* ── Feedback-knop ── */
#myCustomTrigger {
  font-family: "Albert Sans", sans-serif;
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: #ff8c02;
  color: #fff;
  border: 0;
  border-radius: 9999px;
  padding: 12px 20px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 6px 14px rgba(0,0,0,.2);
  z-index: 2147483000;
  transition: transform .06s ease-out, background-color .15s ease-in-out;
}
#myCustomTrigger:hover  { background: #ef4864; }
#myCustomTrigger:active { transform: translateY(1px); }
#myCustomTrigger:disabled {
  background: var(--K15t-background-neutral-hovered, #e2e5eb) !important;
  color: var(--K15t-foreground-subtle, #5d6b8f) !important;
  cursor: not-allowed !important;
  transform: none !important;
  box-shadow: none !important;
}
@media (max-width: 480px) {
  #myCustomTrigger { bottom: 16px; right: 16px; padding: 10px 16px; font-size: 15px; }
}

/* ── Feedback-paneel ──
 * Colours come from the Scroll theme's tokens (--K15t-*), which switch with the
 * light/dark mode (html[data-color-scheme]), also when the mode changes on an open page.
 * The hex values after the comma are only fallbacks outside Scroll Sites.
 */
#jic-panel {
  --jic-bg: var(--K15t-surface-overlay, #fff);
  --jic-fg: var(--K15t-foreground, #172b4d);
  --jic-muted: var(--K15t-foreground-subtle, #5d6b8f);
  --jic-soft: var(--K15t-background-neutral, #f4f6f8);
  --jic-soft-hover: var(--K15t-background-neutral-hovered, #e2e5eb);
  --jic-border: var(--K15t-border-input, #c7d1db);
  --jic-line: var(--K15t-border-neutral-strong, #e3e7ec);
  --jic-input-bg: var(--K15t-background-input, #fff);
  --jic-primary-bg: var(--K15t-background-brand-strong, #1a3b5d);
  --jic-primary-fg: var(--K15t-foreground-on-strong, #fff);
  --jic-head-bg: #1a3b5d;
  --jic-head-fg: #fff;
  --jic-link: #1a3b5d;
  --jic-danger: #d04437;
  color-scheme: light;
  position: fixed;
  right: 24px;
  bottom: 88px;
  width: 360px;
  max-width: calc(100vw - 32px);
  max-height: 80vh;
  overflow: hidden;
  background: var(--jic-bg);
  color: var(--jic-fg);
  border: 1px solid var(--jic-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.25);
  z-index: 9999;
  font-family: inherit;
  font-size: 14px;
}
/* Dark mode: readable link and error colours, dark form controls */
:root[data-color-scheme="dark"] #jic-panel {
  --jic-soft: var(--K15t-surface-raised, #1f2329);          /* darker than the panel: boxes stay visible */
  --jic-soft-hover: var(--K15t-background-neutral-hovered, #3e434d);
  --jic-link: #9db8d6;
  --jic-danger: #ff8f84;
  color-scheme: dark;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.6);
}
#jic-panel.jic-half-height {
  height: 35vh;
}
#jic-ph {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--jic-head-bg);
  color: var(--jic-head-fg);
  padding: 12px 16px;
  border-radius: 6px 6px 0 0;
  font-weight: 600;
  flex-shrink: 0;
}
#jic-ph-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
#jic-ph-close,
#jic-ph-resize {
  background: none;
  border: none;
  color: var(--jic-head-fg);
  cursor: pointer;
  line-height: 1;
  padding: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}
#jic-ph-close:focus-visible,
#jic-ph-resize:focus-visible {
  outline: 2px solid var(--jic-head-fg);
  outline-offset: 1px;
}
#jic-ph-close:hover,
#jic-ph-resize:hover {
  opacity: 0.75;
}
#jic-body {
  padding: 14px 16px;
  flex: 1 1 auto;
  overflow-y: auto;
  min-height: 0;
}
.jic-btns {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
  flex-wrap: wrap;
}
.jic-btns button {
  border: 1px solid var(--jic-border);
  background: var(--jic-soft);
  color: var(--jic-fg);
  border-radius: 4px;
  padding: 6px 10px;
  font-size: 13px;
  cursor: pointer;
}
.jic-btns button:hover {
  background: var(--jic-soft-hover);
}
.jic-btns button.active {
  background: var(--jic-primary-bg);
  color: var(--jic-primary-fg);
  border-color: var(--jic-primary-bg);
}
.jic-link {
  font-size: 13px;
  color: var(--jic-link);
  text-decoration: none;
  cursor: pointer;
}
.jic-link:hover {
  text-decoration: underline;
}
#jic-sel-display {
  font-size: 12px;
  color: var(--jic-fg);
  background: var(--jic-soft);
  border-radius: 4px;
  padding: 6px 8px;
  margin-bottom: 10px;
}
#jic-sel-display.empty {
  color: var(--jic-muted);
  font-style: italic;
}
.jic-field {
  margin: 10px 0;
}
.jic-field label {
  display: block;
  font-weight: 600;
  margin-bottom: 4px;
  font-size: 13px;
}
.jic-req {
  color: var(--jic-danger);
}
.jic-field input[type="text"],
.jic-field input[type="email"],
.jic-field textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--jic-border);
  border-radius: 4px;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 13px;
  background: var(--jic-input-bg);
  color: var(--jic-fg);
}
.jic-field input::placeholder,
.jic-field textarea::placeholder {
  color: var(--jic-muted);
  opacity: 1;
}
#jic-f-description {
  resize: vertical;
  min-height: 88px;
}
#jic-f-solution {
  resize: vertical;
  min-height: 68px;
}
.jic-field-row {
  display: flex;
  gap: 10px;
}
.jic-field-row > div {
  flex: 1;
  min-width: 0;
}
.jic-remember-field {
  margin: 10px 0;
}
.jic-checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 400;
  color: var(--jic-fg);
  cursor: pointer;
}
.jic-checkbox-label input[type="checkbox"] {
  margin: 0;
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  cursor: pointer;
}
.jic-error {
  color: var(--jic-danger);
  font-size: 12px;
  margin-top: 4px;
}
#jic-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--jic-line);
  flex-shrink: 0;
}
#jic-footer button {
  border-radius: 4px;
  padding: 8px 14px;
  font-size: 13px;
  cursor: pointer;
  border: 1px solid transparent;
}
#jic-btn-skip {
  background: var(--jic-soft);
  border-color: var(--jic-border);
  color: var(--jic-fg);
}
#jic-btn-skip:hover {
  background: var(--jic-soft-hover);
}
#jic-btn-open {
  background: var(--jic-primary-bg);
  color: var(--jic-primary-fg);
}
#jic-btn-open[disabled] {
  opacity: 0.6;
  cursor: default;
}
.jic-sel {
  outline: 2px solid #f79232 !important;
}
.jic-hover {
  outline: 2px dashed #59afe1 !important;
  cursor: pointer !important;
}
table.jic-hover,
table.jic-sel,
td.jic-hover,
td.jic-sel,
th.jic-hover,
th.jic-sel,
img.jic-hover,
img.jic-sel,
svg.jic-hover,
svg.jic-sel,
picture.jic-hover,
picture.jic-sel,
canvas.jic-hover,
canvas.jic-sel,
video.jic-hover,
video.jic-sel {
  outline-offset: -2px !important;
}
.jic-counter {
  font-size: 11px;
  color: var(--jic-muted);
  text-align: right;
  margin-top: 2px;
}
.jic-counter.jic-counter-full {
  color: var(--jic-danger);
}
body.jic-picking,
body.jic-picking * {
  cursor: crosshair !important;
}
#feedback-banner {
  flex-shrink: 0;
}
#feedback-banner.jic-hidden {
  display: none !important;
}
#jic-fields {
  transition: opacity 0.2s ease;
}
#jic-fields.jic-dimmed {
  opacity: 0.35;
  filter: grayscale(60%);
  pointer-events: none;
  user-select: none;
}

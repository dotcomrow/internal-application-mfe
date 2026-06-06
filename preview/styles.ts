export const INTERNAL_OPERATIONS_UI_STYLE_BLOCKS = {
  tokens: `:root {
  --app-bg: #f5f7fb;
  --app-surface: #ffffff;
  --app-surface-2: #f8fafc;
  --app-border: #d5dcef;
  --app-text: #0f172a;
  --app-muted: #64748b;
  --app-brand: #1f5de7;
  --app-brand-weak: #dbeafe;
  --app-brand-strong: #1d4ed8;
  --app-success: #166534;
  --app-warning: #b45309;
  --app-error: #b91c1c;
  --app-shadow: 0 8px 30px rgb(15 23 42 / 0.08);
}
@media (prefers-color-scheme: dark) {
  :root {
    --app-bg: #070d18;
    --app-surface: #0f172a;
    --app-surface-2: #111827;
    --app-border: #334155;
    --app-text: #e2e8f0;
    --app-muted: #94a3b8;
    --app-brand: #60a5fa;
    --app-brand-weak: rgba(96, 165, 250, 0.18);
    --app-brand-strong: #3b82f6;
    --app-success: #4ade80;
    --app-warning: #f59e0b;
    --app-error: #f87171;
    --app-shadow: 0 10px 30px rgb(2 6 23 / 0.35);
  }
}`,

  foundation: `* {
  box-sizing: border-box;
}

:root {
  color-scheme: light;
  font-family: Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
:root[data-theme-mode-resolved="dark"] {
  color-scheme: dark;
}

html,
body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  min-height: 100dvh;
  min-height: 100svh;
  width: 100%;
  min-width: 100%;
}
body {
  background: var(--app-bg);
  color: var(--app-text);
  min-height: 100%;
  min-height: 100dvh;
  min-height: 100svh;
  width: 100%;
  min-width: 100%;
}

#app {
  min-height: 100%;
  min-height: 100dvh;
  min-height: 100svh;
  width: 100%;
  min-width: 100%;
  display: block;
}`,

  shell: `.app-shell {
  max-width: none;
  width: 100%;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 1rem;
  min-height: 100%;
}`,

  header: `.app-header {
  background: linear-gradient(135deg, var(--app-brand-weak), transparent);
  border: 1px solid var(--app-border);
  border-radius: 12px;
  padding: 1rem;
  box-shadow: var(--app-shadow);
}
.app-header h1,
.app-header p {
  margin: 0;
}
.eyebrow {
  color: var(--app-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.72rem;
  font-weight: 700;
}
.subtitle {
  color: var(--app-muted);
  margin-top: 0.2rem;
}`,

  navigation: `.app-nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}
.app-nav .nav-button {
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  border-radius: 10px;
  padding: 0.75rem;
  cursor: pointer;
  text-align: left;
}
.app-nav .nav-button:hover {
  border-color: color-mix(in srgb, var(--app-brand), white 35%);
}
.app-nav .nav-button--active {
  background: color-mix(in srgb, var(--app-brand-weak) 75%, white);
  border-color: var(--app-brand);
  box-shadow: inset 0 0 0 1px var(--app-brand-strong);
}
.nav-caption {
  display: block;
  margin-top: 0.28rem;
  font-size: 0.78rem;
  color: var(--app-muted);
}`,

  layout: `.layout-grid {
  display: grid;
  gap: 1rem;
}
.page-content {
  display: grid;
  gap: 1rem;
}`,

  cards: `.section-card {
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
  padding: 1rem;
}
.section-card--compact {
  padding: 0.85rem;
}
.section-title-wrap {
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
}
.section-title-wrap h2,
.section-title-wrap h3,
.section-title-wrap h4,
.section-title-wrap h1 {
  margin: 0;
}
.section-muted {
  margin: 0.2rem 0 0;
  color: var(--app-muted);
  font-size: 0.84rem;
}`,

  controls: `button,
input,
select,
textarea {
  font: inherit;
}
button,
.secondary,
.danger {
  border-radius: 9px;
  border: 1px solid transparent;
  padding: 0.45rem 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
button {
  background: var(--app-brand);
  color: white;
  border-color: var(--app-brand-strong);
}
.secondary {
  background: var(--app-surface-2);
  color: var(--app-text);
  border-color: var(--app-border);
}
.danger {
  background: color-mix(in srgb, var(--app-error), white 10%);
  color: white;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.inline-actions {
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
  align-items: center;
}
.form-actions {
  margin-top: 0.65rem;
}`,

  dataDisplay: `.metrics-grid,
.records-grid,
.grid-two {
  display: grid;
  gap: 0.7rem;
}
.metrics-grid,
.records-grid {
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
}
.grid-two {
  grid-template-columns: 1fr;
}

.metric-card,
.record-card,
.form-card,
.activity-list {
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface-2);
  padding: 0.9rem;
}
.metric-card h3,
.record-card h3,
.record-card h4,
.form-card h3 {
  margin: 0 0 0.35rem;
}
.metric-card p,
.record-card p {
  margin: 0.2rem 0 0;
}
.metric-card p:first-of-type,
.record-card p:first-of-type {
  margin-top: 0.35rem;
}`,

  activity: `.activity-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.55rem;
}
.activity-item {
  display: flex;
  justify-content: space-between;
  gap: 0.8rem;
  font-size: 0.9rem;
}
.activity-item time {
  color: var(--app-muted);
  white-space: nowrap;
}`,

  records: `.record-meta {
  display: grid;
  gap: 0.35rem;
  margin-bottom: 0.65rem;
}
.record-meta p {
  margin: 0;
}
.record-card__top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.6rem;
}

.count-badge {
  margin-left: 0.45rem;
  background: var(--app-brand-weak);
  border-radius: 999px;
  padding: 0.05rem 0.5rem;
  font-weight: 700;
  font-size: 0.72rem;
}`,

  chips: `.chip {
  display: inline-block;
  border-radius: 999px;
  padding: 0.1rem 0.55rem;
  font-size: 0.7rem;
  font-weight: 700;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
}
.chip--active {
  background: color-mix(in srgb, var(--app-success), white 72%);
  color: var(--app-success);
  border-color: color-mix(in srgb, var(--app-success), white 20%);
}
.chip--pending {
  background: color-mix(in srgb, var(--app-warning), white 72%);
  color: #92400e;
  border-color: color-mix(in srgb, var(--app-warning), white 20%);
}
.chip--disabled {
  background: color-mix(in srgb, var(--app-error), white 75%);
  color: var(--app-error);
  border-color: color-mix(in srgb, var(--app-error), white 20%);
}
.chip--success {
  background: color-mix(in srgb, var(--app-success), white 72%);
  color: var(--app-success);
  border-color: color-mix(in srgb, var(--app-success), white 20%);
}
.chip--error {
  background: color-mix(in srgb, var(--app-error), white 75%);
  color: var(--app-error);
  border-color: color-mix(in srgb, var(--app-error), white 20%);
}

.module-card--active,
.record-card.record-card--active {
  border-color: var(--app-brand-strong);
  outline: 2px solid color-mix(in srgb, var(--app-brand-strong), transparent);
}`,

  moduleManagement: `.module-management-grid {
  display: grid;
  gap: 0.75rem;
  align-items: start;
  grid-template-columns: 1fr;
}
.module-browser-toolbar {
  margin-bottom: 0.5rem;
}
.module-browser-list__items {
  display: grid;
  gap: 0.6rem;
  overflow-y: auto;
  max-height: clamp(260px, 52vh, 680px);
  padding-right: 0.2rem;
}
.module-browser-list {
  min-height: clamp(330px, 66vh, 760px);
  display: flex;
  flex-direction: column;
}`,

  dialogs: `.publish-dialog {
  border: 0;
  padding: 0;
  width: min(980px, 95vw);
  max-width: 95vw;
  max-height: min(92vh, 930px);
}
.publish-dialog::backdrop {
  background: rgba(15, 23, 42, 0.45);
}
.publish-dialog form {
  margin: 0;
}`,

  forms: `.form-card label,
.form-card .record-card label,
.record-card label {
  display: grid;
  gap: 0.35rem;
  color: var(--app-text);
  font-size: 0.86rem;
}
.form-card input,
.form-card textarea,
.form-card select,
.record-card input,
.record-card textarea,
.record-card select {
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  border-radius: 8px;
  padding: 0.45rem 0.6rem;
}
.record-card textarea {
  min-height: 4.7rem;
}`,

  feedback: `.toast {
  margin: 0;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  padding: 0.65rem 0.8rem;
  background: var(--app-surface);
}
.toast--info {
  border-color: color-mix(in srgb, var(--app-brand), black 20%);
  color: color-mix(in srgb, var(--app-text), var(--app-brand) 15%);
}
.toast--error {
  border-color: color-mix(in srgb, var(--app-error), black 20%);
  color: var(--app-error);
}
.toast--success {
  border-color: color-mix(in srgb, var(--app-success), black 20%);
  color: var(--app-success);
}`,

  links: `a.secondary {
  color: inherit;
  text-decoration: none;
}
a.secondary:hover {
  text-decoration: underline;
}`,

  responsive: `@media (max-width: 760px) {
  .app-shell {
    padding: 0;
    gap: 0.75rem;
    min-height: 100svh;
    min-height: 100dvh;
    min-width: 100%;
    width: 100%;
    margin: 0;
  }

  .app-header,
  .section-card,
  .record-card,
  .metric-card,
  .activity-list,
  .form-card,
  .toast {
    border: 0;
    box-shadow: none;
  }

  .app-nav .nav-button,
  .secondary,
  .danger,
  .record-card input,
  .record-card textarea,
  .record-card select,
  .form-card input,
  .form-card textarea,
  .form-card select {
    border-color: transparent;
  }

  .app-shell,
  #app,
  html,
  body,
  .page-content {
    margin: 0 !important;
    padding: 0 !important;
  }

  .app-shell,
  #app,
  html,
  body {
    width: 100% !important;
    min-width: 100% !important;
    min-height: 100svh !important;
    min-height: 100dvh !important;
  }
}
@media (min-width: 760px) {
  .app-nav {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .grid-two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (min-width: 1080px) {
  .module-management-grid {
    grid-template-columns: minmax(320px, 38%) 1fr;
  }
}`,
};

export const INTERNAL_OPERATIONS_UI_STYLE_ORDER: Array<keyof typeof INTERNAL_OPERATIONS_UI_STYLE_BLOCKS> = [
  "tokens",
  "foundation",
  "shell",
  "header",
  "navigation",
  "layout",
  "cards",
  "controls",
  "dataDisplay",
  "activity",
  "records",
  "chips",
  "moduleManagement",
  "dialogs",
  "forms",
  "feedback",
  "links",
  "responsive",
];

export const INTERNAL_OPERATIONS_UI_STYLES = INTERNAL_OPERATIONS_UI_STYLE_ORDER.map((block) => INTERNAL_OPERATIONS_UI_STYLE_BLOCKS[block]).join("\n\n");

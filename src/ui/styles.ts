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
  --app-touch-nav-height: calc(4.55rem + env(safe-area-inset-bottom));
  --app-touch-nav-clearance: calc(5.85rem + env(safe-area-inset-bottom));
  --app-page-bottom-clearance: var(--app-touch-nav-height);
  --app-mobile-top-chrome-clearance: calc(4.25rem + env(safe-area-inset-top));
  --app-mobile-top-controls-width: calc(7rem + env(safe-area-inset-right));
  --app-mobile-dialog-margin: 0.75rem;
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
  height: 100%;
  max-height: 100%;
  width: 100%;
  min-width: 100%;
  overflow: hidden;
}
body {
  background: var(--app-bg);
  color: var(--app-text);
  min-height: 100%;
  min-height: 100dvh;
  min-height: 100svh;
  height: 100%;
  max-height: 100%;
  width: 100%;
  min-width: 100%;
  overflow: hidden;
}

#app {
  min-height: 100%;
  min-height: 100dvh;
  min-height: 100svh;
  height: 100%;
  max-height: 100%;
  width: 100%;
  min-width: 100%;
  max-width: 100%;
  display: block;
  overflow-x: hidden;
}`,

  shell: `.app-shell {
  max-width: 100%;
  width: 100%;
  margin: 0;
  padding: 0.55rem;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 0.65rem;
  min-height: 100%;
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  overflow-x: hidden;
}`,

  navigation: `.function-nav {
  --function-nav-bg: color-mix(in srgb, var(--app-surface) 92%, var(--app-bg));

  box-sizing: border-box;
  pointer-events: auto;
  margin: 0;
}
.app-topbar {
  align-items: flex-start;
  display: flex;
  gap: 0.65rem;
  justify-content: space-between;
  max-width: 100%;
  min-width: 0;
  position: relative;
  width: 100%;
  z-index: 60;
}
.app-topbar__spacer {
  flex: 1 1 auto;
  min-width: 0;
}
.app-topbar .function-nav--desktop {
  flex: 0 1 auto;
  min-width: 0;
}
.function-nav .nav-button {
  border: 0 !important;
  box-shadow: none !important;
  background: transparent;
  color: var(--app-text);
  border-radius: 11px;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 0.18rem;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.function-nav .nav-button--active {
  background: transparent !important;
  color: var(--app-brand-strong);
  border: 0 !important;
  box-shadow: none !important;
}
.function-nav .nav-button:hover {
  transform: translateY(-1px);
  border: 0 !important;
  box-shadow: none !important;
  background: transparent !important;
  color: var(--app-brand-strong);
}

.function-nav--touch {
  position: fixed !important;
  inset: auto 0 0 0 !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  top: auto !important;
  z-index: 2147483000;
  width: 100%;
  min-width: 100%;
  max-width: 100%;
  margin: 0 !important;
  display: flex;
  gap: 0.45rem;
  -webkit-overflow-scrolling: touch;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-behavior: smooth;
  scroll-snap-type: x proximity;
  -ms-overflow-style: none;
  min-height: calc(4.55rem + env(safe-area-inset-bottom));
  padding: 0.42rem 0.55rem calc(0.42rem + env(safe-area-inset-bottom));
  background: var(--function-nav-bg);
  border-top: 1px solid var(--app-border);
  box-shadow: 0 -6px 16px rgb(0 0 0 / 10%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  touch-action: pan-x;
  scrollbar-width: none;
  box-sizing: border-box;
  pointer-events: auto !important;
}
.function-nav--touch::-webkit-scrollbar {
  display: none;
}
.function-nav--touch .nav-button {
  flex: 0 0 auto;
  min-width: 5rem;
  max-width: 8rem;
  scroll-snap-align: start;
  padding: 0.48rem 0.55rem 0.5rem;
  border: 0 !important;
  box-shadow: none !important;
}
#internal-operations-touch-nav .nav-button,
#internal-operations-touch-nav .nav-button:hover,
#internal-operations-touch-nav .nav-button:focus,
#internal-operations-touch-nav .nav-button:focus-visible,
#internal-operations-touch-nav .nav-button.nav-button--active {
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
  background: transparent !important;
}
#internal-operations-touch-nav .nav-button::before,
#internal-operations-touch-nav .nav-button::after {
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
}

.app-shell.app-shell--touch {
  padding-bottom: var(--app-page-bottom-clearance);
}
.app-shell.app-shell--touch .mfe-top-right-safe-zone {
  min-height: var(--app-mobile-top-chrome-clearance);
  padding-right: var(--app-mobile-top-controls-width);
}
.app-shell--touch .page-content {
  padding-bottom: var(--app-page-bottom-clearance);
  scroll-padding-bottom: var(--app-page-bottom-clearance);
}
.app-shell--desktop {
  padding-top: 0 !important;
  grid-template-rows: auto 1fr auto;
  gap: 0;
}
.app-shell--desktop .page-content {
  gap: 0.32rem !important;
  margin-top: 1rem !important;
  padding-top: 0 !important;
}

.function-nav--desktop {
  width: auto;
  display: flex;
  justify-content: flex-start;
  justify-self: start;
  margin: 0 !important;
}
.app-shell--desktop > .app-topbar {
  margin: 0.7rem 0 0 !important;
}
.function-selector {
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  border-radius: 8px;
  display: block;
  box-shadow: none;
  width: 12.2rem;
  max-width: min(12.2rem, calc(100vw - 1.4rem));
  height: 2.35rem;
  position: relative;
  margin: 0;
}
.function-selector__summary {
  align-items: center;
  cursor: pointer;
  display: grid;
  gap: 0.32rem;
  grid-template-columns: auto minmax(0, 1fr) auto;
  height: 2.35rem;
  list-style: none;
  padding: 0 0.48rem;
  margin: 0;
}
.function-selector__summary::-webkit-details-marker {
  display: none;
}
.function-selector__label {
  font-size: 0.72rem;
  color: var(--app-muted);
  white-space: nowrap;
}
.function-selector__value {
  color: var(--app-text);
  font-size: 0.84rem;
  font-weight: 650;
  line-height: 1.1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.function-selector__indicator {
  color: var(--app-muted);
  font-size: 0.72rem;
  line-height: 1;
}
.function-selector[open] .function-selector__indicator {
  transform: rotate(180deg);
}
.function-selector__menu {
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 8px;
  box-shadow: var(--app-shadow);
  display: grid;
  gap: 0.12rem;
  left: 0;
  margin-top: 0.24rem;
  max-height: 14rem;
  overflow-y: auto;
  padding: 0.28rem;
  position: absolute;
  top: 100%;
  width: 12.2rem;
  z-index: 50;
}
.function-selector__option {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 6px;
  color: var(--app-text);
  display: flex;
  font-size: 0.82rem;
  font-weight: 600;
  justify-content: flex-start;
  line-height: 1.1;
  min-height: 1.85rem;
  overflow: hidden;
  padding: 0.38rem 0.48rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
}
.function-selector__option:hover,
.function-selector__option--active {
  background: var(--app-brand-weak);
  color: var(--app-text);
}
.function-selector__summary:focus-visible,
.function-selector__option:focus-visible {
  outline: 2px solid var(--app-brand-strong);
  outline-offset: 2px;
}
.nav-icon {
  font-size: 0.93rem;
}
.nav-label {
  font-size: 0.72rem;
  line-height: 1;
}`,

  layout: `.layout-grid {
  display: grid;
  gap: 1rem;
}
.page-content {
  display: grid;
  gap: 0.08rem;
  padding-bottom: 0.45rem;
  min-height: 0;
  min-width: 0;
  max-width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  overflow-anchor: none;
  scroll-behavior: auto;
  scroll-padding-bottom: 1rem;
}
.page-content > [data-mfe-page-root] {
  min-width: 0;
  max-width: 100%;
  overflow-anchor: none;
}
.preferences-loading-gate {
  align-items: center;
  background: color-mix(in srgb, var(--app-bg) 96%, transparent);
  display: grid;
  inset: 0;
  justify-items: center;
  padding: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
  position: fixed;
  z-index: 2147483100;
}
.preferences-loading-gate__card {
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 16px;
  box-shadow: var(--app-shadow);
  display: grid;
  gap: 0.65rem;
  justify-items: center;
  max-width: 30rem;
  padding: 1.5rem;
  text-align: center;
  width: min(100%, 30rem);
}
.preferences-loading-gate__card h1,
.preferences-loading-gate__card p {
  margin: 0;
}
.preferences-loading-gate__card h1 {
  font-size: 1.15rem;
}
.preferences-loading-gate__card p {
  color: var(--app-muted);
  line-height: 1.45;
}
.preferences-loading-gate__spinner {
  animation: internal-preferences-spin 0.8s linear infinite;
  border: 3px solid var(--app-border);
  border-radius: 50%;
  border-top-color: var(--app-brand-strong);
  height: 2rem;
  width: 2rem;
}
@keyframes internal-preferences-spin {
  to {
    transform: rotate(360deg);
  }
}`,

cards: `.section-card {
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow);
  padding: 0.85rem;
  min-width: 0;
  max-width: 100%;
}
.section-card--compact {
  padding: 0.75rem;
}
.section-title-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  justify-content: flex-start;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}

.section-title-wrap--inline {
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
}
.section-title-wrap > * {
  min-width: 0;
  max-width: 100%;
}
.section-title-wrap h2,
.section-title-wrap h3,
.section-title-wrap h4,
.section-title-wrap h1 {
  margin: 0;
  font-size: 1.03rem;
  line-height: 1.28;
  font-weight: 700;
}
.section-muted {
  margin: 0.2rem 0 0;
  color: var(--app-muted);
  font-size: 0.82rem;
  line-height: 1.26;
}

.section-title-wrap h1 {
  font-size: 1.14rem;
}

.metric-card h3,
.record-card h3,
.record-card h4,
.form-card h3,
.system-status__subsection-title {
  font-size: 0.99rem;
  line-height: 1.22;
  margin: 0;
}`,

  controls: `button,
input,
select,
textarea {
  font: inherit;
  max-width: 100%;
}
button,
.secondary,
.danger {
  border-radius: 9px;
  border: 1px solid transparent;
  padding: 0.38rem 0.68rem;
  font-weight: 600;
  cursor: pointer;
  min-width: 0;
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
.publish-button {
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
  gap: 0.35rem;
  flex-wrap: wrap;
  align-items: center;
  min-width: 0;
  max-width: 100%;
}
.form-actions {
  margin-top: 0.45rem;
}`,

  dataDisplay: `.metrics-grid,
.records-grid,
.grid-two {
  display: grid;
  gap: 0.7rem;
  min-width: 0;
  max-width: 100%;
}
.metrics-grid,
.records-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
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
  padding: 0.8rem;
  min-width: 0;
  max-width: 100%;
}
.metric-card h3,
.record-card h3,
.record-card h4,
.form-card h3 {
  margin: 0 0 0.25rem;
}
.metric-card p,
.record-card p {
  margin: 0.15rem 0 0;
}
.metric-card p:first-of-type,
.record-card p:first-of-type {
  margin-top: 0.25rem;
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
  gap: 0.28rem;
  margin-bottom: 0.45rem;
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
.chip--warning {
  background: color-mix(in srgb, var(--app-warning), white 72%);
  color: #92400e;
  border-color: color-mix(in srgb, var(--app-warning), white 20%);
}

.module-card--active,
.record-card.record-card--active {
  border-color: var(--app-brand-strong);
  outline: 2px solid color-mix(in srgb, var(--app-brand-strong), transparent);
}`,

  runtimeStatus: `.runtime-status-page {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  min-height: 0;
}
.runtime-status__hero,
.runtime-status__panel,
.runtime-status__value-card {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface-2);
}
.runtime-status__hero {
  display: flex;
  justify-content: space-between;
  gap: 0.8rem;
  align-items: flex-start;
  padding: 0.9rem;
}
.runtime-status__hero-copy,
.runtime-status__check-copy {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
}
.runtime-status__eyebrow {
  color: var(--app-muted);
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
}
.runtime-status__hero h2 {
  margin: 0;
  font-size: 1.25rem;
  line-height: 1.18;
}
.runtime-status__hero-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.45rem;
  flex-wrap: wrap;
}
.runtime-status__summary-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.55rem;
}
.runtime-status__value-card {
  padding: 0.7rem;
  display: grid;
  gap: 0.12rem;
  min-height: 5.2rem;
}
.runtime-status__value-card--success {
  border-color: color-mix(in srgb, var(--app-success), var(--app-border) 62%);
}
.runtime-status__value-card--warning {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 58%);
}
.runtime-status__value-card--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 58%);
}
.runtime-status__value-card h4 {
  margin: 0;
  color: var(--app-muted);
  font-size: 0.72rem;
  text-transform: uppercase;
}
.runtime-status__value-card p {
  margin: 0;
  font-size: 1.42rem;
  line-height: 1.1;
  font-weight: 800;
}
.runtime-status__value-card span {
  color: var(--app-muted);
  font-size: 0.78rem;
}
.runtime-status__body {
  display: grid;
  gap: 0.7rem;
  grid-template-columns: minmax(0, 1fr);
}
.runtime-status__panel {
  padding: 0.85rem;
  min-width: 0;
}
.runtime-status__panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.65rem;
  margin-bottom: 0.65rem;
}
.runtime-status__subsection-title {
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.22;
}
.runtime-status__check-list,
.runtime-status__steps {
  display: grid;
  gap: 0.55rem;
}
.runtime-status__check-card,
.runtime-status__step-card {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface);
  padding: 0.7rem;
  display: grid;
  gap: 0.55rem;
}
.runtime-status__check-card--active {
  border-color: var(--app-brand-strong);
  outline: 2px solid color-mix(in srgb, var(--app-brand-strong), transparent 65%);
}
.runtime-status__check-top,
.runtime-status__step-top {
  display: flex;
  justify-content: space-between;
  gap: 0.65rem;
  align-items: flex-start;
}
.runtime-status__check-copy strong {
  overflow-wrap: anywhere;
  line-height: 1.24;
}
.runtime-status__check-copy span,
.runtime-status__check-summary {
  color: var(--app-muted);
  font-size: 0.8rem;
  line-height: 1.3;
}
.runtime-status__check-summary {
  margin: 0;
}
.runtime-status__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(105px, 1fr));
  gap: 0.4rem;
}
.runtime-status__facts--detail {
  margin-bottom: 0.65rem;
}
.runtime-status__fact {
  border: 1px solid color-mix(in srgb, var(--app-border), transparent 28%);
  border-radius: 8px;
  background: var(--app-surface-2);
  padding: 0.45rem;
  min-width: 0;
}
.runtime-status__fact span {
  color: var(--app-muted);
  display: block;
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;
}
.runtime-status__fact strong {
  display: block;
  font-size: 0.8rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.runtime-status__actions {
  justify-content: flex-end;
}
.runtime-status__notice {
  border: 1px dashed var(--app-border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--app-surface-2), transparent 16%);
  color: var(--app-muted);
  padding: 0.65rem;
  font-size: 0.82rem;
  line-height: 1.32;
}
.runtime-status__notice--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 50%);
  color: var(--app-error);
}
@media (min-width: 1080px) {
  .runtime-status__body {
    grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  }
}
@media (max-width: 680px) {
  .runtime-status__hero,
  .runtime-status__check-top,
  .runtime-status__step-top {
    flex-direction: column;
  }
  .runtime-status__hero-actions,
  .runtime-status__actions {
    justify-content: flex-start;
  }
}`,

  cloudBilling: `.billing-page {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  min-height: 0;
}
.billing-page__summary {
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}
.billing-page__panel {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface-2);
  display: grid;
  gap: 0.7rem;
  padding: 0.8rem;
}
.billing-page__metric {
  border-radius: 8px;
  overflow: hidden;
}
.billing-page__metric--success {
  border-color: color-mix(in srgb, var(--app-success), var(--app-border) 42%);
}
.billing-page__metric--warning {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 35%);
}
.billing-page__metric--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 30%);
}
.billing-page__providers {
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
}
.billing-page__provider {
  border-radius: 8px;
  overflow: hidden;
  position: relative;
}
.billing-page__provider::before {
  content: "";
  display: block;
  height: 0.22rem;
  margin: -0.8rem -0.8rem 0.62rem;
  background:
    linear-gradient(90deg, var(--app-brand) var(--billing-budget-used, 0%), color-mix(in srgb, var(--app-border), transparent 16%) 0);
}
.billing-page__table-wrap {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.billing-page__table {
  width: 100%;
  min-width: 760px;
  border-collapse: collapse;
  font-size: 0.84rem;
}
.billing-page__table th,
.billing-page__table td {
  border-bottom: 1px solid var(--app-border);
  padding: 0.58rem 0.65rem;
  text-align: left;
  vertical-align: top;
}
.billing-page__table th {
  color: var(--app-muted);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}
.billing-page__table tr:last-child td {
  border-bottom: 0;
}
.billing-page__service-meta {
  display: block;
  max-width: 21rem;
}
.billing-page__breakdown {
  display: grid;
  gap: 0.16rem;
  margin-top: 0.42rem;
  max-width: 22rem;
}
.billing-page__breakdown-row {
  display: flex;
  justify-content: space-between;
  gap: 0.7rem;
  color: var(--app-muted);
  font-size: 0.76rem;
  line-height: 1.2;
}
.billing-page__breakdown-row span:last-child {
  color: var(--app-text);
  font-weight: 650;
  white-space: nowrap;
}
.billing-page__notice {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  margin: 0;
  padding: 0.58rem 0.7rem;
  background: var(--app-surface-2);
  color: var(--app-muted);
  font-size: 0.82rem;
  line-height: 1.35;
}
.billing-page__notice--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 30%);
  color: var(--app-error);
}
.billing-page__config {
  border-radius: 8px;
}
.billing-page__config label {
  display: grid;
  gap: 0.25rem;
}
.billing-page__config label span {
  color: var(--app-muted);
  font-size: 0.75rem;
  font-weight: 800;
}
@media (max-width: 620px) {
  .billing-page__summary {
    grid-template-columns: 1fr;
  }
  .billing-page__panel {
    padding: 0.62rem;
  }
  .billing-page__table-wrap {
    border: 0;
    border-radius: 0;
    background: transparent;
    overflow: visible;
  }
  .billing-page__table {
    display: block;
    min-width: 0;
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
  }
  .billing-page__table thead {
    display: none;
  }
  .billing-page__table tbody {
    display: grid;
    gap: 0.55rem;
  }
  .billing-page__table tr {
    display: grid;
    gap: 0.18rem;
    border: 1px solid var(--app-border);
    border-radius: 8px;
    background: var(--app-surface);
    padding: 0.62rem;
  }
  .billing-page__table td {
    display: grid;
    grid-template-columns: minmax(4.8rem, 35%) minmax(0, 1fr);
    gap: 0.48rem;
    align-items: start;
    border-bottom: 0;
    padding: 0.16rem 0;
    overflow-wrap: anywhere;
  }
  .billing-page__table td:first-child {
    display: block;
    padding-bottom: 0.45rem;
  }
  .billing-page__table td::before {
    color: var(--app-muted);
    content: "";
    font-size: 0.68rem;
    font-weight: 800;
    line-height: 1.25;
    text-transform: uppercase;
  }
  .billing-page__table td:nth-child(1)::before {
    content: none;
  }
  .billing-page__table td:nth-child(2)::before {
    content: "Provider";
  }
  .billing-page__table td:nth-child(3)::before {
    content: "MTD";
  }
  .billing-page__table td:nth-child(4)::before {
    content: "Forecast";
  }
  .billing-page__table td:nth-child(5)::before {
    content: "Budget";
  }
  .billing-page__table td:nth-child(6)::before {
    content: "Trend";
  }
  .billing-page__table td:nth-child(7)::before {
    content: "Status";
  }
  .billing-page__breakdown {
    max-width: none;
  }
  .billing-page__breakdown-row {
    gap: 0.45rem;
  }
}`,

  systemStatus: `.system-status-page {
  --system-status-panel: color-mix(in srgb, var(--app-surface), var(--app-surface-2) 18%);
  --system-status-panel-strong: color-mix(in srgb, var(--app-surface), var(--app-text) 3%);
  --system-status-panel-soft: color-mix(in srgb, var(--app-surface-2), var(--app-surface) 36%);
  --system-status-brand-soft: color-mix(in srgb, var(--app-brand-weak), var(--app-surface) 32%);
  --system-status-brand-meter: color-mix(in srgb, var(--app-brand), var(--app-surface) 52%);
  --system-status-success-meter: color-mix(in srgb, var(--app-success), var(--app-surface) 36%);
  --system-status-warning-meter: color-mix(in srgb, var(--app-warning), var(--app-surface) 30%);
  --system-status-danger-meter: color-mix(in srgb, var(--app-error), var(--app-surface) 28%);
  --system-status-shadow: color-mix(in srgb, var(--app-text), transparent 88%);
  --system-status-scrim: color-mix(in srgb, var(--app-text), transparent 42%);
  display: grid;
  align-content: start;
  grid-auto-rows: max-content;
  gap: 0.78rem;
  padding: 0.7rem;
  border-radius: 22px;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--app-brand-weak), transparent 10%), transparent 36%),
    linear-gradient(180deg, var(--system-status-panel-strong), var(--app-surface));
  scroll-margin-bottom: calc(5.5rem + env(safe-area-inset-bottom));
}
.system-status__hero,
.system-status__panel,
.system-status__detail-card {
  border: 1px solid var(--app-border);
  border-radius: 20px;
  background: var(--system-status-panel);
  box-shadow: 0 12px 34px var(--system-status-shadow);
}
.system-status__hero {
  display: grid;
  gap: 0.8rem;
  padding: 0.9rem;
  overflow: hidden;
  position: relative;
}
.system-status-page--list {
  align-content: start;
  grid-template-rows: auto auto;
  gap: 0.4rem;
  padding: 0.42rem;
  min-height: 0;
}
.system-status-page--list .system-status__hero {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.55rem;
  padding: 0.08rem 0.1rem 0.2rem;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.system-status-page--list .system-status__hero::after {
  display: none;
}
.system-status-page--list .system-status__hero h2 {
  font-size: clamp(0.98rem, 4.6vw, 1.18rem);
  letter-spacing: -0.035em;
}
.system-status-page--list .system-status__hero .section-muted {
  display: none;
}
.system-status-page--list .system-status__hero-status {
  gap: 0.38rem;
  flex: 0 0 auto;
}
.system-status__hero::after {
  content: "";
  position: absolute;
  inset: auto -3.5rem -4rem auto;
  width: 8rem;
  height: 8rem;
  border-radius: 999px;
  background: radial-gradient(circle, color-mix(in srgb, var(--app-brand), transparent 48%), transparent 68%);
  pointer-events: none;
}
.system-status__back {
  justify-self: start;
  grid-column: 1 / -1;
  min-height: 2.15rem;
  position: relative;
  z-index: 1;
}
.system-status__hero-copy,
.system-status__detail-head > div {
  display: grid;
  gap: 0.25rem;
}
.system-status__eyebrow {
  color: var(--app-muted);
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.11em;
  text-transform: uppercase;
}
.system-status__hero h2,
.system-status__detail-head h3 {
  margin: 0;
  line-height: 1.05;
}
.system-status__hero h2 {
  font-size: clamp(1.38rem, 7vw, 2.25rem);
  letter-spacing: -0.045em;
}
.system-status__hero-status {
  display: flex;
  gap: 0.45rem;
  align-items: center;
  flex-wrap: wrap;
  position: relative;
  z-index: 1;
}
.system-status__summary-strip,
.system-status__detail-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.48rem;
}
.system-status__value-card {
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--system-status-panel-soft);
  padding: 0.68rem;
  display: grid;
  gap: 0.18rem;
  min-height: 4.75rem;
  overflow: hidden;
}
.system-status__value-card--meter {
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--app-brand-weak), transparent 18%) var(--system-status-meter, 0%), transparent var(--system-status-meter, 0%)),
    var(--system-status-panel-soft);
}
.system-status__value-card--success {
  border-color: color-mix(in srgb, var(--app-success), var(--app-border) 45%);
}
.system-status__value-card--warning {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 35%);
}
.system-status__value-card--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 30%);
}
.system-status__value-card--neutral {
  border-color: var(--app-border);
}
.system-status__value-card h4 {
  margin: 0;
  color: var(--app-muted);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.system-status__value-card p:first-of-type {
  margin: 0;
  color: var(--app-text);
  font-size: 1.18rem;
  font-weight: 780;
  line-height: 1.05;
  letter-spacing: -0.03em;
}
.system-status__value-card p:last-of-type {
  margin: 0;
  color: var(--app-muted);
  font-size: 0.74rem;
  line-height: 1.2;
}
.system-status__panel,
.system-status__detail-card {
  padding: 0.75rem;
  display: grid;
  gap: 0.68rem;
}
.system-status__panel--list {
  align-self: start;
  padding: 0.48rem;
  gap: 0.42rem;
  border-radius: 16px;
  box-shadow: none;
  min-height: 0;
}
.system-status__panel--list .system-status__panel-head {
  align-items: center;
}
.system-status__panel--list .system-status__panel-head .section-muted {
  display: none;
}
.system-status__panel-head,
.system-status__detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.65rem;
}
.system-status__panel-head h3,
.system-status__subsection-title {
  margin: 0;
}
.system-status__refresh {
  min-height: 2.2rem;
  white-space: nowrap;
}
.system-status__hardware-action {
  min-height: 2.2rem;
  white-space: nowrap;
}
.system-status__hardware-action--mobile-hero {
  display: none;
}
.system-status__system-cards {
  display: grid;
  gap: 0.55rem;
}
.system-status-page--list .system-status__system-cards {
  align-content: start;
  gap: 0.34rem;
}
.system-status__system-card {
  appearance: none;
  width: 100%;
  border: 1px solid var(--app-border);
  border-radius: 18px;
  background: var(--app-surface);
  color: var(--app-text);
  padding: 0.75rem;
  display: grid;
  gap: 0.5rem;
  text-align: left;
  cursor: pointer;
  min-height: 8.2rem;
}
.system-status-page--list .system-status__system-card {
  min-height: 0;
  padding: 0.42rem 0.5rem;
  gap: 0.5rem;
  border-radius: 13px;
  display: grid;
  grid-template-columns: minmax(8rem, 1.05fr) minmax(0, 1.25fr) minmax(15rem, 1.6fr) minmax(8rem, auto);
  align-items: center;
}
.system-status-page--list .system-status__system-top,
.system-status-page--list .system-status__system-meta,
.system-status-page--list .system-status__mini-stats,
.system-status-page--list .system-status__system-foot {
  min-width: 0;
}
.system-status-page--list .system-status__system-top {
  display: grid;
  justify-content: start;
  gap: 0.28rem;
}
.system-status-page--list .system-status__system-name {
  font-size: 0.9rem;
}
.system-status-page--list .system-status__system-meta {
  font-size: 0.72rem;
}
.system-status-page--list .system-status__mini-stats {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.system-status-page--list .system-status__mini-stat {
  min-height: 2.25rem;
  padding: 0.28rem 0.34rem;
  border-radius: 10px;
}
.system-status-page--list .system-status__system-foot {
  text-align: right;
  font-size: 0.7rem;
}
.system-status__system-card:hover,
.system-status__system-card:focus-visible {
  border-color: var(--app-brand);
  background: color-mix(in srgb, var(--app-surface), var(--app-brand-weak) 24%);
  outline: none;
}
.system-status__system-card--active {
  border-color: var(--app-brand-strong);
  background:
    linear-gradient(135deg, var(--system-status-brand-soft), var(--app-surface));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--app-brand-strong), transparent 40%);
}
.system-status__system-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.55rem;
}
.system-status__system-name {
  font-size: 0.98rem;
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.02em;
}
.system-status__system-meta,
.system-status__system-foot {
  color: var(--app-muted);
  font-size: 0.76rem;
  line-height: 1.28;
}
.system-status__system-meta {
  margin: 0;
}
.system-status__system-foot {
  display: block;
  font-weight: 700;
}
.system-status__mini-stats,
.system-status__facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.42rem;
}
.system-status__mini-stat,
.system-status__fact {
  border: 1px solid color-mix(in srgb, var(--app-border), transparent 18%);
  border-radius: 13px;
  background: color-mix(in srgb, var(--system-status-panel-soft), transparent 8%);
  padding: 0.48rem;
  display: grid;
  gap: 0.1rem;
  min-width: 0;
}
.system-status__mini-stat--success {
  border-color: color-mix(in srgb, var(--app-success), var(--app-border) 45%);
}
.system-status__mini-stat--warning {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 35%);
  background: color-mix(in srgb, var(--app-warning), var(--system-status-panel-soft) 86%);
}
.system-status__mini-stat--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 28%);
  background: color-mix(in srgb, var(--app-error), var(--system-status-panel-soft) 88%);
}
.system-status__mini-stat span,
.system-status__fact span {
  color: var(--app-muted);
  font-size: 0.66rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.system-status__mini-stat strong,
.system-status__fact strong {
  color: var(--app-text);
  font-size: 0.9rem;
  line-height: 1.1;
  overflow: hidden;
  text-overflow: ellipsis;
}
.system-status__detail-card {
  scroll-margin-top: 0.8rem;
}
.system-status__detail-card--open {
  background:
    linear-gradient(180deg, var(--system-status-panel-strong), var(--app-surface));
}
.system-status__facts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.system-status__section-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.system-status__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: center;
}
.system-status__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  border: 1px solid var(--app-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--system-status-panel-soft), transparent 10%);
  color: var(--app-muted);
  padding: 0.28rem 0.46rem;
  font-size: 0.68rem;
  font-weight: 760;
  line-height: 1;
}
.system-status__legend-dot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background: var(--app-success);
}
.system-status__legend-item--warning .system-status__legend-dot {
  background: var(--app-warning);
}
.system-status__legend-item--error .system-status__legend-dot {
  background: var(--app-error);
}
.system-status__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.42rem;
  overflow-x: hidden;
  padding: 0.1rem 0 0.25rem;
  scrollbar-width: none;
}
.system-status__tabs::-webkit-scrollbar {
  display: none;
}
.system-status__tab {
  border: 1px solid var(--app-border);
  border-radius: 999px;
  background: var(--app-surface);
  color: var(--app-muted);
  min-height: 2.25rem;
  padding: 0.42rem 0.72rem;
  font-size: 0.78rem;
  font-weight: 800;
  white-space: nowrap;
}
.system-status__tab--active {
  border-color: var(--app-brand-strong);
  background: var(--system-status-brand-soft);
  color: var(--app-text);
}
.system-status__notice {
  margin: 0;
  border: 1px solid var(--app-border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--app-surface-2), transparent 8%);
  color: var(--app-muted);
  padding: 0.7rem;
  font-size: 0.82rem;
  line-height: 1.35;
}
.system-status__notice--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 25%);
  color: var(--app-error);
}
.system-status__subsection {
  display: grid;
  gap: 0.48rem;
  margin-top: 0.1rem;
}
.system-status__subsection-title {
  font-size: 0.96rem;
  font-weight: 820;
  letter-spacing: -0.015em;
}
.system-status__subsection-head,
.system-status__dialog-actions {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.65rem;
  min-width: 0;
}
.system-status__subsection-head > div {
  display: grid;
  gap: 0.12rem;
  min-width: 0;
}
.system-status__filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.18rem;
  min-height: 2.1rem;
  padding: 0.16rem;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--system-status-panel-soft), transparent 8%);
  white-space: nowrap;
}
.system-status__filter-label {
  padding: 0 0.34rem;
  color: var(--app-muted);
  font-size: 0.68rem;
  font-weight: 850;
  text-transform: uppercase;
}
.system-status__filter-option {
  min-height: 1.68rem;
  border: 0;
  border-radius: 6px;
  padding: 0 0.5rem;
  background: transparent;
  color: var(--app-muted);
  font-size: 0.74rem;
  font-weight: 850;
  cursor: pointer;
}
.system-status__filter-option--active {
  background: var(--system-status-brand-soft);
  color: var(--app-text);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--app-brand), transparent 45%);
}
.system-status__hardware-panel {
  display: grid;
  gap: 0.58rem;
  padding: 0.72rem;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--system-status-panel-soft);
}
.system-status__hardware-summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.42rem;
}
.system-status__hardware-dialog {
  position: fixed;
  top: calc(4.25rem + env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  width: min(calc(100vw - 1.5rem - env(safe-area-inset-left) - env(safe-area-inset-right)), 64rem);
  max-height: min(calc(100svh - 5.5rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)), 52rem);
  margin: 0;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--app-surface);
  box-shadow: 0 24px 80px color-mix(in srgb, var(--app-text), transparent 68%);
  padding: 0.85rem;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 0.7rem;
  min-height: 0;
}
.system-status__hardware-dialog-body {
  display: grid;
  gap: 0.56rem;
  min-height: 0;
  padding: 0.35rem;
  overflow: auto;
  overflow-anchor: none;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--app-surface-2), var(--app-text) 4%);
}
.system-status__hardware-tree {
  display: grid;
  gap: 0.1rem;
  min-height: 100%;
}
.system-status__hardware-tree-item {
  display: grid;
  gap: 0.16rem;
  min-width: 0;
}
.system-status__hardware-tree-row {
  width: 100%;
  display: grid;
  grid-template-columns: 1.05rem minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.38rem;
  min-height: 2.1rem;
  margin: 0;
  padding: 0.32rem 0.45rem 0.32rem calc(0.38rem + (var(--hardware-depth, 0) * 1.05rem));
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--app-text);
  text-align: left;
}
.system-status__hardware-tree-row--button {
  cursor: pointer;
}
.system-status__hardware-tree-row--button:hover,
.system-status__hardware-tree-row--button:focus-visible {
  background: var(--system-status-brand-soft);
  outline: none;
}
.system-status__hardware-tree-item--expanded > .system-status__hardware-tree-row {
  background: color-mix(in srgb, var(--system-status-brand-soft), var(--app-surface) 18%);
}
.system-status__hardware-tree-indicator {
  color: var(--app-muted);
  font: 0.74rem/1 ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  text-align: center;
}
.system-status__hardware-tree-label {
  min-width: 0;
  font-size: 0.82rem;
  font-weight: 780;
  line-height: 1.2;
  word-break: break-word;
}
.system-status__hardware-tree-meta {
  color: var(--app-muted);
  font-size: 0.72rem;
  line-height: 1.2;
  text-align: right;
  white-space: nowrap;
}
.system-status__hardware-tree-children {
  display: grid;
  gap: 0.08rem;
}
.system-status__hardware-node-details {
  display: grid;
  gap: 0.28rem;
  margin: 0.02rem 0 0.24rem calc(1.42rem + (var(--hardware-depth, 0) * 1.05rem));
  padding: 0.55rem;
  border: 1px solid color-mix(in srgb, var(--app-brand), var(--app-border) 60%);
  border-radius: 8px;
  background: var(--app-surface);
}
.system-status__hardware-detail-row {
  display: grid;
  grid-template-columns: minmax(8rem, 0.32fr) minmax(0, 1fr);
  gap: 0.55rem;
  align-items: start;
  min-width: 0;
}
.system-status__hardware-detail-row--multiline {
  grid-template-columns: 1fr;
}
.system-status__hardware-detail-key {
  color: var(--app-muted);
  font-size: 0.7rem;
  font-weight: 850;
  line-height: 1.35;
}
.system-status__hardware-detail-value,
.system-status__hardware-detail-pre {
  min-width: 0;
  color: var(--app-text);
  font-size: 0.76rem;
  line-height: 1.36;
  word-break: break-word;
}
.system-status__hardware-detail-pre {
  max-height: 18rem;
  margin: 0;
  padding: 0.55rem;
  overflow: auto;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--app-surface-2), var(--app-text) 4%);
  white-space: pre-wrap;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}
.system-status__services-list,
.system-status__ports-list,
.system-status__log-list,
.system-status__mount-inventory,
.system-status__storage-list,
.system-status__log-sources {
  display: grid;
  gap: 0.46rem;
  min-height: 0;
}
.system-status__service-item,
.system-status__port-row,
.system-status__log-entry,
.system-status__mount-row,
.system-status__storage-card,
.system-status__log-source {
  border: 1px solid var(--app-border);
  border-radius: 16px;
  background: var(--app-surface);
  padding: 0.68rem;
  display: grid;
  gap: 0.32rem;
}
.system-status__service-item--active {
  border-color: var(--app-brand-strong);
  background: var(--system-status-brand-soft);
}
.system-status__storage-card {
  gap: 0.48rem;
}
.system-status__mount-row {
  align-items: center;
  grid-template-columns: minmax(0, 1fr) auto;
}
.system-status__mount-row > div {
  display: grid;
  gap: 0.12rem;
  min-width: 0;
}
.system-status__mount-row strong {
  line-height: 1.15;
  word-break: break-word;
}
.system-status__storage-card--success {
  border-color: color-mix(in srgb, var(--app-success), var(--app-border) 45%);
  --system-status-storage-meter: var(--system-status-success-meter);
}
.system-status__storage-card--warning {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 35%);
  --system-status-storage-meter: var(--system-status-warning-meter);
}
.system-status__storage-card--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 30%);
  --system-status-storage-meter: var(--system-status-danger-meter);
}
.system-status__storage-top,
.system-status__log-source {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.65rem;
}
.system-status__storage-top > div,
.system-status__log-source > div {
  display: grid;
  gap: 0.12rem;
  min-width: 0;
}
.system-status__storage-top strong,
.system-status__log-source strong {
  line-height: 1.15;
  word-break: break-word;
}
.system-status__bar {
  height: 0.55rem;
  border-radius: 999px;
  background:
    linear-gradient(90deg, var(--system-status-storage-meter, var(--system-status-success-meter)) var(--system-status-meter, 0%), color-mix(in srgb, var(--app-border), transparent 35%) var(--system-status-meter, 0%));
  overflow: hidden;
}
.system-status__storage-facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.42rem;
}
.system-status__service-item-head,
.system-status__port-line,
.system-status__log-meta {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.55rem;
}
.system-status__service-name {
  margin: 0;
  line-height: 1.15;
  word-break: break-word;
}
.system-status__service-meta,
.system-status__port-process,
.system-status__port-description {
  margin: 0;
  color: var(--app-muted);
  font-size: 0.76rem;
  line-height: 1.32;
  word-break: break-word;
}
.system-status__service-button {
  justify-self: start;
  margin-top: 0.08rem;
}
.system-status__port-protocol {
  color: var(--app-muted);
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.system-status__port-endpoint,
.system-status__port-process {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}
.system-status__port-endpoint {
  font-size: 0.82rem;
  line-height: 1.2;
  word-break: break-all;
}
.system-status__log-list {
  max-height: 22rem;
  overflow-y: auto;
  padding-right: 0.1rem;
}
.system-status__log-list--dialog {
  max-height: min(64svh, 38rem);
}
.system-status__log-entry--info {
  border-left: 4px solid var(--app-brand);
}
.system-status__log-entry--warn {
  border-left: 4px solid var(--app-warning);
}
.system-status__log-entry--error {
  border-left: 4px solid var(--app-error);
}
.system-status__log-severity {
  margin: 0;
  color: var(--app-text);
  font-size: 0.66rem;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.system-status__log-message {
  margin: 0;
  color: var(--app-text);
  font-size: 0.82rem;
  line-height: 1.34;
  word-break: break-word;
}
.system-status__log-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  align-items: start;
  justify-items: center;
  background: rgb(2 6 23 / 0.62);
  backdrop-filter: blur(3px);
  padding: calc(4.25rem + env(safe-area-inset-top)) calc(0.75rem + env(safe-area-inset-right)) calc(0.75rem + env(safe-area-inset-bottom)) calc(0.75rem + env(safe-area-inset-left));
}
.system-status__log-dialog {
  position: fixed;
  top: calc(4.25rem + env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  width: min(calc(100vw - 1.5rem - env(safe-area-inset-left) - env(safe-area-inset-right)), 46rem);
  max-height: min(calc(100svh - 5.5rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)), 48rem);
  margin: 0;
  border: 1px solid var(--app-border);
  border-radius: 24px;
  background: var(--app-surface);
  box-shadow: 0 24px 80px color-mix(in srgb, var(--app-text), transparent 68%);
  padding: 0.85rem;
  display: grid;
  gap: 0.7rem;
}
.system-status__log-dialog-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.8rem;
}
.system-status__log-dialog-head h3 {
  margin: 0;
}
@media (max-width: 759px) {
  .system-status__log-dialog-backdrop {
    inset: 0 0 var(--app-touch-nav-height) 0;
    padding: 0;
    overflow: hidden;
  }
  .system-status__log-dialog,
  .system-status__hardware-dialog {
    top: calc(var(--app-mobile-top-chrome-clearance) + var(--app-mobile-dialog-margin));
    max-height: min(calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem), 48rem);
  }
  .system-status__hardware-dialog {
    max-height: min(calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem), 52rem);
  }
  .system-status__subsection-head,
  .system-status__log-dialog-head {
    flex-direction: column;
    align-items: stretch;
  }
  .system-status__dialog-actions {
    flex-wrap: wrap;
  }
  .system-status__hardware-action {
    width: 100%;
  }
  .system-status__hardware-action--mobile-hero {
    display: inline-flex;
    justify-content: center;
    width: auto;
  }
  .system-status__filter-toggle {
    flex-wrap: wrap;
    white-space: normal;
  }
  .system-status__hardware-summary {
    grid-template-columns: 1fr;
  }
  .system-status__hardware-tree-row {
    grid-template-columns: 1.05rem minmax(0, 1fr);
  }
  .system-status__hardware-tree-meta {
    grid-column: 2;
    text-align: left;
    white-space: normal;
  }
  .system-status__hardware-node-details {
    margin-left: calc(0.4rem + (var(--hardware-depth, 0) * 0.8rem));
  }
  .system-status__hardware-detail-row {
    grid-template-columns: 1fr;
    gap: 0.18rem;
  }
  .system-status-page--list .system-status__hero {
    align-items: flex-start;
  }
  .app-shell--touch .system-status-page--list .system-status__hero.mfe-top-right-safe-zone {
    display: grid;
    gap: 0.4rem 0.55rem;
    grid-template-columns: minmax(0, 1fr) var(--app-mobile-top-controls-width);
    grid-template-rows: minmax(var(--app-mobile-top-chrome-clearance), auto) auto;
    padding: 0.08rem 0.1rem 0.2rem;
  }
  .app-shell--touch .system-status-page--list .system-status__hero-copy {
    align-self: start;
    grid-column: 1;
    grid-row: 1;
  }
  .app-shell--touch .system-status-page--list .system-status__hero-status {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-self: start;
  }
  .system-status-page--list .system-status__system-card {
    grid-template-columns: 1fr;
  }
  .system-status-page--list .system-status__mini-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .system-status-page--list .system-status__system-foot {
    text-align: left;
  }
}
@media (min-width: 480px) {
  .system-status__summary-strip,
  .system-status__detail-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .system-status__mini-stats,
  .system-status__facts {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (min-width: 760px) {
  .system-status-page {
    padding: 1rem;
    gap: 0.95rem;
  }
  .system-status__hero {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    padding: 1.15rem;
  }
  .system-status__summary-strip,
  .system-status__detail-metrics {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
  .system-status__system-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .system-status-page--list .system-status__system-cards {
    grid-template-columns: 1fr;
  }
  .system-status__system-card {
    min-height: 9rem;
  }
  .system-status__services-list,
  .system-status__ports-list,
  .system-status__storage-list,
  .system-status__hardware-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .system-status__log-list {
    max-height: 26rem;
  }
}`,

  moduleManagement: `.module-management-grid {
  display: grid;
  gap: 0.55rem;
  align-items: start;
  grid-template-columns: 1fr;
}
.mfe-management-page {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.module-browser-toolbar {
  margin-bottom: 0.35rem;
}
.mfe-management-page .module-browser-list {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.module-browser-list__items {
  display: grid;
  gap: 0.6rem;
  overflow-y: auto;
  max-height: clamp(12rem, calc(100svh - 24.25rem), 52rem);
  min-height: 0;
  padding-right: 0.2rem;
  padding-bottom: 0.4rem;
  scroll-padding-bottom: 0.4rem;
}
.module-browser-list--details-open {
  max-height: 100%;
}
.module-browser-list--details-open .module-browser-list__items {
  max-height: min(68rem, calc(100svh - 16rem));
  min-height: 18rem;
}
.module-browser-list {
  min-height: 0;
  max-height: 100%;
  display: flex;
  flex-direction: column;
}
.pagination-bar {
  display: flex;
  gap: 0.45rem;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  min-width: 0;
  padding-top: 0.55rem;
}
.pagination-actions {
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
}
.pagination-size-label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  margin: 0;
  font-size: 0.78rem;
  color: var(--app-muted);
}
.pagination-size-label select {
  width: auto;
  min-width: 4.75rem;
}
.pagination-page-label {
  white-space: nowrap;
}
.module-detail-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147484000;
  display: grid;
  place-items: end center;
  background: rgb(15 23 42 / 0.5);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  padding: 0.45rem;
  padding-bottom: calc(0.45rem + env(safe-area-inset-bottom));
}
.module-detail-dialog {
  width: min(44rem, 100%);
  max-width: calc(100vw - 0.9rem);
  height: min(90svh, 52rem);
  max-height: min(90svh, 52rem);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 0;
  gap: 0.55rem;
  border: 1px solid var(--app-border);
  border-radius: 14px 14px 0 0;
  background: var(--app-surface);
  color: var(--app-text);
  padding: 0.75rem;
  box-shadow: var(--app-shadow);
  overflow: hidden;
}
.module-detail-dialog__header {
  display: flex;
  gap: 0.4rem;
  align-items: center;
  justify-content: space-between;
}
.module-detail-dialog__title {
  margin: 0;
}
.module-detail-dialog__close {
  min-width: 3.3rem;
}
.module-detail-dialog__body {
  display: grid;
  gap: 0.45rem;
  overflow: auto;
  min-height: 0;
  height: 100%;
  padding-bottom: 0.4rem;
  padding-right: 0.2rem;
}
.module-detail-dialog__versions {
  display: grid;
  gap: 0.5rem;
}
.version-actions {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
  justify-content: flex-start;
}
.loading-indicator {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--app-muted);
  font-size: 0.84rem;
  width: 100%;
  justify-content: center;
  text-align: center;
  min-height: 2.5rem;
}

.loading-indicator--centered {
  margin: 0 auto;
}
.loading-indicator__spinner {
  width: 0.95rem;
  height: 0.95rem;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--app-border), transparent 30%);
  border-top-color: var(--app-brand);
  animation: loading-indicator-spin 900ms linear infinite;
}
.loading-indicator__text {
  line-height: 1;
}

@keyframes loading-indicator-spin {
  to {
    transform: rotate(360deg);
  }
}`,

  organizationManagement: `.organization-management-page {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  min-height: 0;
  overflow-anchor: none;
}
.organization-status-strip {
  margin-top: 0.35rem;
}
.platform-notifications-page {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  min-height: 0;
  max-width: 100%;
}
.platform-notification-templates-page {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  min-height: 0;
  max-width: 100%;
}
.preferences-page {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  min-height: 0;
  max-width: 100%;
}
.preferences-summary {
  align-items: stretch;
}
.preferences-summary__card p {
  overflow-wrap: anywhere;
}
.preferences-form {
  display: grid;
  gap: 0.7rem;
  min-width: 0;
  max-width: 100%;
}
.preferences-form__section {
  padding-top: 0.35rem;
  border-top: 1px solid var(--app-border);
}
.preferences-page .grid-two,
.preferences-page label,
.preferences-page select,
.preferences-page input,
.preferences-page textarea,
.preferences-page .inline-actions {
  min-width: 0;
  max-width: 100%;
}
.preferences-page select {
  width: 100%;
}
.preferences-provider-list {
  display: grid;
  gap: 0.5rem;
  min-width: 0;
  max-width: 100%;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
}
.preferences-provider {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.55rem;
  background: var(--app-surface);
}
.preferences-provider strong,
.preferences-provider span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.preferences-provider span {
  color: var(--app-muted);
  font-size: 0.78rem;
  line-height: 1.35;
}
.platform-section-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  min-width: 0;
  max-width: 100%;
  overflow: visible;
  padding-bottom: 0.1rem;
}
.platform-section-tabs__tab {
  display: grid;
  flex: 1 1 8.5rem;
  gap: 0.1rem;
  min-height: 2.75rem;
  min-width: 0;
  max-width: 100%;
  border-color: var(--app-border);
  background: var(--app-surface-2);
  color: var(--app-text);
  text-align: left;
  overflow: hidden;
}
.platform-section-tabs__tab span,
.platform-section-tabs__tab small {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.platform-section-tabs__tab small {
  color: var(--app-muted);
  font-size: 0.72rem;
  font-weight: 600;
}
.platform-section-tabs__tab--active {
  border-color: var(--app-brand-strong);
  background: color-mix(in srgb, var(--app-brand), var(--app-surface) 88%);
}
.notification-status-strip {
  margin-top: 0.35rem;
}
.platform-notifications-target {
  display: grid;
  gap: 0.6rem;
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-target__controls {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  max-width: 100%;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
}
.platform-notifications-page .form-card,
.platform-notifications-page .section-title-wrap,
.platform-notifications-page .section-title-wrap > *,
.platform-notifications-page .inline-actions,
.platform-notifications-page .chip,
.platform-notifications-page form,
.platform-notifications-page label,
.platform-notifications-page input,
.platform-notifications-page textarea,
.platform-notifications-page select,
.platform-notification-templates-page .form-card,
.platform-notification-templates-page .section-title-wrap,
.platform-notification-templates-page .section-title-wrap > *,
.platform-notification-templates-page .inline-actions,
.platform-notification-templates-page .chip,
.platform-notification-templates-page form,
.platform-notification-templates-page label,
.platform-notification-templates-page input,
.platform-notification-templates-page textarea,
.platform-notification-templates-page select {
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-page .chip,
.platform-notification-templates-page .chip {
  white-space: normal;
  overflow-wrap: anywhere;
}
.platform-notifications-page input,
.platform-notifications-page textarea,
.platform-notifications-page select,
.platform-notification-templates-page input,
.platform-notification-templates-page textarea,
.platform-notification-templates-page select {
  width: 100%;
}
.platform-notifications-target__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  color: var(--app-muted);
  font-size: 0.76rem;
  overflow-wrap: anywhere;
}
.platform-notifications-subscriptions {
  display: grid;
  gap: 0.7rem;
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-subscriptions__form {
  display: grid;
  gap: 0.6rem;
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-subscriptions__filters {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: 1fr;
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-subscriptions__filters input:disabled,
.platform-notifications-subscriptions__filters select:disabled {
  opacity: 0.55;
}
.platform-notifications-subscriptions__filter-group {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  margin: 0;
  padding: 0.7rem 0 0;
  border: 0;
  border-top: 1px solid var(--app-border);
}
.platform-notifications-subscriptions__filter-group:first-child {
  padding-top: 0;
  border-top: 0;
}
.platform-notifications-subscriptions__filter-group--primary {
  padding: 0;
  border: 0;
}
.platform-notifications-subscriptions__filter-group legend {
  padding: 0 0.45rem 0 0;
  color: var(--app-muted);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.platform-notifications-subscriptions__filter-grid {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  max-width: 100%;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12.5rem), 1fr));
}
.platform-notifications-subscriptions__filter-grid--compact {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 12rem));
}
.platform-notifications-subscriptions__filters [hidden] {
  display: none;
}
.platform-notifications-subscriptions__advanced {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface-2);
  padding: 0.55rem 0.65rem;
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-subscriptions__advanced summary {
  cursor: pointer;
  font-weight: 750;
}
.platform-notifications-subscriptions__advanced-body {
  display: grid;
  gap: 0.65rem;
  padding-top: 0.6rem;
}
.platform-notifications-subscriptions__actions {
  align-items: center;
}
.platform-notifications-subscriptions__message,
.platform-notifications-subscriptions__empty {
  margin: 0;
}
.platform-notifications-subscriptions__stats {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  max-width: 100%;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
}
.platform-notifications-subscriptions__metric {
  border-radius: 8px;
  overflow: hidden;
}
.platform-notifications-subscriptions__metric--success {
  border-color: color-mix(in srgb, var(--app-success), var(--app-border) 42%);
}
.platform-notifications-subscriptions__metric--warning {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 35%);
}
.platform-notifications-subscriptions__metric--error {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 30%);
}
.platform-notifications-subscriptions__table-wrap {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.platform-notifications-subscriptions__table {
  width: 100%;
  min-width: 980px;
  border-collapse: collapse;
  font-size: 0.8rem;
}
.platform-notifications-subscriptions__table th,
.platform-notifications-subscriptions__table td {
  border-bottom: 1px solid var(--app-border);
  padding: 0.55rem 0.6rem;
  text-align: left;
  vertical-align: top;
}
.platform-notifications-subscriptions__table th {
  color: var(--app-muted);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}
.platform-notifications-subscriptions__table tr:last-child td {
  border-bottom: 0;
}
.platform-notifications-subscriptions__row--selected {
  background: color-mix(in srgb, var(--app-brand), transparent 92%);
}
.platform-notifications-subscriptions__results {
  display: grid;
  gap: 0.6rem;
  min-width: 0;
  max-width: 100%;
}
.platform-notifications-subscriptions__result-card {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface);
  padding: 0.7rem;
}
.platform-notifications-subscriptions__result-card--selected {
  border-color: var(--app-brand-strong);
  background: color-mix(in srgb, var(--app-brand), transparent 94%);
}
.platform-notifications-subscriptions__result-header {
  display: grid;
  gap: 0.45rem;
}
.platform-notifications-subscriptions__result-grid,
.platform-notifications-subscriptions__record-details-body {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: 1fr;
}
.platform-notifications-subscriptions__record-details {
  border-top: 1px solid var(--app-border);
  padding-top: 0.5rem;
}
.platform-notifications-subscriptions__record-details summary {
  cursor: pointer;
  color: var(--app-muted);
  font-size: 0.78rem;
  font-weight: 750;
}
.platform-notifications-subscriptions__record-details-body {
  padding-top: 0.5rem;
}
.platform-notifications-subscriptions__result-actions {
  justify-content: flex-start;
}
.platform-notifications-subscriptions__text-block {
  display: grid;
  gap: 0.16rem;
  min-width: 0;
  overflow-wrap: anywhere;
}
.platform-notifications-subscriptions__mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.72rem;
}
.platform-notifications-subscriptions__flags,
.platform-notifications-subscriptions__status-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}
.platform-notifications-subscriptions__select {
  white-space: nowrap;
  width: auto;
}
.platform-notification-templates {
  display: grid;
  gap: 0.7rem;
  min-width: 0;
  max-width: 100%;
}
.platform-notification-templates__message,
.platform-notification-templates__empty {
  margin: 0;
}
.platform-notification-templates__layout {
  display: grid;
  gap: 0.75rem;
  align-items: start;
  grid-template-columns: 1fr;
}
.platform-notification-templates__list {
  display: grid;
  gap: 0.45rem;
  max-height: 38rem;
  overflow: auto;
  padding-right: 0.15rem;
}
.platform-notification-templates__item {
  display: grid;
  gap: 0.25rem;
  width: 100%;
  padding: 0.6rem;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  background: var(--app-surface);
  color: inherit;
  text-align: left;
}
.platform-notification-templates__item:hover,
.platform-notification-templates__item--selected {
  border-color: color-mix(in srgb, var(--app-brand), var(--app-border) 45%);
  background: color-mix(in srgb, var(--app-brand), transparent 94%);
}
.platform-notification-templates__item-name {
  font-weight: 800;
  overflow-wrap: anywhere;
}
.platform-notification-templates__mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.72rem;
  overflow-wrap: anywhere;
}
.platform-notification-templates__form {
  display: grid;
  gap: 0.65rem;
  min-width: 0;
}
.platform-notification-templates__form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  min-height: 1.5rem;
  overflow-wrap: anywhere;
}
.platform-notification-templates__form textarea {
  min-height: 5rem;
  font-family: inherit;
  resize: vertical;
}
.platform-notification-templates__form textarea[name$="_json"],
.platform-notification-templates__form textarea[name="html_template"] {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.78rem;
  line-height: 1.45;
}
.communication-studio {
  display: grid;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: color-mix(in srgb, var(--app-panel), var(--app-surface) 46%);
}
.communication-studio__toolbar,
.communication-studio__add,
.communication-studio__theme-row,
.communication-studio__preview-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.45rem;
}
.communication-studio__toolbar {
  justify-content: space-between;
}
.communication-studio__workspace {
  display: grid;
  grid-template-columns: minmax(19rem, 0.9fr) minmax(22rem, 1.1fr);
  gap: 0.8rem;
  align-items: start;
}
.communication-studio__editor,
.communication-studio__preview {
  display: grid;
  gap: 0.65rem;
  min-width: 0;
}
.communication-studio__theme {
  padding: 0.6rem;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface);
}
.communication-studio__theme-row label {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.78rem;
}
.communication-studio__theme-row input[type="color"] {
  width: 2.5rem;
  min-width: 2.5rem;
  height: 2rem;
  padding: 0.1rem;
}
.communication-studio__canvas {
  display: grid;
  gap: 0.55rem;
  min-height: 12rem;
}
.communication-block {
  display: grid;
  gap: 0.5rem;
  padding: 0.65rem;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--app-text), transparent 92%);
}
.communication-block--dragging {
  opacity: 0.5;
}
.communication-block__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.45rem;
}
.communication-block__header > strong {
  text-transform: capitalize;
}
.communication-block__action {
  padding: 0.35rem 0.5rem;
  min-height: 2rem;
  font-size: 0.72rem;
}
.communication-block__content {
  min-height: 2.5rem;
  padding: 0.55rem;
  border: 1px dashed var(--app-border);
  border-radius: 8px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.communication-block__content:focus {
  outline: 2px solid color-mix(in srgb, var(--app-brand), transparent 55%);
  border-color: var(--app-brand);
}
.communication-block__content--heading {
  font-size: 1.25rem;
  font-weight: 800;
}
.communication-block__content--button {
  width: fit-content;
  min-height: auto;
  color: white;
  background: var(--app-brand);
  border-style: solid;
  font-weight: 800;
}
.communication-block__content--callout {
  background: color-mix(in srgb, var(--app-brand), transparent 94%);
}
.communication-block__fields {
  margin-top: 0.1rem;
}
.communication-studio__preview {
  position: sticky;
  top: 0.5rem;
}
.communication-studio__preview-surface {
  display: grid;
  place-items: start center;
  min-height: 28rem;
  max-height: 52rem;
  padding: 0.75rem;
  overflow: auto;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: #e8edf4;
}
.communication-preview__email-frame {
  display: block;
  min-height: 44rem;
  max-width: 100%;
  border: 0;
  border-radius: 10px;
  background: white;
  box-shadow: 0 10px 30px rgba(23, 32, 51, 0.16);
}
.communication-preview {
  display: grid;
  gap: 0.35rem;
  width: min(100%, 24rem);
  padding: 0.9rem;
  color: #172033;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid #dce3ec;
  border-radius: 16px;
  box-shadow: 0 10px 28px rgba(23, 32, 51, 0.15);
}
.communication-preview--sms {
  align-self: end;
  margin-top: 4rem;
  border-radius: 18px 18px 4px 18px;
  background: #1769e0;
  color: white;
}
.communication-preview p,
.communication-preview strong,
.communication-preview small {
  margin: 0;
  white-space: pre-wrap;
}
.communication-preview__app {
  font-size: 0.72rem;
  opacity: 0.72;
}
.communication-studio__warnings {
  display: grid;
  gap: 0.25rem;
  font-size: 0.78rem;
  color: var(--app-muted);
}
.communication-studio__warnings p {
  margin: 0;
}
.communication-studio__valid {
  color: var(--app-success, #14804a);
}
.communication-studio__empty {
  padding: 2rem 1rem;
  text-align: center;
  border: 1px dashed var(--app-border);
  border-radius: 10px;
}
.communication-config-grid {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
}
.communication-config-grid__message {
  grid-column: 1 / -1;
  margin: 0;
}
.communication-config-card {
  min-width: 0;
}
.communication-advanced {
  padding: 0.7rem;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: color-mix(in srgb, var(--app-panel), var(--app-surface) 62%);
}
.communication-advanced > summary {
  cursor: pointer;
  font-weight: 800;
}
.communication-advanced[open] > summary {
  margin-bottom: 0.65rem;
}
.communication-advanced > .grid-two,
.communication-advanced > label {
  margin-top: 0.65rem;
}
.organization-management-grid {
  display: grid;
  gap: 0.75rem;
  align-items: start;
  grid-template-columns: 1fr;
}
.organization-app-list,
.organization-forms,
.organization-workspace-panel,
.organization-config-selector {
  min-width: 0;
  overflow-anchor: none;
}
.organization-app-list__items,
.organization-forms {
  display: grid;
  gap: 0.6rem;
}
.organization-app-list__items {
  max-height: min(58rem, calc(100svh - 16rem));
  overflow-anchor: none;
  overflow-y: auto;
  padding-right: 0.2rem;
  padding-bottom: 0.4rem;
  scroll-padding-bottom: 0.4rem;
}
.organization-app-card {
  cursor: pointer;
  transition: border-color 160ms ease, background 160ms ease;
}
.organization-app-card:hover,
.organization-app-card:focus-visible {
  border-color: color-mix(in srgb, var(--app-brand), var(--app-border) 40%);
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 28%);
  outline: none;
}
.organization-app-actions {
  margin-top: 0.55rem;
}
.organization-workspace-panel__toolbar {
  margin-bottom: 0.15rem;
}
.organization-app-form textarea,
.organization-config-form textarea {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.78rem;
}
.organization-app-form__readonly {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
  color: var(--app-text);
  font-size: 0.86rem;
}
.organization-app-form__readonly > strong {
  min-width: 0;
  padding: 0.45rem 0;
  font-size: 0.86rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.organization-app-form__readonly--full {
  margin-top: 0.7rem;
}
.organization-notification-test {
  display: grid;
  gap: 0.6rem;
}
.organization-notification-test__form {
  display: grid;
  gap: 0.55rem;
}
.organization-notification-test__target-grid label[hidden] {
  display: none;
}
.organization-notification-test [data-notification-basic-content][hidden] {
  display: none;
}
.organization-notification-test__template {
  display: grid;
  gap: 0.55rem;
  padding: 0.65rem;
  border: 1px solid var(--app-border);
  border-radius: 0.55rem;
  background: var(--app-surface-2);
}
.organization-notification-test__template[hidden] {
  display: none;
}
.organization-notification-test__template-grid {
  align-items: end;
}
.organization-notification-test__template-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  min-width: 0;
}
.organization-notification-test__template-actions .section-muted {
  overflow-wrap: anywhere;
}
.organization-notification-test__template textarea[name="parameters_json"] {
  min-height: 10rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.78rem;
  line-height: 1.45;
  resize: vertical;
}
.organization-notification-test__presentation {
  display: grid;
  gap: 0.65rem;
  min-width: 0;
  margin: 0;
  padding: 0.75rem;
  border: 1px solid var(--app-border);
  border-radius: 0.55rem;
  background: var(--app-surface-2);
}
.organization-notification-test__presentation[hidden] {
  display: none;
}
.organization-notification-test__presentation > legend {
  padding: 0 0.3rem;
  color: var(--app-text);
  font-weight: 700;
}
.organization-notification-test__presentation > .section-muted {
  margin: 0;
}
.organization-notification-test__presentation-presets {
  align-items: stretch;
}
.organization-notification-test__presentation-presets button {
  flex: 1 1 8rem;
}
.organization-notification-test__presentation-grid,
.organization-notification-test__presentation-action-grid {
  align-items: end;
}
.organization-notification-test__presentation-wide {
  grid-column: 1 / -1;
}
.organization-notification-test__presentation-actions {
  display: grid;
  gap: 0.5rem;
}
.organization-notification-test__presentation-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.3rem 0.8rem;
}
.organization-notification-test__presentation-action {
  display: grid;
  gap: 0.4rem;
  padding: 0.6rem;
  border: 1px solid var(--app-border);
  border-radius: 0.45rem;
  background: var(--app-surface);
}
.organization-notification-test__presentation-action > strong {
  font-size: 0.82rem;
}
.organization-notification-test__presentation-json {
  min-width: 0;
  padding: 0.6rem;
  border: 1px solid var(--app-border);
  border-radius: 0.45rem;
  background: var(--app-surface);
}
.organization-notification-test__presentation-json > summary {
  cursor: pointer;
  font-weight: 700;
}
.organization-notification-test__presentation-json[open] {
  display: grid;
  gap: 0.55rem;
}
.organization-notification-test__presentation-json textarea[name="presentation_json"] {
  min-height: 12rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 0.78rem;
  line-height: 1.45;
  resize: vertical;
}
.organization-notification-test__lookup {
  display: grid;
  gap: 0.55rem;
  padding: 0.65rem;
  border: 1px solid var(--app-border);
  border-radius: 0.55rem;
  background: var(--app-surface-2);
}
.organization-notification-test__lookup[hidden] {
  display: none;
}
.organization-notification-test__results {
  display: grid;
  gap: 0.4rem;
}
.organization-notification-test__lookup-message {
  margin: 0;
}
.organization-notification-test__result {
  display: grid;
  gap: 0.18rem;
  text-align: left;
  border: 1px solid var(--app-border);
  border-radius: 0.45rem;
  background: var(--app-surface);
  color: var(--app-text);
  padding: 0.5rem 0.6rem;
  font-size: 0.78rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.organization-notification-test__result-heading {
  font-size: 0.88rem;
  font-weight: 700;
}
.organization-notification-test__result-mono,
.organization-notification-test__result-agent {
  color: var(--app-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.7rem;
}
.organization-notification-test__result-agent {
  margin-top: 0.12rem;
}
.organization-notification-test__result--selected {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 1px var(--app-brand);
}
.organization-notification-test__message {
  margin: 0;
}
.organization-notification-test__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  color: var(--app-muted);
  font-size: 0.76rem;
  overflow-wrap: anywhere;
}
.organization-app-detail {
  display: grid;
  gap: 0.7rem;
}
.organization-app-detail__facts {
  display: grid;
  gap: 0.45rem;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
}
.organization-app-detail__fact {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.55rem;
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 42%);
}
.organization-app-detail__fact span {
  color: var(--app-muted);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0;
}
.organization-app-detail__fact strong {
  font-size: 0.82rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.store-releases {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
  padding: clamp(0.75rem, 2.5vw, 1rem);
  background: var(--app-surface-2);
}
.store-release-header,
.store-release-action,
.store-release-run {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}
.store-releases :is(h4, h5, p) {
  margin: 0;
}
.store-release-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: 0.5rem;
}
.store-release-action,
.store-release-run {
  align-content: start;
  border: 1px solid var(--app-border);
  border-radius: 9px;
  background: var(--app-surface);
  padding: 0.7rem;
}
.store-release-action {
  grid-template-rows: auto 1fr auto;
}
.store-release-action button {
  justify-self: start;
}
.store-release-history-header,
.store-release-run__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.65rem;
}
.store-release-history {
  display: grid;
  gap: 0.45rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.store-release-run .inline-actions {
  gap: 0.25rem 0.8rem;
}
.store-release-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--app-brand);
  text-underline-offset: 0.17em;
}
.store-release-link--download {
  font-weight: 700;
}
.store-release-shortcut,
.store-releases button,
.store-release-earlier summary {
  min-height: 44px;
}
.store-release-earlier summary {
  align-content: center;
  cursor: pointer;
}
.store-release-link:focus-visible,
.store-release-earlier summary:focus-visible,
.store-release-header h4:focus-visible {
  outline: 2px solid var(--app-brand-strong);
  outline-offset: 3px;
}
@media (max-width: 900px) {
  .organization-management-grid {
    grid-template-columns: 1fr;
  }
  .platform-notification-templates__list {
    max-height: 18rem;
  }
  .organization-app-list__items {
    max-height: none;
  }
  .communication-studio__workspace {
    grid-template-columns: 1fr;
  }
  .communication-studio__preview {
    position: static;
  }
}
@media (max-width: 760px) {
  input,
  select,
  textarea {
    font-size: 16px !important;
    line-height: 1.35;
  }
  .page-content,
  .page-content * {
    max-width: 100%;
  }
  .page-content * {
    min-width: 0;
  }
  .page-content table {
    width: 100%;
    min-width: 0 !important;
    table-layout: fixed;
  }
  .page-content th,
  .page-content td {
    white-space: normal !important;
    overflow-wrap: anywhere;
  }
  .page-content [class$="__table-wrap"] {
    overflow-x: hidden;
  }
  .platform-notifications-page,
  .platform-notification-templates-page,
  .preferences-page,
  .platform-notifications-page *,
  .platform-notification-templates-page *,
  .preferences-page * {
    max-width: 100%;
  }
  .platform-notifications-subscriptions__filter-grid,
  .platform-notifications-subscriptions__filter-grid--compact {
    grid-template-columns: 1fr;
  }
  .platform-notifications-subscriptions__actions,
  .organization-notification-test .form-actions,
  .organization-notification-test__template-actions {
    align-items: stretch;
  }
  .platform-notifications-subscriptions__actions button,
  .organization-notification-test .form-actions button,
  .organization-notification-test__template-actions button {
    width: 100%;
  }
  .platform-notifications-subscriptions__table-wrap {
    overflow-x: hidden;
  }
  .platform-notifications-subscriptions__table {
    min-width: 0;
  }
  .communication-studio {
    padding: 0.5rem;
  }
  .communication-studio__toolbar,
  .communication-studio__add,
  .communication-studio__preview-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
  .communication-studio__toolbar button,
  .communication-studio__add button,
  .communication-studio__preview-toolbar label,
  .communication-studio__preview-toolbar select {
    width: 100%;
  }
  .communication-block__header {
    align-items: stretch;
    flex-direction: column;
  }
  .communication-block__header .inline-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .communication-studio__preview-surface {
    min-height: 22rem;
    padding: 0.35rem;
  }
}
@media (min-width: 720px) {
  .platform-notifications-subscriptions__result-header {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  }
  .platform-notifications-subscriptions__result-grid,
  .platform-notifications-subscriptions__record-details-body {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (min-width: 980px) {
  .platform-section-tabs {
    flex-wrap: nowrap;
  }
  .platform-section-tabs__tab {
    flex: 0 1 13rem;
  }
}
.platform-operation-detail {
  display: grid;
  gap: 0.65rem;
  margin-top: 0.7rem;
  min-width: 0;
}
.organization-activity-panel {
  display: grid;
  gap: 0.7rem;
  margin-top: 0.8rem;
  border: 1px solid color-mix(in srgb, var(--app-warning), var(--app-border) 50%);
  border-radius: 8px;
  padding: 0.75rem;
  background: color-mix(in srgb, var(--app-warning), transparent 94%);
}
.organization-activity-panel__list {
  display: grid;
  gap: 0.65rem;
  min-width: 0;
}
.organization-activity-panel__entry {
  display: grid;
  gap: 0.55rem;
  min-width: 0;
}
.organization-activity-panel__summary {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 0;
}
.organization-activity-panel__summary strong {
  display: block;
  font-size: 0.9rem;
}
.organization-activity-panel__summary p {
  margin: 0.15rem 0 0;
  color: var(--app-muted);
  font-size: 0.82rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
@media (max-width: 720px) {
  .organization-activity-panel__summary {
    display: grid;
  }
}
.platform-operation-detail--compact {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.65rem;
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 48%);
}
.platform-operation-detail__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 0;
}
.platform-operation-detail__header p,
.platform-operation-detail__meta p {
  margin: 0.15rem 0 0;
  color: var(--app-muted);
  font-size: 0.82rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.platform-operation-detail__facts {
  display: grid;
  gap: 0.45rem;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  min-width: 0;
}
.platform-operation-detail__facts--step {
  margin-top: 0.5rem;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
}
.platform-operation-detail__fact {
  display: grid;
  gap: 0.18rem;
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.5rem;
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 36%);
}
.platform-operation-detail__fact span {
  color: var(--app-muted);
  font-size: 0.68rem;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0;
}
.platform-operation-detail__fact strong,
.platform-operation-detail__fact a {
  color: var(--app-text);
  font-size: 0.76rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.platform-operation-detail__fact a {
  color: var(--app-brand);
  text-decoration: none;
}
.platform-operation-detail__fact a:hover {
  text-decoration: underline;
}
.platform-operation-detail__meta {
  display: grid;
  gap: 0.25rem;
  border-top: 1px solid var(--app-border);
  padding-top: 0.55rem;
}
.platform-operation-detail__meta-grid,
.platform-operation-timeline__detail-grid {
  display: grid;
  gap: 0.35rem;
  grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
  min-width: 0;
  margin: 0;
}
.platform-operation-detail__meta-grid {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.55rem;
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 40%);
}
.platform-operation-detail__meta-grid--step {
  margin-top: 0.5rem;
}
.platform-operation-timeline__detail-grid {
  margin-top: 0.35rem;
  padding: 0.45rem;
  border-radius: 8px;
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 34%);
}
.platform-operation-detail__meta-grid div,
.platform-operation-timeline__detail-grid div {
  min-width: 0;
}
.platform-operation-detail__meta-grid dt,
.platform-operation-timeline__detail-grid dt {
  color: var(--app-muted);
  font-size: 0.68rem;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0;
}
.platform-operation-detail__meta-grid dd,
.platform-operation-timeline__detail-grid dd {
  margin: 0.1rem 0 0;
  color: var(--app-text);
  font-size: 0.76rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.platform-operation-detail__meta-grid a,
.platform-operation-timeline__detail-grid a {
  color: var(--app-brand);
  text-decoration: none;
}
.platform-operation-detail__meta-grid a:hover,
.platform-operation-timeline__detail-grid a:hover {
  text-decoration: underline;
}
.platform-operation-detail__json {
  border-top: 1px solid var(--app-border);
  padding-top: 0.45rem;
}
.platform-operation-detail__json summary {
  cursor: pointer;
  color: var(--app-muted);
  font-size: 0.82rem;
}
.platform-operation-detail__json pre {
  max-height: 18rem;
  overflow: auto;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.65rem;
  background: var(--app-bg);
  font-size: 0.74rem;
  line-height: 1.45;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.platform-operation-detail__json--step {
  margin-top: 0.35rem;
  padding-top: 0.35rem;
}
.platform-operation-detail__json--step pre {
  max-height: 14rem;
}
.platform-operation-step-details {
  display: grid;
  gap: 0.5rem;
  border-top: 1px solid var(--app-border);
  padding-top: 0.55rem;
}
.platform-operation-step-details h5 {
  margin: 0;
  font-size: 0.9rem;
}
.platform-operation-step-details__list {
  display: grid;
  gap: 0.45rem;
  min-width: 0;
}
.platform-operation-step-details__entry {
  border: 1px solid var(--app-border);
  border-radius: 8px;
  padding: 0.55rem;
  background: color-mix(in srgb, var(--app-surface), var(--app-panel) 30%);
}
.platform-operation-step-details__entry--running {
  border-color: color-mix(in srgb, var(--app-warning), var(--app-border) 45%);
}
.platform-operation-step-details__entry--failed {
  border-color: color-mix(in srgb, var(--app-error), var(--app-border) 45%);
}
.platform-operation-step-details__entry summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.84rem;
  min-width: 0;
}
.platform-operation-step-details__entry summary span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.platform-operation-step-details__summary-copy {
  display: grid;
  gap: 0.18rem;
}
.platform-operation-step-details__summary-label {
  color: var(--app-text);
  font-weight: 650;
}
.platform-operation-step-details__summary-time {
  color: var(--app-muted);
  font-size: 0.74rem;
  line-height: 1.25;
}
.platform-operation-step-details__message {
  margin: 0.55rem 0 0;
  color: var(--app-muted);
  font-size: 0.8rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.platform-operation-step-details__message--error {
  color: var(--app-error);
}
.platform-operation-timeline {
  display: grid;
  gap: 0.45rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.platform-operation-timeline__item {
  display: grid;
  grid-template-columns: 0.8rem minmax(0, 1fr);
  gap: 0.55rem;
  min-width: 0;
}
.platform-operation-timeline__marker {
  width: 0.62rem;
  height: 0.62rem;
  margin-top: 0.25rem;
  border: 2px solid var(--app-border);
  border-radius: 999px;
  background: var(--app-surface);
}
.platform-operation-timeline__item--running .platform-operation-timeline__marker {
  border-color: var(--app-warning);
  background: color-mix(in srgb, var(--app-warning), transparent 72%);
}
.platform-operation-timeline__item--succeeded .platform-operation-timeline__marker {
  border-color: var(--app-success);
  background: color-mix(in srgb, var(--app-success), transparent 72%);
}
.platform-operation-timeline__item--failed .platform-operation-timeline__marker {
  border-color: var(--app-error);
  background: color-mix(in srgb, var(--app-error), transparent 72%);
}
.platform-operation-timeline__copy {
  min-width: 0;
}
.platform-operation-timeline__copy strong {
  display: block;
  font-size: 0.84rem;
}
.platform-operation-timeline__copy p {
  margin: 0.1rem 0 0;
  color: var(--app-muted);
  font-size: 0.8rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.platform-operation-timeline__copy time {
  display: block;
  margin-top: 0.15rem;
  color: var(--app-muted);
  font-size: 0.72rem;
}
.platform-operation-timeline__copy .platform-operation-timeline__meta {
  margin-top: 0.12rem;
  font-size: 0.74rem;
}
.organization-error {
  border: 1px solid color-mix(in srgb, var(--app-error), var(--app-border) 55%);
  border-radius: 8px;
  color: var(--app-error);
  padding: 0.65rem;
  background: color-mix(in srgb, var(--app-error), transparent 92%);
}
.platform-secrets-modal {
  width: min(42rem, 96vw);
}
.platform-secrets-form {
  display: grid;
  gap: 0.75rem;
  margin-top: 0.85rem;
}
.platform-secrets-form .grid-two {
  gap: 0.65rem;
}
.platform-secrets-form input,
.platform-secrets-form select,
.platform-secrets-form textarea {
  width: 100%;
}
.platform-secrets-form textarea {
  min-height: 8rem;
  resize: vertical;
}
.platform-secrets-form__note {
  margin: -0.25rem 0 0;
}
.platform-secrets-form__status {
  min-height: 1.15rem;
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.35;
}
.platform-secrets-form__status--info {
  color: var(--app-muted);
}
.platform-secrets-form__status--error {
  color: var(--app-error);
}
.platform-secrets-form__status--success {
  color: var(--app-success);
}`,

  dialogs: `.publish-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147484200;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.45);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
}
.publish-modal {
  width: min(32rem, 95vw);
  border: 1px solid var(--app-border);
  border-radius: 14px;
  padding: 1rem;
  background: var(--app-surface);
  color: var(--app-text);
  box-shadow: var(--app-shadow);
}
.publish-modal__title {
  margin: 0 0 0.35rem;
}
.publish-modal__text {
  margin: 0;
  color: var(--app-muted);
  font-size: 0.91rem;
  line-height: 1.3;
}
.publish-modal__warning {
  margin: 0.45rem 0 0;
  color: var(--app-muted);
  font-size: 0.86rem;
}
.publish-modal__actions {
  margin-top: 1rem;
  display: flex;
  gap: 0.45rem;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.publish-modal__confirm {
  background: color-mix(in srgb, var(--app-brand), white 5%);
  color: #fff;
  border-color: var(--app-brand-strong);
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
}
.billing-editor .billing-editor-fields {
  display: grid;
  gap: .75rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.billing-editor .form-card {
  margin-top: .85rem;
}
.billing-editor output {
  overflow-wrap: anywhere;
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
    padding: 0.45rem;
    gap: 0.55rem;
    min-height: 100svh;
    min-height: 100dvh;
    max-height: 100svh;
    max-height: 100dvh;
    min-width: 100%;
    width: 100%;
    margin: 0;
  }

  .app-header,
  .section-card,
  .record-card,
  .metric-card,
  .activity-list,
  .form-card {
    border: 0;
    box-shadow: none;
  }

  .version-actions {
    flex-direction: column;
    align-items: stretch;
  }
  .version-actions .publish-button {
    width: 100%;
  }

  .publish-button {
    background: var(--app-surface);
    border-color: var(--app-border);
  }

  .module-browser-list--details-open .module-browser-list__items {
    max-height: calc(100svh - 12rem);
  }

  .mfe-management-page {
    min-height: 0;
    height: auto;
  }

  .mfe-management-page .module-browser-list {
    flex: 0 0 auto;
  }

  .mfe-management-page .module-browser-list__items {
    max-height: min(56svh, 30rem);
    min-height: 16rem;
    height: auto;
    flex: 0 1 auto;
    overflow-y: auto;
  }

  .module-detail-dialog {
    width: 100%;
    max-width: 100%;
    height: min(calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem), 60rem);
    max-height: min(calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem), 60rem);
  }

  .module-detail-backdrop {
    place-items: start center;
    align-items: start;
    top: 0;
    bottom: var(--app-touch-nav-height);
    padding-top: calc(var(--app-mobile-top-chrome-clearance) + var(--app-mobile-dialog-margin));
    padding-bottom: var(--app-mobile-dialog-margin);
  }

  .module-detail-dialog__body {
    max-height: 100%;
    height: 100%;
    padding-bottom: calc(0.35rem + env(safe-area-inset-bottom));
  }

  .app-shell--touch .module-detail-dialog__body {
    padding-bottom: calc(0.35rem + env(safe-area-inset-bottom));
  }

  .app-shell--touch .module-detail-dialog {
    height: min(calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem), 60rem);
    max-height: min(calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem), 60rem);
  }

  .function-nav .nav-button {
    border: 0 !important;
    box-shadow: none !important;
  }

  .module-browser-list button,
  .module-detail-dialog button {
    min-height: 2.7rem;
    font-size: 0.95rem;
    font-weight: 650;
    border-radius: 11px;
    background: var(--app-surface);
    color: var(--app-text);
    padding-inline: 0.8rem;
  }

  .version-actions .publish-button,
  .module-detail-dialog .publish-button {
    background: color-mix(in srgb, var(--app-brand-strong), white 12%);
    color: #fff;
    border-color: var(--app-brand-strong);
    min-height: 2.8rem;
    box-shadow: 0 2px 10px rgb(0 0 0 / 0.12);
  }

  .module-detail-dialog__close,
  .app-shell--touch .module-detail-dialog .secondary {
    background: var(--app-surface);
    color: var(--app-text);
    border-color: var(--app-border);
  }

  .publish-modal {
    width: min(32rem, 100%);
    max-width: min(100%, 35rem);
    max-height: calc(100svh - var(--app-mobile-top-chrome-clearance) - var(--app-touch-nav-clearance) - 1.5rem);
    overflow: auto;
    background: var(--app-surface);
    border-color: var(--app-border);
  }

  .publish-modal-backdrop {
    top: 0;
    bottom: var(--app-touch-nav-height);
    padding: calc(var(--app-mobile-top-chrome-clearance) + var(--app-mobile-dialog-margin)) calc(var(--app-mobile-dialog-margin) + env(safe-area-inset-right)) var(--app-mobile-dialog-margin) calc(var(--app-mobile-dialog-margin) + env(safe-area-inset-left));
  }

  .publish-modal__actions button {
    min-height: 2.8rem;
    font-weight: 650;
    border-radius: 11px;
    padding-inline: 0.85rem;
  }

  .publish-modal__confirm {
    background: color-mix(in srgb, var(--app-brand-strong), white 8%);
    border-color: color-mix(in srgb, var(--app-brand-strong), white 20%);
    box-shadow: 0 2px 12px rgb(31 93 231 / 0.3);
  }

  .mfe-management-page {
    gap: 0.25rem;
    min-height: 0;
    height: auto;
  }

  .mfe-management-page > .section-title-wrap {
    margin-bottom: 0.12rem;
  }

  .mfe-management-page .section-title-wrap {
    gap: 0.28rem;
  }

  .section-title-wrap h2,
  .section-title-wrap h3,
  .section-title-wrap h4 {
    font-size: 1rem;
    line-height: 1.2;
  }

  .section-title-wrap h1 {
    font-size: 1.08rem;
    line-height: 1.2;
  }

  .mfe-management-page .section-title-wrap .section-muted {
    font-size: 0.72rem;
    line-height: 1.15;
    margin-top: 0.1rem;
  }

  .mfe-management-page .module-browser-toolbar {
    padding: 0.55rem;
    margin-bottom: 0.22rem;
  }

  .mfe-management-page .module-browser-toolbar .grid-two {
    gap: 0.35rem;
  }

  .mfe-management-page .module-browser-toolbar .form-actions {
    margin-top: 0.25rem;
  }

  .mfe-management-page .module-browser-list {
    min-height: 0;
    padding: 0.45rem 0.55rem 0.5rem;
    margin: 0;
    flex: 0 0 auto;
  }

  .mfe-management-page .pagination-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .mfe-management-page .pagination-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: stretch;
    width: 100%;
  }

  .mfe-management-page .pagination-actions button,
  .mfe-management-page .pagination-actions select {
    width: 100%;
  }

  .mfe-management-page .pagination-size-label {
    align-items: stretch;
    flex-direction: column;
    width: 100%;
  }

  .mfe-management-page .pagination-page-label {
    text-align: center;
    white-space: normal;
  }

  .mfe-management-page .module-browser-list__items {
    min-height: 16rem;
    max-height: min(56svh, 30rem);
    height: auto;
    flex: 0 1 auto;
    overflow-y: auto;
    gap: 0.45rem;
  }

  #app,
  html,
  body {
    margin: 0 !important;
    padding: 0 !important;
  }

  .app-shell {
    margin: 0 !important;
  }

  .app-shell,
  #app,
  html,
  body {
    width: 100% !important;
    min-width: 100% !important;
    min-height: 100svh !important;
    min-height: 100dvh !important;
    max-height: 100svh !important;
    max-height: 100dvh !important;
  }
}

@media (hover: none), (pointer: coarse) {
  .function-nav--touch {
    display: flex;
  }
  .app-shell.app-shell--touch {
    padding-bottom: var(--app-page-bottom-clearance);
  }
  .app-shell--touch .page-content {
    padding-bottom: var(--app-page-bottom-clearance);
    scroll-padding-bottom: var(--app-page-bottom-clearance);
  }
}
@media (hover: hover) and (pointer: fine) {
  .function-nav--desktop {
    display: flex;
    margin-bottom: 0;
  }
}
@media (min-width: 760px) {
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
  "navigation",
  "layout",
  "cards",
  "controls",
  "dataDisplay",
  "activity",
  "records",
  "chips",
  "runtimeStatus",
  "cloudBilling",
  "systemStatus",
  "moduleManagement",
  "organizationManagement",
  "dialogs",
  "forms",
  "links",
  "responsive",
];

export const INTERNAL_OPERATIONS_UI_STYLES = INTERNAL_OPERATIONS_UI_STYLE_ORDER.map((block) => INTERNAL_OPERATIONS_UI_STYLE_BLOCKS[block]).join("\n\n");

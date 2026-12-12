export type BillingChannel = "preview" | "prod";

export function billingChannel(releaseChannel: "development" | "preview" | "production"): BillingChannel {
  return releaseChannel === "production" ? "prod" : "preview";
}

type Status = "draft" | "published" | "archived";
type Interval = "month" | "year";
type FulfillmentEvent = "access_started" | "subscription_canceled";
type FulfillmentAction = "grant_plan_groups" | "queue_notification" | "run_app_handler";

interface FulfillmentRule {
  event: FulfillmentEvent;
  action: FulfillmentAction;
  target?: string;
  inputs?: Record<string, unknown>;
}

const fulfillmentEvents: Array<[FulfillmentEvent, string]> = [
  ["access_started", "Access starts"],
  ["subscription_canceled", "Cancellation takes effect"],
];
const fulfillmentActions: Array<[FulfillmentAction, string]> = [
  ["grant_plan_groups", "Grant configured Google groups"],
  ["queue_notification", "Queue a notification"],
  ["run_app_handler", "Queue an application handler"],
];
const fulfillmentKeyPattern = /^[a-z][a-z0-9._-]{0,127}$/;

interface Plan {
  key: string;
  name: string;
  description: string;
  storage: string;
  minorAmount: number;
  currency: "usd";
  interval: Interval;
  trialDays?: number;
  stripePrice: string;
  providerOffers?: Record<string, string>;
  groups: string[];
  fulfillmentRules?: FulfillmentRule[];
}

export interface BillingPage {
  id: string;
  slug: string;
  name: string;
  status: Status;
  release_channel: BillingChannel;
  description: string;
  image_id: string | null;
  image_alt: string;
  app_url: string;
  required_groups: string[];
  plans: Plan[];
}

export interface BillingSettings {
  id: BillingChannel;
  billing_origin: string;
  stripe_portal_configuration_id: string;
}

interface BillingEditorApi {
  channel: BillingChannel;
  readPages(): Promise<BillingPage[]>;
  savePage(page: BillingPage, existing: boolean): Promise<void>;
  readSettings(): Promise<BillingSettings | undefined>;
  saveSettings(settings: BillingSettings, existing: boolean): Promise<void>;
  formatError(error: unknown): string;
}

const webhookEvents = [
  "checkout.session.completed", "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed", "checkout.session.expired",
  "customer.subscription.updated", "customer.subscription.deleted", "customer.subscription.paused",
];
const keyPattern = /^[a-z][a-z0-9-]{0,62}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pricePattern = /^price_[A-Za-z0-9]+$/;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function button(text: string, action: () => void): HTMLButtonElement {
  const node = element("button", text);
  node.type = "button";
  node.className = "secondary";
  node.addEventListener("click", action);
  return node;
}

function field(parent: HTMLElement, label: string, value = "", type = "text", required = false): HTMLInputElement {
  const wrapper = element("label", label);
  const input = element("input");
  input.type = type;
  input.value = value;
  input.required = required;
  input.autocomplete = "off";
  wrapper.append(input);
  parent.append(wrapper);
  return input;
}

function choice<T extends string>(parent: HTMLElement, label: string, choices: Array<[T, string]>, value: T) {
  const wrapper = element("label", label);
  const select = element("select");
  for (const [key, title] of choices) select.append(new Option(title, key));
  select.value = value;
  wrapper.append(select);
  parent.append(wrapper);
  return select;
}

function textArea(parent: HTMLElement, label: string, value: string): HTMLTextAreaElement {
  const wrapper = element("label", label);
  const input = element("textarea");
  input.rows = 3;
  input.value = value;
  wrapper.append(input);
  parent.append(wrapper);
  return input;
}

function groupKeys(text: string): string[] {
  const groups = [...new Set(text.split(/[\s,]+/).filter(Boolean))];
  if (groups.some(group => !/^[a-z0-9][a-z0-9_.@-]{0,253}$/i.test(group))) {
    throw new Error("Enter valid group keys separated by spaces or commas.");
  }
  return groups;
}

export function normalizeBillingOrigin(raw: string): string {
  try {
    const url = new URL(raw.trim());
    if (url.protocol === "https:" && url.hostname.endsWith(".suncoast.systems") &&
        url.href === url.origin + "/" && !url.username && !url.password && !url.port) return url.origin;
  } catch { /* show the field error below */ }
  throw new Error("Enter the HTTPS billing origin on a Suncoast Systems subdomain.");
}

export function parseUsdCents(raw: string): number {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!match) throw new Error("Enter the USD price with up to two decimal places.");
  const amount = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (amount < 50 || amount > 99999999) throw new Error("Use a price between $0.50 and $999,999.99.");
  return amount;
}

function submit(form: HTMLFormElement, text: string, api: BillingEditorApi, run: () => Promise<void>) {
  const controls = element("fieldset");
  controls.className = "billing-editor-fields";
  while (form.firstChild) controls.append(form.firstChild);
  const save = element("button", text);
  save.type = "submit";
  controls.append(save);
  const status = element("p");
  status.setAttribute("role", "status");
  form.append(controls, status);
  form.addEventListener("submit", event => {
    event.preventDefault();
    controls.disabled = true;
    status.textContent = "Saving…";
    void Promise.resolve().then(run).then(() => {
      status.textContent = "Saved.";
    }).catch(error => {
      status.textContent = api.formatError(error);
    }).finally(() => {
      controls.disabled = false;
    });
  });
}

function fulfillmentFields(parent: HTMLElement, bindingText: () => string[], current?: FulfillmentRule[]) {
  const panel = element("details");
  panel.className = "form-card";
  panel.append(element("summary", "Fulfillment rules"));

  const mode = choice(panel, "Fulfillment", [
    ["default", "Default group access"],
    ["configured", "Use configured rules"],
  ], current ? "configured" : "default");
  const editor = element("div");
  const rows = element("div");
  const preview = element("div");
  preview.setAttribute("aria-live", "polite");

  const ruleValues = new Map<HTMLFieldSetElement, () => FulfillmentRule>();

  function readRules(groups: string[]): FulfillmentRule[] | undefined {
    if (mode.value === "default") return undefined;
    const rules = [...ruleValues.values()].map(value => value());
    if (!rules.length || rules.length > 24) throw new Error("Configure between 1 and 24 fulfillment rules.");
    const keys = new Set<string>();
    for (const rule of rules) {
      if (rule.action === "grant_plan_groups") {
        if (rule.event !== "access_started" || !groups.length) {
          throw new Error("Group grants require configured Google groups and the Access starts event.");
        }
      } else if (!fulfillmentKeyPattern.test(rule.target ?? "")) {
        throw new Error("Enter a notification template or application handler key using lowercase letters, numbers, dots, dashes, or underscores.");
      }
      const key = JSON.stringify([rule.event, rule.action, rule.target]);
      if (keys.has(key)) throw new Error("Remove the duplicate fulfillment rule.");
      keys.add(key);
    }
    return rules;
  }

  function renderPreview() {
    try {
      const groups = bindingText();
      const rules = readRules(groups);
      const previewGroups = groups.length > 0 && (!rules || rules.some(rule => rule.action === "grant_plan_groups"));
      const sections = fulfillmentEvents.map(([event, label]) => {
        const list = element("ul");
        if (previewGroups && event === "subscription_canceled") {
          list.append(element("li", "Release group grants from this subscription"));
        }
        if (!rules && event === "access_started") {
          list.append(element("li", groups.length ? `Grant ${groups.join(", ")}` : "No Google groups configured"));
          list.append(element("li", "Record the default onboarding preview"));
          list.append(element("li", "Record the default payment receipt preview when payment is confirmed"));
        }
        for (const rule of rules ?? []) {
          if (rule.event !== event) continue;
          if (rule.action === "grant_plan_groups") list.append(element("li", `Grant ${groups.join(", ")}`));
          if (rule.action !== "grant_plan_groups") {
            const label = rule.action === "queue_notification" ? "Queue notification" : "Queue application handler";
            const result = element("li", `${label} ${rule.target}`);
            if (rule.inputs) result.append(element("pre", JSON.stringify(rule.inputs, null, 2)));
            list.append(result);
          }
        }
        if (!list.childNodes.length) list.append(element("li", "No actions"));
        const block = element("div");
        block.append(element("h4", label), list);
        return block;
      });
      preview.replaceChildren(...sections);
    } catch (error) {
      preview.replaceChildren(element("p", error instanceof Error ? error.message : "Unable to preview the rules."));
    }
  }

  function addRule(rule?: FulfillmentRule) {
    if (rows.childElementCount >= 24) {
      preview.replaceChildren(element("p", "A plan can have up to 24 fulfillment rules."));
      return;
    }
    const row = element("fieldset");
    row.className = "form-card";
    row.append(element("legend", "Fulfillment rule"));
    const event = choice(row, "When", fulfillmentEvents, rule?.event ?? "access_started");
    const action = choice(row, "Result", fulfillmentActions, rule?.action ?? "grant_plan_groups");
    const target = field(row, "Template or handler key", rule?.target);
    target.maxLength = 128;
    const inputs = textArea(row, "Inputs (optional JSON object)",
      rule?.inputs ? JSON.stringify(rule.inputs, null, 2) : "");
    inputs.placeholder = '{"retentionDays": 30}';
    const syncTarget = () => {
      const hasTarget = action.value !== "grant_plan_groups";
      target.disabled = !hasTarget;
      inputs.disabled = !hasTarget;
      if (target.parentElement) target.parentElement.hidden = !hasTarget;
      if (inputs.parentElement) inputs.parentElement.hidden = !hasTarget;
      target.placeholder = action.value === "queue_notification" ? "Template key" : "Handler key";
    };
    action.addEventListener("change", syncTarget);
    row.append(button("Remove rule", () => {
      ruleValues.delete(row);
      row.remove();
      preview.replaceChildren();
    }));
    syncTarget();
    ruleValues.set(row, () => {
      const selectedEvent = event.value as FulfillmentEvent;
      const selectedAction = action.value as FulfillmentAction;
      if (selectedAction === "grant_plan_groups") return { event: selectedEvent, action: selectedAction };
      const rawInputs = inputs.value.trim();
      if (!rawInputs) return { event: selectedEvent, action: selectedAction, target: target.value.trim() };
      let configuredInputs: unknown;
      try { configuredInputs = JSON.parse(rawInputs); } catch { throw new Error("Enter valid JSON for the action inputs."); }
      if (!configuredInputs || typeof configuredInputs !== "object" || Array.isArray(configuredInputs) ||
          new TextEncoder().encode(JSON.stringify(configuredInputs)).byteLength > 4096) {
        throw new Error("Fulfillment inputs must be a JSON object of at most 4 KB.");
      }
      return { event: selectedEvent, action: selectedAction, target: target.value.trim(),
        inputs: configuredInputs as Record<string, unknown> };
    });
    rows.append(row);
    preview.replaceChildren();
  }

  const useConfigured = () => {
    editor.hidden = mode.value !== "configured";
    preview.replaceChildren();
  };
  editor.append(rows, button("Add rule", () => addRule()));
  for (const rule of current ?? []) addRule(rule);
  mode.addEventListener("change", useConfigured);
  panel.addEventListener("input", () => preview.replaceChildren());
  useConfigured();
  panel.append(editor, element("p", "Preview resolves your unsaved configuration without sending notifications or running handlers."),
    button("Preview fulfillment", renderPreview), preview);
  parent.append(panel);
  return readRules;
}

function planFields(container: HTMLElement, getAppGroups: () => string[], channel: BillingChannel, plan?: Plan) {
  const section = element("fieldset");
  section.className = "form-card";
  section.append(element("legend", "Subscription plan"));
  const key = field(section, "Plan key", plan?.key, "text", true);
  const name = field(section, "Plan name", plan?.name, "text", true);
  const description = textArea(section, "Plan description", plan?.description ?? "");
  const storage = field(section, "Plan allowance", plan?.storage);
  const amount = field(section, "Price (USD)", plan ? (plan.minorAmount / 100).toFixed(2) : "", "text", true);
  amount.inputMode = "decimal";
  const interval = choice<Interval>(section, "Billing interval", [["month", "Monthly"], ["year", "Yearly"]], plan?.interval ?? "month");
  const trial = field(section, "Free trial (days)", plan?.trialDays?.toString(), "number");
  trial.min = "1";
  trial.step = "1";
  trial.placeholder = "No free trial";
  section.append(element("p", "Stripe collects a card when the customer starts a free trial."));
  const stripePrice = field(section, channel === "preview" ? "Stripe sandbox Price ID" : "Stripe live Price ID",
    plan?.providerOffers?.stripe ?? plan?.stripePrice);
  const providerOffers = Object.fromEntries(Object.entries(plan?.providerOffers ?? {}).filter(([key]) => key !== "stripe"));
  const groups = field(section, "Plan Google Group keys", plan?.groups?.join(", "));
  const readRules = fulfillmentFields(section, () => [...new Set([...getAppGroups(), ...groupKeys(groups.value)])], plan?.fulfillmentRules);
  section.append(button("Remove plan", () => section.remove()));
  container.append(section);

  return {
    section,
    value(publishing: boolean, appGroups: string[]): Plan {
      const planKey = key.value.trim();
      const planName = name.value.trim();
      const planCopy = description.value.trim();
      const allowance = storage.value.trim();
      const stripeId = stripePrice.value.trim();
      const trialDays = trial.value ? Number(trial.value) : undefined;
      if (trialDays !== undefined && (!Number.isSafeInteger(trialDays) || trialDays < 1)) {
        throw new Error("Enter the free trial length in whole days.");
      }
      if (!keyPattern.test(planKey) || !planName) throw new Error("Each plan needs a valid key and a name.");
      if ((publishing && !pricePattern.test(stripeId)) || (stripeId && !pricePattern.test(stripeId))) {
        throw new Error("Enter a valid Stripe Price ID beginning with price_.");
      }
      if (publishing && (!planCopy || !allowance)) throw new Error("Add a description and allowance to each plan before publishing.");
      const planGroups = groupKeys(groups.value);
      const fulfillmentRules = readRules([...new Set([...appGroups, ...planGroups])]);
      return {
        key: planKey, name: planName, description: planCopy, storage: allowance,
        minorAmount: parseUsdCents(amount.value), currency: "usd", interval: interval.value as Interval,
        ...(trialDays === undefined ? {} : { trialDays }),
        stripePrice: stripeId, groups: planGroups,
        ...(Object.keys(providerOffers).length ? { providerOffers } : {}),
        ...(fulfillmentRules ? { fulfillmentRules } : {}),
      };
    },
  };
}

export function createBillingPagesEditor(api: BillingEditorApi): HTMLElement {
  const section = element("section");
  section.className = "section-card billing-editor";
  const channelLabel = api.channel === "preview" ? "preview" : "production";
  const stripeMode = api.channel === "preview" ? "sandbox" : "live mode";
  section.append(element("h2", "Billing pages"), element("p", `Manage ${channelLabel} signup offers and settings.`));
  const settingsPanel = element("details");
  settingsPanel.className = "form-card";
  settingsPanel.append(element("summary", `Stripe ${stripeMode} setup`));
  const settingsEditor = element("div");
  settingsPanel.append(settingsEditor);
  const pagesPanel = element("div");
  pagesPanel.className = "form-card";
  const selection = element("select");
  const selectionLabel = element("label", "Billing page");
  selectionLabel.append(selection);
  const pageEditor = element("div");
  const listStatus = element("p");
  listStatus.setAttribute("role", "status");
  pagesPanel.append(selectionLabel, pageEditor, listStatus);
  section.append(pagesPanel, settingsPanel);

  let pages: BillingPage[] = [];
  let settings: BillingSettings | undefined;
  const updateSelection = (selected: string) => {
    selection.replaceChildren(new Option("New billing page", ""), ...pages.map(page =>
      new Option(`${page.name} · ${page.status}`, page.id)));
    selection.value = selected;
  };

  function openPage(page?: BillingPage) {
    const form = element("form");
    const slug = field(form, "Signup slug", page?.slug, "text", true);
    slug.readOnly = Boolean(page);
    slug.pattern = "[a-z][a-z0-9\\-]{0,62}";
    const url = element("output");
    const syncSignupUrl = () => {
      url.textContent = keyPattern.test(slug.value) ? `${settings?.billing_origin ?? ""}/signup/${slug.value}` : "";
    };
    slug.addEventListener("input", syncSignupUrl);
    section.addEventListener("billing-settings-saved", syncSignupUrl, { signal: formScope.signal });
    syncSignupUrl();
    const link = element("p", "Product button destination ");
    link.append(url);
    form.append(link);
    const name = field(form, "Application name", page?.name, "text", true);
    const status = choice<Status>(form, "Page status", [["draft", "Draft"], ["published", `Published to ${channelLabel}`], ["archived", "Archived"]], page?.status ?? "draft");
    const description = textArea(form, "Signup page description", page?.description ?? "");
    const image = field(form, "Directus image file ID", page?.image_id ?? "");
    const alt = field(form, "Image alternative text", page?.image_alt);
    const appUrl = field(form, "Application URL", page?.app_url, "url");
    const groups = field(form, "Google Group keys for all plans", page?.required_groups?.join(", "));
    const planContainer = element("div");
    const getAppGroups = () => groupKeys(groups.value);
    const plans = (page?.plans ?? []).map(plan => planFields(planContainer, getAppGroups, api.channel, plan));
    form.append(planContainer, button("Add plan", () => plans.push(planFields(planContainer, getAppGroups, api.channel))));
    submit(form, "Save billing page", api, async () => {
      const publishing = status.value === "published";
      const imageId = image.value.trim();
      const destination = appUrl.value.trim();
      const requiredGroups = groupKeys(groups.value);
      if (imageId && !uuidPattern.test(imageId)) throw new Error("Enter the UUID of an image stored in Directus.");
      if (destination) {
        const target = new URL(destination);
        if (target.protocol !== "https:" || target.username || target.password) throw new Error("Use an HTTPS application URL.");
      }
      const offers = plans.filter(plan => plan.section.parentNode === planContainer)
        .map(plan => plan.value(publishing, requiredGroups));
      if (new Set(offers.map(offer => offer.key)).size !== offers.length) throw new Error("Plan keys must be unique.");
      if (publishing && (!settings || !description.value.trim() || !imageId || !alt.value.trim() || !destination ||
          !offers.length || offers.some(offer => !offer.fulfillmentRules && !requiredGroups.length && !offer.groups.length))) {
        throw new Error("To publish, complete the Stripe setup, page details, and each plan’s group bindings or fulfillment rules.");
      }
      const current = page ?? pages.find(row => row.slug === slug.value.trim());
      if (!page && current) throw new Error("This signup slug already exists. Select that page to edit it.");
      const next = {
        id: current?.id ?? crypto.randomUUID(), slug: slug.value.trim(), name: name.value.trim(),
        status: status.value as Status, release_channel: api.channel, description: description.value.trim(), image_id: imageId || null,
        image_alt: alt.value.trim(), app_url: destination, required_groups: requiredGroups, plans: offers,
      };
      if (!keyPattern.test(next.slug) || !next.name) throw new Error("Enter a signup slug and application name.");
      await api.savePage(next, Boolean(current));
      pages = [...pages.filter(row => row.id !== next.id), next].sort((a, b) => a.name.localeCompare(b.name));
      updateSelection(next.id);
      showPage(next);
      listStatus.textContent = "Billing page saved.";
    });
    pageEditor.replaceChildren(form);
  }

  let formScope = new AbortController();
  function showPage(page?: BillingPage) {
    formScope.abort();
    formScope = new AbortController();
    openPage(page);
  }
  selection.addEventListener("change", () => showPage(pages.find(page => page.id === selection.value)));
  function openSettings() {
    const form = element("form");
    const origin = field(form, `Billing ${channelLabel} origin`, settings?.billing_origin, "url", true);
    const portal = field(form, "Stripe Customer Portal configuration ID", settings?.stripe_portal_configuration_id, "text", true);
    const webhook = element("output");
    const updateWebhook = () => {
      try { webhook.textContent = normalizeBillingOrigin(origin.value) + "/webhooks/stripe"; }
      catch { webhook.textContent = "Enter the billing origin to generate the endpoint."; }
    };
    origin.addEventListener("input", updateWebhook);
    updateWebhook();
    const endpoint = element("p", "Webhook endpoint ");
    endpoint.append(webhook);
    const events = element("ul");
    for (const event of webhookEvents) events.append(element("li", event));
    form.append(endpoint, element("h3", "Subscribe to these Stripe events"), events,
      element("p", `Enable end-of-period cancellation and invoice history in the Stripe ${stripeMode} portal. Add each plan’s Price ID above.`),
      element("p", "Store STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in the billing service’s secret store."));
    submit(form, "Save Stripe setup", api, async () => {
      const id = portal.value.trim();
      if (!/^bpc_[A-Za-z0-9]+$/.test(id)) throw new Error("Enter a Stripe portal configuration ID beginning with bpc_.");
      const saved: BillingSettings = {
        id: api.channel, billing_origin: normalizeBillingOrigin(origin.value), stripe_portal_configuration_id: id,
      };
      await api.saveSettings(saved, Boolean(settings));
      settings = saved;
      section.dispatchEvent(new Event("billing-settings-saved"));
    });
    settingsEditor.replaceChildren(form);
  }

  selection.disabled = true;
  listStatus.textContent = "Loading billing pages…";
  settingsEditor.textContent = "Loading Stripe setup…";
  function loadPages() {
    void api.readPages().then(records => {
      pages = records.filter(record => record.release_channel === api.channel);
      selection.disabled = false;
      updateSelection("");
      showPage();
      listStatus.textContent = "";
    }).catch(error => listStatus.replaceChildren(element("span", api.formatError(error)), button("Retry", loadPages)));
  }
  function loadSettings() {
    void api.readSettings().then(record => {
      settings = record?.id === api.channel ? record : undefined;
      openSettings();
      section.dispatchEvent(new Event("billing-settings-saved"));
    }).catch(error => settingsEditor.replaceChildren(element("p", api.formatError(error)), button("Retry", loadSettings)));
  }
  loadPages();
  loadSettings();
  return section;
}

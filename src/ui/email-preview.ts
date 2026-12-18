import { parse, type DefaultTreeAdapterTypes } from "parse5";

type HtmlNode = DefaultTreeAdapterTypes.ChildNode;
type HtmlElement = DefaultTreeAdapterTypes.Element;

const EMAIL_TAGS = new Set([
  "a", "br", "div", "h1", "h2", "h3", "img", "table", "tbody", "td", "tr",
]);
const EMAIL_ATTRIBUTES = new Set([
  "align", "alt", "border", "cellpadding", "cellspacing", "height", "role", "width",
]);
const EMAIL_STYLES = [
  "background-color", "border", "border-radius", "color", "display", "font-family",
  "font-size", "font-weight", "height", "line-height", "margin", "max-height",
  "max-width", "opacity", "overflow", "padding", "text-align", "text-decoration",
  "width",
];

function findElement(
  nodes: readonly HtmlNode[],
  tag: string,
): HtmlElement | undefined {
  return nodes.find((node): node is HtmlElement => "tagName" in node && node.tagName === tag);
}

function applyEmailStyles(element: HTMLElement, source: string): void {
  const scratch = element.ownerDocument.createElement("div").style;
  scratch.cssText = source;
  for (const property of EMAIL_STYLES) {
    const value = scratch.getPropertyValue(property);
    if (value) element.style.setProperty(property, value);
  }
}

function appendEmailNode(parent: HTMLElement, node: HtmlNode): void {
  if ("value" in node && node.nodeName === "#text") {
    parent.append(node.value);
    return;
  }
  if (!("tagName" in node) || !EMAIL_TAGS.has(node.tagName)) return;

  const element = parent.ownerDocument.createElement(node.tagName);
  for (const { name, value } of node.attrs) {
    if (EMAIL_ATTRIBUTES.has(name)) {
      element.setAttribute(name, value);
    } else if (name === "style") {
      applyEmailStyles(element, value);
    } else if (node.tagName === "img" && name === "src" && /^https?:\/\//i.test(value)) {
      element.setAttribute("referrerpolicy", "no-referrer");
      element.setAttribute("src", value);
    } else if (node.tagName === "a" && name === "href" && /^(https?:\/\/|#)/i.test(value)) {
      element.setAttribute("href", value);
      element.setAttribute("referrerpolicy", "no-referrer");
    }
  }
  for (const child of node.childNodes) appendEmailNode(element, child);
  parent.append(element);
}

export function setEmailPreview(frame: HTMLIFrameElement, html: string): void {
  // The parent needs access to the blank document to build its DOM.
  // The sandbox keeps script execution, forms and popups disabled.
  frame.setAttribute("sandbox", "allow-same-origin");
  const parsed = parse(html);
  const page = findElement(parsed.childNodes, "html");
  const body = findElement(page?.childNodes ?? [], "body");
  if (!body) return;

  frame.addEventListener("load", () => {
    const frameBody = frame.contentDocument?.body;
    if (!frameBody) return;
    const inlineStyle = body.attrs.find(({ name }) => name === "style");
    if (inlineStyle) applyEmailStyles(frameBody, inlineStyle.value);
    for (const child of body.childNodes) appendEmailNode(frameBody, child);
  }, { once: true });
}

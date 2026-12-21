export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  init?: (element: HTMLElementTagNameMap[K]) => void,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (init) {
    init(element);
  }
  return element;
}

export function dom<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number | boolean> = {},
  ...children: Array<Node | string>
): HTMLElementTagNameMap[K] {
  return createElement(tag, (element) => {
    for (const [name, value] of Object.entries(attributes)) {
      if (value === false) continue;
      element.setAttribute(name, value === true ? "" : String(value));
    }
    element.append(...children);
  });
}

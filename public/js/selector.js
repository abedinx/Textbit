export default function el(a) {
  const res = document["querySelector" + (a[0] === "#" ? "":"All")](a);
  const nodes = res instanceof Element ? [res] : [...(res ?? [])];

  return {
    raw: res, nodes,
    first: nodes[0] ?? null,
    
    on(event, handler, options) {
      for (const n of nodes) n.addEventListener(event, handler, options);
      return this;
    },

    off(event, handler, options) {
      for (const n of nodes) n.removeEventListener(event, handler, options);
      return this;
    },

    hide() {
      for (const n of nodes) n.classList.add("hidden");
      return this;
    },

    show() {
      for (const n of nodes) n.classList.remove("hidden");
      return this;
    },

    toggle(force) {
      for (const n of nodes) n.classList.toggle("hidden", force);
      return this;
    },

    addClass(...cls) {
      for (const n of nodes) n.classList.add(...cls);
      return this;
    },

    removeClass(...cls) {
      for (const n of nodes) n.classList.remove(...cls);
      return this;
    },

    text(value) {
      if (value === undefined) return nodes[0]?.textContent ?? "";
      for (const n of nodes) n.textContent = value;
      return this;
    },

    html(value) {
      if (value === undefined) return nodes[0]?.innerHTML ?? "";
      for (const n of nodes) n.innerHTML = value;
      return this;
    },

    attr(name, value) {
      if (value === undefined) return nodes[0]?.getAttribute(name) ?? null;
      for (const n of nodes) {
        if (value === null || value === false) n.removeAttribute(name);
        else n.setAttribute(name, value === true ? "" : String(value));
      }
      return this;
    },

    empty() {
      for (const n of nodes) n.replaceChildren();
      return this;
    },

    prepend(value) {
      for (const n of nodes) n.innerHTML = value + n.innerHTML;
      return this;
    },

    append(value) {
      for (const n of nodes) n.innerHTML += value;
      return this;
    }
  };
}
// Un DOM mínimo para probar en Node las pantallas que arman su HTML y luego
// lo buscan (src/ui/, los hub de los modos). Solo lo que esas pantallas usan:
// innerHTML con etiquetas bien cerradas, selectores simples (etiqueta, .clase,
// #id, [atributo], :scope >, descendientes y comas) y clics. No hay layout:
// todas las cajas miden lo mismo. Lo visual lo prueban los e2e.
const VOID = new Set(["br", "img", "input", "path", "circle"]);
const ENTITY = { "&nbsp;": "\u00a0", "&amp;": "&", "&lt;": "<", "&gt;": ">" };
const text = (s) => s.replace(/&(nbsp|amp|lt|gt);/g, (e) => ENTITY[e]);
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());

class Node_ {
  constructor(tag) {
    this.tag = tag;
    this.attrs = {};
    this.childNodes = [];
    this.parent = null;
    this.dataset = new Proxy(
      {},
      { set: (o, k, v) => ((o[k] = String(v)), true) },
    );
    this.scrollTop = 0;
    this.offsetWidth = this.offsetHeight = 100;
    const vars = {};
    this.style = {
      setProperty: (k, v) => (vars[k] = String(v)),
      removeProperty: (k) => delete vars[k],
      getPropertyValue: (k) => vars[k] ?? "",
    };
    const names = () => this.className.split(/\s+/).filter(Boolean);
    this.classList = {
      contains: (c) => names().includes(c),
      add: (...c) =>
        (this.className = [...new Set([...names(), ...c])].join(" ")),
      remove: (...c) =>
        (this.className = names()
          .filter((n) => !c.includes(n))
          .join(" ")),
      toggle: (c, on = !names().includes(c)) =>
        this.classList[on ? "add" : "remove"](c),
    };
  }
  get className() {
    return this.attrs.class ?? "";
  }
  set className(v) {
    this.attrs.class = v;
  }
  get children() {
    return this.childNodes.filter((n) => n instanceof Node_);
  }
  get firstElementChild() {
    return this.children[0] ?? null;
  }
  get lastElementChild() {
    return this.children.at(-1) ?? null;
  }
  get isConnected() {
    return this.root || !!this.parent?.isConnected;
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent ?? n).join("");
  }
  set textContent(v) {
    this.childNodes = [String(v)];
  }
  get value() {
    return this.typed ?? this.attrs.value ?? "";
  }
  set value(v) {
    this.typed = v;
  }
  set innerHTML(html) {
    this.childNodes = [];
    let at = this;
    for (const [, close, tag, attrs, self, words] of html.matchAll(
      /<(\/?)([a-z][\w]*)((?:\s+[\w-]+(?:=(?:"[^"]*"|[^\s">]+))?)*)\s*(\/?)>|([^<]+)/g,
    )) {
      if (words) at.childNodes.push(text(words));
      else if (close) at = at.parent;
      else {
        const el = new Node_(tag);
        for (const [, k, q, v] of attrs.matchAll(
          /([\w-]+)(?:=(?:"([^"]*)"|([^\s">]+)))?/g,
        ))
          el.setAttribute(k, q ?? v ?? "");
        at.append(el);
        if (!self && !VOID.has(tag)) at = el;
      }
    }
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k.startsWith("data-")) this.dataset[camel(k.slice(5))] = String(v);
    if (k === "disabled" || k === "hidden") this[k] = true;
  }
  getAttribute(k) {
    return k.startsWith("data-")
      ? (this.dataset[camel(k.slice(5))] ?? null)
      : (this.attrs[k] ?? null);
  }
  put(at, nodes) {
    for (const n of nodes) {
      n.remove?.();
      if (n instanceof Node_) n.parent = this;
    }
    this.childNodes.splice(at, 0, ...nodes);
  }
  append(...nodes) {
    this.put(this.childNodes.length, nodes);
  }
  prepend(...nodes) {
    this.put(0, nodes);
  }
  replaceChildren(...nodes) {
    this.childNodes = [];
    this.append(...nodes);
  }
  insertBefore(node, ref) {
    this.put(this.childNodes.indexOf(ref), [node]);
  }
  remove() {
    if (!this.parent) return;
    this.parent.childNodes = this.parent.childNodes.filter((n) => n !== this);
    this.parent = null;
  }
  matches(sel) {
    const parts = sel.match(/^[a-z]\w*|[.#][\w-]+|\[[^\]]+\]/g) ?? [];
    return parts.every((p) => {
      if (p[0] === ".") return this.classList.contains(p.slice(1));
      if (p[0] === "#") return this.attrs.id === p.slice(1);
      if (p[0] !== "[") return this.tag === p;
      const [, k, v] = p.match(/^\[([\w-]+)(?:="?([^"]*)"?)?\]$/);
      const has = this.getAttribute(k);
      return v === undefined ? has != null : has === v;
    });
  }
  querySelectorAll(list) {
    const all = (n) => n.children.flatMap((c) => [c, ...all(c)]);
    const under = (n, [sel, ...rest]) => {
      if (sel === ":scope") {
        const hits = n.children.filter((c) => c.matches(rest[1]));
        return rest.length > 2
          ? hits.flatMap((c) => under(c, rest.slice(2)))
          : hits;
      }
      const hits = all(n).filter((c) => c.matches(sel));
      return rest.length ? hits.flatMap((c) => under(c, rest)) : hits;
    };
    const found = new Set(
      list.split(",").flatMap((s) => under(this, s.trim().split(/\s+/))),
    );
    return all(this).filter((n) => found.has(n));
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] ?? null;
  }
  getBoundingClientRect() {
    return {
      left: 0,
      top: 0,
      right: 100,
      bottom: 100,
      width: 100,
      height: 100,
    };
  }
  // Una animación termina en cuanto alguien la espera.
  animate() {
    return {
      set onfinish(fn) {
        fn();
      },
    };
  }
  setPointerCapture() {}
  click() {
    if (!this.disabled) this.onclick?.({ detail: 0, clientX: 0, clientY: 0 });
  }
}

// Un contexto 2D que anota cada llamada y cada propiedad: log, en orden, y
// count(op).
export function pen(canvas = null) {
  const log = [],
    own = {
      ...{ log, canvas },
      count: (op) => log.filter(([k]) => k === op).length,
      measureText: (s) => ({ width: s.length * 8 }),
    };
  return new Proxy(own, {
    get: (o, k) =>
      k in o
        ? o[k]
        : (...a) => {
            log.push([k, ...a]);
            if (/^create/.test(k))
              return {
                addColorStop: (...s) => log.push(["addColorStop", ...s]),
                setTransform: (...s) => log.push(["pattern", ...s]),
              };
          },
    set: (o, k, v) => (log.push([k, v]), true),
  });
}
export const element = (tag = "section") => new Node_(tag);
// Pone `document` y un <section> conectado, y devuelve lo que game.js da a
// cada pantalla: el panel, screen() y un kit que pinta con texto.
export function stage() {
  const panel = element();
  panel.root = true;
  // Lo que hay fuera del panel: cada selector, su elemento, que se crea al
  // pedirlo por primera vez (#corte, #ad, #flash…).
  const around = {};
  globalThis.document = {
    createElement: element,
    elementsFromPoint: () => [],
    querySelector: (q) => (around[q] ??= element("div")),
    body: element("body"),
  };
  const screen = (title, body, actions) => {
    panel.className = "";
    panel.innerHTML = "<h1>" + title + "</h1>" + body;
    const row = panel.querySelector("#grid, .ritual, .regla")
      ? element("div")
      : panel;
    if (row !== panel) {
      row.className = "actions";
      panel.append(row);
    }
    for (const [text, fn, cls] of actions) {
      const b = element(fn ? "button" : "span");
      b.textContent = text;
      b.className = cls || "";
      if (fn) b.onclick = fn;
      row.append(b);
    }
  };
  const face = (d) => `<i class="face k${d.k}" data-id="${d.id}"></i>`;
  const kit = {
    url: (d) => "url-" + d.id,
    title: (d) => "chapa " + d.id,
    background: () => "",
    light: () => () => {},
    flip: (id) => "flip-" + id,
    lenti: (id, cls = "") => `<div class="lenti ${cls}" data-id="${id}"></div>`,
    icon: (i) => `<b class="icon">${i.sponsor ?? "logro"}</b>`,
    brands: {},
    art: (key) => key,
    backs: Array.from({ length: 10 }, (_, i) => ({ src: "back-" + i })),
    face,
    token: (d, note = "") =>
      `<span class="token">${face(d)}chapa ${d.id}<em>${note}</em></span>`,
  };
  const button = (name) =>
    panel
      .querySelectorAll("button")
      .find((b) => b.textContent.trim().startsWith(name));
  return {
    panel,
    screen,
    kit,
    button,
    press: (name) => button(name).click(),
    title: () => panel.querySelector("h1").textContent,
  };
}

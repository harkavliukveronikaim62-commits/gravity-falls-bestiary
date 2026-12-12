const PAGE_SIZE = 9;
const $ = (id) => document.getElementById(id);
const list = $("list"), more = $("more"), status = $("status"), detail = $("detail");
const search = $("search"), group = $("group"), sort = $("sort"), min = $("min"), max = $("max");

let all = [];
let pages = 1;

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const ua = (name) => name.slice(name.indexOf("(") + 1, -1) || name;

function makePlaceholder(c) {
  const box = el("div", "picture", c.emoji || "❓");
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", c.name);
  return box;
}

function makePicture(c) {
  const src = c.image && c.image[0];
  if (!src) return makePlaceholder(c);
  const img = el("img", "picture");
  img.src = src;
  img.alt = c.name;
  img.loading = "lazy";
  img.addEventListener("error", () => img.replaceWith(makePlaceholder(c)));
  return img;
}

function makeMeter(n) {
  const box = el("p", "meter");
  const pips = el("span", "pips");
  for (let i = 0; i < 5; i++) pips.append(el("span", "pip" + (i < n ? " on" : "")));
  box.append("Небезпека: ", pips, ` ${n}/5`);
  return box;
}

function addCard(c) {
  const card = el("li", "card");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${c.name}: читати більше`);
  card.append(makePicture(c), el("h2", "name", c.name));
  if (c.g) card.append(el("p", "group", c.g));
  card.append(el("p", "about", c.about));
  if (c.p) card.append(el("p", "place", "Де живе: " + c.p));
  card.append(makeMeter(c.danger));
  card.addEventListener("click", () => showDetail(c));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showDetail(c); }
  });
  list.append(card);
}

function fact(title, content) {
  const row = el("div");
  row.append(el("dt", null, title));
  const dd = el("dd");
  if (Array.isArray(content)) {
    const ul = el("ul");
    content.forEach((t) => ul.append(el("li", null, t)));
    dd.append(ul);
  } else {
    dd.textContent = content;
  }
  row.append(dd);
  return row;
}

function showDetail(c) {
  detail.replaceChildren();
  const sheet = el("div", "sheet");
  const close = el("button", "close", "Закрити");
  close.type = "button";
  close.addEventListener("click", () => detail.close());

  const side = el("div");
  side.append(makePicture(c));
  const aka = el("ul", "aka");
  c.kind.forEach((k) => aka.append(el("li", null, k)));
  side.append(aka);

  const text = el("div");
  text.append(el("h2", null, c.name));
  if (c.g) text.append(el("p", "group", c.g));
  text.append(makeMeter(c.danger), el("p", "lead", c.about), el("p", null, c.details));

  const facts = el("dl", "facts");
  facts.append(fact("Де живе", c.p || "У серіалі не розкрито"));
  facts.append(fact("Чого боїться", c.f || "У серіалі не розкрито"));
  if (c.t && c.t.length) facts.append(fact("Особливості", c.t));
  text.append(facts);

  sheet.append(side, text, close);
  detail.append(sheet);
  detail.showModal();
}

function visible() {
  const q = search.value.trim().toLowerCase();
  const lo = Number(min.value), hi = Number(max.value);
  const found = all.filter((c) => {
    if (c.danger < lo || c.danger > hi) return false;
    if (group.value && c.g !== group.value) return false;
    if (!q) return true;
    return [c.name, c.g, c.p, c.f, ...c.kind, ...(c.t || [])].filter(Boolean).join(" ").toLowerCase().includes(q);
  });
  const by = {
    "danger-desc": (a, b) => b.danger - a.danger,
    "danger-asc": (a, b) => a.danger - b.danger,
    name: (a, b) => ua(a.name).localeCompare(ua(b.name), "uk"),
    id: (a, b) => a.id - b.id,
  };
  return found.sort(by[sort.value]);
}

function render() {
  $("minLabel").textContent = stars(Number(min.value));
  $("maxLabel").textContent = stars(Number(max.value));
  const found = visible();
  const shown = found.slice(0, PAGE_SIZE * pages);
  list.replaceChildren();
  shown.forEach(addCard);
  more.hidden = shown.length >= found.length;
  status.className = "";
  if (all.length === 0) status.textContent = "У щоденнику поки немає записів.";
  else if (found.length === 0) status.textContent = "Нічого не знайдено. Змініть запит або розсуньте рівень небезпеки.";
  else status.textContent = `Знайдено створінь: ${found.length}`;
}

function update() { pages = 1; render(); }

async function load() {
  status.textContent = "Гортаю сторінки…";
  try {
    const response = await fetch("creatures.json");
    if (!response.ok) throw new Error(`status ${response.status}`);
    const base = await response.json();
    let extra = {};
    try {
      const r = await fetch("extra.json");
      if (r.ok) extra = await r.json();
    } catch { /* додаткові дані необов'язкові */ }
    all = base.map((c) => ({ ...c, ...(extra[c.id] || {}) }));

    const names = $("names");
    all.forEach((c) => { const o = el("option"); o.value = c.name; names.append(o); });
    [...new Set(all.map((c) => c.g).filter(Boolean))].forEach((g) => {
      const o = el("option", null, g);
      o.value = g;
      group.append(o);
    });
    render();
  } catch (error) {
    status.className = "error";
    status.textContent = `Не вдалося завантажити створінь: ${error.message}. Оновіть сторінку.`;
  }
}

min.addEventListener("input", () => { if (+min.value > +max.value) max.value = min.value; update(); });
max.addEventListener("input", () => { if (+max.value < +min.value) min.value = max.value; update(); });
[search, group, sort].forEach((n) => n.addEventListener("input", update));
more.addEventListener("click", () => { pages += 1; render(); });
$("reset").addEventListener("click", () => {
  search.value = ""; group.value = ""; sort.value = "id"; min.value = 1; max.value = 5;
  update();
});
$("random").addEventListener("click", () => {
  const pool = visible();
  if (pool.length) showDetail(pool[Math.floor(Math.random() * pool.length)]);
});
detail.addEventListener("click", (e) => { if (e.target === detail) detail.close(); });

load();

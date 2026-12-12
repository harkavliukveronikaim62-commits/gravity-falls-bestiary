const PAGE_SIZE = 9;
const $ = (id) => document.getElementById(id);
const list = $("list"), more = $("more"), status = $("status"), detail = $("detail");
const search = $("search"), group = $("group"), sort = $("sort"), min = $("min"), max = $("max"), favOnly = $("favOnly");

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};

/* Тексти інтерфейсу: [українською, англійською] */
const S = {
  title: ["Створіння Гравіті Фоллс", "Gravity Falls Creatures"],
  sub: ["Польовий щоденник. Шукай, фільтруй, зберігай улюблених і перевіряй себе.", "Field journal. Search, filter, save favorites and test yourself."],
  "tab.diary": ["Щоденник", "Journal"], "tab.map": ["Карта", "Map"], "tab.quiz": ["Вікторина", "Quiz"],
  search: ["Пошук", "Search"], ph: ["Назва, місце, особливість…", "Name, place, trait…"],
  group: ["Група", "Group"], all: ["Усі групи", "All groups"], sort: ["Сортування", "Sort by"],
  "s.id": ["Як у щоденнику", "Journal order"], "s.dd": ["Найнебезпечніші спочатку", "Most dangerous first"],
  "s.da": ["Найбезпечніші спочатку", "Least dangerous first"], "s.name": ["За назвою (А–Я)", "By name (A–Z)"],
  from: ["Небезпека від: ", "Danger from: "], to: ["Небезпека до: ", "Danger to: "],
  fav: ["Лише улюблені", "Favorites only"], rnd: ["Випадкове створіння", "Random creature"], reset: ["Скинути", "Reset"],
  more: ["Показати ще", "Show more"], close: ["Закрити", "Close"], danger: ["Небезпека: ", "Danger: "],
  where: ["Де живе", "Habitat"], fear: ["Чого боїться", "Fears"], traits: ["Особливості", "Traits"],
  eps: ["Серії", "Episodes"], who: ["Хто стикався", "Met by"], tip: ["Як перемогти або втекти", "How to beat or escape"],
  none: ["Поки не додано", "Not added yet"], unk: ["У серіалі не розкрито", "Not revealed in the series"],
  loading: ["Гортаю сторінки…", "Turning pages…"], empty: ["У щоденнику поки немає записів.", "The journal is empty."],
  nf: ["Нічого не знайдено. Змініть запит або фільтри.", "Nothing found. Change the search or filters."],
  found: ["Знайдено створінь: ", "Creatures found: "], err: ["Не вдалося завантажити створінь. Оновіть сторінку.", "Could not load the creatures. Reload the page."],
  favAdd: ["Додати до улюблених", "Add to favorites"], favDel: ["Прибрати з улюблених", "Remove from favorites"],
  "loc.shack": ["Хатина Чудес", "Mystery Shack"], "loc.forest": ["Ліс", "Forest"], "loc.lake": ["Озеро", "Lake"],
  "loc.town": ["Містечко", "Town"], "loc.golf": ["Мінігольф", "Mini-golf"], "loc.store": ["Мінімаркет", "Convenience store"],
  "loc.cemetery": ["Кладовище", "Cemetery"], "loc.lab": ["Лабораторія Форда", "Ford's lab"], "loc.off": ["Поза картою", "Off the map"],
  mapHint: ["Натисни на місце на карті, щоб побачити, кого там можна зустріти.", "Select a place on the map to see who you can meet there."],
  mapAt: ["Тут можна зустріти: ", "You can meet here: "], mapNone: ["Тут поки нікого не додано.", "Nobody added here yet."],
  qTitle: ["Вгадай створіння за описом", "Guess the creature from its description"], qStart: ["Почати", "Start"],
  qNum: ["Питання ", "Question "], qNext: ["Далі", "Next"], qEnd: ["Результат: ", "Score: "], qAgain: ["Спробувати ще", "Try again"],
  qOk: ["Правильно!", "Correct!"], qNo: ["Це було: ", "It was: "],
};
const GR = { "Демони": "Demons", "Космос і час": "Cosmos & time", "Монстри": "Monsters", "Магічні істоти": "Magical creatures", "Духи й нежить": "Spirits & undead", "Віртуальні": "Virtual", "Ожилі та створені": "Animated & created", "Інші": "Other" };
/* Яких створінь можна зустріти в кожному місці (за id) */
const LOC = {
  shack: [23, 25, 18], forest: [7, 8, 9, 10, 11, 16, 27], lake: [12, 17], town: [5, 6, 24, 28],
  golf: [19], store: [15], cemetery: [], lab: [13], off: [1, 2, 3, 21, 22],
};

const WHO = { "Діппер": "Dipper", "Мейбл": "Mabel", "Стен": "Stan", "Форд": "Ford", "Венді": "Wendy", "Сус": "Soos", "Макгакет": "McGucket", "Пасифіка": "Pacifica" };
let lang = store.get("gf-lang", "uk");
let all = [], pages = 1, favs = new Set(store.get("gf-fav", [])), selLoc = null, qz = null;

const t = (k) => S[k][lang === "en" ? 1 : 0];
const grp = (g) => (lang === "en" ? GR[g] || g : g);
const ua = (n) => n.slice(n.indexOf("(") + 1, -1) || n;
const dn = (c) => (lang === "en" ? c.name.split(" (")[0] : c.name);
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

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
  img.src = src; img.alt = c.name; img.loading = "lazy";
  img.addEventListener("error", () => img.replaceWith(makePlaceholder(c)));
  return img;
}
function makeMeter(n) {
  const box = el("p", "meter");
  const pips = el("span", "pips");
  for (let i = 0; i < 5; i++) pips.append(el("span", "pip" + (i < n ? " on" : "")));
  box.append(t("danger"), pips, ` ${n}/5`);
  return box;
}

/* Улюблені */
function toggleFav(id) {
  favs.has(id) ? favs.delete(id) : favs.add(id);
  store.set("gf-fav", [...favs]);
  $("favCount").textContent = favs.size;
  render();
}
function makeFav(c) {
  const on = favs.has(c.id);
  const b = el("button", "fav", on ? "♥" : "♡");
  b.type = "button";
  b.setAttribute("aria-pressed", on);
  b.setAttribute("aria-label", t(on ? "favDel" : "favAdd") + ": " + dn(c));
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFav(c.id);
    if (detail.open) showDetail(c);
  });
  return b;
}

function addCard(c) {
  const card = el("li", "card");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.append(makePicture(c), el("h2", "name", dn(c)));
  if (c.g) card.append(el("p", "group", grp(c.g)));
  card.append(el("p", "about", c.about));
  if (c.p) card.append(el("p", "place", t("where") + ": " + c.p));
  card.append(makeMeter(c.danger), makeFav(c));
  card.addEventListener("click", () => showDetail(c));
  card.addEventListener("keydown", (e) => {
    if (e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); showDetail(c); }
  });
  list.append(card);
}

function fact(title, content) {
  const row = el("div");
  row.append(el("dt", null, title));
  const dd = el("dd");
  if (Array.isArray(content)) {
    const ul = el("ul");
    content.forEach((x) => ul.append(el("li", null, x)));
    dd.append(ul);
  } else dd.textContent = content;
  row.append(dd);
  return row;
}

function showDetail(c) {
  detail.replaceChildren();
  const sheet = el("div", "sheet");
  const close = el("button", "close", t("close"));
  close.type = "button";
  close.addEventListener("click", () => detail.close());

  const side = el("div");
  side.append(makePicture(c));
  const aka = el("ul", "aka");
  c.kind.forEach((k) => aka.append(el("li", null, k)));
  side.append(aka);

  const text = el("div");
  text.append(el("h2", null, dn(c)));
  if (c.g) text.append(el("p", "group", grp(c.g)));
  text.append(makeMeter(c.danger), el("p", "lead", c.about), el("p", null, c.details));
  const has = (v) => (v && v.length ? v : t("none"));
  const facts = el("dl", "facts");
  facts.append(fact(t("where"), c.p || t("unk")), fact(t("fear"), c.f || t("unk")));
  if (c.t && c.t.length) facts.append(fact(t("traits"), c.t));
  facts.append(fact(t("eps"), has(c.ep)), fact(t("who"), has(lang === "en" && c.who ? c.who.map((n) => WHO[n] || n) : c.who)), fact(t("tip"), c.tip || t("none")));
  text.append(facts);

  sheet.append(side, text, makeFav(c), close);
  detail.append(sheet);
  if (!detail.open) detail.showModal();
}

/* Щоденник */
function visible() {
  const q = search.value.trim().toLowerCase();
  const lo = +min.value, hi = +max.value;
  const found = all.filter((c) => {
    if (c.danger < lo || c.danger > hi) return false;
    if (group.value && c.g !== group.value) return false;
    if (favOnly.checked && !favs.has(c.id)) return false;
    if (!q) return true;
    return [c.name, c.g, grp(c.g), c.p, c.f, ...c.kind, ...(c.t || [])].filter(Boolean).join(" ").toLowerCase().includes(q);
  });
  const key = (c) => (lang === "en" ? dn(c) : ua(c.name));
  const by = {
    "danger-desc": (a, b) => b.danger - a.danger, "danger-asc": (a, b) => a.danger - b.danger,
    name: (a, b) => key(a).localeCompare(key(b), lang), id: (a, b) => a.id - b.id,
  };
  return found.sort(by[sort.value]);
}

function render() {
  $("minLabel").textContent = stars(+min.value);
  $("maxLabel").textContent = stars(+max.value);
  const found = visible();
  const shown = found.slice(0, PAGE_SIZE * pages);
  list.replaceChildren();
  shown.forEach(addCard);
  more.hidden = shown.length >= found.length;
  status.className = "";
  status.textContent = !all.length ? t("empty") : !found.length ? t("nf") : t("found") + found.length;
}
const update = () => { pages = 1; render(); };

/* Карта */
function renderMap() {
  document.querySelectorAll("[data-loc]").forEach((n) => n.classList.toggle("on", n.dataset.loc === selLoc));
  const box = $("mapList");
  box.replaceChildren();
  $("mapTitle").textContent = selLoc ? t("mapAt") + t("loc." + selLoc) : "";
  if (!selLoc) return;
  const here = (LOC[selLoc] || []).map((id) => all.find((c) => c.id === id)).filter(Boolean);
  if (!here.length) { box.append(el("li", null, t("mapNone"))); return; }
  here.forEach((c) => {
    const li = el("li"), b = el("button", null, (c.emoji || "") + " " + dn(c));
    b.type = "button";
    b.addEventListener("click", () => showDetail(c));
    li.append(b); box.append(li);
  });
}

/* Вікторина */
function newQuiz() {
  const pool = all.filter((c) => !c.about.toLowerCase().includes(ua(c.name).toLowerCase().slice(0, 5)));
  qz = { qs: shuffle(pool).slice(0, 10), i: 0, score: 0 };
  renderQuiz();
}
function renderQuiz() {
  const box = $("quiz");
  box.replaceChildren(el("h2", null, t("qTitle")));
  if (!qz || qz.i >= qz.qs.length) {
    if (qz) box.append(el("p", "qscore", t("qEnd") + qz.score + " / " + qz.qs.length));
    const go = el("button", null, t(qz ? "qAgain" : "qStart"));
    go.type = "button"; go.addEventListener("click", newQuiz);
    box.append(go);
    return;
  }
  const q = qz.qs[qz.i];
  const wrap = el("div", "opts"), fb = el("p", "qfb"), next = el("button", null, t("qNext"));
  next.type = "button"; next.hidden = true;
  next.addEventListener("click", () => { qz.i++; renderQuiz(); });
  let done = false;
  shuffle([q, ...shuffle(all.filter((c) => c !== q)).slice(0, 3)]).forEach((o) => {
    const b = el("button", "opt", dn(o));
    b.type = "button";
    b.addEventListener("click", () => {
      if (done) return;
      done = true;
      if (o === q) { qz.score++; b.classList.add("ok"); fb.textContent = t("qOk"); }
      else {
        b.classList.add("bad"); fb.textContent = t("qNo") + dn(q);
        [...wrap.children].find((x) => x.textContent === dn(q))?.classList.add("ok");
      }
      next.hidden = false;
    });
    wrap.append(b);
  });
  box.append(el("p", "qnum", t("qNum") + (qz.i + 1) + " / " + qz.qs.length), el("p", "qtext", q.about), wrap, fb, next);
}

/* Мова, тема, вкладки */
function fillGroups() {
  const cur = group.value;
  [...group.querySelectorAll("option[data-g]")].forEach((o) => o.remove());
  [...new Set(all.map((c) => c.g).filter(Boolean))].forEach((g) => {
    const o = el("option", null, grp(g));
    o.value = g; o.dataset.g = "1";
    group.append(o);
  });
  group.value = cur;
}
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i]").forEach((n) => { n.textContent = t(n.dataset.i); });
  search.placeholder = t("ph");
  $("lang").textContent = lang === "en" ? "UA" : "EN";
  fillGroups(); render(); renderMap(); renderQuiz();
}
function applyTheme(mode) {
  document.documentElement.dataset.theme = mode;
  $("theme").textContent = mode === "day" ? "🌙" : "☀️";
  $("theme").setAttribute("aria-label", mode === "day" ? "Night theme" : "Day theme");
}
function showTab(name) {
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name));
  ["diary", "map", "quiz"].forEach((n) => { $("tab-" + n).hidden = n !== name; });
}

async function load() {
  status.textContent = t("loading");
  try {
    const r = await fetch("creatures.json");
    if (!r.ok) throw new Error(r.status);
    const base = await r.json();
    const opt = async (u) => { try { const x = await fetch(u); return x.ok ? await x.json() : {}; } catch { return {}; } };
    const [extra, en] = await Promise.all([opt("extra.json"), opt("en.json")]);
    all = base.map((c) => ({ ...c, ...(extra[c.id] || {}), ...(lang === "en" ? en[c.id] || {} : {}) }));
    all.forEach((c) => { const o = el("option"); o.value = c.name; $("names").append(o); });
    $("favCount").textContent = favs.size;
    applyLang();
  } catch {
    status.className = "error";
    status.textContent = t("err");
  }
}

min.addEventListener("input", () => { if (+min.value > +max.value) max.value = min.value; update(); });
max.addEventListener("input", () => { if (+max.value < +min.value) min.value = max.value; update(); });
[search, group, sort, favOnly].forEach((n) => n.addEventListener("input", update));
more.addEventListener("click", () => { pages++; render(); });
$("reset").addEventListener("click", () => {
  search.value = ""; group.value = ""; sort.value = "id"; min.value = 1; max.value = 5; favOnly.checked = false; update();
});
$("random").addEventListener("click", () => { const p = visible(); if (p.length) showDetail(p[Math.floor(Math.random() * p.length)]); });
detail.addEventListener("click", (e) => { if (e.target === detail) detail.close(); });
document.querySelectorAll("[data-loc]").forEach((n) => {
  const pick = () => { selLoc = n.dataset.loc; renderMap(); };
  n.addEventListener("click", pick);
  n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
});
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
$("lang").addEventListener("click", () => { lang = lang === "en" ? "uk" : "en"; store.set("gf-lang", lang); location.reload(); });
$("theme").addEventListener("click", () => {
  const mode = document.documentElement.dataset.theme === "day" ? "night" : "day";
  store.set("gf-theme", mode); applyTheme(mode);
});

applyTheme(document.documentElement.dataset.theme || "night");
showTab("diary");
load();

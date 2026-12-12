const DATA_URL = "creatures.json";
const PAGE_SIZE = 6;

const list = document.getElementById("list");
const more = document.getElementById("more");
const status = document.getElementById("status");
const search = document.getElementById("search");
const names = document.getElementById("names");
const detail = document.getElementById("detail");

let all = [];
let pages = 1;
let selected = null;

function makePlaceholder(creature) {
  const box = document.createElement("div");
  box.className = "picture";
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", creature.name);
  box.textContent = creature.emoji || "❓";
  return box;
}

function makePicture(creature) {
  const src = creature.image && creature.image[0];
  if (!src) return makePlaceholder(creature);
  const img = document.createElement("img");
  img.className = "picture";
  img.src = src;
  img.alt = creature.name;
  img.addEventListener("error", () => img.replaceWith(makePlaceholder(creature)));
  return img;
}

function stars(danger) {
  return "★".repeat(danger) + "☆".repeat(5 - danger);
}

function addCard(creature) {
  const card = document.createElement("li");
  card.className = "card";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${creature.name}: читати більше`);

  const name = document.createElement("h2");
  name.className = "name";
  name.textContent = creature.name;

  const kind = document.createElement("p");
  kind.className = "kind";
  kind.textContent = creature.kind.join(", ");

  const about = document.createElement("p");
  about.className = "about";
  about.textContent = creature.about;

  const danger = document.createElement("p");
  danger.className = "danger";
  danger.textContent = "Небезпека: " + stars(creature.danger);

  card.append(makePicture(creature), name, kind, about, danger);
  card.addEventListener("click", () => select(creature));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(creature);
    }
  });
  list.append(card);
}

function showDetail(creature) {
  detail.replaceChildren();

  const close = document.createElement("button");
  close.type = "button";
  close.className = "close";
  close.textContent = "Закрити";
  close.addEventListener("click", () => {
    selected = null;
    detail.hidden = true;
  });

  const text = document.createElement("div");
  text.className = "detail-text";

  const name = document.createElement("h2");
  name.textContent = creature.name;

  const kind = document.createElement("p");
  kind.className = "kind";
  kind.textContent = creature.kind.join(", ");

  const danger = document.createElement("p");
  danger.className = "danger";
  danger.textContent = "Небезпека: " + stars(creature.danger);

  const about = document.createElement("p");
  about.className = "lead";
  about.textContent = creature.about;

  const more = document.createElement("p");
  more.textContent = creature.details;

  text.append(name, kind, danger, about, more);
  detail.append(makePicture(creature), text, close);
  detail.hidden = false;
}

function select(creature) {
  selected = creature;
  showDetail(creature);
  detail.scrollIntoView({ behavior: "smooth", block: "start" });
}

function matches(creature, query) {
  const haystack = [creature.name, ...creature.kind].join(" ").toLowerCase();
  return haystack.includes(query);
}

function render() {
  const query = search.value.trim().toLowerCase();
  const found = query ? all.filter((c) => matches(c, query)) : all;
  const shown = found.slice(0, PAGE_SIZE * pages);

  list.replaceChildren();
  for (const creature of shown) addCard(creature);
  more.hidden = shown.length >= found.length;

  status.className = "";
  if (all.length === 0) {
    status.textContent = "У щоденнику поки немає записів.";
  } else if (found.length === 0) {
    status.textContent = `Нічого не знайдено за запитом «${search.value.trim()}». Спробуйте іншу назву.`;
  } else if (more.hidden) {
    status.textContent = query ? `Знайдено: ${found.length}.` : "Це всі записи.";
  } else {
    status.textContent = "";
  }

  if (query && found.length === 1) {
    showDetail(found[0]);
  } else if (selected && found.includes(selected)) {
    showDetail(selected);
  } else {
    selected = null;
    detail.hidden = true;
  }
}

async function load() {
  status.textContent = "Гортаю сторінки…";
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`status ${response.status}`);
    all = await response.json();
    for (const creature of all) {
      const option = document.createElement("option");
      option.value = creature.name;
      names.append(option);
    }
    render();
  } catch (error) {
    status.className = "error";
    status.textContent = `Не вдалося завантажити створінь: ${error.message}. Оновіть сторінку.`;
  }
}

more.addEventListener("click", () => {
  pages += 1;
  render();
});

search.addEventListener("input", () => {
  pages = 1;
  render();
});

load();

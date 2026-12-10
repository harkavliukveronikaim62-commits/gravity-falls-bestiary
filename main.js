const DATA_URL = "creatures.json";
const PAGE_SIZE = 6;

const list = document.getElementById("list");
const more = document.getElementById("more");
const status = document.getElementById("status");

let all = null;
let page = 0;

function makePicture(creature) {
  const src = creature.image && creature.image[0];
  if (src) {
    const img = document.createElement("img");
    img.className = "picture";
    img.src = src;
    img.alt = creature.name;
    img.addEventListener("error", () => img.replaceWith(makePlaceholder(creature)));
    return img;
  }
  return makePlaceholder(creature);
}

function makePlaceholder(creature) {
  const box = document.createElement("div");
  box.className = "picture";
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", creature.name);
  box.textContent = creature.emoji || "❓";
  return box;
}

function addCard(creature) {
  const card = document.createElement("li");
  card.className = "card";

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
  danger.textContent = "Небезпека: " + "★".repeat(creature.danger) + "☆".repeat(5 - creature.danger);

  card.append(makePicture(creature), name, kind, about, danger);
  list.append(card);
}

async function loadPage() {
  more.disabled = true;
  status.className = "";
  status.textContent = "Гортаю сторінки…";
  try {
    if (all === null) {
      const response = await fetch(DATA_URL);
      if (!response.ok) throw new Error(`status ${response.status}`);
      all = await response.json();
    }
    const chunk = all.slice(PAGE_SIZE * page, PAGE_SIZE * (page + 1));
    for (const creature of chunk) addCard(creature);
    page += 1;

    const finished = PAGE_SIZE * page >= all.length;
    if (all.length === 0) {
      status.textContent = "У щоденнику поки немає записів.";
    } else if (finished) {
      status.textContent = "Це всі записи.";
    } else {
      status.textContent = "";
    }
    more.hidden = finished;
  } catch (error) {
    status.className = "error";
    status.textContent = `Не вдалося завантажити створінь: ${error.message}. Спробуйте ще раз.`;
  } finally {
    more.disabled = false;
  }
}

more.addEventListener("click", loadPage);
loadPage();

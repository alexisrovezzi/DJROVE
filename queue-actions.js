const compassQueueItems = "ytmusic-menu-popup-renderer ytmusic-menu-service-item-renderer[role='menuitem']";
const compassQueueActions = [
  {
    label: "Reproducir a continuación",
    nativeLabels: ["reproducir a continuacion", "reproducir siguiente", "play next"],
    icon: "M3 5h14M3 10h14M3 15h7m4-2 6 4-6 4z"
  },
  {
    label: "Añadir a la cola",
    nativeLabels: ["anadir a la cola", "agregar a la cola", "add to queue"],
    icon: "M3 5h15M3 10h15M3 15h7m6-1v6m-3-3h6"
  }
];

let compassQueueBusy = false;
let compassQueueFrame = 0;
let compassQueueFeedbackTimer;

function visibleQueueItems() {
  return [...document.querySelectorAll(compassQueueItems)].filter((item) => {
    const { width, height } = item.getBoundingClientRect();
    return width > 0 && height > 0 && getComputedStyle(item).visibility === "visible";
  });
}

function queueLabel(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
}

function showQueueFeedback(message) {
  let status = document.querySelector("#music-compass-queue-status");
  if (!status) {
    status = document.createElement("div");
    status.id = "music-compass-queue-status";
    status.setAttribute("role", "status");
    document.body.append(status);
  }
  clearTimeout(compassQueueFeedbackTimer);
  status.hidden = false;
  status.textContent = message;
  compassQueueFeedbackTimer = setTimeout(() => { status.hidden = true; }, 3500);
}

async function runQueueAction(menu, action) {
  if (compassQueueBusy || !menu?.isConnected) return;
  if (visibleQueueItems().length) {
    showQueueFeedback("Cerrá el menú de YouTube Music y volvé a pulsar el botón.");
    return;
  }
  const trigger = menu.querySelector("button");
  if (!trigger) return;

  compassQueueBusy = true;
  const url = location.href;
  try {
    trigger.click();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (!menu.isConnected || location.href !== url) return;
      const items = visibleQueueItems().filter((item) =>
        item.getAttribute("aria-disabled") !== "true"
        && action.nativeLabels.includes(queueLabel(item.textContent))
      );
      if (items.length === 1) {
        items[0].click();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    showQueueFeedback("Buscá la opción en el menú de los tres puntos de ese resultado.");
  } finally {
    compassQueueBusy = false;
  }
}

function addQueueActions(container, findMenu, compact) {
  if (container.querySelector(":scope > .music-compass-queue-actions") || !findMenu()?.querySelector("button")) return;
  const group = document.createElement("div");
  group.className = "music-compass-queue-actions";
  group.classList.toggle("music-compass-queue-compact", compact);
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Acciones de cola de Music Compass");

  for (const action of compassQueueActions) {
    const button = document.createElement("button");
    button.type = "button";
    button.title = action.label;
    button.setAttribute("aria-label", action.label);
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(icon.namespaceURI, "path");
    path.setAttribute("d", action.icon);
    icon.append(path);
    button.append(icon);
    if (!compact) button.append(action.label);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      runQueueAction(findMenu(), action).catch(() => showQueueFeedback("No se pudo abrir la acción de cola."));
    });
    group.append(button);
  }
  container.append(group);
}

function renderQueueActions() {
  compassQueueFrame = 0;
  if (location.pathname !== "/search") return;
  const page = document.querySelector("ytmusic-search-page");
  if (!page) return;
  const watchLink = "a[href^='watch?'], a[href^='/watch?']";

  for (const card of page.querySelectorAll("ytmusic-card-shelf-renderer .main-action-container")) {
    const details = card.parentElement.querySelector(".main-card-content-container > .details-container");
    if (details && card.parentElement.querySelector(watchLink)) {
      addQueueActions(details, () => card.querySelector(":scope > ytmusic-menu-renderer"), false);
    }
  }
  for (const row of page.querySelectorAll("ytmusic-responsive-list-item-renderer")) {
    if (row.querySelector(watchLink)) {
      addQueueActions(row, () => row.querySelector(":scope > ytmusic-menu-renderer"), true);
    }
  }
}

new MutationObserver(() => {
  if (!compassQueueFrame) compassQueueFrame = requestAnimationFrame(renderQueueActions);
}).observe(document.body, { childList: true, subtree: true });
renderQueueActions();

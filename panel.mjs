import { buildPrompt, chatUrl, formatTrack, searchUrl } from "./session.mjs";

export function mountDictation({ button, field, status, submit, Recognition, fallback }) {
  let recognition;
  let stopping = false;

  function announce(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function setActive(active) {
    const label = active ? "Terminar dictado" : "Dictar intención musical";
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(active));
    button.title = label;
    field.readOnly = active;
    submit.disabled = active;
  }

  function stop() {
    if (!recognition || stopping) return;
    stopping = true;
    announce("Terminando el dictado…");
    recognition.stop();
  }

  button.addEventListener("click", () => {
    if (recognition) {
      stop();
      return;
    }
    if (!Recognition) {
      field.focus();
      announce("El dictado del navegador no está disponible. " + fallback);
      return;
    }

    const session = new Recognition();
    const original = field.value;
    let committed = original;
    let failure = "";
    session.lang = "es-AR";
    session.continuous = true;
    session.interimResults = true;

    function finish() {
      if (recognition !== session) return;
      recognition = undefined;
      stopping = false;
      field.value = committed;
      setActive(false);
      announce(failure || (committed !== original ? "Dictado listo para revisar." : "No se detectó voz."));
    }

    session.addEventListener("start", () => {
      if (!stopping) announce("Escuchando… Volvé a pulsar el micrófono para terminar.");
    });
    session.addEventListener("result", (event) => {
      const results = Array.from(event.results);
      const join = (items) => [original.trimEnd(), ...items.map((item) => item[0].transcript.trim())].filter(Boolean).join(" ");
      committed = join(results.filter((item) => item.isFinal));
      field.value = join(results);
    });
    session.addEventListener("error", ({ error }) => {
      failure = error === "no-speech"
        ? "No se detectó voz. Probá de nuevo."
        : (error === "not-allowed" || error === "service-not-allowed"
          ? "El navegador no habilitó el micrófono o el servicio de dictado. "
          : "El navegador no pudo transcribir. ") + fallback;
      finish();
    });
    session.addEventListener("end", finish);

    recognition = session;
    setActive(true);
    announce("Activando el micrófono…");
    try {
      session.start();
    } catch {
      failure = "El navegador no pudo iniciar el dictado. " + fallback;
      finish();
    }
  });

  return stop;
}

export function mountPanel(root, { readCurrent, readCover, openTab, copyText, pastePrompt, closePanel, searchOnly = false }) {
  const currentLabel = root.querySelector("#current");
  const artistLabel = root.querySelector("#artist");
  const cover = root.querySelector("#cover");
  const historyLabel = root.querySelector("#history-label");
  const historyList = root.querySelector("#history");
  const historyEmpty = root.querySelector("#history-empty");
  const reset = root.querySelector("#reset");
  const intention = root.querySelector("#intention");
  const prompt = root.querySelector("#prompt");
  const promptDetails = root.querySelector("#prompt-details");
  const editPrompt = root.querySelector("#edit-prompt");
  const link = root.querySelector("#chat-url");
  const conversationDetails = root.querySelector("#conversation-details");
  const editConversation = root.querySelector("#edit-conversation");
  const recommendation = root.querySelector("#recommendation");
  const status = root.querySelector("#status");
  let editedPrompt = false;

  const updates = root.querySelector("#updates");
  const updateToggle = root.querySelector("#toggle-updates");
  const installed = root.querySelector("#installed-version");
  const updateStatus = root.querySelector("#update-status");
  const updateButton = root.querySelector("#check-updates");
  const download = root.querySelector("#download-update");
  const version = chrome.runtime.getManifest().version;
  installed.textContent = "v" + version;
  updateToggle.addEventListener("click", () => {
    updates.hidden = !updates.hidden;
    updateToggle.setAttribute("aria-expanded", String(!updates.hidden));
  });

  async function showUpdates(force = false) {
    updateButton.disabled = true;
    if (force) updateStatus.textContent = "Consultando GitHub…";
    try {
      const result = await chrome.runtime.sendMessage({ type: "check-updates", force });
      if (!result) throw new Error("No se pudo consultar GitHub.");
      installed.textContent = "v" + version + (result.commit ? " · " + result.commit.slice(0, 7) : "");
      const messages = {
        available: "Hay un ZIP más reciente.",
        identical: "Tenés el último paquete publicado.",
        ahead: "Tu copia es más reciente que el último paquete publicado.",
        diverged: "Tu copia pertenece a otra rama del historial.",
        unknown: "Esta copia no tiene un commit comparable con la publicación.",
        unavailable: "Todavía no hay un ZIP de desarrollo publicado."
      };
      const available = result.status === "available";
      updateToggle.toggleAttribute("data-available", available);
      const label = available
        ? "Acerca de Music Compass. Actualización disponible"
        : "Acerca de Music Compass y actualizaciones";
      updateToggle.setAttribute("aria-label", label);
      updateToggle.title = label;
      download.hidden = !result.publication;
      if (result.publication) download.href = result.publication.download;
      updateStatus.textContent = result.error
        ? "No se pudo verificar si hay novedades. " + result.error
        : messages[result.status] || "";
    } catch (error) {
      updateStatus.textContent = error.message;
    } finally {
      updateButton.disabled = false;
    }
  }
  updateButton.addEventListener("click", () => showUpdates(true));
  root.addEventListener("compass-show", () => showUpdates());
  showUpdates();

  if (closePanel) {
    const close = root.querySelector("#close-panel");
    close.hidden = false;
    close.addEventListener("click", closePanel);
  }

  function report(message, error = false) {
    status.textContent = message;
    status.toggleAttribute("data-error", error);
  }

  function run(task) {
    return async (event) => {
      event.preventDefault();
      report("");
      try {
        await task();
      } catch (error) {
        report(error.message, true);
      }
    };
  }

  if (searchOnly) {
    for (const section of root.querySelectorAll(".now-playing, .history, .consult")) {
      section.hidden = true;
    }
    const search = root.querySelector("#search");
    search.hidden = false;
    root.querySelector("#chat-actions").hidden = false;
    const copyLast = root.querySelector("#copy-last-prompt");
    const pasteLast = root.querySelector("#paste-last-prompt");
    const empty = root.querySelector("#last-prompt-empty");
    const showLastPrompt = (value) => {
      copyLast.disabled = !value;
      pasteLast.disabled = !value;
      empty.hidden = Boolean(value);
    };
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.lastPrompt) showLastPrompt(changes.lastPrompt.newValue);
    });
    chrome.storage.local.get("lastPrompt").then(({ lastPrompt }) => showLastPrompt(lastPrompt))
      .catch((error) => report(error.message, true));
    copyLast.addEventListener("click", run(async () => {
      const { lastPrompt } = await chrome.storage.local.get("lastPrompt");
      if (!lastPrompt) {
        showLastPrompt();
        return;
      }
      await copyText(lastPrompt);
      report("Prompt copiado. Ya podés pegarlo en el chat.");
    }));
    pasteLast.addEventListener("click", run(async () => {
      const { lastPrompt } = await chrome.storage.local.get("lastPrompt");
      if (!lastPrompt) {
        showLastPrompt();
        return;
      }
      const inserted = pastePrompt(lastPrompt);
      report(inserted ? "Prompt pegado. Revisalo antes de enviarlo." : "El último prompt ya está en el cuadro del chat.");
    }));
    search.addEventListener("submit", run(async () => {
      const query = recommendation.value.trim();
      if (!query) throw new Error("Ingresá el título y artista de la canción.");
      await openTab(searchUrl(query));
    }));
    return;
  }

  const stopDictation = mountDictation({
    button: root.querySelector("#dictate"),
    field: intention,
    status: root.querySelector("#dictation-status"),
    submit: root.querySelector("#open-chat"),
    Recognition: window.SpeechRecognition || window.webkitSpeechRecognition,
    fallback: navigator.platform.startsWith("Win")
      ? "Con el cursor en el campo, probá Windows + H."
      : "Podés usar el dictado del sistema en el campo de texto."
  });
  root.addEventListener("compass-hide", stopDictation);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopDictation();
  });

  function showHistory(history) {
    historyLabel.textContent = history.length + (history.length === 1 ? " tema" : " temas");
    historyEmpty.hidden = history.length > 0;
    reset.disabled = history.length === 0;
    historyList.replaceChildren(...history.slice().reverse().map((track) => {
      const item = document.createElement("li");
      item.textContent = formatTrack(track);
      return item;
    }));
  }

  async function showCurrent() {
    const track = await readCurrent();
    const title = track?.title || "Sin canción detectada";
    const artist = track?.artist || "";
    if (currentLabel.textContent !== title) currentLabel.textContent = title;
    if (artistLabel.textContent !== artist) artistLabel.textContent = artist;
    const image = track && readCover?.();
    if (image && cover.getAttribute("src") !== image) cover.src = image;
    if (!image) cover.removeAttribute("src");
    cover.hidden = !image;
    return track;
  }

  async function saveLink() {
    let url;
    try {
      url = chatUrl(link.value);
    } catch {
      throw new Error("Pegá el enlace de una conversación de chatgpt.com.");
    }
    const response = await chrome.runtime.sendMessage({ type: "set-conversation", url });
    if (!response?.ok) throw new Error(response?.error || "No se pudo guardar la conversación.");
    showConversation(url);
    return url;
  }

  function showConversation(url) {
    const label = url ? "Conversación vinculada. Elegir otra conversación" : "Elegir otra conversación";
    editConversation.setAttribute("aria-label", label);
    editConversation.title = label;
    editConversation.toggleAttribute("data-linked", Boolean(url));
  }

  async function generate() {
    const direction = intention.value.trim();
    if (!direction) {
      intention.focus();
      throw new Error("Escribí qué rumbo querés darle a la música.");
    }
    const [current, { history = [] }] = await Promise.all([
      showCurrent(),
      chrome.storage.local.get("history")
    ]);
    prompt.value = buildPrompt({ current, history, intention: direction });
    editedPrompt = false;
    await chrome.storage.local.set({ intention: direction });
  }

  root.querySelector("#generate").addEventListener("click", run(generate));
  prompt.addEventListener("input", () => { editedPrompt = true; });

  const editors = [[editPrompt, promptDetails], [editConversation, conversationDetails]];
  for (const [button, editor] of editors) {
    button.addEventListener("click", run(async () => {
      const open = editor.hidden;
      for (const [otherButton, otherEditor] of editors) {
        const expanded = open && editor === otherEditor;
        otherEditor.hidden = !expanded;
        otherButton.setAttribute("aria-expanded", String(expanded));
      }
      if (open && editor === promptDetails && !prompt.value.trim() && intention.value.trim()) await generate();
    }));
  }
  link.addEventListener("change", run(saveLink));

  root.querySelector("#open-chat").addEventListener("click", run(async () => {
    if (!editedPrompt || !prompt.value.trim()) await generate();
    const lastPrompt = prompt.value;
    await copyText(lastPrompt);
    await chrome.storage.local.set({ lastPrompt });
    const response = await chrome.runtime.sendMessage({ type: "open-chat" });
    if (!response?.ok) throw new Error(response?.error || "No se pudo abrir ChatGPT.");
  }));

  reset.addEventListener("click", run(async () => {
    if (!confirm("¿Vaciar el historial de la sesión?")) return;
    const response = await chrome.runtime.sendMessage({ type: "reset" });
    if (!response?.ok) throw new Error(response?.error || "No se pudo vaciar el historial.");
    prompt.value = "";
    editedPrompt = false;
    report("Historial vaciado.");
  }));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.history) showHistory(changes.history.newValue ?? []);
    if (area === "local" && changes.conversation) {
      link.value = changes.conversation.newValue || "";
      showConversation(link.value);
    }
    if (area === "session") showCurrent().catch((error) => report(error.message, true));
  });

  async function initialize() {
    try {
      const { history = [], conversation = "", intention: savedIntention = "" } = await chrome.storage.local.get([
        "history", "conversation", "intention"
      ]);
      showHistory(history);
      link.value = conversation;
      showConversation(conversation);
      intention.value = savedIntention;
      await showCurrent();
    } catch (error) {
      report(error.message, true);
    }
  }
  initialize();
  return () => showCurrent().catch((error) => report(error.message, true));
}

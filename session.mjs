export function chatUrl(value) {
  const candidate = value.trim();
  if (!candidate) return "";
  const url = new URL(candidate);
  if (url.origin !== "https://chatgpt.com" || url.username || url.password
      || !/^\/(?:g\/[a-zA-Z0-9-]+\/)?c\/[a-zA-Z0-9-]+\/?$/.test(url.pathname)) {
    throw new Error("Pegá el enlace de una conversación de chatgpt.com.");
  }
  return url.origin + url.pathname;
}

export function formatTrack(track) {
  return track.artist ? track.title + " — " + track.artist : track.title;
}

export function buildPrompt({ current, history, intention }) {
  const recent = history.slice(-15).map(formatTrack);
  return [
    "Ayudame a elegir los próximos temas para mi sesión de YouTube Music.",
    "",
    "Ahora suena: " + (current ? formatTrack(current) : "sin datos"),
    "Lo que escuché en esta sesión, en orden:",
    recent.length ? recent.map((track) => "- " + track).join("\n") : "Todavía sin canciones registradas.",
    "",
    "Hacia dónde quiero llevar la música: " + intention.trim(),
    "",
    "Si indico una canción de destino, armá una secuencia desde el tema actual y dejá esa canción como último paso. Si solo indico un artista, elegí un tema suyo que encaje como destino.",
    "Elegí la cantidad de temas puente según la distancia entre el punto de partida y el destino. Buscá la secuencia más corta que permita una transición gradual, aunque necesites más de cinco temas. Usá el pulso, la instrumentación, la energía o el groove para conectar cada tema con el anterior. Evitá repetir temas del historial salvo que yo los pida.",
    "Si no indico un destino concreto, sugerime de 3 a 5 canciones que se acerquen al rumbo pedido.",
    "Listá los temas en orden, con cada título y artista en su propia línea. Debajo, explicá en una frase qué conecta ese tema con el anterior y qué cambia."
  ].join("\n");
}

export function searchUrl(query) {
  const url = new URL("https://music.youtube.com/search");
  url.searchParams.set("q", query.trim());
  return url.href;
}

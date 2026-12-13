const compassKeyboardHosts = new WeakSet();

function keepPanelInputPrivate(event) {
  if (event.composedPath().some((target) => compassKeyboardHosts.has(target))) {
    // Leave native editing in the focused field, including Ctrl+V and menu paste.
    event.stopImmediatePropagation();
  }
}

for (const type of ["keydown", "keypress", "keyup", "paste"]) {
  window.addEventListener(type, keepPanelInputPrivate, true);
}

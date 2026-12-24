// ---------- keys for a storyteller at a keyboard: one letter each, never while typing or while a window is open ----------
// when: whether it makes sense right now. Other files may add their own
const KEYS_KEY = 'realmwright.keys', keySeen = s => { const b = $(s); return !!b && !b.disabled && b.offsetParent !== null; }, keyClick = s => () => $(s).click(), KEYS = [
  { k: 'n', name: 'Next turn, while initiative is running', own: 1 },
  { k: 'p', name: "Open the players' screen", when: () => feat('present'), run: () => openPresenter() },
  { k: 'w', name: 'Change the weather', when: () => keySeen('#almanac summary') && feat('weather'), run: () => { $('#almanac details').open = true; const s = $('#weather select'); s.focus(); try { s.showPicker(); } catch { /* older browsers: the arrow keys change it */ } } },
  { k: '/', name: 'Find a place', when: () => keySeen('#find'), run: () => $('#find').focus() },
  { k: 'g', name: 'Open or close the party', when: () => keySeen('#b-party'), run: keyClick('#b-party') },
  { k: 't', name: 'Tilt the map', when: () => keySeen('#b-tilt'), run: keyClick('#b-tilt') },
  { k: '?', name: 'Show this list', when: () => true, run: () => keysOpen() }
];
let keysOn = true; try { keysOn = localStorage.getItem(KEYS_KEY) !== 'off'; } catch { /* storage blocked */ }
function keysOpen() {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog" class="keys"><h2>Keyboard shortcuts</h2><dl>${KEYS.filter(q => q.k !== '?').concat(KEYS.filter(q => q.k === '?')).map(q => `<div><dt><kbd>${q.k.toUpperCase()}</kbd></dt><dd>${q.name}</dd></div>`).join('')}<div><dt><kbd>Ctrl</kbd> <kbd>Z</kbd></dt><dd>Undo</dd></div><div><dt><kbd>Ctrl</kbd> <kbd>S</kbd></dt><dd>Save to a file</dd></div><div><dt><kbd>Esc</kbd></dt><dd>Close what is open</dd></div></dl><label class="check"><input type="checkbox" name="on" ${keysOn ? 'checked' : ''}> Use the single letters</label><div class="end"><button class="btn solid">Done</button></div></form>`;
  $('[name=on]', d).onchange = e => { keysOn = e.target.checked; try { localStorage.setItem(KEYS_KEY, keysOn ? 'on' : 'off'); } catch { /* storage blocked: until the page closes */ } }; d.showModal();
}
addEventListener('keydown', e => {
  if (PLAYER || !keysOn && e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented || !world || building || $('#dlg').open || $('#tour') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) || (document.activeElement || {}).isContentEditable) return;
  const q = KEYS.find(o => o.k === (e.key.length === 1 ? e.key.toLowerCase() : e.key)); if (!q || q.own || q.when && !q.when()) return; e.preventDefault(); q.run();
});

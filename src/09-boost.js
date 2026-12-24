// ---------- hardware acceleration: noticing that the browser draws without the graphics card, and showing where to turn it on ----------
// A page may not change that itself. The card stays out of the way of whatever else is open, and is not shown on phones, where there is no such switch
const BOOST_KEY = 'realmwright.boost';
const BOOST_HOW = {
  Edge: ['edge://settings/system', 'Use graphics acceleration when available'], Chrome: ['chrome://settings/system', 'Use graphics acceleration when available'], Brave: ['brave://settings/system', 'Use graphics acceleration when available'], Opera: ['opera://settings/system', 'Use graphics acceleration when available'],
  Firefox: ['about:preferences#general', 'Use hardware acceleration when available', 'Scroll to Performance and untick "Use recommended performance settings".']
};
// 'on', or 'off' when WebGL is missing or drawn by the processor
function boostState() {
  if (boostState.is) return boostState.is; const open = how => { const c = document.createElement('canvas'); return c.getContext('webgl2', how) || c.getContext('webgl', how); }, shut = gl => { const e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); };
  let gl = null, is = 'off'; try { gl = open({ failIfMajorPerformanceCaveat: true }); if (gl) { const e = /firefox/i.test(navigator.userAgent) ? null : gl.getExtension('WEBGL_debug_renderer_info'); is = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) ? 'off' : 'on'; } } catch { is = 'off'; } finally { shut(gl); }
  return boostState.is = is;
}
const boostPhone = () => /android|iphone|ipad|mobile/i.test(navigator.userAgent) || /mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1;
const boostName = () => { const u = navigator.userAgent; return /edg\//i.test(u) ? 'Edge' : /opr\//i.test(u) ? 'Opera' : navigator.brave ? 'Brave' : /firefox/i.test(u) ? 'Firefox' : /chrome/i.test(u) ? 'Chrome' : ''; };
function boostAsk(asked) {
  const popout = () => { try { return !!(window.opener && window.opener.realmwright); } catch { return false; } }; let e = $('#boost');
  if (!asked) { try { if (localStorage.getItem(BOOST_KEY) || sessionStorage.getItem(BOOST_KEY)) return; } catch { /* storage blocked: ask */ } if (boostPhone() || popout() || boostState() === 'on') return; if ($('#dlg').open) return void setTimeout(boostAsk, 1500); }
  const how = BOOST_HOW[boostName()]; if (e) e.remove(); e = document.createElement('section'); e.id = 'boost'; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Hardware acceleration');
  e.innerHTML = `<h2>Hardware acceleration is off</h2><p>Your browser is drawing without the graphics card, so the map and anything in 3D will be slow and choppy.</p><div data-how hidden>${how ? `<ol><li>Copy this address and paste it into the address bar of a new tab:<span class="row"><code>${how[0]}</code><button type="button" class="btn small" data-b="copy">Copy</button></span></li>${how[2] ? `<li>${how[2]}</li>` : ''}<li>Turn on <b>${how[1]}</b>.</li><li>Close ${boostName()} completely and open it again.</li></ol>` : '<p>Look for "hardware acceleration" or "graphics acceleration" in the settings of your browser, turn it on, and restart the browser.</p>'}<p class="note">Is it on already? Then update the graphics driver of this computer.</p></div>
  <div class="end"><button type="button" class="btn" data-b="never">Don't ask again</button><button type="button" class="btn" data-b="later">Not now</button><button type="button" class="btn solid" data-b="how">Show me how</button></div>`;
  // an open dialog covers everything else on the page, so from the settings the card goes inside it
  ($('#dlg').open ? $('#dlg') : document.body).append(e); const show = () => { $('[data-how]', e).hidden = false; $('[data-b=how]', e).hidden = true; }; if (asked) show();
  e.onclick = async v => { const b = v.target.closest('[data-b]'); if (!b) return; const k = b.dataset.b; if (k === 'how') return show(); if (k === 'copy') { try { await navigator.clipboard.writeText(how[0]); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('code', e)); b.textContent = 'Press Ctrl+C'; } return; } try { (k === 'never' ? localStorage : sessionStorage).setItem(BOOST_KEY, 'off'); } catch { /* storage blocked: it asks again next time */ } e.remove(); };
}

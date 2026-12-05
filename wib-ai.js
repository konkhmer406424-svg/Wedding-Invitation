/* wib-ai.js — ជំនួយការ AI អណ្តែត «មានសំណួរទេ? (AI)» សម្រាប់ Builder
   ប៊ូតុងមូលតូច អូសទៅទីតាំងណាក៏បាន (ចងចាំទីតាំង) ហើយប្រអប់ជជែកក៏អូសបានតាមក្បាលរបស់វា។
   មិនបាំងការងារ៖ ចុចប៊ូតុងម្តងទៀត ឬ Esc ដើម្បីបិទ។ ហៅ Worker /chat ដូចទំព័រ guide។ */
(function(){
"use strict";
if(window.__wibAi) return; window.__wibAi = 1;
var ENDPOINT = "https://wib-translate.konkhmer406424.workers.dev/chat";
var TG = "https://t.me/LTMediakh_bot", KB = "wib-ai-btn", KP = "wib-ai-panel";
var BTN = 44, M = 8, KS = "wib-ai-prefs";

var css = ".wai-btn{position:fixed;z-index:9000;width:"+BTN+"px;height:"+BTN+"px;padding:0;border-radius:50%;border:2px solid #8b5a3c;background:#fff url(logo.png) center/58% no-repeat;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:grab;touch-action:none;opacity:.92;transition:opacity .2s}"
+".wai-btn.pinned{cursor:pointer}"
+".wai-btn:hover,.wai-btn:focus-visible{opacity:1}.wai-btn.drag{cursor:grabbing;opacity:1;transition:none}.wai-btn.snap{transition:left .25s ease,top .25s ease,opacity .2s}"
+".wai-btn::after{content:'AI';position:absolute;right:-5px;top:-5px;background:#b3262e;color:#fff;font:700 9px/1 sans-serif;padding:2px 4px;border-radius:8px}"
+".wai-panel{position:fixed;z-index:9001;width:min(92vw,350px);height:min(62vh,440px);display:none;flex-direction:column;background:#fff;color:#2b2418;border:1px solid #e6dcc3;border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.28);overflow:hidden;font-family:inherit}"
+".wai-panel.open{display:flex}.wai-h{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 12px;background:#8b5a3c;color:#fff;font-weight:700;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}"
+".wai-h small{font-weight:400;opacity:.8;font-size:11px}.wai-h button{background:none;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 4px}"
+".wai-msgs{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px;background:#fbf8f1}"
+".wai-m{max-width:88%;padding:7px 11px;border-radius:13px;font-size:14.5px;line-height:1.7;white-space:pre-wrap;word-break:break-word}"
+".wai-m.u{align-self:flex-end;background:#8b5a3c;color:#fff}.wai-m.a{align-self:flex-start;background:#f3e9cf}"
+".wai-f{display:flex;gap:8px;padding:9px;border-top:1px solid #e6dcc3;background:#fff}"
+".wai-f input{flex:1;min-width:0;padding:8px 12px;border:1px solid #e6dcc3;border-radius:999px;font:inherit;font-size:16px;color:#2b2418;background:#fff}"
+".wai-f button{padding:8px 15px;border:0;border-radius:999px;background:#8b5a3c;color:#fff;font:inherit;font-weight:700;cursor:pointer}.wai-f button:disabled{opacity:.5}"
+".wai-h .wai-ic{font-size:15px;opacity:.95}.wai-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9100;max-width:min(92vw,380px);padding:9px 15px;border-radius:14px;background:#2b2418;color:#fff;font:13px/1.6 sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);text-align:center}"
+"@media print{.wai-btn,.wai-panel{display:none!important}}";

function el(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt) e.textContent = txt; return e; }
function load(k){ try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } }
function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

function init(){
  var prefs = { show: true, pin: false }, sv = load(KS); if(sv && typeof sv === "object"){ if(sv.show === false) prefs.show = false; if(sv.pin === true) prefs.pin = true; }
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var btn = el("button", "wai-btn"); btn.type = "button"; btn.setAttribute("aria-label", "មានសំណួរទេ? (AI) — អូសដើម្បីផ្លាស់ទី"); btn.title = "មានសំណួរទេ? (AI) — អូសបាន";
  var panel = el("div", "wai-panel"); panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "មានសំណួរទេ? (AI)");
  var head = el("div", "wai-h"), ht = el("span", "", "មានសំណួរទេ? (AI) "); ht.appendChild(el("small", "", "អូសក្បាលនេះបាន"));
  var x = el("button", "", "×"); x.type = "button"; x.setAttribute("aria-label", "បិទ");
  var pinB = el("button", "wai-ic", "📍"); pinB.type = "button";
  var hideB = el("button", "wai-ic", "🙈"); hideB.type = "button"; hideB.title = "លាក់ប៊ូតុង AI"; hideB.setAttribute("aria-label", "លាក់ប៊ូតុង AI");
  var tools = el("span"); tools.style.cssText = "display:flex;align-items:center;gap:2px;";
  tools.appendChild(pinB); tools.appendChild(hideB); tools.appendChild(x);
  head.appendChild(ht); head.appendChild(tools);
  var msgs = el("div", "wai-msgs"), form = el("div", "wai-f");
  var q = el("input"); q.type = "text"; q.maxLength = 400; q.placeholder = "វាយសំណួរ..."; q.autocomplete = "off";
  var send = el("button", "", "ផ្ញើ"); send.type = "button"; form.appendChild(q); form.appendChild(send);
  panel.appendChild(head); panel.appendChild(msgs); panel.appendChild(form);
  document.body.appendChild(btn); document.body.appendChild(panel);

  function place(e, p){ e.style.left = p.x + "px"; e.style.top = p.y + "px"; }
  function fit(e, p, w, h){ return { x: clamp(p.x, M, Math.max(M, innerWidth - w - M)), y: clamp(p.y, M, Math.max(M, innerHeight - h - M)) }; }
  var bp = load(KB) || { x: innerWidth - BTN - 14, y: innerHeight - BTN - 100 };
  bp = fit(btn, bp, BTN, BTN); place(btn, bp);
  var pp = load(KP);

  /* ---------- ការកំណត់៖ បង្ហាញ/លាក់ · ជាប់លើអេក្រង់ (ចាក់សោទីតាំង) ---------- */
  var toastT = null;
  function toast(msg){
    var d = document.querySelector(".wai-toast") || document.body.appendChild(el("div", "wai-toast"));
    d.textContent = msg; d.style.display = "";
    clearTimeout(toastT); toastT = setTimeout(function(){ d.style.display = "none"; }, 4200);
  }
  function applyPrefs(){
    btn.style.display = prefs.show ? "" : "none";
    if(!prefs.show) closePanel();
    btn.classList.toggle("pinned", !!prefs.pin);
    btn.title = prefs.pin ? "មានសំណួរទេ? (AI) — ជាប់លើអេក្រង់" : "មានសំណួរទេ? (AI) — អូសបាន";
    pinB.textContent = prefs.pin ? "📌" : "📍";
    pinB.title = prefs.pin ? "ជាប់លើអេក្រង់ — ចុចដើម្បីអូសបានវិញ" : "ចុចដើម្បីចាក់សោទីតាំង (ជាប់លើអេក្រង់)";
    var s = document.getElementById("aiShow"), p = document.getElementById("aiPin");
    if(s) s.checked = !!prefs.show; if(p) p.checked = !!prefs.pin;
    if(prefs.show){ bp = fit(btn, bp, BTN, BTN); place(btn, bp); }
    try{ document.dispatchEvent(new CustomEvent("wib:ai-prefs", { detail: { show: !!prefs.show, pin: !!prefs.pin } })); }catch(e){}
  }
  function setPrefs(o){
    if(o.show != null) prefs.show = !!o.show;
    if(o.pin != null) prefs.pin = !!o.pin;
    save(KS, prefs); applyPrefs();
  }
  function resetPos(){
    try{ localStorage.removeItem(KB); localStorage.removeItem(KP); }catch(e){}
    pp = null; bp = { x: innerWidth - BTN - 14, y: innerHeight - BTN - 100 }; bp = fit(btn, bp, BTN, BTN); place(btn, bp);
    if(panel.classList.contains("open")){ closePanel(); openPanel(); }
  }
  pinB.addEventListener("click", function(){ setPrefs({ pin: !prefs.pin }); });
  hideB.addEventListener("click", function(){ setPrefs({ show: false }); toast("ជំនួយ AI ត្រូវបានលាក់ · បើកមកវិញ៖ Dock ខាងឆ្វេង → ⚙️ ផ្សេងៗ → 🤖 ជំនួយ AI។"); });
  document.addEventListener("change", function(e){
    var id = e.target && e.target.id;
    if(id === "aiShow") setPrefs({ show: e.target.checked });
    else if(id === "aiPin") setPrefs({ pin: e.target.checked });
  });
  document.addEventListener("click", function(e){
    if(e.target && e.target.id === "aiReset"){ resetPos(); setPrefs({ show: true }); }
  });
  window.WIB_AI = { get: function(){ return { show: prefs.show, pin: prefs.pin }; }, set: setPrefs, reset: resetPos };

  function openPanel(){
    panel.classList.add("open");
    var w = panel.offsetWidth, h = panel.offsetHeight;
    var p = pp;
    if(!p){
      var r = btn.getBoundingClientRect();
      p = { x: r.left + BTN / 2 - w / 2, y: r.top - h - 10 };
      if(p.y < M) p.y = r.bottom + 10;
    }
    p = fit(panel, p, w, h); place(panel, p);
    if(!msgs.childNodes.length) add("a", "សួស្តី! សួរខ្ញុំអំពីការប្រើ Builder បាន។ ឧ. «ដាក់ចម្រៀងយ៉ាងម៉េច?» អូសប៊ូតុង ឬក្បាលប្រអប់នេះ ទៅកន្លែងដែលមិនបាំងការងារ · 📍 ចុចដើម្បីចាក់សោទីតាំង · 🙈 ចុចដើម្បីលាក់។");
    q.focus({ preventScroll: true });
  }
  function closePanel(){ panel.classList.remove("open"); }
  function toggle(){ panel.classList.contains("open") ? closePanel() : openPanel(); }

  function drag(handle, target, w, h, onEnd, isBtn){
    var sx, sy, ox, oy, moved, id = null;
    handle.addEventListener("pointerdown", function(e){
      if(e.button !== undefined && e.button !== 0) return;
      if(e.target.closest && e.target.closest("button") && handle !== btn) return;
      id = e.pointerId; moved = false; sx = e.clientX; sy = e.clientY;
      var r = target.getBoundingClientRect(); ox = r.left; oy = r.top;
      try{ handle.setPointerCapture(id); }catch(_){}
    });
    handle.addEventListener("pointermove", function(e){
      if(id !== e.pointerId) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if(prefs.pin) return;   // ជាប់លើអេក្រង់ = ចាក់សោទីតាំង
      if(!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      if(!moved){ moved = true; if(isBtn){ btn.classList.remove("snap"); btn.classList.add("drag"); } }
      var p = fit(target, { x: ox + dx, y: oy + dy }, target.offsetWidth, target.offsetHeight); place(target, p);
      e.preventDefault();
    });
    function end(e){
      if(id !== e.pointerId) return; id = null;
      try{ handle.releasePointerCapture(e.pointerId); }catch(_){}
      if(isBtn) btn.classList.remove("drag");
      onEnd(moved);
    }
    handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
  }
  drag(btn, btn, BTN, BTN, function(moved){
    if(!moved){ toggle(); return; }
    var r = btn.getBoundingClientRect(), nx = (r.left + BTN / 2 < innerWidth / 2) ? 10 : innerWidth - BTN - 10;
    btn.classList.add("snap"); place(btn, { x: nx, y: clamp(r.top, M, innerHeight - BTN - M) });
    bp = { x: nx, y: clamp(r.top, M, innerHeight - BTN - M) }; save(KB, bp);
  }, true);
  btn.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); toggle(); } });
  drag(head, panel, 0, 0, function(moved){ if(moved){ var r = panel.getBoundingClientRect(); pp = { x: r.left, y: r.top }; save(KP, pp); } }, false);
  x.addEventListener("click", closePanel);
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && panel.classList.contains("open")) closePanel(); });
  window.addEventListener("resize", function(){
    bp = fit(btn, bp, BTN, BTN); place(btn, bp);
    if(panel.classList.contains("open")){ var p = fit(panel, { x: panel.offsetLeft, y: panel.offsetTop }, panel.offsetWidth, panel.offsetHeight); place(panel, p); }
  });

  function add(c, t){ var d = el("div", "wai-m " + c, t); msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; }
  function tg(d){ d.textContent = "ជំនួយ AI មិនអាចប្រើបានពេលនេះទេ។ សូមសួរ Team តាម Telegram៖ "; var a = el("a", "", "@LTMediakh_bot"); a.href = TG; a.target = "_blank"; a.rel = "noopener"; d.appendChild(a); }
  var turns = [], busy = false;
  async function go(){
    var t = q.value.trim(); if(!t || busy) return;
    q.value = ""; add("u", t); var b = add("a", "កំពុងគិត...");
    busy = true; send.disabled = true; turns.push({ role: "user", content: t });
    try{
      var r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: turns.slice(-8) }) });
      if(r.status === 429){ turns.pop(); b.textContent = "សំណួរច្រើនពេក សូមព្យាយាមម្តងទៀតបន្តិចក្រោយ។"; }
      else if(!r.ok){ throw new Error("http " + r.status); }
      else{ var d = await r.json(); var txt = (d && d.reply) || ""; if(!txt) throw new Error("empty"); b.textContent = txt; turns.push({ role: "assistant", content: txt }); }
    }catch(e){ turns.pop(); tg(b); }
    busy = false; send.disabled = false; msgs.scrollTop = msgs.scrollHeight;
  }
  send.addEventListener("click", go);
  applyPrefs();
  q.addEventListener("keydown", function(e){ if(e.key === "Enter" && !e.isComposing) go(); });
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

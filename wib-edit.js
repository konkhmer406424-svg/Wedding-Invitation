/* wib-edit.js — កែដោយចុចផ្ទាល់លើ Preview (Click-to-edit on the live preview)

   ដំណាក់កាលទី ១ : ចុចលើអត្ថបទក្នុង Preview (ឈ្មោះ អាសយដ្ឋាន ម៉ោង ឪពុកម្តាយ កម្មវិធី ទំនាក់ទំនង …) → ប្រអប់កែនៅខាងក្រោម Preview
   ដំណាក់កាលទី ២ : អូសចំណុចផ្តោតរូបគម្រប · អូសជ្រុងត្រាដើម្បីប្តូរទំហំ · ជ្រើសចលនា/ឥទ្ធិពលអត្ថបទ · ប៊ូតុងលោតទៅ ស៊ុម/ពុម្ពអក្សរ/ផ្ទៃ

   របៀបដំណើរការ:
   • renderInvitation() ដាក់កូដផ្នែក iframe (wibEditRuntime) តែក្នុង Preview (s.__preview) — ទំព័រ Publish / Link ភ្ញៀវមិនមានទេ។
   • iframe ផ្ញើសារ postMessage មកទំព័រមេ ហើយទំព័រមេកែ state រួចហៅ scheduleUpdate() ដូចពេលវាយក្នុង Panel។
   • wibSetPreview_() រក្សាទីតាំង scroll នៃ Preview ពេល Preview ត្រូវគូរឡើងវិញ។ */

var WIB_ED = { on: true, sel: null, rec: null, dirty: {}, secSel: null, scrollSec: null };
try{ if(localStorage.getItem("wib-edit-on") === "0") WIB_ED.on = false; }catch(e){}

/* តួនាទីធាតុដែលអាចចុច/រំកិល៖ [role, CSS selector] — ប្រើរួមគ្នាទាំង Preview និងទំព័រ Publish */
var WIB_ROLES_ = [
  ["namesBoth", ".hero h1.names:not(.names-g):not(.names-b)"],
  ["groomName", ".hero .names-g"],
  ["brideName", ".hero .names-b"],
  ["eyebrow", ".hero .eyebrow"],
  ["heroTitle", ".hero-title"],
  ["welcomeText", ".hero-invite"],
  ["welcomeText", ".welcome:not(.thanks-note) > p"],
  ["thanksText", ".thanks-note > p"],
  ["eventDate", ".hero-date"],
  ["venueName", ".venue-name"],
  ["venueAddr", ".venue-addr"],
  ["host", ".host-line"],
  ["hostsPlain", ".hosts:not(.hosts-split)"],
  ["tlTime", ".tl-time"],
  ["tlName", ".tl-name"],
  ["contactName", ".contact-name"]
];

/* ======================================================================
   ដំណាក់កាលទី ៣ — ទីតាំង/ទំហំសេរី (state.pos["role:index"] = {x, y, s})
   x, y = % នៃទទឹងទំព័រ (អតិបរមា 680px) · s = មាត្រដ្ឋាន។ ប្រើ CSS translate/scale ដាច់ដោយឡែក
   ដូច្នេះមិនប៉ះពាល់ transform របស់ចលនា។ ដំណើរការទាំងក្នុង Preview និងទំព័រ Publish។
   ====================================================================== */
function wibPosRuntime(cfg){
  var roles = cfg.roles || [];
  var api = window.WIB_POSAPI = {};
  api.pos = JSON.parse(JSON.stringify(cfg.pos || {}));
  api.unit = function(){ return Math.min(window.innerWidth, 680) / 100; };
  api.get = function(pid){
    var p = api.pos[pid];
    return p ? { x: Number(p.x) || 0, y: Number(p.y) || 0, s: Number(p.s) || 1 } : { x: 0, y: 0, s: 1 };
  };
  function setStyle(el, p){
    if(!el) return;
    if(!p || (!p.x && !p.y && p.s === 1)){
      el.style.removeProperty("translate"); el.style.removeProperty("scale"); return;
    }
    try{ if(getComputedStyle(el).display === "inline") el.style.display = "inline-block"; }catch(e){}
    var u = "min(100vw,680px)";
    el.style.setProperty("translate", "calc(" + u + " * " + (p.x / 100) + ") calc(" + u + " * " + (p.y / 100) + ")");
    el.style.setProperty("scale", String(p.s));
  }
  function applyOne(pid, p){
    var parts = String(pid).split(":"), role = parts[0], i = parseInt(parts[1], 10);
    if(!(i >= 0)) return;
    var secs = document.querySelectorAll(".lang-section");
    for(var a = 0; a < secs.length; a++){
      for(var b = 0; b < roles.length; b++){
        if(roles[b][0] !== role) continue;
        setStyle(secs[a].querySelectorAll(roles[b][1])[i], p);
      }
    }
  }
  api.set = function(pid, p){
    if(!p.x && !p.y && p.s === 1) delete api.pos[pid]; else api.pos[pid] = p;
    applyOne(pid, p);
  };
  Object.keys(api.pos).forEach(function(pid){ applyOne(pid, api.get(pid)); });
}

/* ហៅពី renderInvitation() — Preview ជានិច្ច · ទំព័រ Publish តែពេលមានទីតាំងកំណត់ */
function wibPosHtml_(s){
  var pos = (s && s.pos && typeof s.pos === "object") ? s.pos : {};
  if(!Object.keys(pos).length && !(s && s.__preview)) return "";
  var cfg = JSON.stringify({ roles: WIB_ROLES_, pos: pos }).replace(/</g, "\\u003c");
  return "<script>(" + wibPosRuntime.toString() + ")(" + cfg + ");<\/script>";
}

/* ======================================================================
   ផ្នែក A — កូដដែលដំណើរការ "ក្នុង" iframe (បម្លែងជាអក្សរ ហើយបញ្ចូលក្នុងទំព័រ Preview)
   ហាមប្រើអថេរពីខាងក្រៅ function នេះ។
   ====================================================================== */
function wibEditRuntime(cfg){
  var ROLES = cfg.roles || [];
  var on = !!cfg.on, hoverEl = null, selEl = null;

  function langOf(el){
    var s = el.closest(".lang-section");
    return (s && s.classList.contains("lang-en")) ? "en" : "km";
  }
  function match(t){
    for(var i = 0; i < ROLES.length; i++){
      var el = t.closest(ROLES[i][1]);
      if(el) return { role: ROLES[i][0], sel: ROLES[i][1], el: el };
    }
    return null;
  }
  function indexOf(m){
    return Array.prototype.indexOf.call(document.querySelectorAll(m.sel), m.el);
  }
  function mark(el, cls){
    var olds = document.querySelectorAll("." + cls);
    for(var i = 0; i < olds.length; i++) olds[i].classList.remove(cls);
    if(el) el.classList.add(cls);
  }

  document.addEventListener("mouseover", function(e){
    if(!on || !e.target || !e.target.closest) return;
    var m = match(e.target);
    hoverEl = m ? m.el : null;
    mark(hoverEl, "wib-ed-hover");
  }, true);
  document.addEventListener("mouseout", function(e){
    if(e.relatedTarget === null) mark(null, "wib-ed-hover");
  }, true);

  /* ---- ផ្នែក (section[data-nav]) ៖ ចុចលើក្បាលពាក្យ ឬកន្លែងទទេ → រំកិលឡើង/ចុះ + កែក្បាលពាក្យ ---- */
  function secOf(el){ var s = el.closest("section[data-nav]"); return (s && s.getAttribute("data-nav") !== "home") ? s : null; }
  function presentKeys(secEl){
    var ls = secEl.closest(".lang-section"); if(!ls) return [];
    return Array.prototype.map.call(ls.querySelectorAll("section[data-nav]"), function(x){ return x.getAttribute("data-nav"); }).filter(function(k){ return k !== "home"; });
  }
  function markSec(el){ mark(el, "wib-ed-secsel"); }
  document.addEventListener("click", function(e){
    if(!on || !e.target || !e.target.closest) return;
    if(e.target.closest(".wib-ed-ui")) return;
    var m = match(e.target);
    var secEl = secOf(e.target);
    if(!m){
      /* រូប Pre-wedding (ក្នុង Gallery ឬគូស៊ុម) → ពង្រីក/រំកិល · រូបគម្រប → ពង្រីក/រំកិល/បិទ */
      var pf = e.target.closest(".ly-pair .ly-pf"), gi = e.target.closest(".gallery-item");
      if(pf || (gi && gi.querySelector("img"))){
        var ls0 = (pf || gi).closest(".lang-section");
        var list0 = ls0 ? ls0.querySelectorAll(pf ? ".ly-pair .ly-pf" : ".gallery-item") : [];
        e.preventDefault(); e.stopPropagation();
        parent.postMessage({ wibEdit: 1, type: "photo", i: Array.prototype.indexOf.call(list0, pf || gi) }, "*");
        return;
      }
      if(!secEl && e.target.closest(".hero.has-cover, .ly-pf")){
        e.preventDefault(); e.stopPropagation();
        parent.postMessage({ wibEdit: 1, type: "cover" }, "*");
        return;
      }
      if(!secEl) return;
      if(!e.target.closest(".section-title") && e.target.closest("a,button,input,select,textarea,video,iframe,label,summary")) return;
      e.preventDefault(); e.stopPropagation();
      selEl = null; hideHandles(); mark(null, "wib-ed-sel"); markSec(secEl);
      var h = secEl.querySelector(".section-title");
      parent.postMessage({ wibEdit: 1, type: "sec", key: secEl.getAttribute("data-nav"), lang: langOf(secEl), hasTitle: !!h, title: h ? (h.textContent || "").replace(/\u200b/g, "").trim() : "", present: presentKeys(secEl) }, "*");
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    selEl = m.el;
    mark(m.el, "wib-ed-sel");
    markSec(secEl);
    var txt = (m.el.textContent || "").replace(/\u200b/g, "").trim();
    var pid = pidFor(m.sel, m.el, m.role);
    showHandles(pid);
    parent.postMessage({ wibEdit: 1, type: "pick", role: m.role, lang: langOf(m.el), idx: indexOf(m), pid: pid, text: txt, sec: secEl ? secEl.getAttribute("data-nav") : "", present: secEl ? presentKeys(secEl) : [] }, "*");
  }, true);

  /* ---- ចំណុចអូស: ✥ រំកិល · ◢ ប្តូរទំហំ (ដំណាក់កាលទី ៣) ---- */
  var P = window.WIB_POSAPI || null, hMove = null, hScale = null, selPid = null;
  function pidFor(sel, el, role){
    var sec = el.closest(".lang-section"); if(!sec) return null;
    var i = Array.prototype.indexOf.call(sec.querySelectorAll(sel), el);
    return i < 0 ? null : role + ":" + i;
  }
  function r1(n){ return Math.round(n * 10) / 10; }
  function hideHandles(){
    if(hMove){ hMove.remove(); hScale.remove(); }
    hMove = hScale = null; selPid = null;
  }
  function place(){
    if(!hMove || !selEl) return;
    var r = selEl.getBoundingClientRect();
    hMove.style.left = Math.max(2, r.left - 13) + "px"; hMove.style.top = Math.max(2, r.top - 13) + "px";
    hScale.style.left = Math.min(window.innerWidth - 28, r.right - 13) + "px"; hScale.style.top = (r.bottom - 13) + "px";
    requestAnimationFrame(place);
  }
  function mkHandle(cls, txt, title, mode){
    var h = document.createElement("span");
    h.className = "wib-ed-ui wib-ed-hd " + cls; h.textContent = txt; h.title = title;
    document.body.appendChild(h);
    h.addEventListener("pointerdown", function(e){
      if(!P || !selPid || !selEl) return;
      var r = selEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      h._g = { p0: P.get(selPid), x0: e.clientX, y0: e.clientY, u: P.unit(), cx: cx, cy: cy, d0: Math.max(10, Math.sqrt(Math.pow(e.clientX - cx, 2) + Math.pow(e.clientY - cy, 2))) };
      try{ h.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault(); e.stopPropagation();
    });
    h.addEventListener("pointermove", function(e){
      var g = h._g; if(!g) return;
      var p = { x: g.p0.x, y: g.p0.y, s: g.p0.s };
      if(mode === "move"){
        p.x = r1(g.p0.x + (e.clientX - g.x0) / g.u); p.y = r1(g.p0.y + (e.clientY - g.y0) / g.u);
        p.x = Math.max(-100, Math.min(100, p.x)); p.y = Math.max(-100, Math.min(100, p.y));
      }else{
        var d = Math.sqrt(Math.pow(e.clientX - g.cx, 2) + Math.pow(e.clientY - g.cy, 2));
        p.s = Math.max(0.3, Math.min(4, Math.round(g.p0.s * d / g.d0 * 100) / 100));
      }
      h._p = p; P.set(selPid, p);
    });
    function end(){
      var g = h._g; h._g = null;
      if(g && h._p){
        var p = P.get(selPid);
        parent.postMessage({ wibEdit: 1, type: "pos", pid: selPid, x: p.x, y: p.y, s: p.s }, "*");
      }
      h._p = null;
    }
    h.addEventListener("pointerup", end);
    h.addEventListener("pointercancel", end);
    h.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); });
    return h;
  }
  function showHandles(pid){
    hideHandles();
    if(!P || !pid || !selEl) return;
    selPid = pid;
    hMove = mkHandle("wib-ed-hd-move", "✥", "អូសដើម្បីរំកិល", "move");
    hScale = mkHandle("wib-ed-hd-scale", "◢", "អូសដើម្បីប្តូរទំហំ", "scale");
    place();
  }

  /* ចាប់យកការជ្រើសពីមុន (ក្រោយ Preview គូរឡើងវិញ) */
  if(cfg.sel){
    for(var i = 0; i < ROLES.length; i++){
      if(ROLES[i][0] === cfg.sel.role){
        var list = document.querySelectorAll(ROLES[i][1]);
        if(list[cfg.sel.idx]){ selEl = list[cfg.sel.idx]; selEl.classList.add("wib-ed-sel"); if(cfg.sel.pid) showHandles(cfg.sel.pid); break; }
      }
    }
  }

  if(cfg.secSel && cfg.secSel.key){
    var rootEl = document.getElementById("section-" + (cfg.secSel.lang === "en" ? "en" : "km"));
    var se = rootEl ? rootEl.querySelector('section[data-nav="' + cfg.secSel.key + '"]') : null;
    if(se) markSec(se);
  }

  /* ---- ចំណុចផ្តោតរូបគម្រប (អូស) ---- */
  var heroes = document.querySelectorAll(".hero.has-cover:not(.cover-art)");
  Array.prototype.forEach.call(heroes, function(h){
    var m = document.createElement("div");
    m.className = "wib-ed-ui wib-ed-focus";
    m.title = "អូសដើម្បីប្តូរចំណុចផ្តោតនៃរូបគម្រប";
    m.innerHTML = "<i></i>";
    h.appendChild(m);
    var drag = false;
    function move(e){
      var r = h.getBoundingClientRect();
      if(!r.width || !r.height) return;
      var x = Math.max(0, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100)));
      var y = Math.max(0, Math.min(100, Math.round((e.clientY - r.top) / r.height * 100)));
      Array.prototype.forEach.call(heroes, function(o){
        o.style.setProperty("--fx", x + "%");
        o.style.setProperty("--fy", y + "%");
      });
      m._x = x; m._y = y;
    }
    m.addEventListener("pointerdown", function(e){
      drag = true; m._x = null;
      try{ m.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault(); e.stopPropagation();
    });
    m.addEventListener("pointermove", function(e){ if(drag) move(e); });
    function end(){
      if(!drag) return; drag = false;
      if(m._x != null) parent.postMessage({ wibEdit: 1, type: "focus", x: m._x, y: m._y }, "*");
    }
    m.addEventListener("pointerup", end);
    m.addEventListener("pointercancel", end);
    m.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); });
  });

  /* ---- ទំហំត្រានៅអេក្រង់ដំបូង (អូសជ្រុង) ---- */
  var oc = document.getElementById("openCover");
  var wrap = oc ? oc.querySelector(".oc-sealwrap") : null;
  if(wrap){
    var hd = document.createElement("span");
    hd.className = "wib-ed-ui wib-ed-seal-h";
    hd.title = "អូសដើម្បីប្តូរទំហំត្រា";
    wrap.appendChild(hd);
    var dr = false, size = 0;
    hd.addEventListener("pointerdown", function(e){
      dr = true; size = 0;
      try{ hd.setPointerCapture(e.pointerId); }catch(err){}
      e.preventDefault(); e.stopPropagation();
    });
    hd.addEventListener("pointermove", function(e){
      if(!dr) return;
      var r = wrap.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var d = Math.sqrt(Math.pow(e.clientX - cx, 2) + Math.pow(e.clientY - cy, 2));
      size = Math.max(40, Math.min(220, Math.round(d * 1.4142)));
      wrap.style.setProperty("--seal-size", size + "px");
    });
    function endSeal(){
      if(!dr) return; dr = false;
      if(size) parent.postMessage({ wibEdit: 1, type: "seal", size: size }, "*");
    }
    hd.addEventListener("pointerup", endSeal);
    hd.addEventListener("pointercancel", endSeal);
    hd.addEventListener("click", function(e){ e.stopPropagation(); e.preventDefault(); });
  }

  /* ---- បើក/បិទរបៀបកែ ពីទំព័រមេ ---- */
  function applyMode(){
    document.documentElement.classList.toggle("wib-ed-on", on);
    if(!on){ mark(null, "wib-ed-hover"); mark(null, "wib-ed-sel"); mark(null, "wib-ed-secsel"); hideHandles(); }
  }
  window.addEventListener("message", function(e){
    if(e.source !== parent || !e.data) return;
    if(e.data.wibEditCmd === "mode"){ on = !!e.data.on; applyMode(); }
    if(e.data.wibEditCmd === "clear"){ mark(null, "wib-ed-sel"); mark(null, "wib-ed-secsel"); hideHandles(); }
  });
  applyMode();
}

/* CSS សម្រាប់ផ្នែកខាងក្នុង iframe */
var WIB_ED_CSS = ""
  + "html.wib-ed-on .wib-ed-hover{outline:2px dashed #C9A24B;outline-offset:3px;cursor:pointer;}"
  + "html.wib-ed-on .wib-ed-sel{outline:2px solid #C9A24B;outline-offset:3px;}"
  + "html.wib-ed-on section.wib-ed-secsel{outline:2px dashed #C9A24B;outline-offset:-6px;}"
  + ".wib-ed-focus,.wib-ed-seal-h,.wib-ed-hd{display:none;}"
  + "html.wib-ed-on .wib-ed-hd{display:flex;align-items:center;justify-content:center;position:fixed;width:26px;height:26px;border-radius:50%;background:#C9A24B;color:#fff;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.55);font:700 13px/1 sans-serif;z-index:2147483000;touch-action:none;user-select:none;-webkit-user-select:none;}"
  + "html.wib-ed-on .wib-ed-hd-move{cursor:move;}html.wib-ed-on .wib-ed-hd-scale{cursor:nwse-resize;}"
  + "html.wib-ed-on .wib-ed-focus{display:block;position:absolute;left:var(--fx,50%);top:var(--fy,35%);width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.55),0 2px 10px rgba(0,0,0,.5);background:rgba(201,162,75,.38);z-index:30;cursor:grab;touch-action:none;}"
  + "html.wib-ed-on .wib-ed-focus:active{cursor:grabbing;}"
  + ".wib-ed-focus i{position:absolute;inset:0;}"
  + ".wib-ed-focus i:before,.wib-ed-focus i:after{content:'';position:absolute;background:#fff;box-shadow:0 0 2px rgba(0,0,0,.7);}"
  + ".wib-ed-focus i:before{left:50%;top:5px;bottom:5px;width:2px;margin-left:-1px;}"
  + ".wib-ed-focus i:after{top:50%;left:5px;right:5px;height:2px;margin-top:-1px;}"
  + "html.wib-ed-on .wib-ed-seal-h{display:block;position:absolute;right:-8px;bottom:-8px;width:24px;height:24px;border-radius:50%;background:#C9A24B;border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.5);cursor:nwse-resize;z-index:9;touch-action:none;}";

/* ហៅពី renderInvitation() — មានតែក្នុង Preview */
function wibEditHtml_(s){
  if(!s || !s.__preview) return "";
  var cfg = JSON.stringify({ on: !!WIB_ED.on, sel: s.__editSel || null, secSel: s.__editSec || null, roles: WIB_ROLES_ }).replace(/</g, "\\u003c");
  return "<style>" + WIB_ED_CSS + "</style><script>(" + wibEditRuntime.toString() + ")(" + cfg + ");<\/script>";
}

/* ======================================================================
   ផ្នែក B — ទំព័រមេ (builder)
   ====================================================================== */

/* គូរ Preview ឡើងវិញ ហើយរក្សាទីតាំង scroll */
function wibSetPreview_(html){
  var f = document.getElementById("frame");
  if(!f) return;
  var y = 0, oldDoc = null;
  try{ oldDoc = f.contentDocument; y = (f.contentWindow && f.contentWindow.pageYOffset) || 0; }catch(e){}
  f.srcdoc = html;
  if(!(y > 0)) return;
  function restore(){
    try{
      var d = f.contentDocument, w = f.contentWindow;
      if(!d || d === oldDoc) return false;
      if(d.getElementById("openCover")) return true;   // អេក្រង់បើកកំពុងបង្ហាញ → ចាប់ពីលើ
      w.scrollTo(0, y);
      if(WIB_ED.scrollSec){ try{ var ss = d.querySelector('#section-' + WIB_ED.scrollSec.lang + ' section[data-nav="' + WIB_ED.scrollSec.key + '"]'); if(ss) ss.scrollIntoView({ block: "center" }); }catch(e){} WIB_ED.scrollSec = null; }
      return true;
    }catch(e){ return true; }
  }
  var n = 0, poll = setInterval(function(){
    n++;
    var d = null; try{ d = f.contentDocument; }catch(e){}
    if(n > 60){ clearInterval(poll); return; }
    if(d && d !== oldDoc && d.readyState !== "loading"){ clearInterval(poll); restore(); }
  }, 40);
  var onLoad = function(){ f.removeEventListener("load", onLoad); restore(); };
  f.addEventListener("load", onLoad);
}

(function wibEditParent(){
  var KM_LABEL = {
    groomName: "ឈ្មោះកូនកម្លោះ", brideName: "ឈ្មោះកូនក្រមុំ", eyebrow: "ពាក្យអញ្ជើញខ្លី",
    heroTitle: "ចំណងជើងធំ", welcomeText: "អត្ថបទអញ្ជើញ", thanksText: "សេចក្តីថ្លែងអំណរគុណ",
    venueName: "ឈ្មោះកន្លែង", venueAddr: "អាសយដ្ឋាន",
    host1F: "ឪពុកកូនកម្លោះ", host1M: "ម្តាយកូនកម្លោះ", host2F: "ឪពុកកូនក្រមុំ", host2M: "ម្តាយកូនក្រមុំ"
  };
  var MULTI = { welcomeText: 1, thanksText: 1 };
  var HOST_KEYS = ["host1F", "host1M", "host2F", "host2M"];
  var QUICK = ["color", "font", "anim", "tfx", "frame", "bg"];   // លំដាប់ដូចក្នុង Builder
  var classic = false;   // true = បង្ហាញ Builder ពេញដូចដើម
  try{ classic = localStorage.getItem("wib-classic") === "1"; }catch(e){}

  function $id(id){ return document.getElementById(id); }
  function norm(v){ return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }
  function nz(a, b){ return (a != null && String(a).trim() !== "") ? a : b; }

  /* ---------- CSS ---------- */
  var st = document.createElement("style");
  st.textContent = ""
    + ".preview-col{position:relative;}"
    + ".wib-ed-chip{position:absolute;left:14px;bottom:14px;z-index:40;width:40px;height:40px;border-radius:50%;border:1.5px solid var(--b-accent,#B8912E);background:var(--b-panel,#fff);color:var(--b-accent,#B8912E);font-size:18px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.18);}"
    + ".wib-ed-chip.on{background:var(--b-accent,#B8912E);color:var(--b-accent-ink,#fff);}"
    + ".wib-ed-sheet{position:fixed;left:0;top:0;width:min(94vw,420px);z-index:60;margin:0;background:var(--b-panel,#fff);color:var(--b-ink,#222);border:1px solid var(--b-line,#ddd);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.28);padding:12px 14px;max-height:62vh;overflow:auto;}"
    + ".wib-ed-sheet[hidden]{display:none;}"
    + ".wes-head{display:flex;align-items:center;gap:8px;margin-bottom:8px;cursor:grab;touch-action:none;user-select:none;}"
    + ".wes-head b{font-size:14px;flex:1;min-width:0;}"
    + ".wes-btn{border:1px solid var(--b-line,#ddd);background:transparent;color:inherit;border-radius:999px;padding:5px 11px;font:inherit;font-size:12.5px;cursor:pointer;}"
    + ".wes-btn:hover{border-color:var(--b-accent,#B8912E);color:var(--b-accent,#B8912E);}"
    + ".wes-f{margin:0 0 8px;}"
    + ".wes-f label{display:block;font-size:12px;opacity:.75;margin-bottom:3px;}"
    + ".wes-f input,.wes-f textarea,.wes-fx select{width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:8px 10px;border:1px solid var(--b-line,#ddd);border-radius:9px;background:var(--b-bg,#fff);color:inherit;}"
    + ".wes-f textarea{resize:vertical;min-height:44px;}"
    + ".wes-row{display:flex;gap:8px;}.wes-row .wes-f{flex:1;min-width:0;}"
    + ".wes-fx{display:flex;gap:8px;margin:2px 0 8px;flex-wrap:wrap;}.wes-fx label{flex:1;min-width:140px;font-size:12px;opacity:.9;}"
    + ".wes-fx select{margin-top:3px;font-size:13.5px;}"
    + ".wes-quick{display:flex;gap:6px;flex-wrap:wrap;}"
    + ".wes-sec{margin:0 0 8px;padding:8px 10px;border:1px dashed var(--b-line,#ddd);border-radius:10px;}.wes-sec .wes-sr{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}.wes-sec .wes-sr b{flex:1;min-width:0;font-size:12.5px;}.wes-sec .wes-btn[disabled]{opacity:.35;cursor:default;}.wes-sec .wes-f{margin:8px 0 0;}"
    + ".wes-hint{font-size:11.5px;opacity:.65;margin:6px 0 0;}"
    + "html:not(.wib-classic) .app{grid-template-columns:1fr !important;}"
    + "html:not(.wib-classic) .panel,html:not(.wib-classic) .resizer,html:not(.wib-classic) .mobile-tabs{display:none !important;}"
    + "html:not(.wib-classic) .preview-col{padding-top:0 !important;}"
    + ".wib-win{position:fixed;left:0;top:0;width:min(94vw,400px);max-height:78vh;display:flex;flex-direction:column;z-index:61;background:var(--b-panel,#fff);color:var(--b-ink,#222);border:1px solid var(--b-line,#ddd);border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.32);}"
    + ".wib-win[hidden]{display:none;}"
    + ".wib-win-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--b-line,#ddd);cursor:grab;touch-action:none;user-select:none;}"
    + ".wib-win-head b{flex:1;min-width:0;font-size:14px;}"
    + ".wib-win-body{overflow:auto;padding:12px 14px;}"
    + ".wib-win-body fieldset{margin:0 0 12px;}.wib-win-body>fieldset>legend{display:none;}"
    + ".wib-dock{position:fixed;left:14px;bottom:64px;z-index:58;display:flex;flex-direction:column;align-items:center;gap:6px;}"
    + ".wib-dk-list{display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 150px);overflow-y:auto;scrollbar-width:none;}"
    + ".wib-dk-list::-webkit-scrollbar{display:none;}"
    + ".wib-dock.shut .wib-dk-list{display:none;}"
    + "html.wib-classic .wib-dk-list{display:none;}"
    + ".wib-dk{width:40px;height:40px;flex:0 0 auto;border-radius:50%;border:1.5px solid var(--b-line,#ddd);background:var(--b-panel,#fff);color:var(--b-ink,#222);font-size:18px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.18);}"
    + ".wib-dk:hover,.wib-dk.on{border-color:var(--b-accent,#B8912E);background:var(--b-accent,#B8912E);color:var(--b-accent-ink,#fff);}"
    + ".wib-dg{width:58px;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px 5px;border-radius:14px;border:1.5px solid var(--b-line,#ddd);background:var(--b-panel,#fff);color:var(--b-ink,#222);cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.18);line-height:1.15;}"
    + ".wib-dg .dg-ic{font-size:19px;line-height:1;}.wib-dg .dg-tx{font-size:10.5px;font-weight:600;max-width:54px;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}"
    + ".wib-dg:hover,.wib-dg.on,.wib-dg.open{border-color:var(--b-accent,#B8912E);background:var(--b-accent,#B8912E);color:var(--b-accent-ink,#fff);}"
    + ".wib-dg.pub{border-color:var(--b-accent,#B8912E);box-shadow:0 0 0 2px rgba(184,145,46,.28),0 2px 10px rgba(0,0,0,.18);}"
    + ".wib-dg-sep{width:30px;height:1px;background:var(--b-line,#ddd);flex:0 0 auto;margin:1px 0;}"
    + ".wib-fly{position:fixed;z-index:59;min-width:190px;max-width:min(86vw,260px);max-height:calc(100vh - 24px);overflow-y:auto;padding:8px;background:var(--b-panel,#fff);color:var(--b-ink,#222);border:1px solid var(--b-line,#ddd);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.28);display:flex;flex-direction:column;gap:4px;}"
    + ".wib-fly[hidden]{display:none;}"
    + ".wib-fly .fly-h{font-size:12px;font-weight:700;opacity:.7;padding:2px 6px 4px;}"
    + ".wib-fly .fly-hd{display:flex;align-items:center;gap:6px;}.wib-fly .fly-hd .fly-h{flex:1;}.wib-fly .fly-x{border:0;background:transparent;color:inherit;font-size:15px;line-height:1;padding:4px 7px;border-radius:8px;cursor:pointer;opacity:.7;}.wib-fly .fly-x:hover{opacity:1;background:rgba(0,0,0,.08);}"
    + ".wib-win-hint{padding:8px 14px;font-size:12px;line-height:1.5;background:rgba(184,145,46,.12);border-bottom:1px solid var(--b-line,#ddd);}.wib-win-hint[hidden]{display:none;}"
    + ".wib-toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,12px);z-index:80;max-width:min(92vw,420px);padding:9px 16px;border-radius:999px;background:#2f6b45;color:#fff;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.3);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;text-align:center;}.wib-toast.show{opacity:1;transform:translate(-50%,0);}"
    + ".wib-fi{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:8px 10px;border-radius:10px;border:1px solid transparent;background:transparent;color:inherit;font:inherit;font-size:13.5px;cursor:pointer;}"
    + ".wib-fi .fi-ic{font-size:18px;width:24px;text-align:center;flex:0 0 auto;}"
    + ".wib-fi:hover{background:rgba(184,145,46,.14);}.wib-fi.on{border-color:var(--b-accent,#B8912E);background:var(--b-accent,#B8912E);color:var(--b-accent-ink,#fff);}"
    + ".wes-btn.on{border-color:var(--b-accent,#B8912E);color:var(--b-accent,#B8912E);}"
    + "@media (max-width:700px){"
    + ".wib-win{left:0 !important;right:0 !important;top:auto !important;bottom:var(--wib-kb,0px) !important;width:100% !important;max-width:none;max-height:min(46vh,calc(100vh - var(--wib-kb,0px) - 80px));border-radius:16px 16px 0 0;border-bottom:0;box-shadow:0 -6px 26px rgba(0,0,0,.3);}"
    + ".wib-win-head{cursor:default;}"
    + ".wib-win-head::before{content:'';position:absolute;left:50%;top:5px;width:38px;height:4px;margin-left:-19px;border-radius:4px;background:var(--b-line,#ccc);}"
    + ".wib-win-head{position:relative;padding-top:14px;}"
    + ".wib-toast{bottom:auto;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translate(-50%,-12px);}"
    + ".wib-toast.show{transform:translate(-50%,0);}"
    + ".wib-fly{max-width:min(78vw,260px);}"
    + "}"
    + ".wib-flash{outline:3px solid var(--b-accent,#B8912E);outline-offset:4px;border-radius:8px;transition:outline-color .6s;}";
  document.head.appendChild(st);

  /* ---------- ប៊ូតុងបើក/បិទ ---------- */
  var prevCol = $id("previewCol");
  var chip = document.createElement("button");
  chip.type = "button"; chip.className = "wib-ed-chip"; chip.textContent = "✎";
  function refreshChip(){
    chip.classList.toggle("on", !!WIB_ED.on);
    chip.title = WIB_ED.on ? "កែលើ Preview៖ បើក (ចុចដើម្បីបិទ)" : "កែលើ Preview៖ បិទ (ចុចដើម្បីបើក)";
  }
  refreshChip();
  if(prevCol) prevCol.appendChild(chip);

  /* ---------- ប្រអប់កែ (bottom sheet) ---------- */
  var sheet = document.createElement("div");
  sheet.className = "wib-ed-sheet"; sheet.hidden = true;
  sheet.innerHTML = '<div class="wes-head"><b id="wesTitle"></b>'
    + '<button type="button" class="wes-btn" id="wesJump" title="បើកផ្នែកពេញនៃធាតុនេះ">⚙ ផ្នែកពេញ</button>'
    + '<button type="button" class="wes-btn" id="wesClose" aria-label="បិទ">✕</button></div>'
    + '<div id="wesFields"></div>'
    + '<div id="wesSec"></div>'
    + '<div class="wes-quick" id="wesQuick"></div>'
    + '<div class="wes-quick" id="wesPos" style="margin-top:6px;"><button type="button" class="wes-btn" id="wesPosOne">↺ ទីតាំងធាតុនេះ</button><button type="button" class="wes-btn" id="wesPosAll">↺ ទីតាំងទាំងអស់</button></div>'
    + '<p class="wes-hint">ចុចប៊ូតុងខាងលើ ដើម្បីបើកតែផ្នែកនោះ · អូសក្បាលប្រអប់ដើម្បីរំកិល · អូស ✥ ដើម្បីរំកិលអត្ថបទ · អូស ◢ ដើម្បីប្តូរទំហំ ក្នុង Preview · Esc ដើម្បីបិទ</p>';
  if(prevCol) prevCol.appendChild(sheet);

  function frameWin(){ var f = $id("frame"); return f ? f.contentWindow : null; }
  function postFrame(msg){ var w = frameWin(); if(w){ try{ w.postMessage(msg, "*"); }catch(e){} } }

  function closeSheet(){
    sheet.hidden = true;
    WIB_ED.sel = null; WIB_ED.rec = null; WIB_ED.secSel = null;
    postFrame({ wibEditCmd: "clear" });
    if(WIB_ED.dirty.timeline && typeof buildTimeline === "function") buildTimeline();
    if(WIB_ED.dirty.contacts && typeof buildContacts === "function") buildContacts();
    WIB_ED.dirty = {};
  }

  chip.addEventListener("click", function(){
    WIB_ED.on = !WIB_ED.on;
    try{ localStorage.setItem("wib-edit-on", WIB_ED.on ? "1" : "0"); }catch(e){}
    refreshChip();
    postFrame({ wibEditCmd: "mode", on: WIB_ED.on });
    if(!WIB_ED.on) closeSheet();
  });
  $id("wesClose").addEventListener("click", closeSheet);
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && !(prevCol && prevCol.classList.contains("expanded"))){ if(!win.hidden) closeWin(); else if(!sheet.hidden) closeSheet(); }
  });

  /* ---------- ប្រអប់អណ្តែត (អូសរំកិលបាន) បង្ហាញតែផ្នែកដែលជ្រើស ---------- */
  function grp(id){ var e = $id(id); return e ? (e.closest(".pick-group") || e) : null; }
  function lab(id){ var e = $id(id); return e ? (e.closest("label") || e) : null; }
  function fsByIcon(icons){
    return Array.prototype.filter.call(document.querySelectorAll("#panel fieldset"), function(f){
      var l = f.querySelector(".lg-icon"); if(!l) return false;
      return icons.indexOf(l.textContent.replace(/\uFE0F/g, "").trim()) > -1;
    });
  }
  function rowOf(id){ var e = $id(id); return e ? (e.closest(".row2") || e.closest(".field") || e) : null; }
  function chkOf(id){ var e = $id(id); return e ? (e.closest(".chk-row") || e) : null; }
  function fldOf(id){ var e = $id(id); return e ? (e.closest(".field") || e) : null; }
  function colHead(id){ var e = $id(id), f = e && e.closest("fieldset"); return f ? f.querySelector(".lang-col-head") : null; }
  var SECTIONS = [
    { k: "tpl",   ic: "🎀", t: "គំរូរួចរាល់",       nodes: function(){ return fsByIcon(["🎀"]); } },
    { k: "secs",  ic: "☑", t: "ផ្នែកក្នុងធៀប (ប្រើ/មិនប្រើ)", build: function(){ return buildSecList(); } },
    { k: "lang",    ic: "🌐", t: "ភាសាអង់គ្លេស (+)",        nodes: function(){ var e = $id("enLang"); return [e && e.closest(".en-switch-wrap")]; } },
    { k: "names",   ic: "💑", t: "ឈ្មោះកូនកម្លោះ · ក្រមុំ",   nodes: function(){ return [colHead("groomName"), rowOf("groomName"), rowOf("brideName"), chkOf("nameSplit")]; } },
    { k: "hero",    ic: "🏷️", t: "ពាក្យមង្គលធំលើគេ",         nodes: function(){ return [rowOf("heroTitle"), chkOf("heroTitleOff")]; } },
    { k: "eyebrow", ic: "💌", t: "ពាក្យអញ្ជើញខ្លីៗ",         nodes: function(){ return [rowOf("eyebrow")]; } },
    { k: "date",    ic: "📅", t: "កាលបរិច្ឆេទ · ម៉ោង",       nodes: function(){ return fsByIcon(["📅"]); } },
    { k: "welcome", ic: "✍️", t: "អត្ថបទស្វាគមន៍",           nodes: function(){ return [colHead("welcomeText"), rowOf("welcomeText")]; } },
    { k: "parents", ic: "👪", t: "ឪពុកម្តាយ ម្ចាស់ផ្ទះ",      nodes: function(){ return [rowOf("host1F"), rowOf("host1M"), rowOf("host2F"), rowOf("host2M"), chkOf("hostsSplit"), fldOf("hostsTop")]; } },
    { k: "thanks",  ic: "🙏", t: "អំណរគុណ · សូមអភ័យទោស",     nodes: function(){ return fsByIcon(["🙏"]); } },
    { k: "program", ic: "📜", t: "កម្មវិធីពិធី",              nodes: function(){ return fsByIcon(["📜"]); } },
    { k: "venue",   ic: "📍", t: "ទីតាំង · អាសយដ្ឋាន",       nodes: function(){ return fsByIcon(["📍"]); } },
    { k: "contacts", ic: "☎️", t: "ទំនាក់ទំនង",             nodes: function(){ return fsByIcon(["☎"]); } },
    { k: "dress",   ic: "👗", t: "ពណ៌សម្លៀកបំពាក់",          nodes: function(){ return fsByIcon(["👗"]); } },
    { k: "color", ic: "🎨", t: "ពណ៌",               pick: "pickTheme",  nodes: function(){ return [grp("pickTheme")]; } },
    { k: "font",  ic: "🔤", t: "ពុម្ពអក្សរ",         pick: "pickFontKm", nodes: function(){ return [grp("pickFontKm"), grp("pickFontEn")]; } },
    { k: "anim",  ic: "✨", t: "ចលនាអត្ថបទ",        pick: "pickAnim",   nodes: function(){ return [grp("pickAnim")]; } },
    { k: "tfx",   ic: "🔆", t: "ឥទ្ធិពលអក្សរ",       pick: "pickTextFx", nodes: function(){ return [grp("pickTextFx")]; } },
    { k: "cover", ic: "🔓", t: "អេក្រង់បើកធៀប · ត្រា", pick: "pickCover",  nodes: function(){ return [grp("pickCover"), lab("coverAlways"), lab("wishesOn"), $id("sealBtnGroup")]; } },
    { k: "frame", ic: "🖼", t: "ស៊ុម",              pick: "pickKbach",  nodes: function(){ return [grp("pickKbach"), $id("frameFxGroup"), $id("frameCustomBox"), $id("blockFrameGroup")]; } },
    { k: "bg",    ic: "🌄", t: "ផ្ទៃខាងក្រោយ",       pick: "pickKbachBg", nodes: function(){ return [grp("pickKbachBg"), $id("bgCustomBox"), $id("bgBlurGroup")]; } },
    { k: "photo", ic: "📷", t: "រូបភាព",            nodes: function(){ return fsByIcon(["📷","🖼"]); } },
    { k: "music", ic: "🎵", t: "ចម្រៀង",            nodes: function(){ return fsByIcon(["🎵"]); } },
    { k: "video", ic: "🎬", t: "វិឌីអូ",             nodes: function(){ return fsByIcon(["🎬"]); } },
    { k: "map",   ic: "🗺", t: "ផែនទី",             nodes: function(){ return fsByIcon(["🗺"]); } },
    { k: "khqr",  ic: "💝", t: "KHQR ចំណងដៃ",       nodes: function(){ return fsByIcon(["💝"]); } },
    { k: "guest", ic: "🎁", t: "ធៀបសម្រាប់ភ្ញៀវ",     nodes: function(){ return fsByIcon(["🎁"]); } },
    { k: "backup", ic: "💾", t: "Backup",           nodes: function(){ return fsByIcon(["💾"]); } }
  ];
  function secDef(k){ return SECTIONS.filter(function(d){ return d.k === k; })[0]; }
  function isMobile(){ try{ return window.matchMedia("(max-width:700px)").matches; }catch(err){ return window.innerWidth <= 700; } }
  /* ក្តារចុចទូរស័ព្ទ៖ លើកប្រអប់ឡើងលើក្តារចុច */
  if(window.visualViewport){
    var vv = window.visualViewport;
    var kbSync = function(){ var o = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)); document.documentElement.style.setProperty("--wib-kb", o + "px"); };
    vv.addEventListener("resize", kbSync); vv.addEventListener("scroll", kbSync); kbSync();
  }

  /* ---------- Preview រត់ទៅកន្លែងដែលកំពុងកែ ---------- */
  var PREVIEW_SCROLL = {
    names:    [".hero h1.names", ".hero .names-g"],
    hero:     [".hero-title", ".hero h1.names"],
    eyebrow:  [".hero .eyebrow"],
    date:     [".hero-date", 'section[data-nav="countdown"]'],
    welcome:  [".welcome:not(.thanks-note)", ".hero-invite"],
    parents:  [".hosts", ".host-line"],
    thanks:   [".thanks-note", 'section[data-nav="thanks"]'],
    program:  ['section[data-nav="program"]'],
    venue:    ['section[data-nav="venue"]', ".venue-name"],
    map:      ['section[data-nav="venue"]'],
    contacts: ['section[data-nav="contacts"]'],
    dress:    ['section[data-nav="dress"]'],
    photo:    ['section[data-nav="gallery"]'],
    video:    ['section[data-nav="video"]'],
    khqr:     ['section[data-nav="gift"]']
  };
  function previewScrollTo(key){
    var list = PREVIEW_SCROLL[key]; if(!list) return;
    var f = $id("frame"), d = null; try{ d = f && f.contentDocument; }catch(err){}
    if(!d || !d.body) return;
    var target = null;
    for(var i = 0; i < list.length && !target; i++){
      var els = d.querySelectorAll(list[i]);
      for(var j = 0; j < els.length; j++){ if(els[j].getClientRects().length) { target = els[j]; break; } }
    }
    if(!target) return;
    try{ target.scrollIntoView({ block: isMobile() ? "start" : "center", behavior: "smooth" }); }catch(err){ try{ target.scrollIntoView(); }catch(e2){} }
    var oo = target.style.outline, of = target.style.outlineOffset;
    target.style.outline = "3px solid #B8912E"; target.style.outlineOffset = "4px";
    setTimeout(function(){ target.style.outline = oo; target.style.outlineOffset = of; }, 1500);
  }

  /* អ្វីដែលត្រូវធ្វើ — បង្ហាញខាងលើប្រអប់នីមួយៗ */
  var HINTS = {
    tpl: "ចុចគំរូមួយ → ទម្រង់ ពណ៌ អក្សរ ត្រូវដាក់ស្រេច ហើយ Preview ប្តូរភ្លាមៗ។",
    secs: "ចុច ↑ ↓ ដើម្បីរំកិលផ្នែក ឬធីក/ដកធីក ដើម្បីប្រើ/មិនប្រើ។",
    lang: "ធីកដើម្បីបើកភាសាអង់គ្លេស រួចចុច ✨ បកប្រែស្វ័យប្រវត្តិ ឬវាយខ្លួនឯង។",
    names: "វាយឈ្មោះកូនកម្លោះ និងកូនក្រមុំ — Preview ប្តូរតាមការវាយ។",
    hero: "ជ្រើសគំរូ ឬវាយពាក្យមង្គលធំលើគេ។ ធីក «លាក់» ប្រសិនបើមិនចង់បង្ហាញ។",
    eyebrow: "ជ្រើសគំរូ ឬវាយពាក្យអញ្ជើញខ្លីៗ ដែលនៅពីលើឈ្មោះ។",
    date: "ជ្រើសថ្ងៃពិធី និងម៉ោងចាប់ផ្តើម (ម៉ោងប្រើសម្រាប់រាប់ថយក្រោយ)។",
    welcome: "ជ្រើសគំរូ ឬវាយអត្ថបទស្វាគមន៍ខ្លួនឯង។",
    parents: "វាយឈ្មោះឪពុកម្តាយទាំងសងខាង រួចជ្រើសរបៀបរៀបនៅ Preview។",
    thanks: "ជាជម្រើស — ទុកទទេ ផ្នែកនេះនឹងមិនបង្ហាញ។",
    program: "ជ្រើសគំរូកម្មវិធី រួចកែម៉ោង/ឈ្មោះ ឬចុច «+ បន្ថែមកម្មវិធី»។",
    venue: "វាយឈ្មោះកន្លែង និងអាសយដ្ឋាន (ខ្មែរ និង English)។",
    contacts: "ចុច «+ បន្ថែមទំនាក់ទំនង» រួចបំពេញឈ្មោះ និងលេខទូរស័ព្ទ។",
    dress: "ចុចពណ៌ដែលចង់ឲ្យភ្ញៀវស្លៀកពាក់ (រហូតដល់ ៦ ក្នុងមួយផ្នែក)។",
    color: "ចុចពណ៌មួយដើម្បីប្តូរទាំងសំបុត្រ។",
    font: "ជ្រើសពុម្ពអក្សរខ្មែរ និង English ដាច់ពីគ្នា។",
    anim: "ជ្រើសចលនាអត្ថបទ ពេលបើកធៀប និងពេល Scroll។",
    tfx: "ជ្រើសឥទ្ធិពលអក្សរ លើចំណងជើង និងឈ្មោះ។",
    cover: "ជ្រើសអេក្រង់បើកធៀប និងត្រា។ ទំហំត្រាអូសបានលើ Preview។",
    frame: "ជ្រើសស៊ុម ឬ upload រូបស៊ុមផ្ទាល់ខ្លួន។",
    bg: "ជ្រើសផ្ទៃខាងក្រោយ និងកម្រិតព្រិល។",
    photo: "ជ្រើសរូបគម្រប និងរូប Pre-wedding (JPG/PNG) អូស ⋮⋮ ដើម្បីប្តូរលំដាប់។",
    music: "ជ្រើសចម្រៀងមួយ ឬ upload MP3 រួចកំណត់ចំណុចចាប់ផ្តើម។",
    video: "បិទភ្ជាប់ Link វិឌីអូ (YouTube ល្អបំផុត)។ ទុកទទេ = មិនបង្ហាញ។",
    map: "បិទភ្ជាប់ Link Google Maps (ស្រេចចិត្ត)។",
    khqr: "Upload រូប KHQR (crop ឲ្យនៅតែ QR) ខាងកូនកម្លោះ និង/ឬ កូនក្រមុំ។",
    guest: "វាយឈ្មោះភ្ញៀវ (មួយបន្ទាត់ម្នាក់) រួចចុចប៊ូតុង Publish ឬ Link សាកល្បង។",
    backup: "ចុច Export ដើម្បីរក្សាទុកគម្រោង ឬ Import ដើម្បីស្តារ។"
  };

  /* ក្រុមក្នុង Dock៖ ចុចក្រុម → បញ្ជីផ្នែករងលេចចេញ (ស្លាកអក្សរច្បាស់) · "guest" = Publish ដាក់ដាច់ដោយឡែក */
  var GROUPS = [
    { g: "design", ic: "🎨", t: "ទម្រង់",   keys: ["tpl", "color", "font", "anim", "tfx", "cover", "frame", "bg"] },
    { g: "info",   ic: "✍️", t: "ព័ត៌មាន",  keys: ["lang", "names", "hero", "eyebrow", "date", "welcome", "parents", "thanks", "program", "venue", "contacts", "dress", "secs"] },
    { g: "media",  ic: "📷", t: "មេឌៀ",     keys: ["photo", "music", "video"] },
    { g: "more",   ic: "⚙️", t: "ផ្សេងៗ",    keys: ["map", "khqr", "backup"] }
  ];
  var PUBLISH_KEY = "guest";
  function groupOf(k){ return GROUPS.filter(function(g){ return g.keys.indexOf(k) > -1; })[0]; }

  function clampPos(el){
    var w = el.offsetWidth, h = el.offsetHeight;
    var l = parseFloat(el.style.left) || 0, t = parseFloat(el.style.top) || 0;
    l = Math.max(6, Math.min(l, window.innerWidth - w - 6));
    t = Math.max(6, Math.min(t, window.innerHeight - Math.min(h, 90) - 6));
    el.style.left = l + "px"; el.style.top = t + "px";
  }
  function placeDefault(el, where){
    if(el._moved){ clampPos(el); return; }
    var w = el.offsetWidth, h = el.offsetHeight;
    if(where === "bottom"){ el.style.left = Math.round((window.innerWidth - w) / 2) + "px"; el.style.top = Math.max(6, window.innerHeight - h - 16) + "px"; }
    else { el.style.left = Math.max(6, window.innerWidth - w - 16) + "px"; el.style.top = "76px"; }
    clampPos(el);
  }
  function makeDraggable(el, handle){
    handle.addEventListener("pointerdown", function(e){
      if(e.target.closest("button,input,select,textarea,label")) return;
      var r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      try{ handle.setPointerCapture(e.pointerId); }catch(err){}
      function mv(ev){ el.style.left = (ev.clientX - dx) + "px"; el.style.top = (ev.clientY - dy) + "px"; el._moved = true; clampPos(el); }
      function up(){ if(el === win && el._moved){ try{ localStorage.setItem("wib-win-pos", JSON.stringify({ l: parseFloat(el.style.left) || 0, t: parseFloat(el.style.top) || 0 })); }catch(err){} } handle.removeEventListener("pointermove", mv); handle.removeEventListener("pointerup", up); handle.removeEventListener("pointercancel", up); handle.style.cursor = ""; }
      handle.addEventListener("pointermove", mv); handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
      handle.style.cursor = "grabbing";
      e.preventDefault();
    });
  }

  var win = document.createElement("div");
  win.className = "wib-win"; win.hidden = true;
  win.innerHTML = '<div class="wib-win-head"><button type="button" class="wes-btn" id="wwBack" hidden aria-label="ត្រឡប់ទៅបញ្ជី">← បញ្ជី</button><b id="wwTitle"></b><button type="button" class="wes-btn" id="wwClose" aria-label="បិទ">✕</button></div><div class="wib-win-hint" id="wwHint" hidden></div><div class="wib-win-body" id="wwBody"></div>';
  document.body.appendChild(win);
  var held = [], curKey = null;
  try{ var sp = JSON.parse(localStorage.getItem("wib-win-pos") || "null"); if(sp && isFinite(sp.l) && isFinite(sp.t)){ win.style.left = sp.l + "px"; win.style.top = sp.t + "px"; win._moved = true; } }catch(e){}
  makeDraggable(win, win.querySelector(".wib-win-head"));
  makeDraggable(sheet, sheet.querySelector(".wes-head"));

  function dockSync(){
    Array.prototype.forEach.call(document.querySelectorAll("[data-k]"), function(b){ b.classList.toggle("on", b.dataset.k === curKey); });
    var cg = curKey ? groupOf(curKey) : null;
    Array.prototype.forEach.call(document.querySelectorAll(".wib-dg[data-g]"), function(b){ b.classList.toggle("on", !!cg && b.dataset.g === cg.g); });
  }
  function closeWin(){
    held.forEach(function(h){ if(h.ph.parentNode) h.ph.parentNode.replaceChild(h.node, h.ph); });
    held = []; win.hidden = true; curKey = null; dockSync();
    window.dispatchEvent(new Event("resize"));
  }
  function openWin(key, title, nodes, focusEl, extraEl){
    nodes = nodes.filter(function(n, i){ return n && nodes.indexOf(n) === i; });
    closeWin();
    var body = $id("wwBody"); body.innerHTML = "";
    nodes.forEach(function(n){
      if(!n.parentNode) return;
      var ph = document.createComment("wib-held");
      n.parentNode.replaceChild(ph, n); body.appendChild(n); held.push({ node: n, ph: ph });
    });
    if(extraEl) body.appendChild(extraEl);
    $id("wwTitle").textContent = title;
    var hEl = $id("wwHint"), hTxt = HINTS[key] || (String(key).indexOf("fs:") === 0 ? "វាយ ឬជ្រើសក្នុងប្រអប់នេះ — Preview ប្តូរភ្លាមៗ។" : "");
    hEl.textContent = hTxt ? "👉 " + hTxt : ""; hEl.hidden = !hTxt;
    $id("wwBack").hidden = !(isMobile() && groupOf(key));
    win.hidden = false; curKey = key; body.scrollTop = 0;
    placeDefault(win, "right");
    dockSync();
    window.dispatchEvent(new Event("resize"));   // ឲ្យ picker គូរឡើងវិញ
    if(focusEl) setTimeout(function(){
      var target = focusEl.closest(".pick-group") || focusEl.closest(".field") || focusEl;
      try{ target.scrollIntoView({ block: "center", behavior: "smooth" }); }catch(e){}
      target.classList.add("wib-flash");
      setTimeout(function(){ target.classList.remove("wib-flash"); }, 1600);
      if(/^(INPUT|TEXTAREA)$/.test(focusEl.tagName)){ try{ focusEl.focus({ preventScroll: true }); }catch(e){} }
    }, 80);
  }
  function openSection(k){
    var d = secDef(k); if(!d) return;
    if(curKey === k){ closeWin(); return; }
    closeWin();
    if(d.build){ openWin(k, d.ic + " " + d.t, [], null, d.build()); return; }
    var nodes = d.nodes().filter(Boolean);
    if(nodes.length){ openWin(k, d.ic + " " + d.t, nodes); previewScrollTo(k); }
  }
  $id("wwClose").addEventListener("click", closeWin);

  /* ---------- ផ្តល់ដំណឹង ថាបានកែហើយ ---------- */
  var toast = document.createElement("div"); toast.className = "wib-toast"; toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  var toastT = null, notifyT = null, specificAt = 0;
  function showToast(msg){
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function(){ toast.classList.remove("show"); }, 2000);
  }
  function notifyEdit(title, delay){
    clearTimeout(notifyT);
    notifyT = setTimeout(function(){ if(Date.now() - specificAt < 900) return; showToast("✓ បានកែ" + (title ? "៖ " + title : "") + " — មើលលទ្ធផលក្នុង Preview"); }, delay || 0);
  }
  /* សារច្បាស់លាស់ ពី wib-pickers.js (ជ្រើសរូបភាព លុប អូស ។ល។) — ឈ្នះសារទូទៅ */
  document.addEventListener("wib:edited", function(ev){
    var d = ev.detail || {};
    specificAt = Date.now(); clearTimeout(notifyT);
    showToast((d.kind === "pick" ? "✓ បានជ្រើស" : "✓ បានកែ") + (d.label ? "៖ " + d.label : "") + " — មើលលទ្ធផលក្នុង Preview");
  });
  function clickable(t, root){
    for(var e = t; e && e !== root; e = e.parentElement){
      if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) return false;
      if(e.tagName === "BUTTON" || e.getAttribute("role") === "button") return true;
      try{ if(getComputedStyle(e).cursor === "pointer") return true; }catch(err){}
    }
    return false;
  }
  var wwBody = $id("wwBody");
  wwBody.addEventListener("input", function(){ notifyEdit($id("wwTitle").textContent, 450); });
  wwBody.addEventListener("change", function(){ notifyEdit($id("wwTitle").textContent, 80); });
  wwBody.addEventListener("click", function(e){ if(clickable(e.target, wwBody)) notifyEdit($id("wwTitle").textContent, 150); });
  sheet.addEventListener("input", function(){ notifyEdit($id("wesTitle").textContent, 450); });
  sheet.addEventListener("change", function(){ notifyEdit($id("wesTitle").textContent, 80); });
  sheet.addEventListener("click", function(e){
    if(e.target.closest(".wes-head, [data-k]")) return;
    if(clickable(e.target, sheet)) notifyEdit($id("wesTitle").textContent, 150);
  });

  /* ---------- Dock ប៊ូតុងអណ្តែត ---------- */
  var dock = document.createElement("div");
  dock.className = "wib-dock" + (window.innerWidth < 900 ? " shut" : "");
  var dkList = document.createElement("div"); dkList.className = "wib-dk-list";
  /* ផ្ទាំងបញ្ជីផ្នែករង (flyout) */
  var fly = document.createElement("div"); fly.className = "wib-fly"; fly.hidden = true;
  document.body.appendChild(fly);
  var flyBtn = null;
  function closeFly(){
    fly.hidden = true;
    if(flyBtn){ flyBtn.classList.remove("open"); flyBtn = null; }
  }
  function openFly(g, btn){
    if(flyBtn === btn){ closeFly(); return; }
    closeFly();
    if(isMobile()) closeWin();
    fly.innerHTML = "";
    var hd = document.createElement("div"); hd.className = "fly-hd";
    var h = document.createElement("div"); h.className = "fly-h"; h.textContent = g.ic + " " + g.t; hd.appendChild(h);
    var x = document.createElement("button"); x.type = "button"; x.className = "fly-x"; x.textContent = "✕"; x.title = "បិទបញ្ជី"; x.setAttribute("aria-label", "បិទបញ្ជី");
    x.addEventListener("click", closeFly); hd.appendChild(x); fly.appendChild(hd);
    g.keys.forEach(function(k){
      var d = secDef(k); if(!d) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "wib-fi"; b.dataset.k = k;
      b.innerHTML = '<span class="fi-ic"></span><span class="fi-tx"></span>';
      b.firstChild.textContent = d.ic; b.lastChild.textContent = d.t;
      if(k === curKey) b.classList.add("on");
      b.addEventListener("click", function(){ openSection(k); if(isMobile()) closeFly(); });   // កុំព្យូទ័រ៖ បញ្ជីនៅបើកដដែល · ទូរស័ព្ទ៖ បិទបញ្ជី ហើយមានប៊ូតុង «← បញ្ជី»
      fly.appendChild(b);
    });
    fly.hidden = false; flyBtn = btn; btn.classList.add("open");
    var r = btn.getBoundingClientRect();
    fly.style.left = Math.round(r.right + 8) + "px";
    var top = Math.min(r.top, window.innerHeight - fly.offsetHeight - 12);
    fly.style.top = Math.max(6, Math.round(top)) + "px";
  }
  /* បញ្ជីនៅបើកដដែល ក្រោយជ្រើស — បិទដោយចុចក្រុមម្តងទៀត · ✕ · ឬ Esc (ពេលគ្មានប្រអប់កែបើក) */
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !fly.hidden && win.hidden && sheet.hidden){ closeFly(); } });

  function dockBtn(ic, tx, title){
    var b = document.createElement("button"); b.type = "button"; b.className = "wib-dg"; b.title = title || tx;
    b.innerHTML = '<span class="dg-ic"></span><span class="dg-tx"></span>';
    b.firstChild.textContent = ic; b.lastChild.textContent = tx;
    return b;
  }
  /* Publish — ជំហានចុងក្រោយ ដាក់ខាងលើគេ ពណ៌លេចធ្លោ */
  var pd = secDef(PUBLISH_KEY);
  if(pd){
    var pb = dockBtn(pd.ic, "Publish", "Publish · " + pd.t); pb.classList.add("pub"); pb.dataset.k = pd.k;
    pb.addEventListener("click", function(){ openSection(pd.k); if(isMobile()) closeFly(); });
    dkList.appendChild(pb);
    var sep = document.createElement("div"); sep.className = "wib-dg-sep"; dkList.appendChild(sep);
  }
  GROUPS.forEach(function(g){
    var b = dockBtn(g.ic, g.t, g.t + " (" + g.keys.length + ")"); b.dataset.g = g.g;
    b.addEventListener("click", function(){ openFly(g, b); });
    dkList.appendChild(b);
  });
  var dkTog = document.createElement("button"); dkTog.type = "button"; dkTog.className = "wib-dk";
  dkTog.textContent = "☰"; dkTog.title = "បង្ហាញ/លាក់ ប៊ូតុងផ្នែក (ចុចឆ្វេង) · ចុចសង្កត់យូរ = Builder ពេញ";
  dkTog.addEventListener("click", function(){ if(classic) return; closeFly(); dock.classList.toggle("shut"); });
  var pressT = null;   // ចុចសង្កត់ ០.៦ វិនាទី = ប្តូរ Builder ពេញ ↔ ប្រអប់អណ្តែត
  function setClassic(v){
    closeFly(); closeWin(); classic = v;
    document.documentElement.classList.toggle("wib-classic", v);
    try{ localStorage.setItem("wib-classic", v ? "1" : "0"); }catch(e){}
    window.dispatchEvent(new Event("resize"));
  }
  dkTog.addEventListener("pointerdown", function(){ pressT = setTimeout(function(){ pressT = null; setClassic(!classic); dkTog._long = true; }, 600); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function(ev){ dkTog.addEventListener(ev, function(){ if(pressT){ clearTimeout(pressT); pressT = null; } }); });
  dkTog.addEventListener("click", function(e){ if(dkTog._long){ dkTog._long = false; e.stopImmediatePropagation(); } }, true);
  document.documentElement.classList.toggle("wib-classic", classic);
  dock.appendChild(dkList); dock.appendChild(dkTog);
  document.body.appendChild(dock);

  $id("wwBack").addEventListener("click", function(){
    var g = curKey ? groupOf(curKey) : null;
    closeWin();
    if(g){ var gb = document.querySelector('.wib-dg[data-g="' + g.g + '"]'); if(gb){ dock.classList.remove("shut"); openFly(g, gb); } }
  });

  /* ---------- លោតទៅផ្នែកដែលពាក់ព័ន្ធ ---------- */
  function jumpTo(id){
    var el = $id(id); if(!el) return;
    if(classic){
      var panelEl = $id("panel");
      if(panelEl && panelEl.classList.contains("hide") && $id("tabEdit")) $id("tabEdit").click();   // ទូរស័ព្ទ
      var pane = el.closest(".tab-pane");
      if(pane){ var b = document.querySelector('.ptab[data-tab="' + pane.dataset.pane + '"]'); if(b) b.click(); }
      setTimeout(function(){
        var target = el.closest(".pick-group") || el.closest(".field") || el;
        try{ target.scrollIntoView({ block: "center", behavior: "smooth" }); }catch(e){}
        target.classList.add("wib-flash");
        setTimeout(function(){ target.classList.remove("wib-flash"); }, 1600);
        if(/^(INPUT|TEXTAREA)$/.test(el.tagName)){ try{ el.focus({ preventScroll: true }); }catch(e){} }
      }, 60);
      return;
    }
    var def = SECTIONS.filter(function(d){ return d.pick === id; })[0];
    if(def){ openSection(def.k); return; }
    var fs = el.closest("fieldset");
    if(fs){
      var lg = fs.querySelector("legend");
      openWin("fs:" + id, lg ? lg.textContent.trim() : "ផ្នែក", [fs], el);
    }
  }

  /* ---------- ដាក់តម្លៃចូល state ---------- */
  function setStateKey(key, v){
    state[key] = v;
    var el = $id(key);
    if(el && el.value !== v) el.value = v;
    if((key === "eventDate") && typeof updateEventDateReadback_ === "function") updateEventDateReadback_();
  }
  function simpleField(key, lang, label, area){
    var k = (lang === "en" && key !== "eventDate" && key !== "startTime") ? key + "En" : key;
    return {
      label: label + (k !== key ? " (English)" : ""),
      type: area ? "area" : "text",
      get: function(shown){ return nz(state[k], shown || ""); },
      set: function(v){ setStateKey(k, v); },
      jump: k
    };
  }

  /* ---------- កំណត់ field តាមតួនាទី ---------- */
  function fieldsFor(d){
    var lang = d.lang, role = d.role, text = norm(d.text), out = null;
    if(role === "namesBoth"){
      out = { title: "ឈ្មោះកូនកម្លោះ & កូនក្រមុំ", fields: [simpleField("groomName", lang, KM_LABEL.groomName), simpleField("brideName", lang, KM_LABEL.brideName)], jump: "groomName" };
    }else if(role === "eventDate"){
      out = { title: "កាលបរិច្ឆេទ & ម៉ោង", fields: [
        { label: "កាលបរិច្ឆេទ", type: "date", get: function(){ return state.eventDate || ""; }, set: function(v){ setStateKey("eventDate", v); } },
        { label: "ម៉ោងចាប់ផ្តើម", type: "time", get: function(){ return state.startTime || ""; }, set: function(v){ setStateKey("startTime", v); } }
      ], jump: "eventDate" };
    }else if(role === "host"){
      var found = null;
      HOST_KEYS.forEach(function(k){
        if(found) return;
        var v = (lang === "en") ? nz(state[k + "En"], state[k]) : state[k];
        if(norm(v) === text) found = k;
      });
      if(found) out = { title: KM_LABEL[found], fields: [simpleField(found, lang, KM_LABEL[found])], jump: found + (lang === "en" ? "En" : "") };
      else out = { title: "ឪពុកម្តាយ", fields: [], jump: "host1F" };
    }else if(role === "hostsPlain"){
      out = { title: "ឪពុកម្តាយ", fields: HOST_KEYS.map(function(k){ return simpleField(k, lang, KM_LABEL[k]); }), jump: "host1F" };
    }else if(role === "tlTime" || role === "tlName"){
      var tl = state.timeline || [], ti = -1;
      tl.forEach(function(it, i){
        if(ti >= 0) return;
        var a = lang === "en" ? nz(it.timeEn, it.time) : it.time, b = lang === "en" ? nz(it.nameEn, it.name) : it.name;
        if(norm(role === "tlTime" ? a : b) === text) ti = i;
      });
      if(ti >= 0){
        var sfx = lang === "en" ? "En" : "", row = tl[ti];
        out = { title: "កម្មវិធី · ជួរទី " + (ti + 1), jump: "addTimeline", fields: [
          { label: "ម៉ោង" + (sfx ? " (English)" : ""), type: "text", get: function(){ return row["time" + sfx] || ""; }, set: function(v){ row["time" + sfx] = v; WIB_ED.dirty.timeline = 1; } },
          { label: "ឈ្មោះកម្មវិធី" + (sfx ? " (English)" : ""), type: "text", get: function(){ return row["name" + sfx] || ""; }, set: function(v){ row["name" + sfx] = v; WIB_ED.dirty.timeline = 1; } }
        ] };
      }
    }else if(role === "contactName"){
      var cs = state.contacts || [], ci = -1;
      cs.forEach(function(c, i){
        if(ci >= 0) return;
        if(norm(lang === "en" ? nz(c.nameEn, c.name) : c.name) === text) ci = i;
      });
      if(ci >= 0){
        var c0 = cs[ci], cf = lang === "en" ? "nameEn" : "name";
        out = { title: "ទំនាក់ទំនង · ទី " + (ci + 1), jump: "addContact", fields: [
          { label: "ឈ្មោះ" + (lang === "en" ? " (English)" : ""), type: "text", get: function(){ return c0[cf] || ""; }, set: function(v){ c0[cf] = v; WIB_ED.dirty.contacts = 1; } },
          { label: "លេខទូរស័ព្ទ", type: "text", get: function(){ return c0.phone || ""; }, set: function(v){ c0.phone = v; WIB_ED.dirty.contacts = 1; } }
        ] };
      }
    }else if(KM_LABEL[role]){
      out = { title: KM_LABEL[role], fields: [simpleField(role, lang, KM_LABEL[role], !!MULTI[role])], jump: role + (lang === "en" ? "En" : "") };
    }
    return out;
  }

  /* ---------- គូរប្រអប់ ---------- */
  function buildSelect(id, label, map, current, onChange){
    var lab = document.createElement("label");
    lab.textContent = label;
    var sel = document.createElement("select");
    Object.keys(map).forEach(function(k){
      var o = document.createElement("option"); o.value = k; o.textContent = map[k].label; sel.appendChild(o);
    });
    sel.value = current;
    sel.addEventListener("change", function(){ onChange(sel.value); });
    lab.appendChild(sel);
    return lab;
  }

  function openSheet(d){
    var rec = fieldsFor(d);
    WIB_ED.sel = { role: d.role, idx: d.idx, pid: d.pid || null };
    if(!rec){
      /* មិនអាចកែអត្ថបទតាមផ្ទាល់ → បើមានផ្នែក បង្ហាញតែប៊ូតុងរំកិលផ្នែក */
      if(d.sec) openSecSheet({ key: d.sec, lang: d.lang, present: d.present, hasTitle: false }); else sheet.hidden = true;
      return;
    }
    WIB_ED.rec = rec;
    $id("wesTitle").textContent = "✎ " + rec.title;
    var box = $id("wesFields"); box.innerHTML = "";
    var rowWrap = null;
    rec.fields.forEach(function(f, i){
      var wrap = document.createElement("div"); wrap.className = "wes-f";
      var lab = document.createElement("label"); lab.textContent = f.label;
      var inp = (f.type === "area") ? document.createElement("textarea") : document.createElement("input");
      if(f.type === "area") inp.rows = 3; else inp.type = f.type;
      inp.value = f.get(d.text);
      inp.addEventListener("input", function(){ f.set(inp.value); scheduleUpdate(); });
      wrap.appendChild(lab); wrap.appendChild(inp);
      if(f.type === "date" || f.type === "time"){
        if(!rowWrap){ rowWrap = document.createElement("div"); rowWrap.className = "wes-row"; box.appendChild(rowWrap); }
        rowWrap.appendChild(wrap);
      }else{
        box.appendChild(wrap);
      }
      if(i === 0 && d.focusFirst !== false && window.matchMedia && !window.matchMedia("(pointer:coarse)").matches){
        setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(e){} }, 30);
      }
    });
    if(!rec.fields.length){
      var p = document.createElement("p"); p.className = "wes-hint"; p.textContent = "មិនអាចរកប្រអប់ត្រូវគ្នាបានទេ — ចុច ⚙ ផ្នែកពេញ ដើម្បីកែ។";
      box.appendChild(p);
    }

    renderSecRow(d.sec, d.present, d.lang, false);
    showSheet();
  }

  function showSheet(){
    /* ប៊ូតុងបើកតែផ្នែកនោះ (លំដាប់ដូច Builder) */
    var q = $id("wesQuick"); q.innerHTML = "";
    QUICK.forEach(function(k){
      var d = secDef(k); if(!d) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "wes-btn"; b.dataset.k = k;
      b.textContent = d.ic + " " + d.t;
      b.addEventListener("click", function(){ openSection(k); });
      q.appendChild(b);
    });
    refreshPosBtns();
    sheet.hidden = false;
    placeDefault(sheet, "bottom");
    dockSync();
    $id("wesJump").style.display = (WIB_ED.rec && WIB_ED.rec.jump) ? "" : "none";
  }

  /* ---------- ផ្នែក៖ រំកិលឡើង/ចុះ + កែក្បាលពាក្យ ---------- */
  var SECBASE = ["welcome", "countdown", "program", "dress", "gallery", "video", "venue", "contacts", "gift", "thanks"];
  function secLabels(lang){ return (typeof LABELS !== "undefined" && LABELS[lang]) ? LABELS[lang] : {}; }
  function secName(key, lang){ var L = secLabels(lang); return L["nav" + key.charAt(0).toUpperCase() + key.slice(1)] || key; }
  function curOrder(){
    var o = Array.isArray(state.secOrder) ? state.secOrder.filter(function(k, i, a){ return SECBASE.indexOf(k) > -1 && a.indexOf(k) === i; }) : [];
    SECBASE.forEach(function(k){ if(o.indexOf(k) < 0) o.push(k); });
    return o;
  }
  function moveSec(key, dir, pres, lang){
    var i = pres.indexOf(key), n = pres[i + dir];
    if(i < 0 || !n) return;
    var ord = curOrder();
    ord.splice(ord.indexOf(key), 1);
    var j = ord.indexOf(n);
    ord.splice(dir < 0 ? j : j + 1, 0, key);
    state.secOrder = ord;
    pres = pres.slice(); pres.splice(i, 1); pres.splice(i + dir, 0, key);
    WIB_ED.scrollSec = { key: key, lang: lang };
    renderSecRow(key, pres, lang, WIB_ED.secTitleOn, WIB_ED.secHasTitle);
    scheduleUpdate();
  }
  function renderSecRow(key, present, lang, withTitle, hasTitle){
    var box = $id("wesSec"); box.innerHTML = "";
    WIB_ED.secTitleOn = !!withTitle; WIB_ED.secHasTitle = !!hasTitle;
    if(!key || SECBASE.indexOf(key) < 0){ box.style.display = "none"; WIB_ED.secSel = null; return; }
    WIB_ED.secSel = { key: key, lang: lang === "en" ? "en" : "km" };
    box.style.display = ""; box.className = "wes-sec";
    var pres = (present || []).filter(function(k){ return SECBASE.indexOf(k) > -1; }), i = pres.indexOf(key);
    var row = document.createElement("div"); row.className = "wes-sr";
    var nm = document.createElement("b"); nm.textContent = "ផ្នែក៖ " + secName(key, lang);
    var up = document.createElement("button"); up.type = "button"; up.className = "wes-btn"; up.textContent = "↑ ឡើង"; up.disabled = i <= 0;
    var dn = document.createElement("button"); dn.type = "button"; dn.className = "wes-btn"; dn.textContent = "↓ ចុះ"; dn.disabled = i < 0 || i >= pres.length - 1;
    up.addEventListener("click", function(){ moveSec(key, -1, pres, lang); });
    dn.addEventListener("click", function(){ moveSec(key, 1, pres, lang); });
    var off = document.createElement("button"); off.type = "button"; off.className = "wes-btn"; off.textContent = "✗ មិនប្រើ"; off.title = "លាក់ផ្នែកនេះពីធៀប (បើកមកវិញនៅ dock ☑)";
    off.addEventListener("click", function(){ var o = Array.isArray(state.secOff) ? state.secOff.slice() : []; if(o.indexOf(key) < 0) o.push(key); state.secOff = o; closeSheet(); scheduleUpdate(); });
    row.appendChild(nm); row.appendChild(up); row.appendChild(dn); row.appendChild(off); box.appendChild(row);
    var def = secLabels(lang)[key + "Title"];
    if(withTitle && hasTitle && def != null){
      var cur = (state.secTitles && state.secTitles[key] && state.secTitles[key][lang]) || def;
      var wrap = document.createElement("div"); wrap.className = "wes-f";
      var lb = document.createElement("label"); lb.textContent = "ក្បាលពាក្យផ្នែក" + (lang === "en" ? " (English)" : "");
      var inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 80; inp.value = cur; inp.placeholder = def;
      inp.addEventListener("input", function(){
        if(!state.secTitles || typeof state.secTitles !== "object" || Array.isArray(state.secTitles)) state.secTitles = {};
        var v = inp.value.trim(), o = state.secTitles[key] || (state.secTitles[key] = {});
        if(!v || v === def) delete o[lang]; else o[lang] = v.slice(0, 80);
        if(!o.km && !o.en) delete state.secTitles[key];
        scheduleUpdate();
      });
      var rs = document.createElement("button"); rs.type = "button"; rs.className = "wes-btn"; rs.textContent = "↺ ពាក្យដើម"; rs.style.marginTop = "6px";
      rs.addEventListener("click", function(){ inp.value = def; inp.dispatchEvent(new Event("input")); });
      wrap.appendChild(lb); wrap.appendChild(inp); wrap.appendChild(rs); box.appendChild(wrap);
    }
  }
  function openSecSheet(d){
    WIB_ED.sel = null; WIB_ED.rec = null;
    $id("wesTitle").textContent = "▤ " + secName(d.key, d.lang);
    $id("wesFields").innerHTML = "";
    renderSecRow(d.key, d.present, d.lang, true, d.hasTitle);
    showSheet();
    var inp = $id("wesSec").querySelector("input"); if(inp){ try{ inp.focus({ preventScroll: true }); }catch(e){} }
  }

  /* ---------- ប្រើ/មិនប្រើ ផ្នែកនីមួយៗ (ឬទាំងអស់) ---------- */
  function secOffList(){ return Array.isArray(state.secOff) ? state.secOff.filter(function(k){ return SECBASE.indexOf(k) > -1; }) : []; }
  function setSecOff(arr){ state.secOff = arr; scheduleUpdate(); }
  function buildSecList(){
    var box = document.createElement("div");
    function draw(){
      box.innerHTML = "";
      var off = secOffList();
      var top = document.createElement("div"); top.className = "wes-quick"; top.style.marginBottom = "8px";
      [["✓ ប្រើទាំងអស់", function(){ state.coverOff = false; setSecOff([]); draw(); }], ["✗ មិនប្រើទាំងអស់", function(){ setSecOff(SECBASE.slice()); draw(); }]].forEach(function(x){
        var b = document.createElement("button"); b.type = "button"; b.className = "wes-btn"; b.textContent = x[0]; b.addEventListener("click", x[1]); top.appendChild(b);
      });
      box.appendChild(top);
      function row(label, on, onChange, upDown){
        var r = document.createElement("div"); r.className = "wes-sr"; r.style.cssText = "padding:5px 0;border-bottom:1px solid var(--b-line,#eee);";
        var lb = document.createElement("label"); lb.style.cssText = "flex:1;display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;";
        var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = on; cb.style.cssText = "width:18px;height:18px;";
        cb.addEventListener("change", function(){ onChange(cb.checked); });
        lb.appendChild(cb); lb.appendChild(document.createTextNode(label)); r.appendChild(lb);
        if(upDown){ upDown.forEach(function(b){ r.appendChild(b); }); }
        box.appendChild(r);
      }
      row("📷 រូបគម្រប (Cover)", !state.coverOff, function(v){ state.coverOff = !v; scheduleUpdate(); });
      var ord = curOrder();
      ord.forEach(function(k, i){
        var up = document.createElement("button"), dn = document.createElement("button");
        [up, dn].forEach(function(b){ b.type = "button"; b.className = "wes-btn"; });
        up.textContent = "↑"; dn.textContent = "↓"; up.disabled = i === 0; dn.disabled = i === ord.length - 1;
        up.style.opacity = up.disabled ? ".35" : ""; dn.style.opacity = dn.disabled ? ".35" : "";
        function mv(d){ var o = curOrder(), j = o.indexOf(k), n = j + d; if(n < 0 || n >= o.length) return; o.splice(j, 1); o.splice(n, 0, k); state.secOrder = o; scheduleUpdate(); draw(); }
        up.addEventListener("click", function(){ mv(-1); }); dn.addEventListener("click", function(){ mv(1); });
        row(secName(k, "km") + " · " + secName(k, "en"), off.indexOf(k) < 0, function(v){
          var o2 = secOffList().filter(function(x){ return x !== k; }); if(!v) o2.push(k); setSecOff(o2);
        }, [up, dn]);
      });
      var hint = document.createElement("p"); hint.className = "wes-hint";
      hint.textContent = "ផ្នែកដែលគ្មានទិន្នន័យ (ឧ. គ្មានវិឌីអូ) មិនបង្ហាញទោះបើកក៏ដោយ · ចុចលើផ្នែកក្នុង Preview ដើម្បីកែក្បាលពាក្យ";
      box.appendChild(hint);
    }
    draw();
    return box;
  }

  /* ---------- ពង្រីក / រំកិល រូបគម្រប និងរូប Pre-wedding ---------- */
  function openAdjSheet(kind, idx){
    var isCover = kind === "cover";
    WIB_ED.sel = null; WIB_ED.rec = null; WIB_ED.secSel = null;
    $id("wesTitle").textContent = isCover ? "🖼 រូបគម្រប (Cover)" : "📷 រូបភាពទី " + (idx + 1);
    $id("wesSec").innerHTML = ""; $id("wesSec").style.display = "none";
    var box = $id("wesFields"); box.innerHTML = "";
    function cur(){
      if(isCover) return { z: Number(state.coverZoom) || 100, x: Number(state.coverFocusX), y: Number(state.coverFocusY) };
      var a = state.photoAdj && state.photoAdj[idx];
      return a ? { z: Number(a.z) || 100, x: Number(a.x), y: Number(a.y) } : { z: 100, x: 50, y: 50 };
    }
    function put(p){
      if(isCover){ state.coverZoom = p.z; state.coverFocusX = p.x; state.coverFocusY = p.y; if(typeof buildCoverFocus === "function") try{ buildCoverFocus(); }catch(e){} }
      else {
        if(!state.photoAdj || typeof state.photoAdj !== "object" || Array.isArray(state.photoAdj)) state.photoAdj = {};
        if(p.z === 100 && p.x === 50 && p.y === 50) delete state.photoAdj[idx]; else state.photoAdj[idx] = { z: p.z, x: p.x, y: p.y };
      }
      scheduleUpdate();
    }
    var c0 = cur(), sliders = [];
    [["ពង្រីក (100% = ដើម)", "z", 100, 300, 5, "%"], ["ទីតាំង ឆ្វេង ↔ ស្តាំ", "x", 0, 100, 1, "%"], ["ទីតាំង លើ ↕ ក្រោម", "y", 0, 100, 1, "%"]].forEach(function(r){
      var wrap = document.createElement("div"); wrap.className = "wes-f";
      var lb = document.createElement("label"), val = document.createElement("b");
      lb.textContent = r[0] + " "; lb.appendChild(val);
      var inp = document.createElement("input"); inp.type = "range"; inp.min = r[2]; inp.max = r[3]; inp.step = r[4]; inp.value = c0[r[1]];
      val.textContent = inp.value + r[5];
      inp.addEventListener("input", function(){
        val.textContent = inp.value + r[5];
        var p = cur(); p[r[1]] = +inp.value; put(p);
      });
      sliders.push([r[1], inp, val, r[5]]);
      wrap.appendChild(lb); wrap.appendChild(inp); box.appendChild(wrap);
    });
    var row = document.createElement("div"); row.className = "wes-quick";
    var rs = document.createElement("button"); rs.type = "button"; rs.className = "wes-btn"; rs.textContent = "↺ ដើម";
    rs.addEventListener("click", function(){
      var d0 = isCover ? { z: 100, x: 50, y: 35 } : { z: 100, x: 50, y: 50 };
      sliders.forEach(function(sl){ sl[1].value = d0[sl[0]]; sl[2].textContent = d0[sl[0]] + sl[3]; });
      put(d0);
    });
    row.appendChild(rs);
    if(isCover){
      var off = document.createElement("button"); off.type = "button"; off.className = "wes-btn"; off.textContent = "✗ មិនប្រើរូបគម្រប";
      off.addEventListener("click", function(){ state.coverOff = true; scheduleUpdate(); closeSheet(); });
      row.appendChild(off);
    }
    box.appendChild(row);
    var hint = document.createElement("p"); hint.className = "wes-hint";
    hint.textContent = isCover ? "បើកមកវិញ៖ ចុចប៊ូតុង ☑ នៅ dock ខាងឆ្វេង រួចធីក «រូបគម្រប»។ ក្នុងស៊ុមរូប ការរំកិលដំណើរការពេលពង្រីកលើស 100%។" : "ការរំកិលបានលុះត្រាតែរូបមានផ្នែកហួសស៊ុម ឬបានពង្រីក។";
    box.appendChild(hint);
    showSheet();
  }


  function refreshPosBtns(){
    var has = state.pos && Object.keys(state.pos).length > 0;
    var one = WIB_ED.sel && WIB_ED.sel.pid && state.pos && state.pos[WIB_ED.sel.pid];
    $id("wesPosOne").style.display = one ? "" : "none";
    $id("wesPosAll").style.display = has ? "" : "none";
    $id("wesPos").style.display = (one || has) ? "" : "none";
  }
  $id("wesPosOne").addEventListener("click", function(){
    if(WIB_ED.sel && WIB_ED.sel.pid && state.pos){ delete state.pos[WIB_ED.sel.pid]; saveDraft(); refreshPosBtns(); scheduleUpdate(); }
  });
  $id("wesPosAll").addEventListener("click", function(){
    if(!window.confirm("ត្រឡប់ទីតាំង និងទំហំអត្ថបទទាំងអស់ទៅលំនាំដើម?")) return;
    state.pos = {}; saveDraft(); refreshPosBtns(); scheduleUpdate();
  });
  $id("wesJump").addEventListener("click", function(){
    if(WIB_ED.rec && WIB_ED.rec.jump) jumpTo(WIB_ED.rec.jump);
  });

  /* ---------- សារពី iframe ---------- */
  window.addEventListener("message", function(e){
    var f = $id("frame");
    if(!f || e.source !== f.contentWindow) return;
    var d = e.data;
    if(!d || d.wibEdit !== 1) return;
    if(d.type === "photo"){
      openAdjSheet("photo", d.i);
    }else if(d.type === "cover"){
      openAdjSheet("cover", 0);
    }else if(d.type === "sec"){
      openSecSheet(d);
    }else if(d.type === "pick"){
      WIB_ED.secSel = d.sec ? { key: d.sec, lang: d.lang } : null;
      if(fieldsFor(d)) openSheet(d);
      else if(d.role === "host" || d.role === "hostsPlain") jumpTo("host1F");
    }else if(d.type === "focus"){
      state.coverFocusX = d.x; state.coverFocusY = d.y;
      if(typeof saveDraft === "function") saveDraft();
      if(typeof buildCoverFocus === "function") buildCoverFocus();
    }else if(d.type === "pos"){
      if(!state.pos || typeof state.pos !== "object") state.pos = {};
      if(!d.x && !d.y && d.s === 1) delete state.pos[d.pid];
      else state.pos[d.pid] = { x: d.x, y: d.y, s: d.s };
      if(typeof saveDraft === "function") saveDraft();
      refreshPosBtns();
    }else if(d.type === "seal"){
      state.sealSize = d.size;
      if(typeof saveDraft === "function") saveDraft();
      if(typeof buildSealSelect === "function") buildSealSelect();
    }
  });
})();

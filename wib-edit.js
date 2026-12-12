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
  ["secSub", ".section-sub[data-sub]"],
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
  ["contactName", ".contact-name"],
  ["secSub", "[data-sub]"],
  ["secTitle", "section[data-nav] .section-title"],
  ["footNames", "footer > div[data-foot]"],
  ["subDate", ".section-sub:not([data-sub])"],
  ["contactPhone", ".contact-phone"],
  ["cdLabel", ".cd-label"],
  ["mapBtn", ".map-btn"],
  ["giftWho", ".gift-who"],
  ["dressLabel", ".dress-label"]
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
  /* Preview៖ សញ្ញាចម្រៀង ពេលមិនទាន់ជ្រើសចម្រៀង */
  var note = (s && s.__preview && !s.musicOff && !(typeof musicAsset !== "undefined" && musicAsset))
    ? '<div style="position:fixed;right:16px;bottom:18px;z-index:100;padding:10px 14px;border-radius:999px;background:rgba(20,20,20,.65);color:#fff;font-size:13px">🎵 មិនទាន់មានចម្រៀង</div>' : "";
  return note + "<script>(" + wibPosRuntime.toString() + ")(" + cfg + ");<\/script>";
}

/* ======================================================================
   ផ្នែក A — កូដដែលដំណើរការ "ក្នុង" iframe (បម្លែងជាអក្សរ ហើយបញ្ចូលក្នុងទំព័រ Preview)
   ហាមប្រើអថេរពីខាងក្រៅ function នេះ។
   ====================================================================== */
function wibEditRuntime(cfg){
  var ROLES = cfg.roles || [];
  var on = !!cfg.on, hoverEl = null, selEl = null, lastEl = null, ied = null;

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
    if(!hoverEl){   /* ក្បាលពាក្យផ្នែក (ចំណងដៃ · អរគុណ · ទំនាក់ទំនង ...) កែបានដែរ → បង្ហាញរង្វង់ដាច់ៗ */
      var ti = e.target.closest(".section-title");
      if(ti && ti.closest("section[data-nav]") && ti.closest("section[data-nav]").getAttribute("data-nav") !== "home") hoverEl = ti;
    }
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
    if(ied && ied.contains(e.target)) return;   /* កំពុងកែអត្ថបទ → ទុកឲ្យ cursor ដើរតាមធម្មតា */
    var bk = e.target.closest("[data-blk]");   /* ប្លុកបន្ថែម (🧱) → បើកឧបករណ៍ប្លុក */
    if(bk){
      e.preventDefault(); e.stopPropagation();
      selEl = null; hideHandles(); mark(null, "wib-ed-secsel"); mark(bk, "wib-ed-sel");
      parent.postMessage({ wibEdit: 1, type: "block", id: bk.getAttribute("data-blk") }, "*");
      return;
    }
    var m = match(e.target);
    var secEl = secOf(e.target);
    if(!m){
      /* រូប Pre-wedding (ក្នុង Gallery ឬគូស៊ុម) → ពង្រីក/រំកិល · រូបគម្រប → ពង្រីក/រំកិល/បិទ */
      var pf = e.target.closest(".ly-pair .ly-pf"), gi = e.target.closest(".gallery-item");
      var pk = peFind(e.target);
      if(pk){
        /* រូប Gallery · រូបស៊ុមគូ · រូបគម្របក្នុងស៊ុម → ឧបករណ៍កែផ្ទាល់លើរូប (ដូរ · ដក · អូសរំកិល · អូសជ្រុងពង្រីក) */
        e.preventDefault(); e.stopPropagation();
        peShow(pk, true);
        return;
      }
      if(!secEl && e.target.closest(".hero.has-cover, .ly-pf")){
        e.preventDefault(); e.stopPropagation();
        parent.postMessage({ wibEdit: 1, type: "cover" }, "*");
        return;
      }
      if(!secEl){
        /* ចុចលើផ្ទៃទទេនៃផ្នែកលើគេ (Hero) → ឧបករណ៍ពណ៌ */
        if(e.target.closest(".hero") && !e.target.closest("a,button,input,select,textarea,video,iframe,label,summary")){
          e.preventDefault(); e.stopPropagation();
          parent.postMessage({ wibEdit: 1, type: "color" }, "*");
        }
        return;
      }
      if(!e.target.closest(".section-title") && e.target.closest("a,button,input,select,textarea,video,iframe,label,summary")) return;
      e.preventDefault(); e.stopPropagation();
      selEl = null; hideHandles(); mark(null, "wib-ed-sel"); markSec(secEl);
      var h = secEl.querySelector(".section-title");
      var tClick = e.target.closest(".section-title");
      if(tClick) lastEl = tClick;
      parent.postMessage({ wibEdit: 1, type: "sec", titleClick: !!tClick, key: secEl.getAttribute("data-nav"), lang: langOf(secEl), hasTitle: !!h, title: h ? (h.textContent || "").replace(/\u200b/g, "").trim() : "", present: presentKeys(secEl) }, "*");
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    selEl = m.el; lastEl = m.el;
    mark(m.el, "wib-ed-sel");
    markSec(secEl);
    var txt = (m.el.textContent || "").replace(/\u200b/g, "").trim();
    var pid = pidFor(m.sel, m.el, m.role);
    showHandles(pid);
    parent.postMessage({ wibEdit: 1, type: "pick", role: m.role, lang: langOf(m.el), idx: indexOf(m), pid: pid, text: txt, sec: secEl ? secEl.getAttribute("data-nav") : "", present: secEl ? presentKeys(secEl) : [] }, "*");
  }, true);

  /* ដកចំណុចអូស ✥ ◢ ចេញ — ចុចលើធាតុក្នុង Preview នឹងបើកឧបករណ៍ត្រូវគ្នាក្នុងប្រអប់អណ្តែតវិញ (អក្សរ · រូបភាព · ពណ៌) */
  var selPid = null;
  function pidFor(sel, el, role){
    var sec = el.closest(".lang-section"); if(!sec) return null;
    var i = Array.prototype.indexOf.call(sec.querySelectorAll(sel), el);
    return i < 0 ? null : role + ":" + i;
  }
  function hideHandles(){ selPid = null; }
  function showHandles(pid){ selPid = pid; }

  /* ---- កែអត្ថបទផ្ទាល់លើ Preview (ពេលពង្រីកពេញអេក្រង់) ---- */
  function readText(el){ return String(el.innerText != null ? el.innerText : el.textContent).replace(/\u200b/g, "").replace(/\n+$/, ""); }
  function stopInline(silent){
    if(!ied) return;
    var el = ied; ied = null;
    el.removeAttribute("contenteditable"); el.classList.remove("wib-ed-editing");
    if(!silent) parent.postMessage({ wibEdit: 1, type: "inlineEnd" }, "*");
  }
  function startInline(el, multi){
    if(!el) return;
    stopInline(true);
    ied = el;
    el.textContent = readText(el);           /* អក្សរសុទ្ធ — លុបឥទ្ធិពលអក្សរបណ្តោះអាសន្ន */
    el.classList.add("wib-ed-editing");
    el.setAttribute("contenteditable", "plaintext-only");
    if(el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
    try{ el.focus(); var r = document.createRange(); r.selectNodeContents(el); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r); }catch(err){}
    el.addEventListener("input", function(){ parent.postMessage({ wibEdit: 1, type: "inlineText", text: readText(el) }, "*"); });
    el.addEventListener("keydown", function(ev){
      if(ev.key === "Escape"){ ev.preventDefault(); el.blur(); }
      else if(ev.key === "Enter" && !multi && !ev.isComposing){ ev.preventDefault(); el.blur(); }
    });
    el.addEventListener("paste", function(ev){
      ev.preventDefault();
      var tx = (ev.clipboardData || window.clipboardData).getData("text") || "";
      if(!multi) tx = tx.replace(/\s*\n+\s*/g, " ");
      document.execCommand("insertText", false, tx);
    });
    el.addEventListener("blur", function(){ if(ied === el) stopInline(false); });
  }

  /* ---- mouse ជិតគែមលើ → ទំព័រមេបង្ហាញប៊ូតុង «✕ តូចវិញ» (ពេលពង្រីកពេញអេក្រង់) ---- */
  var nearTop = false;
  function setNear(v){ if(v !== nearTop){ nearTop = v; parent.postMessage({ wibEdit: 1, type: "nearTop", near: v }, "*"); } }
  document.addEventListener("mousemove", function(e){ setNear(e.clientY < 70); }, true);
  document.documentElement.addEventListener("mouseleave", function(){ setNear(false); });

  /* ---- ឧបករណ៍កែរូបផ្ទាល់លើរូប៖ បង្ហាញពេលដាក់ mouse លើ ឬចុចលើរូប ----
     ប្រភេទរូប៖ gal = រូប Gallery · pair = រូបក្នុងស៊ុមគូ (កូនកម្លោះ/កូនក្រមុំ) · cover = រូបគម្របតែមួយក្នុងស៊ុម (l2)
     • អូសលើរូប = រំកិល (ក្រោយពង្រីក) · អូសជ្រុងទាំង ៤ = ពង្រីក/ពង្រួម
     • ប៊ូតុង 🔄 ដូររូប · ↺ ដើម · 🗑 ដករូប (ចុចពីរដង) · ចុចលើរូប = ឱ្យឧបករណ៍នៅជាប់ */
  var PE = { box: null, bar: null, zl: null, el: null, kind: "", i: -1, pinned: false, adj: cfg.adj || {}, cadj: cfg.cadj || {}, drag: null, cur: null, raf: 0, delT: null, delArm: false, delBtn: null };
  function cl(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function idxIn(list, el){ return Array.prototype.indexOf.call(list, el); }
  function peFind(t){
    if(!t || !t.closest) return null;
    var pf = t.closest(".ly-pf");
    if(pf){
      var ls = pf.closest(".lang-section"); if(!ls) return null;
      if(pf.closest(".ly-pair")) return { kind: "pair", i: idxIn(ls.querySelectorAll(".ly-pair .ly-pf"), pf), el: pf };
      if(pf.closest(".hero")) return { kind: "cover", i: 0, el: pf };
      return null;
    }
    var gi = t.closest(".gallery-item");
    if(gi && gi.querySelector("img")){
      var gl = gi.closest(".lang-section"); if(!gl) return null;
      return { kind: "gal", i: idxIn(gl.querySelectorAll(".gallery-item"), gi), el: gi.querySelector(".frame") || gi };
    }
    return null;
  }
  function peDef(kind){ return kind === "cover" ? { z: 100, x: 50, y: 35 } : { z: 100, x: 50, y: 50 }; }
  function peCur(kind, i){
    var d = peDef(kind), a = kind === "cover" ? PE.cadj : PE.adj[i];
    if(!a) return d;
    var z = Number(a.z), x = Number(a.x), y = Number(a.y);
    return { z: isFinite(z) && z >= 100 ? z : 100, x: isFinite(x) ? x : d.x, y: isFinite(y) ? y : d.y };
  }
  function peIsDef(kind, p){ return kind === "cover" ? p.z <= 100 : (p.z <= 100 && p.x === 50 && p.y === 50); }
  function peApply(kind, i, p, live){
    var secs = document.querySelectorAll(".lang-section"), def = peIsDef(kind, p);
    for(var a = 0; a < secs.length; a++){
      if(kind === "gal"){
        var gi = secs[a].querySelectorAll(".gallery-item")[i]; if(!gi) continue;
        var img = gi.querySelector("img"), fr = gi.querySelector(".frame"); if(!img) continue;
        if(def){
          img.style.removeProperty("object-fit"); img.style.removeProperty("object-position");
          img.style.removeProperty("transform"); img.style.removeProperty("transform-origin");
          if(fr) fr.classList.remove("pz");
        }else{
          img.style.objectFit = "cover"; img.style.objectPosition = p.x + "% " + p.y + "%";
          img.style.transform = "scale(" + (p.z / 100).toFixed(2) + ")"; img.style.transformOrigin = p.x + "% " + p.y + "%";
          if(fr) fr.classList.add("pz");
        }
        img.style.transition = live ? "none" : "";
      }else{
        var pf = kind === "pair" ? secs[a].querySelectorAll(".ly-pair .ly-pf")[i] : secs[a].querySelector(".hero .ly-pf");
        var ph = pf ? pf.querySelector(".ly-pf-ph") : null; if(!ph) continue;
        if(def){ ph.removeAttribute("data-z"); ph.style.removeProperty("--cz"); ph.style.removeProperty("--pfx"); ph.style.removeProperty("--pfy"); }
        else{ ph.setAttribute("data-z", "1"); ph.style.setProperty("--cz", (p.z / 100).toFixed(2)); ph.style.setProperty("--pfx", p.x + "%"); ph.style.setProperty("--pfy", p.y + "%"); }
      }
    }
  }
  function peCommit(kind, i, p){
    if(kind === "cover"){
      PE.cadj = { z: p.z, x: p.x, y: p.y };
      parent.postMessage({ wibEdit: 1, type: "coverAdj", z: p.z, x: p.x, y: p.y }, "*");
      return;
    }
    if(peIsDef(kind, p)) delete PE.adj[i]; else PE.adj[i] = { z: p.z, x: p.x, y: p.y };
    parent.postMessage({ wibEdit: 1, type: "photoAdj", i: i, z: p.z, x: p.x, y: p.y }, "*");
  }
  function peLabel(p){ if(PE.zl) PE.zl.textContent = "🔍 " + Math.round((p || peCur(PE.kind, PE.i)).z) + "%"; }
  function peDisarm(){
    clearTimeout(PE.delT); PE.delArm = false;
    if(PE.delBtn){ PE.delBtn.classList.remove("arm"); var t = PE.delBtn.querySelector(".t"); if(t) t.textContent = " ដក"; }
  }
  function peRect(){
    if(!PE.el || !PE.el.isConnected){ peHide(); return; }
    var r = PE.el.getBoundingClientRect(), b = PE.box.style;
    PE.box.classList.toggle("compact", r.width < 280);
    b.left = (r.left - 4) + "px"; b.top = (r.top - 4) + "px"; b.width = (r.width + 8) + "px"; b.height = (r.height + 8) + "px";
    PE.raf = requestAnimationFrame(peRect);
  }
  function peHide(){
    cancelAnimationFrame(PE.raf); peDisarm();
    if(PE.box){ PE.box.classList.remove("show"); PE.box.classList.remove("pin"); PE.box.classList.remove("drag"); }
    PE.el = null; PE.kind = ""; PE.i = -1; PE.pinned = false; PE.drag = null;
  }
  function peBuild(){
    if(PE.box) return;
    var b = document.createElement("div"); b.className = "wib-pe wib-ed-ui";
    b.innerHTML = '<div class="wib-pe-body" title="អូសដើម្បីរំកិលរូប (ពង្រីកមុនសិន)"></div>'
      + '<div class="wib-pe-bar"><span class="wib-pe-z"></span>'
      + '<button type="button" data-a="pick" title="ដូររូបថ្មី">🔄<span class="t"> ដូររូប</span></button>'
      + '<button type="button" data-a="reset" title="ត្រឡប់ការពង្រីក/ទីតាំងទៅដើម">↺<span class="t"> ដើម</span></button>'
      + '<button type="button" data-a="del" title="ដករូបនេះចេញ (ចុចពីរដង)">🗑<span class="t"> ដក</span></button></div>'
      + '<i class="wib-pe-h" data-c="nw"></i><i class="wib-pe-h" data-c="ne"></i><i class="wib-pe-h" data-c="sw"></i><i class="wib-pe-h" data-c="se"></i>';
    document.body.appendChild(b);
    PE.box = b; PE.bar = b.querySelector(".wib-pe-bar"); PE.zl = b.querySelector(".wib-pe-z"); PE.delBtn = b.querySelector('[data-a="del"]');
    b.addEventListener("pointerdown", function(e){
      if(e.button !== undefined && e.button !== 0) return;
      if(e.target.closest(".wib-pe-bar") || !PE.el) return;
      e.preventDefault(); e.stopPropagation();
      var r = PE.el.getBoundingClientRect(), c = peCur(PE.kind, PE.i);
      var isZoom = !!e.target.closest(".wib-pe-h");
      PE.drag = { mode: isZoom ? "zoom" : "pan", id: e.pointerId, sx: e.clientX, sy: e.clientY, r: r, z0: c.z, x0: c.x, y0: c.y, moved: false, el: e.target,
        d0: Math.max(12, Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))) };
      try{ e.target.setPointerCapture(e.pointerId); }catch(err){}
      b.classList.add("drag"); peDisarm();
    });
    b.addEventListener("pointermove", function(e){
      var d = PE.drag; if(!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.sx, dy = e.clientY - d.sy;
      if(!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      d.moved = true; e.preventDefault();
      var p = { z: d.z0, x: d.x0, y: d.y0 };
      if(d.mode === "zoom"){
        var dist = Math.hypot(e.clientX - (d.r.left + d.r.width / 2), e.clientY - (d.r.top + d.r.height / 2));
        p.z = cl(Math.round(d.z0 * dist / d.d0), 100, 300);
      }else{
        var zr = d.z0 / 100;
        if(zr > 1.02){   /* ទីតាំង % ↔ ផ្នែកដែលមើលឃើញ៖ អូស ១ px = រូបរំកិលតាមម្រាមដៃ ១ : ១ */
          p.x = cl(Math.round(d.x0 - dx / d.r.width * 100 / (zr - 1)), 0, 100);
          p.y = cl(Math.round(d.y0 - dy / d.r.height * 100 / (zr - 1)), 0, 100);
        }
      }
      PE.cur = p; peApply(PE.kind, PE.i, p, true); peLabel(p);
    });
    function end(e){
      var d = PE.drag; if(!d || (e && e.pointerId !== d.id)) return;
      PE.drag = null; b.classList.remove("drag");
      try{ d.el.releasePointerCapture(d.id); }catch(err){}
      if(d.moved && PE.cur){ peApply(PE.kind, PE.i, PE.cur, false); peCommit(PE.kind, PE.i, PE.cur); PE.cur = null; }
      PE.pinned = true; b.classList.add("pin");   /* ក្រោយអូស ឬចុច៖ ឧបករណ៍នៅជាប់ (ទោះ mouse ចេញក្រៅ Preview) រហូតចុចកន្លែងផ្សេង ឬ Esc */
    }
    b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    PE.bar.addEventListener("click", function(e){
      var btn = e.target.closest("button"); if(!btn || PE.i < 0) return;
      e.preventDefault(); e.stopPropagation();
      var a = btn.getAttribute("data-a"), cover = PE.kind === "cover";
      if(a === "pick"){ peDisarm(); parent.postMessage(cover ? { wibEdit: 1, type: "coverPick" } : { wibEdit: 1, type: "photoPick", i: PE.i }, "*"); }
      else if(a === "reset"){ peDisarm(); var p0 = peDef(PE.kind); peApply(PE.kind, PE.i, p0, false); peCommit(PE.kind, PE.i, p0); peLabel(p0); }
      else if(a === "del"){
        if(!PE.delArm){ PE.delArm = true; btn.classList.add("arm"); btn.querySelector(".t").textContent = " ប្រាកដទេ?"; PE.delT = setTimeout(peDisarm, 2600); }
        else{ var di = PE.i; peHide(); parent.postMessage(cover ? { wibEdit: 1, type: "coverDel" } : { wibEdit: 1, type: "photoDel", i: di }, "*"); }
      }
    });
  }
  function peShow(f, pin){
    if(!on || ied || !f || f.i < 0) return;
    peBuild();
    if(PE.el !== f.el){ peDisarm(); PE.el = f.el; PE.kind = f.kind; PE.i = f.i; }
    if(pin) PE.pinned = true;
    PE.box.classList.add("show"); PE.box.classList.toggle("pin", PE.pinned);
    peLabel();
    cancelAnimationFrame(PE.raf); peRect();
  }
  document.addEventListener("mouseover", function(e){
    if(!on || PE.drag || !e.target || !e.target.closest) return;
    if(e.target.closest(".wib-pe")) return;
    var f = peFind(e.target);
    if(f){ if(PE.el && PE.el !== f.el && PE.pinned) return; peShow(f, false); }
    else if(PE.el && !PE.pinned) peHide();
  }, true);
  document.addEventListener("pointerdown", function(e){
    if(!PE.el || !e.target || !e.target.closest || e.target.closest(".wib-pe")) return;
    var f = peFind(e.target);
    if(f && f.el === PE.el) return;
    peHide();
  }, true);
  document.documentElement.addEventListener("mouseleave", function(){ if(PE.el && !PE.pinned && !PE.drag) peHide(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && PE.el) peHide(); });

  /* ---- អូសរូបពីម៉ាស៊ីនមកទម្លាក់លើរូបគម្រប / រូប Pre-wedding ---- */
  function hasFiles(ev){ return !!(ev.dataTransfer && Array.prototype.indexOf.call(ev.dataTransfer.types || [], "Files") > -1); }
  function dropTarget(t){
    if(t.closest(".wib-pe") && PE.el && PE.i >= 0) return { kind: PE.kind === "cover" ? "cover" : "photo", i: PE.i, el: PE.el };
    var pf = t.closest(".ly-pair .ly-pf"), gi = t.closest(".gallery-item");
    if(pf || (gi && gi.querySelector("img"))){
      var ls0 = (pf || gi).closest(".lang-section");
      var list0 = ls0 ? ls0.querySelectorAll(pf ? ".ly-pair .ly-pf" : ".gallery-item") : [];
      return { kind: "photo", i: Array.prototype.indexOf.call(list0, pf || gi), el: pf || gi };
    }
    var cv = t.closest(".hero.has-cover, .ly-pf");
    return cv ? { kind: "cover", i: 0, el: cv } : null;
  }
  document.addEventListener("dragover", function(e){
    if(!on || !hasFiles(e) || !e.target || !e.target.closest) return;
    e.preventDefault();
    var d = dropTarget(e.target); mark(d ? d.el : null, "wib-ed-drop");
  }, true);
  document.addEventListener("dragleave", function(e){ if(e.relatedTarget === null) mark(null, "wib-ed-drop"); }, true);
  document.addEventListener("drop", function(e){
    if(!on || !hasFiles(e) || !e.target || !e.target.closest) return;
    e.preventDefault(); e.stopPropagation(); mark(null, "wib-ed-drop");
    var f = e.dataTransfer.files && e.dataTransfer.files[0]; if(!f) return;
    var d = dropTarget(e.target);
    parent.postMessage({ wibEdit: 1, type: "dropimg", kind: d ? d.kind : "photo", i: d ? d.i : -1, file: f }, "*");
  }, true);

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

  /* ---- បើក/បិទរបៀបកែ ពីទំព័រមេ ---- */
  function applyMode(){
    document.documentElement.classList.toggle("wib-ed-on", on);
    if(!on){ stopInline(true); peHide(); mark(null, "wib-ed-hover"); mark(null, "wib-ed-sel"); mark(null, "wib-ed-secsel"); hideHandles(); }
  }
  window.addEventListener("message", function(e){
    if(e.source !== parent || !e.data) return;
    if(e.data.wibEditCmd === "mode"){ on = !!e.data.on; applyMode(); }
    if(e.data.wibEditCmd === "clear"){ mark(null, "wib-ed-sel"); mark(null, "wib-ed-secsel"); hideHandles(); }
    if(e.data.wibEditCmd === "inlineStart"){ startInline(lastEl, !!e.data.multi); }
    if(e.data.wibEditCmd === "inlineStop"){ stopInline(true); }
  });
  applyMode();
}

/* CSS សម្រាប់ផ្នែកខាងក្នុង iframe */
var WIB_ED_CSS = ""
  + "html.wib-ed-on .wib-ed-hover{outline:2px dashed #C9A24B;outline-offset:3px;cursor:pointer;}"
  + "html.wib-ed-on .wib-ed-sel{outline:2px solid #C9A24B;outline-offset:3px;}"
  + "html.wib-ed-on [data-blk]{cursor:pointer;}html.wib-ed-on [data-blk]:hover{outline:2px dashed #C9A24B;outline-offset:-4px;}html.wib-ed-on [data-blk].wib-ed-sel{outline:2px solid #C9A24B;outline-offset:-4px;}"
  + "html.wib-ed-on section.wib-ed-secsel{outline:2px dashed #C9A24B;outline-offset:-6px;}"
  + "html.wib-ed-on .wib-ed-editing{outline:2px solid #2f9e5a;outline-offset:3px;cursor:text;-webkit-user-select:text;user-select:text;min-width:1em;}"
  + "html.wib-ed-on .wib-ed-drop{outline:3px dashed #2f9e5a;outline-offset:-3px;}"
  + ".wib-pe{display:none;}"
  + "html.wib-ed-on .wib-pe.show{display:block;position:fixed;z-index:2147482500;box-sizing:border-box;border:2px dashed #C9A24B;border-radius:6px;pointer-events:none;}"
  + "html.wib-ed-on .wib-pe.show.pin,html.wib-ed-on .wib-pe.show.drag{border-style:solid;}"
  + ".wib-pe-body{position:absolute;inset:0;pointer-events:auto;cursor:grab;touch-action:none;}"
  + ".wib-pe.drag .wib-pe-body{cursor:grabbing;}"
  + ".wib-pe-h{position:absolute;width:20px;height:20px;box-sizing:border-box;border-radius:50%;background:#C9A24B;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.55);pointer-events:auto;touch-action:none;}"
  + ".wib-pe-h[data-c=nw]{left:-8px;top:-8px;cursor:nwse-resize;}.wib-pe-h[data-c=se]{right:-8px;bottom:-8px;cursor:nwse-resize;}"
  + ".wib-pe-h[data-c=ne]{right:-8px;top:-8px;cursor:nesw-resize;}.wib-pe-h[data-c=sw]{left:-8px;bottom:-8px;cursor:nesw-resize;}"
  + ".wib-pe-bar{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:5px;max-width:calc(100% - 28px);pointer-events:auto;}"
  + ".wib-pe-bar button,.wib-pe-z{font:600 12px/1 sans-serif;padding:6px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.85);background:rgba(30,24,12,.78);color:#fff;white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.4);}"
  + ".wib-pe.compact:not(.drag) .wib-pe-z{display:none;}"
  + ".wib-pe.compact .wib-pe-bar button:not(.arm) .t{display:none;}.wib-pe.compact .wib-pe-bar button{padding:6px 8px;}"
  + ".wib-pe-bar button.arm{background:#b3262e;}"
  + ".wib-pe-bar button{cursor:pointer;}.wib-pe-bar button:hover{background:#C9A24B;}.wib-pe-z{background:rgba(255,255,255,.88);color:#3a2e12;border-color:transparent;}"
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
  var cfg = JSON.stringify({ on: !!WIB_ED.on, sel: s.__editSel || null, secSel: s.__editSec || null, roles: WIB_ROLES_, adj: (s.photoAdj && typeof s.photoAdj === "object" && !Array.isArray(s.photoAdj)) ? s.photoAdj : {}, cadj: { z: Number(s.coverZoom) || 100, x: Number(s.coverFocusX), y: Number(s.coverFocusY) } }).replace(/</g, "\\u003c");
  return "<style>" + WIB_ED_CSS + "</style><script>(" + wibEditRuntime.toString() + ")(" + cfg + ");<\/script>";
}

/* ======================================================================
   ផ្នែក B — ទំព័រមេ (builder)
   ====================================================================== */

/* គូរ Preview ឡើងវិញ ហើយរក្សាទីតាំង scroll
   មិនបន្ទោះ/ញាក់៖ Preview ចាស់នៅបង្ហាញដដែល ខណៈ Preview ថ្មីត្រូវបានគូរ (លាក់ ពីលើកន្លែងដដែល)
   រួចរាល់ហើយ (រូប + ពុម្ពអក្សរ + scroll) ទើបជំនួសភ្លាមៗ — គ្មានផ្ទាំងសទទេ ហើយក៏គ្មានស៊ុមបៃតង «✓ បានកែ» ទៀតទេ */
var wibKeepY_ = 0;
function wibJump_(w, y){
  try{ w.document.documentElement.style.scrollBehavior = "auto"; wibJump_(w, y); }catch(e){}
}
setInterval(function(){
  var f = document.getElementById("frame");
  if(!f || !f.offsetHeight) return;
  try{
    if(f.wibPend != null){ wibJump_(f.contentWindow, f.wibPend); f.wibPend = null; return; }
    var d = f.contentDocument;
    if(d && d.readyState === "complete" && !d.getElementById("openCover")) wibKeepY_ = f.contentWindow.pageYOffset;
  }catch(e){}
}, 200);
function wibSetPreview_(html){
  var f = document.getElementById("frame");
  if(!f) return;
  var y = 0;
  try{ y = f.offsetHeight ? f.contentWindow.pageYOffset : (f.wibPend != null ? f.wibPend : wibKeepY_); }catch(e){}
  var flashOn = Date.now() - (WIB_ED.flashAt || 0) < 4000, flashKey = WIB_ED.flashKey;
  WIB_ED.flashAt = 0;
  if(window.wibApplyEventMode_){ try{ window.wibApplyEventMode_(); }catch(e){} }
  if(WIB_ED.nextFrame){ try{ if(WIB_ED.nextFrame.parentNode) WIB_ED.nextFrame.parentNode.removeChild(WIB_ED.nextFrame); }catch(e){} WIB_ED.nextFrame = null; }
  var r = f.getBoundingClientRect();
  var n = document.createElement("iframe");
  n.setAttribute("aria-hidden", "true");
  n.tabIndex = -1;
  n.style.cssText = "position:fixed;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;max-width:none;box-sizing:border-box;opacity:0;pointer-events:none;z-index:-1;";
  var done = false;
  function swap(){
    if(done) return; done = true;
    if(WIB_ED.nextFrame !== n || !n.parentNode) return;
    WIB_ED.nextFrame = null;
    var cur = document.getElementById("frame");
    n.removeAttribute("style"); n.removeAttribute("aria-hidden"); n.removeAttribute("tabindex");
    if(cur && cur.parentNode){ cur.removeAttribute("id"); cur.parentNode.removeChild(cur); }
    n.id = "frame";
    if(flashOn && n.offsetHeight) setTimeout(function(){ try{ wibFlashPreview_(n.contentDocument, flashKey); n.wibY = n.contentWindow.pageYOffset; }catch(e){} }, 60);
    if(!n.offsetHeight) n.wibPend = n.wibY;
    else if(n.wibY != null){
      wibJump_(n.contentWindow, n.wibY);
      var last = n.contentWindow.pageYOffset;
      [250, 900].forEach(function(ms){ setTimeout(function(){
        var w = n.contentWindow;
        if(!w || Math.abs(w.pageYOffset - last) > 2) return;
        wibJump_(w, n.wibY); last = w.pageYOffset;
      }, ms); });
    }
    try{ n.contentWindow.postMessage({ wibEditCmd: "mode", on: !!WIB_ED.on }, "*"); }catch(e){}
  }
  function ready(){
    if(done) return;
    try{
      var d = n.contentDocument, w = n.contentWindow;
      var jumped = !!(WIB_ED.scrollSec || WIB_ED.scrollBlk);
      if(d && !d.getElementById("openCover")){   // អេក្រង់បើកកំពុងបង្ហាញ → ចាប់ពីលើ
        if(y > 0){
          w.scrollTo(0, y);
          if(WIB_ED.scrollSec){ try{ var ss = d.querySelector('#section-' + WIB_ED.scrollSec.lang + ' section[data-nav="' + WIB_ED.scrollSec.key + '"]'); if(ss) ss.scrollIntoView({ block: "center" }); }catch(e){} }
        }
      }
      if(WIB_ED.scrollBlk){
        var bb = d && d.querySelector('[data-blk="' + String(WIB_ED.scrollBlk).replace(/[^A-Za-z0-9_-]/g, "") + '"]');
        if(bb && !d.getElementById("openCover")){ try{ bb.scrollIntoView({ block: "center" }); }catch(e){} }
        WIB_ED.scrollBlk = null;
      }
      WIB_ED.scrollSec = null;
      if(d && !d.getElementById("openCover")) n.wibY = jumped ? (w.pageYOffset || y) : y;
    }catch(e){}
    setTimeout(swap, 40);
  }
  n.addEventListener("load", function(){
    var d = null, fr = null;
    try{ d = n.contentDocument; fr = d && d.fonts && d.fonts.ready; }catch(e){}
    if(fr && fr.then){
      var tm = setTimeout(ready, 900);
      fr.then(function(){ clearTimeout(tm); ready(); }, ready);
    }else ready();
  });
  setTimeout(function(){ if(!done){ ready(); } }, 5000);
  WIB_ED.nextFrame = n;
  n.srcdoc = html;
  (f.parentNode || document.body).appendChild(n);
}

/* ស៊ុមបៃតង + ស្លាក «✓ បានកែ» លើធាតុក្នុង Preview ដែលទើបកែ (រំកិលទៅរកបើនៅក្រៅអេក្រង់) */
function wibFlashPreview_(d, key){
  var el = null, sel = WIB_ED.sel, i, j, list;
  function visible(x){ return !!(x && x.getClientRects && x.getClientRects().length); }
  if(sel && sel.role){
    for(i = 0; i < WIB_ROLES_.length && !el; i++){
      if(WIB_ROLES_[i][0] !== sel.role) continue;
      list = d.querySelectorAll(WIB_ROLES_[i][1]);
      if(visible(list[sel.idx])) el = list[sel.idx];
    }
  }
  var map = WIB_ED.scrollMap || {};
  if(!el && key && map[key]){
    for(i = 0; i < map[key].length && !el; i++){
      list = d.querySelectorAll(map[key][i]);
      for(j = 0; j < list.length; j++){ if(visible(list[j])){ el = list[j]; break; } }
    }
  }
  if(!el || !d.body) return;
  var w = d.defaultView, r = el.getBoundingClientRect();
  if(r.bottom < 70 || r.top > w.innerHeight - 70){ try{ el.scrollIntoView({ block: "center" }); }catch(e){} r = el.getBoundingClientRect(); }
  var old = d.getElementById("wib-flash-ov"); if(old && old.parentNode) old.parentNode.removeChild(old);
  var ov = d.createElement("div"); ov.id = "wib-flash-ov";
  ov.style.cssText = "position:fixed;pointer-events:none;z-index:2147483600;box-sizing:border-box;border:3px solid #2f9e5a;border-radius:10px;box-shadow:0 0 0 6px rgba(47,158,90,.25);transition:opacity .6s ease;opacity:1;"
    + "left:" + Math.max(2, r.left - 6) + "px;top:" + Math.max(2, r.top - 6) + "px;width:" + (r.width + 12) + "px;height:" + (r.height + 12) + "px;";
  var tag = d.createElement("span");
  tag.textContent = "✓ បានកែ";
  tag.style.cssText = "position:absolute;left:0;" + (r.top > 40 ? "top:-28px;" : "bottom:-28px;") + "background:#2f9e5a;color:#fff;font:600 12px/1 sans-serif;padding:5px 10px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.3);";
  ov.appendChild(tag); d.body.appendChild(ov);
  setTimeout(function(){ ov.style.opacity = "0"; }, 1500);
  setTimeout(function(){ if(ov.parentNode) ov.parentNode.removeChild(ov); }, 2200);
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
    + ".wib-ed-chip{z-index:42;}"
    + ".wib-ed-chip.on{background:linear-gradient(135deg,var(--b-accent,#B8912E),color-mix(in srgb,var(--b-accent,#B8912E) 55%,#ff6f9c));border-color:transparent;animation:wibChipBounce 1.7s ease-in-out infinite,wibChipRing 1.7s ease-out infinite;}"
    + "@keyframes wibChipBounce{0%,100%{transform:translateY(0) scale(1);}45%{transform:translateY(-5px) scale(1.07);}}"
    + "@keyframes wibChipRing{0%{box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 0 color-mix(in srgb,var(--b-accent,#B8912E) 60%,transparent);}70%{box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 14px rgba(0,0,0,0);}100%{box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 0 rgba(0,0,0,0);}}"
    + "@media (prefers-reduced-motion:reduce){.wib-ed-chip.on{animation:none;}}"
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
    + ".wib-dock>.wib-dk-ai{display:none;}html.wib-classic .wib-dock>.wib-dk-ai{display:block;}"
    + ".wib-dg.tpl{border-style:dashed;}"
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
    + ".wib-fi-sw .fi-tx{flex:1;min-width:0;white-space:normal;line-height:1.3;}"
    + "a.wib-fi{box-sizing:border-box;text-decoration:none;}.wib-fi-link .fi-tx{flex:1;min-width:0;white-space:normal;line-height:1.3;}.wib-fi-link .fi-ext{flex:0 0 auto;opacity:.45;font-size:13px;}.wib-fi-link:hover .fi-ext{opacity:.9;}"
    + ".wib-fi-sep{margin-top:6px;border-top:1px solid var(--b-line,#e5ded0);border-radius:0 0 10px 10px;padding-top:12px;}"
    + ".wib-fi-sw .fi-sw{flex:0 0 auto;width:40px;height:23px;border-radius:999px;background:rgba(120,110,100,.35);position:relative;transition:background .22s ease;}"
    + ".wib-fi-sw .fi-sw i{position:absolute;left:3px;top:3px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .22s cubic-bezier(.3,1.4,.5,1);}"
    + ".wib-fi-sw.swon .fi-sw{background:var(--b-accent,#B8912E);}"
    + ".wib-fi-sw.swon .fi-sw i{transform:translateX(17px);}"
    + ".wib-fi-sw:active .fi-sw i{width:21px;}.wib-fi-sw.swon:active .fi-sw i{transform:translateX(13px);}"
    + "@media (prefers-reduced-motion:reduce){.wib-fi-sw .fi-sw,.wib-fi-sw .fi-sw i{transition:none;}}"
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
  function expanded(){ return !!(prevCol && prevCol.classList.contains("expanded")); }
  document.addEventListener("wib:expand", function(ev){
    if(ev.detail && ev.detail.on){
      var seen = false; try{ seen = sessionStorage.getItem("wib-fs-hint") === "1"; sessionStorage.setItem("wib-fs-hint", "1"); }catch(err){}
      if(!seen) setTimeout(function(){ showToast("✎ ចុចអក្សរដើម្បីកែផ្ទាល់ · ដាក់ mouse ឬចុចលើរូបដើម្បីដូរ · ដក · ពង្រីក · រំកិល · ឧបករណ៍ផ្សេងៗនៅ Dock ខាងឆ្វេង · ចេញ៖ ដាក់ mouse ទៅគែមលើ → ចុច ✕ (ឬ Esc)"); }, 400);
    }else{
      postFrame({ wibEditCmd: "inlineStop" });
    }
  });

  function frameWin(){ var f = $id("frame"); return f ? f.contentWindow : null; }
  function postFrame(msg){ var w = frameWin(); if(w){ try{ w.postMessage(msg, "*"); }catch(e){} } }

  /* ដកការជ្រើសធាតុ (ស៊ុមចំណាំក្នុង Preview) */
  function clearSelection(){
    WIB_ED.sel = null; WIB_ED.rec = null; WIB_ED.secSel = null;
    postFrame({ wibEditCmd: "clear" });
  }

  chip.addEventListener("click", function(){
    WIB_ED.on = !WIB_ED.on;
    try{ localStorage.setItem("wib-edit-on", WIB_ED.on ? "1" : "0"); }catch(e){}
    refreshChip();
    postFrame({ wibEditCmd: "mode", on: WIB_ED.on });
    if(!WIB_ED.on){ closeWin(); clearSelection(); }
    showToast(WIB_ED.on ? "✎ បើកការកែលើ Preview — ចុចអក្សរដើម្បីកែ (Keyboard នឹងលេចចេញ) · ចុច ✎ ម្តងទៀតដើម្បីបិទ" : "✎ បិទការកែលើ Preview ហើយ");
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && !(prevCol && prevCol.classList.contains("expanded"))){ if(!win.hidden){ closeWin(); clearSelection(); } }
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
    { k: "coverAlways", ic: "🔓", t: "អេក្រង់បើកធៀប ទោះគ្មានចម្រៀង", sw: "coverAlways", tip: "បង្ហាញអេក្រង់បើកធៀប ទោះមិនមានចម្រៀងក៏ដោយ (បើមានចម្រៀង អេក្រង់នេះបង្ហាញជានិច្ច)" },
    { k: "wishesOn",    ic: "💌", t: "សារជូនពរ ពីភ្ញៀវ",           sw: "wishesOn",    tip: "បើកសារជូនពរ — ភ្ញៀវសរសេរសារជូនពរ និងឆ្លើយឆ្លងគ្នា (Preview បង្ហាញជាឧទាហរណ៍)" },
    { k: "lang",    ic: "🌐", t: "ភាសាអង់គ្លេស (+)",        nodes: function(){ var e = $id("enLang"); return [e && e.closest(".en-switch-wrap")]; } },
    { k: "names",   ic: "💑", t: "ឈ្មោះកូនកម្លោះ · ក្រមុំ", icEv: "🎉", tEv: "ឈ្មោះព្រឹត្តិការណ៍",   nodes: function(){ return state.eventMode ? [colHead("groomName"), rowOf("groomName")] : [colHead("groomName"), rowOf("groomName"), rowOf("brideName"), chkOf("nameSplit")]; } },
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
    { k: "fall",  ic: "🌸", t: "ឥទ្ធិពលធ្លាក់",       pick: "pickFallFx", nodes: function(){ return [grp("pickFallFx")]; } },
    { k: "cover", ic: "🔓", t: "អេក្រង់បើកធៀប · ត្រា", pick: "pickCover",  nodes: function(){ return [grp("pickCover"), $id("sealBtnGroup")]; } },
    { k: "frame", ic: "🖼", t: "ស៊ុម",              pick: "pickKbach",  nodes: function(){ return [grp("pickKbach"), $id("frameFxGroup"), $id("frameCustomBox"), $id("blockFrameGroup")]; } },
    { k: "bg",    ic: "🌄", t: "ផ្ទៃខាងក្រោយ",       pick: "pickKbachBg", nodes: function(){ return [grp("pickKbachBg"), $id("bgCustomBox"), $id("bgBlurGroup")]; } },
    { k: "photo", ic: "📷", t: "រូបភាព",            nodes: function(){ return fsByIcon(["📷","🖼"]); } },
    { k: "music", ic: "🎵", t: "ចម្រៀង",            nodes: function(){ return fsByIcon(["🎵"]); } },
    { k: "video", ic: "🎬", t: "វិឌីអូ",             nodes: function(){ return fsByIcon(["🎬"]); } },
    { k: "map",   ic: "🗺", t: "ផែនទី",             nodes: function(){ return fsByIcon(["🗺"]); } },
    { k: "khqr",  ic: "💝", t: "KHQR ចំណងដៃ",       nodes: function(){ return fsByIcon(["💝"]); } },
    { k: "guest", ic: "🎁", t: "ធៀបសម្រាប់ភ្ញៀវ",     nodes: function(){ return fsByIcon(["🎁"]); } },
    { k: "backup", ic: "💾", t: "Backup",           nodes: function(){ return fsByIcon(["💾"]); } },
    { k: "ai",    ic: "🤖", t: "ជំនួយ AI",           build: function(){ return buildAiBox(); } },
    { k: "howto", ic: "📖", t: "របៀបប្រើ",                       href: "guide/guide.html", sep: true },
    { k: "team",  ic: "✈️", t: "ទាក់ទង Team ធ្វើជូនបានដូចគ្នា",   href: "https://t.me/LTMediakh_bot" },
    { k: "blocks", ic: "🧱", t: "ប្លុក (អក្សរ · រូប · Link)", build: function(){ return buildBlocksBox(); } },
    { k: "eventMode", ic: "🎉", t: "កម្មវិធីផ្សេង (មិនមែនអាពាហ៍ពិពាហ៍)", swKey: "eventMode", tip: "បើក = ប្រើសម្រាប់ខួបកំណើត ឡើងគេហដ្ឋាន ភ្ជាប់ពាក្យ... — ឈ្មោះកូនកម្លោះក្លាយជាឈ្មោះព្រឹត្តិការណ៍ ឈ្មោះកូនក្រមុំលាក់ ឪពុកម្តាយលាក់" }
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
  WIB_ED.scrollMap = PREVIEW_SCROLL;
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
    try{ target.scrollIntoView({ block: isMobile() ? "start" : "center", behavior: "smooth" }); }catch(err){}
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
    blocks: "បន្ថែមអក្សរ រូប Link វិឌីអូ ផែនទី ឬខណ្ឌ — បង្ហាញបន្ទាប់ពីផ្នែកអាពាហ៍ពិពាហ៍។ ចុចលើប្លុកក្នុង Preview ដើម្បីកែ។",
    fall: "ជ្រើសផ្កា ព្រិល ឬផ្កាយធ្លាក់លើធៀប — ភ្ញៀវឃើញតែមួយដែលអ្នកជ្រើស។",
    cover: "ជ្រើសអេក្រង់បើកធៀប និងត្រា រួចកំណត់ទំហំត្រាតាមគ្រាប់រំកិល។",
    frame: "ជ្រើសស៊ុម ឬ upload រូបស៊ុមផ្ទាល់ខ្លួន។",
    bg: "ជ្រើសផ្ទៃខាងក្រោយ និងកម្រិតព្រិល។",
    photo: "ជ្រើសរូបគម្រប និងរូប Pre-wedding (JPG/PNG) · ពង្រីក/រំកិលរូបតាមគ្រាប់រំកិលខាងលើ · អូស ⋮⋮ ដើម្បីប្តូរលំដាប់។",
    music: "ជ្រើសចម្រៀងមួយ ឬ upload MP3 រួចកំណត់ចំណុចចាប់ផ្តើម។",
    video: "បិទភ្ជាប់ Link វិឌីអូ (YouTube ល្អបំផុត)។ ទុកទទេ = មិនបង្ហាញ។",
    map: "បិទភ្ជាប់ Link Google Maps (ស្រេចចិត្ត)។",
    khqr: "Upload រូប KHQR (crop ឲ្យនៅតែ QR) ខាងកូនកម្លោះ និង/ឬ កូនក្រមុំ។",
    guest: "វាយឈ្មោះភ្ញៀវ (មួយបន្ទាត់ម្នាក់) រួចចុចប៊ូតុងបង្កើតលីងភ្ញៀវ ឬ Link សាកល្បង។",
    backup: "ចុច Export ដើម្បីរក្សាទុកគម្រោង ឬ Import ដើម្បីស្តារ។",
    ai: "បើក/លាក់ប៊ូតុង AI · ចាក់សោទីតាំង · ត្រឡប់ទីតាំងដើម។ ចុចប៊ូតុង AI លើអេក្រង់ដើម្បីសួរសំណួរ។"
  };

  /* ក្រុមក្នុង Dock៖ ចុចក្រុម → បញ្ជីផ្នែករងលេចចេញ (ស្លាកអក្សរច្បាស់) · "guest" = Publish ដាក់ដាច់ដោយឡែក */
  var GROUPS = [
    { g: "design", ic: "🎨", t: "ទម្រង់",   keys: ["color", "font", "anim", "tfx", "fall", "cover", "frame", "bg"] },
    { g: "info",   ic: "✍️", t: "ព័ត៌មាន",  keys: ["lang", "names", "hero", "eyebrow", "date", "welcome", "parents", "thanks", "program", "venue", "contacts", "dress"] },
    { g: "media",  ic: "📷", t: "មេឌៀ",     keys: ["photo", "music", "video", "map", "khqr"] },
    { g: "more",   ic: "⚙️", t: "ផ្សេងៗ",    keys: ["secs", "blocks", "eventMode", "coverAlways", "wishesOn", "backup", "ai", "howto", "team"] }
  ];
  var PUBLISH_KEY = "guest";
  var TPL_KEY = "tpl";   // «គំរូរួចរាល់» = ប៊ូតុង Dock ដាច់ដោយឡែក ពីលើ «ទម្រង់»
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
  (prevCol || document.body).appendChild(win);
  var held = [], curKey = null;
  try{ var sp = JSON.parse(localStorage.getItem("wib-win-pos") || "null"); if(sp && isFinite(sp.l) && isFinite(sp.t)){ win.style.left = sp.l + "px"; win.style.top = sp.t + "px"; win._moved = true; } }catch(e){}
  makeDraggable(win, win.querySelector(".wib-win-head"));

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
    if(extraEl){ if(extraEl._first && body.firstChild) body.insertBefore(extraEl, body.firstChild); else body.appendChild(extraEl); }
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
    if(d.build){ openWin(k, secIc(d) + " " + secT(d), [], null, d.build()); return; }
    var nodes = d.nodes().filter(Boolean);
    if(WIB_ED.sel || WIB_ED.secSel){ clearSelection(); }
    var ex = extraFor(k, {});
    if(nodes.length || ex){ openWin(k, secIc(d) + " " + secT(d), nodes, null, ex); previewScrollTo(k); }
  }
  $id("wwClose").addEventListener("click", function(){ closeWin(); clearSelection(); });

  /* ---------- ផ្តល់ដំណឹង ថាបានកែហើយ ---------- */
  var toast = document.createElement("div"); toast.className = "wib-toast"; toast.setAttribute("role", "status");
  (prevCol || document.body).appendChild(toast);
  var toastT = null, notifyT = null, specificAt = 0;
  function showToast(msg){
    if(String(msg).charAt(0) === "✓") return;   /* គ្មានសារបញ្ជាក់ «✓ បានកែ» ទៀតទេ — Preview បង្ហាញលទ្ធផលស្រាប់ហើយ */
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
    specificAt = Date.now(); clearTimeout(notifyT); queueFlash();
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
  function queueFlash(){ if(WIB_ED.sel && TOOL_OF_ROLE[WIB_ED.sel.role] !== curKey) WIB_ED.sel = null; WIB_ED.flashKey = curKey || null; WIB_ED.flashAt = Date.now(); }
  wwBody.addEventListener("input", function(){ queueFlash(); notifyEdit($id("wwTitle").textContent, 450); });
  wwBody.addEventListener("change", function(){ queueFlash(); notifyEdit($id("wwTitle").textContent, 80); });
  wwBody.addEventListener("click", function(e){ if(clickable(e.target, wwBody)){ queueFlash(); notifyEdit($id("wwTitle").textContent, 150); } });
  /* ---------- Dock ប៊ូតុងអណ្តែត ---------- */
  var dock = document.createElement("div");
  dock.className = "wib-dock" + (window.innerWidth < 900 ? " shut" : "");
  var dkList = document.createElement("div"); dkList.className = "wib-dk-list";
  /* ផ្ទាំងបញ្ជីផ្នែករង (flyout) */
  var fly = document.createElement("div"); fly.className = "wib-fly"; fly.hidden = true;
  (prevCol || document.body).appendChild(fly);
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
      if(d.href){   /* លីងទៅទំព័រក្រៅ (របៀបប្រើ · Team) — បើកផ្ទាំងថ្មី ដើម្បីរក្សា Builder និងគម្រោងដដែល */
        var la = document.createElement("a"); la.className = "wib-fi wib-fi-link" + (d.sep ? " wib-fi-sep" : "");
        la.href = d.href; la.target = "_blank"; la.rel = "noopener"; la.dataset.k = k;
        la.innerHTML = '<span class="fi-ic"></span><span class="fi-tx"></span><span class="fi-ext" aria-hidden="true">↗</span>';
        la.children[0].textContent = d.ic; la.children[1].textContent = d.t;
        fly.appendChild(la);
        return;
      }
      if(d.sw || d.swKey){   /* ប៊ូតុងបិទ/បើកផ្ទាល់ (switch) — ចុចម្តងប្តូរភ្លាម ដោយមិនបើកប្រអប់ */
        var cb = d.swKey
          ? { get checked(){ return !!state[d.swKey]; }, set checked(v){ state[d.swKey] = !!v; }, dispatchEvent: function(){ if(d.swKey === "eventMode") applyEventModeUi_(); if(typeof saveDraft === "function") saveDraft(); scheduleUpdate(); } }
          : $id(d.sw);
        if(!cb) return;
        var sb = document.createElement("button"); sb.type = "button"; sb.className = "wib-fi wib-fi-sw"; sb.dataset.k = k;
        sb.setAttribute("role", "switch"); sb.title = d.tip || d.t;
        sb.innerHTML = '<span class="fi-ic"></span><span class="fi-tx"></span><span class="fi-sw"><i></i></span>';
        sb.children[0].textContent = d.ic; sb.children[1].textContent = d.t;
        var syncSw = function(){ var on = !!cb.checked; sb.setAttribute("aria-checked", on ? "true" : "false"); sb.classList.toggle("swon", on); };
        syncSw();
        sb.addEventListener("click", function(){
          cb.checked = !cb.checked;
          try{ cb.dispatchEvent(new Event("change", { bubbles: true })); }catch(err){}
          syncSw();
        });
        fly.appendChild(sb);
        return;
      }
      var b = document.createElement("button"); b.type = "button"; b.className = "wib-fi"; b.dataset.k = k;
      b.innerHTML = '<span class="fi-ic"></span><span class="fi-tx"></span>';
      b.firstChild.textContent = secIc(d); b.lastChild.textContent = secT(d);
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
  document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !fly.hidden && win.hidden){ closeFly(); } });

  function dockBtn(ic, tx, title){
    var b = document.createElement("button"); b.type = "button"; b.className = "wib-dg"; b.title = title || tx;
    b.innerHTML = '<span class="dg-ic"></span><span class="dg-tx"></span>';
    b.firstChild.textContent = ic; b.lastChild.textContent = tx;
    return b;
  }
  /* លីងភ្ញៀវ (Publish) — ជំហានចុងក្រោយ ដាក់ខាងលើគេ ពណ៌លេចធ្លោ */
  var pd = secDef(PUBLISH_KEY);
  if(pd){
    var pb = dockBtn(pd.ic, "លីងភ្ញៀវ", "លីងភ្ញៀវ · " + pd.t); pb.classList.add("pub"); pb.dataset.k = pd.k;
    pb.addEventListener("click", function(){ openSection(pd.k); if(isMobile()) closeFly(); });
    dkList.appendChild(pb);
    var sep = document.createElement("div"); sep.className = "wib-dg-sep"; dkList.appendChild(sep);
  }
  /* 🎀 គំរូរួចរាល់ — ប៊ូតុងដាច់ដោយឡែក ពីលើ «ទម្រង់» (ចុចបើកផ្ទាល់ មិនឆ្លងកាត់បញ្ជីរង) */
  var td = secDef(TPL_KEY);
  if(td){
    var tb = dockBtn(td.ic, "គំរូ", td.t); tb.classList.add("tpl"); tb.dataset.k = td.k;
    tb.addEventListener("click", function(){ openSection(td.k); if(isMobile()) closeFly(); });
    dkList.appendChild(tb);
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
  /* 🤖 ជំនួយ AI៖ ក្នុងរបៀបធម្មតា ប៊ូតុងនេះនៅក្នុង Dock «ផ្សេងៗ» (បើកផ្ទាំង AI)។ ប៊ូតុងមូលនេះបង្ហាញតែក្នុង Builder ពេញ (classic) ដែល Dock លាក់ ដើម្បីបើក/លាក់ AI បានដដែល */
  var aiBtn = document.createElement("button"); aiBtn.type = "button"; aiBtn.className = "wib-dk wib-dk-ai"; aiBtn.textContent = "🤖";
  aiBtn.title = "ជំនួយ AI — ចុចបង្ហាញ · ចុចម្តងទៀតដើម្បីលាក់";
  aiBtn.addEventListener("click", function(){ if(window.WIB_AI) window.WIB_AI.set({ show: !window.WIB_AI.get().show }); });
  document.addEventListener("wib:ai-prefs", function(ev){ aiBtn.classList.toggle("on", !!(ev.detail && ev.detail.show)); });
  dock.appendChild(dkList); dock.appendChild(aiBtn); dock.appendChild(dkTog);
  (prevCol || document.body).appendChild(dock);

  /* ---------- ទូរស័ព្ទ៖ ពេលប្រអប់ខាងក្រោមបើក លើក Dock ឡើងលើកុំឱ្យប្រអប់បាំង (ពេល Keyboard ចេញ ទុកឱ្យបាំងបាន) ---------- */
  var baseH = 0, baseW = 0;
  function liftDock(){
    var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if(window.innerWidth !== baseW){ baseW = window.innerWidth; baseH = 0; }
    baseH = Math.max(baseH, window.innerHeight);
    var keyboard = baseH - vh > 150;
    if(!isMobile() || win.hidden || keyboard){ dock.style.bottom = ""; dkList.style.maxHeight = ""; return; }
    var b = Math.round(window.innerHeight - win.getBoundingClientRect().top) + 8;
    dock.style.bottom = b + "px";
    dkList.style.maxHeight = Math.max(60, window.innerHeight - b - dkTog.offsetHeight - 14) + "px";
  }
  if(window.ResizeObserver) new ResizeObserver(liftDock).observe(win);
  new MutationObserver(liftDock).observe(win, { attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", liftDock);
  if(window.visualViewport) window.visualViewport.addEventListener("resize", liftDock);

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
    if(role === "secTitle" && d.sec){
      var tl = lang === "en" ? "en" : "km";
      out = { title: "ចំណងជើងផ្នែក", fields: [{ label: "ចំណងជើង", type: "text",
        get: function(){ var o = (state.secTitles || {})[d.sec]; return (o && o[tl]) || d.text || ""; },
        set: function(v){
          if(!state.secTitles) state.secTitles = {};
          if(!state.secTitles[d.sec]) state.secTitles[d.sec] = {};
          state.secTitles[d.sec][tl] = String(v).slice(0, 80);
        } }] };
    }else if(role === "secSub"){
      var sl = lang === "en" ? "en" : "km";
      var se = $id("frame").contentDocument.querySelector(".wib-ed-sel"), sk = (se && se.getAttribute("data-sub")) || d.sec;
      out = { title: "អក្សរក្រោមចំណងជើង", fields: [{ label: "អក្សរ", type: "text",
        get: function(){ var o = (state.secSubs || {})[sk]; return (o && o[sl]) || d.text || ""; },
        set: function(v){
          if(!state.secSubs) state.secSubs = {};
          if(!state.secSubs[sk]) state.secSubs[sk] = {};
          state.secSubs[sk][sl] = String(v).slice(0, 200);
        } }] };
    }else if(state.eventMode && (role === "namesBoth" || role === "groomName")){
      out = { title: "ឈ្មោះព្រឹត្តិការណ៍", fields: [simpleField("groomName", lang, "ឈ្មោះព្រឹត្តិការណ៍")], jump: "groomName" };
    }else if(role === "namesBoth"){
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

  /* ---------- ផ្នែក៖ រំកិលឡើង/ចុះ + កែក្បាលពាក្យ ---------- */
  var SECBASE = ["welcome", "countdown", "program", "dress", "gallery", "video", "venue", "contacts", "gift", "thanks"];
  function blkKeys(){ return (Array.isArray(state.blocks) ? state.blocks : []).map(function(b){ return "blk_" + b.id; }); }
  function allSecKeys(){ return SECBASE.concat(blkKeys()); }
  function blkById(id){ return (Array.isArray(state.blocks) ? state.blocks : []).filter(function(b){ return b.id === id; })[0] || null; }
  /* កម្មវិធីផ្សេង៖ ប្តូរស្លាកប្រអប់ឈ្មោះ (ឈ្មោះកូនកម្លោះ → ឈ្មោះព្រឹត្តិការណ៍) ហើយលាក់ប្រអប់ឈ្មោះកូនក្រមុំ */
  function applyEventModeUi_(){
    var on = !!state.eventMode;
    eventNames_(state);
    ["brideName", "brideNameEn"].forEach(function(id){ var i = $id(id); if(i) i.value = state[id] || ""; });
    [["groomName", "ឈ្មោះព្រឹត្តិការណ៍", "ឧ. ខួបកំណើតរបស់ដារា"], ["groomNameEn", "Event name", "e.g. Dara's Birthday"]].forEach(function(x){
      var inp = $id(x[0]); if(!inp) return;
      var lab = inp.parentNode && inp.parentNode.querySelector("label");
      if(lab){ if(!lab.dataset.o) lab.dataset.o = lab.textContent; lab.textContent = on ? x[1] : lab.dataset.o; }
      if(!inp.dataset.p) inp.dataset.p = inp.placeholder || ""; inp.placeholder = on ? x[2] : inp.dataset.p;
    });
    ["brideName", "brideNameEn", "nameSplit"].forEach(function(id){
      var e = $id(id); if(!e) return;
      var f = e.closest(".field") || e.closest("label") || e.parentNode; if(f) f.style.display = on ? "none" : "";
    });
  }
  window.wibApplyEventMode_ = applyEventModeUi_;
  function secT(d){ return (state.eventMode && d.tEv) ? d.tEv : d.t; }
  function secIc(d){ return (state.eventMode && d.icEv) ? d.icEv : d.ic; }
  function secLabels(lang){ return (typeof LABELS !== "undefined" && LABELS[lang]) ? LABELS[lang] : {}; }
  function secName(key, lang){ var L = secLabels(lang); return L["nav" + key.charAt(0).toUpperCase() + key.slice(1)] || key; }
  function curOrder(){
    var o = Array.isArray(state.secOrder) ? state.secOrder.filter(function(k, i, a){ return allSecKeys().indexOf(k) > -1 && a.indexOf(k) === i; }) : [];
    allSecKeys().forEach(function(k){ if(o.indexOf(k) < 0) o.push(k); });
    return o;
  }
  function presentNow(lang){
    var f = $id("frame"), d = null; try{ d = f && f.contentDocument; }catch(e){}
    var root = d && d.getElementById("section-" + (lang === "en" ? "en" : "km"));
    if(!root) return [];
    return Array.prototype.map.call(root.querySelectorAll("section[data-nav]"), function(x){ return x.getAttribute("data-nav"); }).filter(function(k){ return SECBASE.indexOf(k) > -1; });
  }
  /* ប្រអប់ផ្នែក៖ កែក្បាលពាក្យ (ខ្មែរ + English បើបើក) · រំកិល ↑ ↓ · មិនប្រើ — បង្ហាញក្នុងឧបករណ៍ព័ត៌មាននីមួយៗ */
  function buildSecBox(key, lang0){
    if(SECBASE.indexOf(key) < 0) return null;
    var wrap = document.createElement("div"); wrap.className = "wes-sec";
    var langs = ["km"];
    var enOn = !!($id("enLang") && $id("enLang").checked) || lang0 === "en";
    if(enOn) langs.push("en");
    var pres = presentNow(lang0 === "en" ? "en" : "km");
    function btn(txt, title, fn, dis){
      var b = document.createElement("button"); b.type = "button"; b.className = "wes-btn"; b.textContent = txt; if(title) b.title = title;
      b.disabled = !!dis; if(dis) b.style.opacity = ".35";
      b.addEventListener("click", fn); return b;
    }
    function draw(){
      wrap.innerHTML = "";
      var i = pres.indexOf(key), isOff = secOffList().indexOf(key) > -1;
      var row = document.createElement("div"); row.className = "wes-sr";
      var nm = document.createElement("b"); nm.textContent = "▤ ផ្នែក៖ " + secName(key, "km"); row.appendChild(nm);
      row.appendChild(btn("↑ ឡើង", "រំកិលផ្នែកនេះឡើងលើ", function(){ moveSec(key, -1); }, i <= 0));
      row.appendChild(btn("↓ ចុះ", "រំកិលផ្នែកនេះចុះក្រោម", function(){ moveSec(key, 1); }, i < 0 || i >= pres.length - 1));
      row.appendChild(btn(isOff ? "✓ ប្រើវិញ" : "✗ មិនប្រើ", "លាក់/បង្ហាញផ្នែកនេះក្នុងធៀប", function(){
        var o = secOffList().filter(function(x){ return x !== key; }); if(!isOff) o.push(key); setSecOff(o); draw();
      }));
      wrap.appendChild(row);
      langs.forEach(function(L){
        var def = secLabels(L)[key + "Title"]; if(def == null) return;
        var cur = (state.secTitles && state.secTitles[key] && state.secTitles[key][L]) || def;
        var f = document.createElement("div"); f.className = "wes-f";
        var lb = document.createElement("label"); lb.textContent = "ក្បាលពាក្យផ្នែក" + (L === "en" ? " (English)" : " (ខ្មែរ)");
        var inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 80; inp.value = cur; inp.placeholder = def; inp.dataset.titleLang = L;
        inp.addEventListener("input", function(){
          if(!state.secTitles || typeof state.secTitles !== "object" || Array.isArray(state.secTitles)) state.secTitles = {};
          var v = inp.value.trim(), o = state.secTitles[key] || (state.secTitles[key] = {});
          if(!v || v === def) delete o[L]; else o[L] = v.slice(0, 80);
          if(!o.km && !o.en) delete state.secTitles[key];
          scheduleUpdate();
        });
        var rs = document.createElement("button"); rs.type = "button"; rs.className = "wes-btn"; rs.textContent = "↺ ពាក្យដើម"; rs.style.marginTop = "6px";
        rs.addEventListener("click", function(){ inp.value = def; inp.dispatchEvent(new Event("input", { bubbles: true })); });
        f.appendChild(lb); f.appendChild(inp); f.appendChild(rs); wrap.appendChild(f);
      });
    }
    function moveSec(k, dir){
      var i = pres.indexOf(k), n = pres[i + dir];
      if(i < 0 || !n) return;
      var ord = curOrder(); ord.splice(ord.indexOf(k), 1);
      var j = ord.indexOf(n); ord.splice(dir < 0 ? j : j + 1, 0, k);
      state.secOrder = ord;
      pres = pres.slice(); pres.splice(i, 1); pres.splice(i + dir, 0, k);
      WIB_ED.scrollSec = { key: k, lang: lang0 === "en" ? "en" : "km" };
      queueFlash(); scheduleUpdate(); draw();
    }
    draw();
    return wrap;
  }

  /* ---------- 🤖 ជំនួយ AI (ក្នុង Dock «ផ្សេងៗ») ----------
     ប្រើ id aiShow / aiPin / aiReset ដែល wib-ai.js ស្តាប់ស្រាប់ — មិនចាំបាច់កែ logic ក្នុង wib-ai.js */
  function buildAiBox(){
    var box = document.createElement("div");
    var cur = (window.WIB_AI && window.WIB_AI.get) ? window.WIB_AI.get() : { show: true, pin: false };
    function chk(id, label, on){
      var r = document.createElement("div"); r.className = "wes-sr"; r.style.cssText = "padding:6px 0;border-bottom:1px solid var(--b-line,#eee);";
      var lb = document.createElement("label"); lb.style.cssText = "flex:1;display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;";
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = id; cb.checked = !!on; cb.style.cssText = "width:18px;height:18px;";
      lb.appendChild(cb); lb.appendChild(document.createTextNode(label)); r.appendChild(lb); box.appendChild(r);
    }
    if(!window.WIB_AI){
      var w = document.createElement("p"); w.className = "wes-hint"; w.textContent = "ជំនួយ AI មិនទាន់ផ្ទុកទេ — សូមផ្ទុកទំព័រឡើងវិញ។"; box.appendChild(w);
      return box;
    }
    chk("aiShow", "🤖 បង្ហាញប៊ូតុង AI លើអេក្រង់", cur.show);
    chk("aiPin", "📌 ចាក់សោទីតាំង (មិនអូស)", cur.pin);
    var rb = document.createElement("button"); rb.type = "button"; rb.id = "aiReset"; rb.className = "wes-btn"; rb.style.marginTop = "10px";
    rb.textContent = "↺ ត្រឡប់ទីតាំងប៊ូតុង AI ទៅដើម";
    box.appendChild(rb);
    var h = document.createElement("p"); h.className = "wes-hint";
    h.textContent = "ប៊ូតុង AI អូសបាន ហើយចងចាំទីតាំង · ចុចវាដើម្បីសួរអំពីការប្រើ Builder។";
    box.appendChild(h);
    return box;
  }

  /* ---------- ប្រើ/មិនប្រើ ផ្នែកនីមួយៗ (ឬទាំងអស់) ---------- */
  function secOffList(){ return Array.isArray(state.secOff) ? state.secOff.filter(function(k){ return allSecKeys().indexOf(k) > -1; }) : []; }
  function setSecOff(arr){ state.secOff = arr; scheduleUpdate(); }
  /* ---------- 🧱 ប្លុក (អក្សរ · រូប · Link/វិឌីអូ/ផែនទី · ខណ្ឌ) ---------- */
  var blkSel = null;
  var BLK_TYPES = { text: ["🔤", "អក្សរ"], photo: ["🖼", "រូប"], photoframe: ["🖼✨", "រូបមានស៊ុម"], countdown: ["⏳", "កុងទ័រ"], link: ["🔗", "Link · វិឌីអូ · ផែនទី"], divider: ["❖", "ខណ្ឌ"] };
  var BLK_MAX = 30, BLK_PHOTOS = 8;
  function blkId(){ return "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function openBlock(id){ blkSel = id || null; if(curKey === "blocks") closeWin(); openSection("blocks"); }
  function blkLabel_(b){
    var ty = BLK_TYPES[b.type] || ["▫", b.type];
    var s = "";
    if(b.type === "text") s = String(b.km || b.en || "").replace(/\s+/g, " ").slice(0, 22) || "(អត្ថបទទទេ)";
    else if(b.type === "photo") s = (b.urls ? b.urls.length : 0) + " រូប";
    else if(b.type === "link"){ var h = ""; try{ h = new URL(b.url).hostname.replace(/^www\./, ""); }catch(e){} s = (b.label || h || "(គ្មាន Link)").slice(0, 22); }
    else if(b.type === "countdown") s = b.date || "(មិនទាន់កំណត់ថ្ងៃ)";
    else s = "ខណ្ឌ";
    return ty[0] + " " + s + ((b.type === "photo" && b.frame) ? " ✨" : "");
  }
  function dropBlockKeys_(id){
    var k = "blk_" + id;
    state.secOrder = (Array.isArray(state.secOrder) ? state.secOrder : []).filter(function(x){ return x !== k; });
    state.secOff = (Array.isArray(state.secOff) ? state.secOff : []).filter(function(x){ return x !== k; });
  }
  function dupBlock_(b){
    var a = state.blocks; if(a.length >= BLK_MAX) return null;
    var c = JSON.parse(JSON.stringify(b)); c.id = blkId();
    a.splice(a.indexOf(b) + 1, 0, c);
    var o = curOrder(), j = o.indexOf("blk_" + b.id), cj = o.indexOf("blk_" + c.id);
    if(cj > -1) o.splice(cj, 1);
    o.splice((j < 0 ? o.length : j + 1), 0, "blk_" + c.id); state.secOrder = o;
    return c;
  }
  function buildBlocksBox(){
    var box = document.createElement("div");
    function list(){ if(!Array.isArray(state.blocks)) state.blocks = []; return state.blocks; }
    function commit(redraw, scrollId){ if(scrollId) WIB_ED.scrollBlk = scrollId; if(typeof saveDraft === "function") saveDraft(); scheduleUpdate(); if(redraw) draw(); }
    function mk(tag, css, txt){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(txt != null) e.textContent = txt; return e; }
    function btn(txt, fn, title, css){ var b = mk("button", css || "", txt); b.type = "button"; b.className = "wes-btn"; if(title) b.title = title; b.addEventListener("click", function(ev){ ev.stopPropagation(); fn(); }); return b; }
    function field(label, node){ var w = mk("div", "margin:9px 0;"); w.appendChild(mk("div", "font-size:12px;opacity:.7;margin-bottom:3px;", label)); w.appendChild(node); return w; }
    function inp(tag, val, on, ph){
      var e = mk(tag, "width:100%;box-sizing:border-box;font:inherit;padding:8px 10px;border:1px solid var(--b-line,#ddd);border-radius:8px;background:var(--b-panel,#fff);color:inherit;");
      if(tag === "textarea") e.rows = 3; e.value = val || ""; if(ph) e.placeholder = ph;
      e.addEventListener("input", function(){ on(e.value); }); return e;
    }
    function choice(opts, cur, on){
      var r = mk("div", "display:flex;gap:6px;flex-wrap:wrap;");
      opts.forEach(function(o){ var x = btn(o[1], function(){ on(o[0]); }); if(cur === o[0]) x.style.outline = "2px solid var(--b-accent,#B8912E)"; r.appendChild(x); });
      return r;
    }
    function colorRow(val, on){
      var r = mk("div", "display:flex;gap:8px;align-items:center;");
      var c = mk("input"); c.type = "color"; c.value = val || "#654735"; c.style.cssText = "width:46px;height:34px;padding:0;border:1px solid var(--b-line,#ddd);border-radius:8px;background:none;";
      c.addEventListener("input", function(){ on(c.value); });
      r.appendChild(c); r.appendChild(btn("✗ ដូចលំនាំដើម", function(){ on(""); }));
      if(!val) c.style.opacity = ".45";
      return r;
    }
    function editText(b, w){
      w.appendChild(field("ប្រភេទអក្សរ", choice([["heading", "ក្បាល"], ["sub", "ក្បាលរង"], ["body", "អត្ថបទ"]], b.kind, function(v){ b.kind = v; commit(true, b.id); })));
      w.appendChild(field("ខ្មែរ", inp("textarea", b.km, function(v){ b.km = v; commit(false, b.id); })));
      w.appendChild(field("English (បើទទេ ប្រើអត្ថបទខ្មែរ)", inp("textarea", b.en, function(v){ b.en = v; commit(false, b.id); })));
      w.appendChild(field("តម្រឹម", choice([["left", "⬅ ឆ្វេង"], ["center", "↔ កណ្តាល"], ["right", "ស្តាំ ➡"]], b.align || "center", function(v){ b.align = v; commit(true, b.id); })));
      var sz = mk("input", "width:100%;"); sz.type = "range"; sz.min = 60; sz.max = 240; sz.step = 10; sz.value = b.size || 100;
      var szv = mk("span", "font-size:12px;opacity:.7;margin-left:6px;", (b.size || 100) + "%");
      sz.addEventListener("input", function(){ b.size = Number(sz.value); szv.textContent = b.size + "%"; commit(false, b.id); });
      var szw = mk("div"); szw.appendChild(sz); szw.appendChild(szv);
      w.appendChild(field("ទំហំអក្សរ", szw));
      w.appendChild(field("ពណ៌អក្សរ", colorRow(b.color, function(v){ b.color = v; commit(true, b.id); })));
      w.appendChild(field("ផ្ទៃក្រោយ", colorRow(b.bg, function(v){ b.bg = v; commit(true, b.id); })));
    }
    function framePicker(b, w){
      var keys = Object.keys(BLOCK_FRAMES).filter(function(k){ return blockFrameUrls[k]; });
      if(!keys.length){ w.appendChild(field("ស៊ុមពិសេស", mk("p", "font-size:12px;opacity:.65;margin:0;", "មិនទាន់មានស៊ុមដែលអាចប្រើបាន"))); return; }
      var g = mk("div", "display:grid;grid-template-columns:repeat(4,1fr);gap:8px;");
      function cell(k, inner, title){
        var c = mk("button", "border:2px solid " + ((b.frame || "") === k ? "var(--b-accent,#B8912E)" : "var(--b-line,#ddd)") + ";border-radius:10px;background:var(--b-panel,#fff);color:inherit;padding:4px;height:58px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:11px;line-height:1.2;");
        c.type = "button"; c.title = title; c.innerHTML = inner;
        c.addEventListener("click", function(){ b.frame = k; commit(true, b.id); });
        return c;
      }
      g.appendChild(cell("", "តាមធៀប", "តាមស៊ុមរបស់ធៀប"));
      keys.forEach(function(k){ g.appendChild(cell(k, '<img src="' + blockFrameUrls[k] + '" alt="" style="max-width:100%;max-height:100%;object-fit:contain">', BLOCK_FRAMES[k].label)); });
      w.appendChild(field("ស៊ុមពិសេស (ឈ្នះស៊ុមរបស់ធៀប)", g));
    }
    function dtInp(type, val, on){
      var e = mk("input", "width:100%;box-sizing:border-box;font:inherit;padding:8px 10px;border:1px solid var(--b-line,#ddd);border-radius:8px;background:var(--b-panel,#fff);color:inherit;");
      e.type = type; e.value = val || ""; e.addEventListener("input", function(){ on(e.value); }); return e;
    }
    function editCountdown(b, w){
      w.appendChild(field("ចំណងជើង (ខ្មែរ) — ជម្រើស", inp("input", b.title, function(v){ b.title = v; commit(false, b.id); })));
      w.appendChild(field("Title (English)", inp("input", b.titleEn, function(v){ b.titleEn = v; commit(false, b.id); })));
      w.appendChild(field("កាលបរិច្ឆេទ", dtInp("date", b.date, function(v){ b.date = v; commit(false, b.id); })));
      w.appendChild(field("ម៉ោង (ម៉ោងកម្ពុជា)", dtInp("time", b.time, function(v){ b.time = v; commit(false, b.id); })));
      w.appendChild(field("សារពេលដល់ម៉ោង (ខ្មែរ) — ទទេ = លំនាំដើម", inp("input", b.done, function(v){ b.done = v; commit(false, b.id); })));
      w.appendChild(field("Message when it starts (English)", inp("input", b.doneEn, function(v){ b.doneEn = v; commit(false, b.id); })));
      framePicker(b, w);
    }
    function editPhoto(b, w){
      if(!Array.isArray(b.urls)) b.urls = [];
      var th = mk("div", "display:flex;gap:8px;flex-wrap:wrap;");
      b.urls.forEach(function(u, i){
        var c = mk("div", "position:relative;width:64px;height:64px;");
        var im = mk("img", "width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid var(--b-line,#ddd);"); im.src = u; c.appendChild(im);
        var x = mk("button", "position:absolute;right:-6px;top:-6px;width:22px;height:22px;border-radius:50%;border:1px solid #fff;background:#c0392b;color:#fff;font-size:12px;line-height:1;cursor:pointer;", "✕");
        x.type = "button"; x.addEventListener("click", function(){ b.urls.splice(i, 1); commit(true, b.id); }); c.appendChild(x); th.appendChild(c);
      });
      w.appendChild(field("រូប (" + b.urls.length + "/" + BLK_PHOTOS + ")", th));
      if(b.urls.length < BLK_PHOTOS){
        var fi = mk("input"); fi.type = "file"; fi.accept = "image/*"; fi.multiple = true;
        fi.addEventListener("change", async function(){
          var files = Array.prototype.slice.call(fi.files || []).slice(0, BLK_PHOTOS - b.urls.length);
          for(var i = 0; i < files.length; i++){
            try{ b.urls.push(await compressImage(files[i], { maxDim: 1200, quality: 0.78 })); }
            catch(err){ showToast("រូបភាពមិនអាចប្រើបាន (ត្រូវការ JPG/PNG)"); }
          }
          commit(true, b.id);
        });
        w.appendChild(field("បន្ថែមរូប", fi));
      }
      framePicker(b, w);
      w.appendChild(field("ចំណងជើងរូប (ខ្មែរ)", inp("input", b.cap, function(v){ b.cap = v; commit(false, b.id); })));
      w.appendChild(field("Caption (English)", inp("input", b.capEn, function(v){ b.capEn = v; commit(false, b.id); })));
    }
    function editLink(b, w){
      w.appendChild(field("ប្រភេទ", choice([["video", "▶ វិឌីអូ"], ["map", "📍 ផែនទី"], ["link", "🔗 គេហទំព័រ"], ["file", "📎 ឯកសារ"]], b.kind, function(v){ b.kind = v; commit(true, b.id); })));
      w.appendChild(field("Link (https://…)", inp("input", b.url, function(v){ b.url = v.trim(); commit(false, b.id); }, "https://")));
      w.appendChild(field("ចំណងជើង / អត្ថបទប៊ូតុង (ខ្មែរ)", inp("input", b.label, function(v){ b.label = v; commit(false, b.id); })));
      w.appendChild(field("Label (English)", inp("input", b.labelEn, function(v){ b.labelEn = v; commit(false, b.id); })));
      w.appendChild(mk("p", "font-size:12px;opacity:.65;margin:4px 0;", b.kind === "video" ? "YouTube · Facebook · TikTok · Vimeo ឬ .mp4" : (b.kind === "map" ? "បិទភ្ជាប់ Link ពី Google Maps (Share → Copy link)" : (b.kind === "file" ? "ដាក់ Link ទៅឯកសារ (Google Drive · PDF ។ល។)" : "Link គេហទំព័រ"))));
    }
    function label(b){ return blkLabel_(b); }
    function add(type){
      var a = list(); if(a.length >= BLK_MAX){ showToast("ប្លុកច្រើនពេក (អតិបរមា " + BLK_MAX + ")"); return; }
      var frameFirst = type === "photoframe"; if(frameFirst) type = "photo";
      var b = { id: blkId(), type: type };
      if(type === "countdown"){ b.date = state.eventDate || ""; b.time = state.startTime || ""; b.title = ""; b.titleEn = ""; b.done = ""; b.doneEn = ""; b.frame = ""; }
      if(type === "text"){ b.kind = a.length ? "body" : "heading"; b.km = ""; b.en = ""; b.align = "center"; b.size = 100; b.color = ""; b.bg = ""; }
      if(type === "photo"){ b.urls = []; b.cap = ""; b.capEn = ""; b.frame = ""; if(frameFirst){ var fk = Object.keys(BLOCK_FRAMES).filter(function(k){ return blockFrameUrls[k]; })[0]; if(fk) b.frame = fk; } }
      if(type === "link"){ b.kind = "link"; b.url = ""; b.label = ""; b.labelEn = ""; }
      a.push(b); blkSel = b.id; commit(true, b.id);
    }
    function draw(){
      box.innerHTML = "";
      var top = mk("div", "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;");
      Object.keys(BLK_TYPES).forEach(function(k){ top.appendChild(btn("＋ " + BLK_TYPES[k][0] + " " + BLK_TYPES[k][1], function(){ add(k); })); });
      box.appendChild(top);
      var a = list();
      if(!a.length) box.appendChild(mk("p", "opacity:.7;font-size:13px;margin:6px 0;", "មិនទាន់មានប្លុកទេ — ចុច «＋» ខាងលើ ដើម្បីបន្ថែម។ ប្លុកបង្ហាញបន្ទាប់ពីផ្នែកអាពាហ៍ពិពាហ៍។"));
      a.forEach(function(b, i){
        var open = blkSel === b.id;
        var row = mk("div", "border:1px solid var(--b-line,#e5ded0);border-radius:12px;margin:6px 0;padding:6px 8px;" + (open ? "border-color:var(--b-accent,#B8912E);" : ""));
        var hd = mk("div", "display:flex;align-items:center;gap:4px;cursor:pointer;");
        hd.appendChild(mk("div", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;", label(b)));
        var ordAll = curOrder(), oi = ordAll.indexOf("blk_" + b.id);
        function mv(d){ var o = curOrder(), j = o.indexOf("blk_" + b.id), n = j + d; if(j < 0 || n < 0 || n >= o.length) return; o.splice(j, 1); o.splice(n, 0, "blk_" + b.id); state.secOrder = o; commit(true, b.id); }
        var up = btn("↑", function(){ mv(-1); }, "រំកិលឡើង (រួមទាំងផ្នែកអាពាហ៍ពិពាហ៍)"), dn = btn("↓", function(){ mv(1); }, "រំកិលចុះ");
        up.disabled = oi <= 0; dn.disabled = oi < 0 || oi >= ordAll.length - 1; if(up.disabled) up.style.opacity = ".35"; if(dn.disabled) dn.style.opacity = ".35";
        hd.appendChild(up); hd.appendChild(dn);
        hd.appendChild(btn("⎘", function(){ var c = dupBlock_(b); if(!c) return; blkSel = c.id; commit(true, c.id); }, "ចម្លង"));
        hd.appendChild(btn("✗", function(){ if(!window.confirm("លុបប្លុកនេះ?")) return; a.splice(i, 1); dropBlockKeys_(b.id); if(blkSel === b.id) blkSel = null; commit(true); }, "លុប"));
        hd.addEventListener("click", function(){ blkSel = open ? null : b.id; draw(); if(!open) WIB_ED.scrollBlk = b.id, scheduleUpdate(); });
        row.appendChild(hd);
        if(open){
          var w = mk("div", "padding:4px 2px 8px;");
          if(b.type === "text") editText(b, w); else if(b.type === "photo") editPhoto(b, w); else if(b.type === "link") editLink(b, w); else if(b.type === "countdown") editCountdown(b, w);
          else w.appendChild(mk("p", "font-size:13px;opacity:.7;margin:6px 0;", "ខណ្ឌតុបតែង — គ្មានអ្វីត្រូវកែ។"));
          row.appendChild(w);
        }
        box.appendChild(row);
      });
      box.appendChild(mk("p", "font-size:12px;opacity:.65;margin:8px 0 0;", "រូបទាំងអស់ត្រូវរក្សាក្នុងគម្រោង — ប្រើរូបតិចៗ ដើម្បីកុំឱ្យគម្រោងធំពេក។ ចុចលើប្លុកក្នុង Preview ក៏អាចកែបាន។"));
    }
    draw();
    return box;
  }

  function buildSecList(){
    var box = document.createElement("div");
    function draw(){
      box.innerHTML = "";
      var off = secOffList();
      var top = document.createElement("div"); top.className = "wes-quick"; top.style.marginBottom = "8px";
      [["✓ ប្រើទាំងអស់", function(){ state.coverOff = false; state.musicOff = false; setSecOff([]); draw(); }], ["✗ មិនប្រើទាំងអស់", function(){ state.musicOff = true; setSecOff(allSecKeys()); draw(); }]].forEach(function(x){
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
      row("🎵 ចម្រៀង (Music)", !state.musicOff, function(v){ state.musicOff = !v; scheduleUpdate(); });
      var ord = curOrder();
      ord.forEach(function(k, i){
        var up = document.createElement("button"), dn = document.createElement("button");
        [up, dn].forEach(function(b){ b.type = "button"; b.className = "wes-btn"; });
        up.textContent = "↑"; dn.textContent = "↓"; up.disabled = i === 0; dn.disabled = i === ord.length - 1;
        up.style.opacity = up.disabled ? ".35" : ""; dn.style.opacity = dn.disabled ? ".35" : "";
        function mv(d){ var o = curOrder(), j = o.indexOf(k), n = j + d; if(n < 0 || n >= o.length) return; o.splice(j, 1); o.splice(n, 0, k); state.secOrder = o; scheduleUpdate(); draw(); }
        up.addEventListener("click", function(){ mv(-1); }); dn.addEventListener("click", function(){ mv(1); });
        var isB = k.indexOf("blk_") === 0, bObj = isB ? blkById(k.slice(4)) : null, extra = [up, dn];
        if(isB){
          if(!bObj) return;
          var ed = document.createElement("button"); ed.type = "button"; ed.className = "wes-btn"; ed.textContent = "✎"; ed.title = "កែប្លុកនេះ";
          ed.addEventListener("click", function(){ openBlock(bObj.id); });
          var cp = document.createElement("button"); cp.type = "button"; cp.className = "wes-btn"; cp.textContent = "⎘"; cp.title = "ចម្លងប្លុកនេះ";
          cp.addEventListener("click", function(){ var c = dupBlock_(bObj); if(!c) return; WIB_ED.scrollBlk = c.id; if(typeof saveDraft === "function") saveDraft(); scheduleUpdate(); draw(); });
          extra = [ed, up, dn, cp];
        }
        row(isB ? "🧱 " + blkLabel_(bObj) : (secName(k, "km") + " · " + secName(k, "en")), off.indexOf(k) < 0, function(v){
          var o2 = secOffList().filter(function(x){ return x !== k; }); if(!v) o2.push(k); setSecOff(o2);
        }, extra);
      });
      var hint = document.createElement("p"); hint.className = "wes-hint";
      hint.textContent = "ផ្នែកដែលគ្មានទិន្នន័យ បង្ហាញតែក្នុង Preview (ភ្ញៀវមិនឃើញ) · ចុចលើផ្នែកក្នុង Preview ឬបើកឧបករណ៍ក្នុង «ព័ត៌មាន» ដើម្បីកែក្បាលពាក្យ";
      box.appendChild(hint);
      if(state.pos && typeof state.pos === "object" && Object.keys(state.pos).length){
        var rb = document.createElement("button"); rb.type = "button"; rb.className = "wes-btn"; rb.textContent = "↺ ត្រឡប់ទីតាំង/ទំហំអត្ថបទទាំងអស់ទៅលំនាំដើម";
        rb.addEventListener("click", function(){ if(!window.confirm("ត្រឡប់ទីតាំង និងទំហំអត្ថបទទាំងអស់ទៅលំនាំដើម?")) return; state.pos = {}; if(typeof saveDraft === "function") saveDraft(); scheduleUpdate(); draw(); });
        box.appendChild(rb);
      }
    }
    draw();
    return box;
  }

  /* ---------- ពង្រីក / រំកិល រូបគម្រប និងរូប Pre-wedding (ក្នុងឧបករណ៍រូបភាព) ---------- */
  function buildAdjBox(kind, idx){
    var isCover = kind === "cover";
    var box = document.createElement("div"); box.className = "wes-sec";
    var ttl = document.createElement("b"); ttl.style.cssText = "display:block;font-size:12.5px;margin-bottom:6px;";
    ttl.textContent = isCover ? "🔍 ពង្រីក / រំកិល · រូបគម្រប (Cover)" : "🔍 ពង្រីក / រំកិល · រូបភាពទី " + (idx + 1);
    box.appendChild(ttl);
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
      off.addEventListener("click", function(){ state.coverOff = true; scheduleUpdate(); });
      row.appendChild(off);
    }
    box.appendChild(row);
    var hint = document.createElement("p"); hint.className = "wes-hint";
    hint.textContent = isCover ? "ចង់ដករូបគម្រប ចុច × លើរូបខាងក្រោម · បើកមកវិញ៖ Dock ☑ ធីក «រូបគម្រប»។" : "ការរំកិលបានលុះត្រាតែរូបមានផ្នែកហួសស៊ុម ឬបានពង្រីក។ ចង់ដករូប ចុច × លើរូបក្នុងបញ្ជីខាងក្រោម។";
    box.appendChild(hint);
    return box;
  }

  /* ---------- ចុចលើ Preview → បើកឧបករណ៍ត្រូវគ្នា (អក្សរ · រូបភាព · ពណ៌) ---------- */
  var TOOL_OF_ROLE = {
    footNames: "names", subDate: "date", contactPhone: "contacts", cdLabel: "date", mapBtn: "venue", giftWho: "khqr", dressLabel: "dress",
    namesBoth: "names", groomName: "names", brideName: "names", eyebrow: "eyebrow", heroTitle: "hero",
    welcomeText: "welcome", thanksText: "thanks", eventDate: "date", venueName: "venue", venueAddr: "venue",
    host: "parents", hostsPlain: "parents", tlTime: "program", tlName: "program", contactName: "contacts"
  };
  var TOOL_OF_SEC = { welcome: "welcome", countdown: "date", program: "program", dress: "dress", gallery: "photo", video: "video", venue: "venue", contacts: "contacts", gift: "khqr", thanks: "thanks" };
  var SEC_OF_TOOL = {}; Object.keys(TOOL_OF_SEC).forEach(function(s){ SEC_OF_TOOL[TOOL_OF_SEC[s]] = s; });

  function extraFor(k, o){
    o = o || {};
    var parts = [];
    var sk = SEC_OF_TOOL[k];
    if(sk){ var sb = buildSecBox(sk, o.lang); if(sb) parts.push(sb); }   // ក្បាលពាក្យផ្នែក ដាក់ខាងលើគេ
    if(k === "photo"){
      var a = o.adj ? buildAdjBox(o.adj.kind, o.adj.idx) : (state.coverPhoto ? buildAdjBox("cover", 0) : null);
      if(a) parts.push(a);
    }
    if(!parts.length) return null;
    var w = document.createElement("div");
    parts.forEach(function(p){ w.appendChild(p); });
    w._first = true;
    return w;
  }
  function showTool(k, o){
    o = o || {};
    var d = secDef(k); if(!d) return;
    closeFly();
    if(d.build){ openWin(k, secIc(d) + " " + secT(d), [], null, d.build()); return; }
    var nodes = d.nodes().filter(Boolean), ex = extraFor(k, o);
    if(!nodes.length && !ex) return;
    var focusEl = o.focusEl || null;
    if(!focusEl && o.focusTitle && ex){ focusEl = ex.querySelector('input[type="text"]'); }
    openWin(k, secIc(d) + " " + secT(d), nodes, focusEl, ex);
  }
  /* ប្រអប់បញ្ចូលត្រូវគ្នាជាមួយអត្ថបទដែលបានចុច */
  function focusFor(d){
    var rec = fieldsFor(d), id = rec && rec.jump, el = null;
    if(d.role === "tlTime" || d.role === "tlName" || d.role === "contactName"){
      var box = $id(d.role === "contactName" ? "contactList" : "timelineList"), tx = norm(d.text);
      if(box) Array.prototype.some.call(box.querySelectorAll("input,textarea"), function(i){ if(norm(i.value) === tx){ el = i; return true; } return false; });
      return el;
    }
    if(!id) return null;
    if(d.lang === "en" && id.slice(-2) !== "En" && $id(id + "En")) id += "En";
    return $id(id);
  }

  /* ---------- ដាក់/ដូររូបដោយផ្ទាល់ (ចុច ឬអូសមកទម្លាក់) ---------- */
  async function applyImage(kind, i, file){
    if(!file) return;
    if(typeof isJpgOrPng_ === "function" && !isJpgOrPng_(file)){ showToast("សូមជ្រើសរើសរូបភាព JPG ឬ PNG ប៉ុណ្ណោះ"); return; }
    try{
      if(kind === "cover"){
        var dc = await compressImage(file, IMG_COVER);
        state.coverPhoto = dc; state.coverPhotoName = file.name; state.coverOff = false;
        if(typeof buildCoverPhoto === "function") buildCoverPhoto();
        update();
        if(typeof wibNotify_ === "function") wibNotify_("បានដាក់រូបភាពគម្រប"); else showToast("✓ បានដាក់រូបភាពគម្រប");
      }else{
        var dp = await compressImage(file, IMG_GALLERY);
        if(!Array.isArray(state.photos)) state.photos = [];
        if(!Array.isArray(state.photoNames)) state.photoNames = [];
        if(i >= 0 && i < state.photos.length){ state.photos[i] = dp; state.photoNames[i] = file.name; }
        else if(state.photos.length < MAX_PHOTOS){ state.photos.push(dp); state.photoNames.push(file.name); }
        else { showToast("មានរូបគ្រប់ " + MAX_PHOTOS + " សន្លឹកហើយ — ទាញរូបមកដាក់លើរូបដែលមានដើម្បីដូរ"); return; }
        if(typeof buildPhotos === "function") buildPhotos();
        update();
        if(typeof wibNotify_ === "function") wibNotify_(i >= 0 ? "បានដូររូបភាព" : "បានបន្ថែមរូបភាព"); else showToast("✓ បានដាក់រូបភាព");
      }
    }catch(err){ showToast("មិនអាចបើករូបភាពនេះបានទេ សូមជ្រើសរូប JPG/PNG ផ្សេង"); }
  }
  function pickImage(kind, i){
    var inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/png,image/jpeg,.png,.jpg,.jpeg";
    var X = window.WIB_EXPAND;
    if(X && X.keep) X.keep();   // ពង្រីកពេញអេក្រង់៖ កុំឱ្យ Preview ពង្រួមពេលបើកប្រអប់ជ្រើសរូប
    function done(){ window.removeEventListener("focus", onFocus); if(X && X.release) setTimeout(X.release, 1500); }
    function onFocus(){ done(); }
    inp.addEventListener("change", function(){ if(inp.files && inp.files[0]) applyImage(kind, i, inp.files[0]); done(); });
    window.addEventListener("focus", onFocus);   // បិទប្រអប់ដោយមិនជ្រើស (Cancel)
    inp.click();
  }

  var nearT = null;
  /* ---------- សារពី iframe ---------- */
  window.addEventListener("message", function(e){
    var f = $id("frame");
    if(!f || e.source !== f.contentWindow) return;
    var d = e.data;
    if(!d || d.wibEdit !== 1) return;
    if(d.type === "nearTop"){
      if(!prevCol) return;
      clearTimeout(nearT);
      if(d.near) prevCol.classList.add("exit-show");
      else nearT = setTimeout(function(){ prevCol.classList.remove("exit-show"); }, 1000);
    }else if(d.type === "dropimg"){
      applyImage(d.kind, d.i, d.file);
    }else if(d.type === "inlineText"){
      var fld = WIB_ED.rec && WIB_ED.rec.fields && WIB_ED.rec.fields[0];
      if(fld){ fld.set(String(d.text == null ? "" : d.text)); if(typeof saveDraft === "function") saveDraft(); }
    }else if(d.type === "inlineEnd"){
      if(WIB_ED.dirty.timeline && typeof buildTimeline === "function") buildTimeline();
      if(WIB_ED.dirty.contacts && typeof buildContacts === "function") buildContacts();
      WIB_ED.dirty = {}; WIB_ED.rec = null;
      WIB_ED.flashKey = null; WIB_ED.flashAt = Date.now();
      scheduleUpdate();
      showToast("✓ បានកែ — មើលលទ្ធផលក្នុង Preview");
    }else if(d.type === "photoAdj"){
      var ai = d.i | 0, az = Math.min(300, Math.max(100, Math.round(Number(d.z)) || 100)), ax = Math.round(Number(d.x)), ay = Math.round(Number(d.y));
      if(!isFinite(ax)) ax = 50; if(!isFinite(ay)) ay = 50;
      if(!state.photoAdj || typeof state.photoAdj !== "object" || Array.isArray(state.photoAdj)) state.photoAdj = {};
      if(az === 100 && ax === 50 && ay === 50) delete state.photoAdj[ai]; else state.photoAdj[ai] = { z: az, x: Math.min(100, Math.max(0, ax)), y: Math.min(100, Math.max(0, ay)) };
      if(typeof saveDraft === "function") saveDraft();   // Preview កែរួចហើយផ្ទាល់ — មិនចាំបាច់គូរឡើងវិញ
      showToast("✓ បានកែទំហំ/ទីតាំងរូប");
    }else if(d.type === "coverAdj"){
      var cz = Math.min(300, Math.max(100, Math.round(Number(d.z)) || 100)), cx = Math.round(Number(d.x)), cy = Math.round(Number(d.y));
      if(!isFinite(cx)) cx = 50; if(!isFinite(cy)) cy = 35;
      state.coverZoom = cz; state.coverFocusX = Math.min(100, Math.max(0, cx)); state.coverFocusY = Math.min(100, Math.max(0, cy));
      if(typeof buildCoverFocus === "function") try{ buildCoverFocus(); }catch(err){}
      if(typeof saveDraft === "function") saveDraft();
      showToast("✓ បានកែទំហំ/ទីតាំងរូបគម្រប");
    }else if(d.type === "coverPick"){
      pickImage("cover", 0);
    }else if(d.type === "coverDel"){
      state.coverPhoto = null; state.coverPhotoName = "";
      if(typeof buildCoverPhoto === "function") try{ buildCoverPhoto(); }catch(err){}
      update();
      showToast("✓ បានដករូបគម្រប");
    }else if(d.type === "photoPick"){
      pickImage("photo", d.i | 0);
    }else if(d.type === "photoDel"){
      var di = d.i | 0;
      if(Array.isArray(state.photos) && di >= 0 && di < state.photos.length){
        state.photos.splice(di, 1);
        if(Array.isArray(state.photoNames)) state.photoNames.splice(di, 1);
        var pa = state.photoAdj;
        if(pa && typeof pa === "object" && !Array.isArray(pa)){   // រំកិលលេខ photoAdj តាមក្រោយការលុប
          var np = {}; Object.keys(pa).forEach(function(k){ var n = +k; if(n === di) return; np[n > di ? n - 1 : n] = pa[k]; }); state.photoAdj = np;
        }
        if(typeof buildPhotos === "function") buildPhotos();
        update();
        showToast("✓ បានដករូបភាព");
      }
    }else if(d.type === "photo"){
      WIB_ED.sel = null; WIB_ED.secSel = null;
      if(expanded()){ pickImage("photo", d.i); return; }   /* ពង្រីកពេញអេក្រង់៖ ចុចរូប = ជ្រើសរូបថ្មីដាក់ជំនួស */
      showTool("photo", { adj: { kind: "photo", idx: d.i } });
    }else if(d.type === "cover"){
      WIB_ED.sel = null; WIB_ED.secSel = null;
      if(expanded()){ pickImage("cover", 0); return; }
      showTool("photo", { adj: { kind: "cover", idx: 0 } });
    }else if(d.type === "sec"){
      WIB_ED.sel = null; WIB_ED.secSel = { key: d.key, lang: d.lang };
      if(d.titleClick && d.hasTitle){   /* កែក្បាលពាក្យផ្នែកផ្ទាល់ (គ្រប់ពេលដែលបើក ✎) */
        var defT = secLabels(d.lang)[d.key + "Title"], LT = d.lang === "en" ? "en" : "km", keyT = d.key;
        if(defT != null){
          WIB_ED.rec = { fields: [{ type: "text", get: function(){ return (state.secTitles && state.secTitles[keyT] && state.secTitles[keyT][LT]) || defT; }, set: function(v){
            if(!state.secTitles || typeof state.secTitles !== "object" || Array.isArray(state.secTitles)) state.secTitles = {};
            var vv = String(v).trim(), o = state.secTitles[keyT] || (state.secTitles[keyT] = {});
            if(!vv || vv === defT) delete o[LT]; else o[LT] = vv.slice(0, 80);
            if(!o.km && !o.en) delete state.secTitles[keyT];
          } }] };
          postFrame({ wibEditCmd: "inlineStart", multi: false });
          return;
        }
      }
      var tk = TOOL_OF_SEC[d.key];
      if(tk) showTool(tk, { lang: d.lang, focusTitle: !!d.hasTitle });
      else { var sb = buildSecBox(d.key, d.lang); if(sb) openWin("secbox", "▤ " + secName(d.key, d.lang), [], null, sb); }
    }else if(d.type === "block"){
      openBlock(d.id);
    }else if(d.type === "pick"){
      WIB_ED.sel = { role: d.role, idx: d.idx, pid: null };
      WIB_ED.secSel = d.sec ? { key: d.sec, lang: d.lang } : null;
      {   /* កែអត្ថបទផ្ទាល់លើ Preview គ្រប់ពេលដែលបើក ✎ (មិនចាំបាច់ពង្រីកពេញអេក្រង់) បើមានប្រអប់តែមួយ */
        var recI = fieldsFor(d);
          if(recI && recI.fields.length > 1){
            var flat = function(v){ return String(v || "").replace(/[\s\u200b]+/g, ""); };
            var hit = recI.fields.filter(function(x){ return (x.type === "text" || x.type === "area") && flat(d.text) && flat(x.get()) === flat(d.text); });
            if(hit.length === 1) recI = { title: recI.title, fields: hit, jump: recI.jump };
          }
        if(recI && recI.fields.length === 1 && (recI.fields[0].type === "text" || recI.fields[0].type === "area")){
          WIB_ED.rec = recI;
          postFrame({ wibEditCmd: "inlineStart", multi: recI.fields[0].type === "area" });
          return;
        }
      }
      var tool = TOOL_OF_ROLE[d.role];
      if(tool) showTool(tool, { lang: d.lang, focusEl: focusFor(d) });
    }else if(d.type === "color"){
      WIB_ED.sel = null; WIB_ED.secSel = null;
      showTool("color");
    }
  });
  /* សម្រាប់បន្ទះ icon (wib-toolbar.js) */
  window.wibBlockOp_ = function(id, op){
    var a = state.blocks || [], b = a.find(function(x){ return x.id === id; }); if(!b) return;
    var k = function(i){ return '[data-blk="' + i + '"]|0'; };
    if(op === "dup"){ var c = dupBlock_(b); if(c && state.est && state.est[k(id)]) state.est[k(c.id)] = Object.assign({}, state.est[k(id)]); }
    else if(op === "del"){ a.splice(a.indexOf(b), 1); dropBlockKeys_(id); if(state.est) delete state.est[k(id)]; }
    else{
      var o = curOrder(), i = o.indexOf("blk_" + id), j = i + op;
      if(i < 0 || j < 0 || j >= o.length) return;
      o[i] = o[j]; o[j] = "blk_" + id; state.secOrder = o;
    }
    scheduleUpdate();
  };
})();

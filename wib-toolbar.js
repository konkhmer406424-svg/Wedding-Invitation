/* បន្ទះ icon អណ្តែតលើ Preview។ រចនាប័ទ្មរក្សាក្នុង state.est["selector|index"] = {c,z,a,y,h} */
function wibEstRuntime(est, preview){
  Object.keys(est).forEach(function(key){
    var v = est[key] || {}, p = key.split("|"), i = +p[1], els = [];
    try{
      var roots = document.querySelectorAll(".lang-section");
      Array.prototype.forEach.call(roots.length ? roots : [document], function(r){
        var el = r.querySelectorAll(p[0])[i]; if(el) els.push(el);
      });
    }catch(e){ return; }
    els.forEach(function(el){
      function set(n, k, val){ n.style.setProperty(k, val, "important"); }
      if(/^#[0-9a-f]{6}$/i.test(v.c || "")) [el].concat([].slice.call(el.querySelectorAll("*"))).forEach(function(n){
        set(n, "color", v.c); set(n, "-webkit-text-fill-color", v.c);
      });
      if(+v.z) set(el, "zoom", Math.min(2.5, Math.max(.5, +v.z)));
      if(/^(left|center|right)$/.test(v.a || "")){
        set(el, "text-align", v.a);
        if(getComputedStyle(el).display === "inline") set(el, "display", "block");
        if(/flex/.test(getComputedStyle(el).display)) set(el, "justify-content", v.a === "left" ? "flex-start" : v.a === "right" ? "flex-end" : "center");
      }
      if(+v.y) set(el, "translate", "0 " + (+v.y) + "px");
      if(v.h) set(el, preview ? "opacity" : "display", preview ? ".25" : "none");
    });
  });
}
(function(){
  var basePos = wibPosHtml_;
  wibPosHtml_ = function(s){
    var out = basePos(s), est = s && s.est;
    if(!est || !Object.keys(est).length) return out;
    return out + "<script>(" + wibEstRuntime.toString() + ")(" + JSON.stringify(est).replace(/</g, "\\u003c") + "," + !!s.__preview + ");<\/script>";
  };

  var cur = null;   // {key, blk, msg, source}
  var bar = document.createElement("div");
  bar.setAttribute("role", "toolbar");
  bar.style.cssText = "position:fixed;z-index:9999;display:none;gap:2px;padding:4px;border-radius:12px;background:#2b2118;box-shadow:0 4px 16px #0006;flex-wrap:wrap;max-width:calc(100vw - 8px);box-sizing:border-box";
  var css = "min-width:34px;height:34px;border:0;border-radius:8px;background:transparent;color:#fff;font-size:15px;cursor:pointer;padding:0 4px";
  var btns = {};
  function add(id, label, title, fn){
    var b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.title = title; b.setAttribute("aria-label", title); b.style.cssText = css;
    b.onclick = fn; bar.appendChild(b); btns[id] = b;
  }
  function val(){ return (state.est && state.est[cur.key]) || {}; }
  function put(patch){
    if(!state.est) state.est = {};
    state.est[cur.key] = Object.assign({}, val(), patch);
    scheduleUpdate();
  }
  function hide(){ cur = null; bar.style.display = "none"; }

  var color = document.createElement("input");
  color.type = "color"; color.title = "ពណ៌"; color.setAttribute("aria-label", "ពណ៌");
  color.style.cssText = "width:34px;height:34px;border:0;padding:3px;background:transparent;cursor:pointer";
  color.oninput = function(){ put({ c: color.value }); };
  bar.appendChild(color);
  function zoom(d){ put({ z: Math.round(Math.min(2.5, Math.max(.5, (val().z || 1) + d)) * 10) / 10 }); }
  add("big", "A+", "ពង្រីកអក្សរ", function(){ zoom(.1); });
  add("small", "A−", "បង្រួមអក្សរ", function(){ zoom(-.1); });
  add("align", "≡", "តម្រឹម (ឆ្វេង → កណ្តាល → ស្តាំ)", function(){
    put({ a: { left: "center", center: "right", right: "left" }[val().a || "center"] });
  });
  function move(d){ if(cur.blk) wibBlockOp_(cur.blk, d); else put({ y: (val().y || 0) + d * 4 }); }
  add("up", "↑", "ឡើងលើ", function(){ move(-1); });
  add("down", "↓", "ចុះក្រោម", function(){ move(1); });
  add("dup", "⎘", "ចម្លងប្លុក", function(){ wibBlockOp_(cur.blk, "dup"); });
  add("del", "✗", "លុបប្លុក / លាក់អក្សរ", function(){
    if(!cur.blk){ put({ h: val().h ? 0 : 1 }); return; }
    if(confirm("លុបប្លុកនេះ?")){ wibBlockOp_(cur.blk, "del"); hide(); }
  });
  add("reset", "↺", "ត្រឡប់ដូចដើម", function(){ if(state.est) delete state.est[cur.key]; scheduleUpdate(); });
  add("edit", "✎", "កែលម្អិត", function(){
    var c = cur; hide();
    var ev = new MessageEvent("message", { data: Object.assign({}, c.msg, { wibFull: 1 }), source: c.source });
    window.dispatchEvent(ev);
  });
  document.body.appendChild(bar);

  /* capture = ដំណើរការមុនអ្នកស្តាប់ចាស់ ដូច្នេះប្រអប់ធំមិនបើកទេ រហូតដល់ចុច ✎ */
  window.addEventListener("message", function(e){
    var f = document.getElementById("frame"), d = e.data;
    if(!f || e.source !== f.contentWindow || !d || d.wibEdit !== 1 || d.wibFull) return;
    if(d.type !== "pick" && d.type !== "block"){ if(/^(cover|color|sec)$/.test(d.type)) hide(); return; }
    var key = null;
    if(d.type === "block") key = '[data-blk="' + String(d.id).replace(/[^\w-]/g, "") + '"]|0';
    else{
      var el = f.contentDocument.querySelector(".wib-ed-sel");
      var row = el && WIB_ROLES_.find(function(r){ return el.matches(r[1]); });
      if(row){
        var root = el.closest(".lang-section") || f.contentDocument;
        key = row[1] + "|" + [].indexOf.call(root.querySelectorAll(row[1]), el);
      }
    }
    if(!key){ hide(); return; }
    e.stopImmediatePropagation();
    cur = { key: key, blk: d.type === "block" ? d.id : null, msg: d, source: e.source };
    color.value = val().c || "#c9a24b";
    btns.dup.style.display = cur.blk ? "" : "none";
    place();
  }, true);

  function place(){
    if(!cur) return;
    var f = document.getElementById("frame"), el = null, p = cur.key.split("|");
    try{
      var all = [].slice.call(f.contentDocument.querySelectorAll(".lang-section"));
      var roots = all.length ? all : [f.contentDocument];
      roots.some(function(r){ var x = r.querySelectorAll(p[0])[+p[1]]; if(x && x.getClientRects().length) el = x; return !!el; });
    }catch(e){}
    if(!el || !WIB_ED.on){ bar.style.display = "none"; return; }
    var fr = f.getBoundingClientRect(), r = el.getBoundingClientRect(), k = fr.width / (f.offsetWidth || 1);
    var top = fr.top + r.top * k, bottom = fr.top + r.bottom * k;
    if(bottom < fr.top || top > fr.bottom){ bar.style.display = "none"; return; }
    bar.style.display = "flex";
    var w = bar.offsetWidth, h = bar.offsetHeight;
    var y = top - h - 8; if(y < Math.max(4, fr.top)) y = Math.min(bottom + 8, innerHeight - h - 4);
    bar.style.top = y + "px";
    bar.style.left = Math.max(4, Math.min(innerWidth - w - 4, fr.left + (r.left + r.width / 2) * k - w / 2)) + "px";
  }
  setInterval(place, 150);
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") hide(); });
})();

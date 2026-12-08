/* ==========================================================================
   wib-pickers.js — icon pickers + form-section builders (timeline, contacts, photos, cover)
   Load order in index.html:  wib-data.js → wib-render.js → wib-pickers.js → wib-ui.js
   (they share one global scope, so keep this order)
   ========================================================================== */
// ---------- Builder UI wiring ----------
// ---------------------------------------------------------------------
// Bakong KHQR payment gate — set APPS_SCRIPT_URL to your deployed
// wedding-code.gs Web App (/exec) URL.
// ---------------------------------------------------------------------
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzcaIg0U0p2kg1zdoq6TjPsD5so18-45qVpw9e4H4PEJlbcGtvDBO8rKGTpVWJ5JOKdWQ/exec";
// Display-only default. The REAL price is fixed on the server (PRICE in
// wedding-code.gs); the modal updates to the server's amount once the QR is made.
const DOWNLOAD_PRICE_USD = 19.99;

const $ = id => document.getElementById(id);

// ---- Icon pickers: every style choice is shown as a tile (no drop-downs, no words) ----
const PK = {
  frame: '<rect x="5" y="4" width="30" height="48" rx="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".4"/>',
  svg: (vb, inner) => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`
};
const NONE_ICON = PK.svg("0 0 40 40", '<circle cx="20" cy="20" r="12" opacity=".6"/><path d="M11.5 28.5 28.5 11.5" opacity=".6"/>');
const KBACH_ICONS = {   // only the "custom image" tile is an icon; preset tiles show their PNG as a thumbnail (kbachThumb)
  custom: PK.svg("0 0 40 56", PK.frame + '<rect x="11" y="18" width="18" height="14" rx="2"/><circle cx="16" cy="23" r="1.6" fill="currentColor"/><path d="M11 29l5-4 4 3 4-4 5 5"/><path d="M20 38v8M16 42h8"/>')
};
const GALLERY_ICONS = {
  grid: PK.svg("0 0 40 40", '<rect x="4" y="5" width="32" height="10" rx="1.5"/><rect x="4" y="18" width="15" height="8" rx="1.5"/><rect x="21" y="18" width="15" height="8" rx="1.5"/><rect x="4" y="29" width="32" height="7" rx="1.5"/>'),
  classic: PK.svg("0 0 40 40", '<rect x="4" y="5" width="15" height="13" rx="1.5"/><rect x="21" y="5" width="15" height="13" rx="1.5"/><rect x="4" y="22" width="15" height="13" rx="1.5"/><rect x="21" y="22" width="15" height="13" rx="1.5"/>'),
  polaroid: PK.svg("0 0 40 40", '<g transform="rotate(-8 12 20)"><rect x="4" y="9" width="14" height="18" rx="1"/><path d="M6.5 11.5h9v9h-9z"/></g><g transform="rotate(7 28 20)"><rect x="21" y="11" width="14" height="18" rx="1"/><path d="M23.5 13.5h9v9h-9z"/></g>'),
  square: PK.svg("0 0 40 40", [4,15,26].map(x=>[5,16,27].map(y=>`<rect x="${x}" y="${y}" width="10" height="9" rx=".8"/>`).join("")).join("")),
  mosaic: PK.svg("0 0 40 40", '<rect x="4" y="4" width="15" height="20" rx="2"/><rect x="4" y="27" width="15" height="9" rx="2"/><rect x="21" y="4" width="15" height="10" rx="2"/><rect x="21" y="17" width="15" height="19" rx="2"/>')
};
const ANIM_ICONS = {
  fadeup: PK.svg("0 0 40 40", '<path d="M20 6v14M14 12l6-6 6 6" /><path d="M8 26h24" opacity=".9"/><path d="M11 31h18" opacity=".55"/><path d="M14 36h12" opacity=".3"/>'),
  words: PK.svg("0 0 40 40", '<rect x="4" y="10" width="9" height="5" rx="1.5"/><rect x="16" y="10" width="8" height="5" rx="1.5" opacity=".65"/><rect x="27" y="10" width="9" height="5" rx="1.5" opacity=".35"/><rect x="4" y="22" width="12" height="5" rx="1.5" opacity=".9"/><rect x="19" y="22" width="9" height="5" rx="1.5" opacity=".55"/><rect x="4" y="33" width="8" height="4" rx="1.5" opacity=".3"/>'),
  blur: PK.svg("0 0 40 40", '<circle cx="20" cy="20" r="4" fill="currentColor" stroke="none"/><circle cx="20" cy="20" r="9" opacity=".55"/><circle cx="20" cy="20" r="14" opacity=".28" stroke-dasharray="2 3"/>'),
  none: NONE_ICON
};
const LOTUS_ICON = PK.svg("0 0 40 40", '<path d="M20 30C14 27 12 19 20 8c8 11 6 19 0 22z"/><path d="M20 30c-6 1-12-3-13-11 6 0 11 3 13 11zM20 30c6 1 12-3 13-11-6 0-11 3-13 11z" opacity=".75"/><path d="M8 33h24" opacity=".5"/>');
const COVER_ICONS = { door:"🚪", curtain:"🎭", lock:"🔒", rings:"💍", lotus:LOTUS_ICON, heart:"💗" };

// Each picker is laid out in full-width rows: tiles in a row share the width equally, and the tiles are split
// as evenly as possible over the rows (e.g. 7 -> 4 + 3), so every group spans the same width and lines up.
const PICK_MIN_TILE = 48, PICK_GAP = 8;
function pickerRowSizes(n, width){
  const perRow = Math.max(3, Math.floor((width + PICK_GAP) / (PICK_MIN_TILE + PICK_GAP)));
  const rows = Math.max(1, Math.ceil(n / perRow));
  const base = Math.floor(n / rows), extra = n % rows;
  return Array.from({ length: rows }, (_, i) => base + (i < extra ? 1 : 0));   // bigger rows first
}
// Tells the editor shell (wib-edit.js) that the user changed something, so it can show a "✓ done" message.
// kind = "pick" (a tile was chosen) or "edit" (anything else). Safe to call when wib-edit.js is not loaded.
function wibNotify_(label, kind){
  try{ document.dispatchEvent(new CustomEvent("wib:edited", { detail: { label: label || "", kind: kind || "edit" } })); }catch(e){}
}
let pickerRO = null;
function renderPicker(id, items, current, onPick){
  const el = $(id);
  if(!el) return;
  el._pk = { items, current, onPick };
  const draw = () => {
    const p = el._pk;
    const w = el.clientWidth || 288;
    const sizes = pickerRowSizes(p.items.length, w);
    const sig = sizes.join("-") + "|" + p.current + "|" + p.items.length;
    if(el._pkSig === sig) return;
    el._pkSig = sig;
    let idx = 0;
    el.innerHTML = sizes.map(cnt => {
      const row = p.items.slice(idx, idx + cnt).map(it => {
        const t = escapeHtml(it.title || "");
        const on = Array.isArray(p.current) ? p.current.indexOf(it.key) >= 0 : it.key === p.current;
        return `<button type="button" class="pick-tile${on ? " active" : ""}" data-k="${it.key}" title="${t}" aria-label="${t}" aria-pressed="${on}">${it.inner}</button>`;
      }).join("");
      idx += cnt;
      return `<div class="pick-row">${row}</div>`;
    }).join("");
    el.querySelectorAll(".pick-tile").forEach(btn => btn.addEventListener("click", () => { p.onPick(btn.dataset.k); wibNotify_(btn.getAttribute("title"), "pick"); }));
  };
  el._pkDraw = draw;
  el._pkSig = "";
  draw();
  if(typeof ResizeObserver !== "undefined"){
    if(!pickerRO) pickerRO = new ResizeObserver(entries => entries.forEach(en => { if(en.target._pkDraw) en.target._pkDraw(); }));
    if(!el._pkObserved){ pickerRO.observe(el); el._pkObserved = true; }
  }
}

function buildThemeSelect(){
  if(!hasOwn(THEMES, state.theme)) state.theme = "gold";
  const ly = (typeof layoutOf_ === "function") ? layoutOf_(state) : null;
  const items = Object.keys(THEMES).map(k => ({ key:k, title:THEMES[k].label, inner:`<span class="pick-swatch" style="background:${THEMES[k].swatch}"></span>` }));
  // with a layout on, the first choice is "តាមឈុត" = the layout's own colours (the default); any other choice replaces them
  if(ly) items.unshift({ key:"__layout", title:"តាមឈុត", inner:`<span class="pick-swatch" style="background:${ly.swatch || "#ddd"}"></span>` });
  renderPicker("pickTheme", items, (ly && state.lyColor !== "theme") ? "__layout" : state.theme, k => {
    if(k === "__layout") state.lyColor = "layout"; else { state.theme = k; state.lyColor = "theme"; }
    buildThemeSelect(); update();
  });
  buildTextFxSelect(true);   // swatches of the colour-mix text effects follow the theme
}
function buildFontSelects(){
  if(!hasOwn(FONT_KM, state.fontKm)) state.fontKm = Object.keys(FONT_KM)[0];
  if(!hasOwn(FONT_EN, state.fontEn)) state.fontEn = Object.keys(FONT_EN)[0];
  renderPicker("pickFontKm", Object.keys(FONT_KM).map(k => ({ key:k, title:FONT_KM[k].name, inner:`<span class="pick-sample" style="font-family:${FONT_KM[k].display}">កខ</span>` })),
    state.fontKm, k => { state.fontKm = k; buildFontSelects(); update(); });
  renderPicker("pickFontEn", Object.keys(FONT_EN).map(k => ({ key:k, title:FONT_EN[k].name, inner:`<span class="pick-sample" style="font-family:${FONT_EN[k].display}">Aa</span>` })),
    state.fontEn, k => { state.fontEn = k; buildFontSelects(); update(); });
}
function buildGalleryStyleSelect(){
  if(!hasOwn(GALLERY_STYLES, state.galleryStyle)) state.galleryStyle = "grid";
  renderPicker("pickGallery", Object.keys(GALLERY_STYLES).map(k => ({ key:k, title:GALLERY_STYLES[k].label, inner:GALLERY_ICONS[k] })),
    state.galleryStyle, k => { state.galleryStyle = k; buildGalleryStyleSelect(); update(); });
}
function artThumb(file, kind){
  return `<img class="art-thumb" src="${artUrl(file, kind)}" alt="" loading="lazy" onerror="this.style.opacity=.25">`;
}
function buildGalleryArtSelect(){
  // Multi-choice: the owner may pick 1..MAX_ART stand-in sets (shown in the order picked) when there are no photos of their own.
  if(!Array.isArray(state.galleryArts)) state.galleryArts = [];
  state.galleryArts = state.galleryArts.filter(k => hasOwn(GALLERY_ART, k) && k !== "none").slice(0, MAX_ART);
  const cur = state.galleryArts.length ? state.galleryArts.slice() : ["none"];
  renderPicker("pickGalleryArt", Object.keys(GALLERY_ART).map(k => ({ key:k, title:GALLERY_ART[k].label, inner: (k === "none" || !GALLERY_ART[k].files) ? NONE_ICON : artThumb(GALLERY_ART[k].files[0], "gallery") })),
    cur, k => {
      if(k === "none") state.galleryArts = [];
      else{
        const i = state.galleryArts.indexOf(k);
        if(i >= 0) state.galleryArts.splice(i, 1);
        else if(state.galleryArts.length < MAX_ART) state.galleryArts.push(k);
      }
      buildGalleryArtSelect(); update();
    });
  const hint = $("galleryArtHint");
  if(hint){
    const n = state.galleryArts.length;
    hint.textContent = state.photos.length
      ? "ℹ️ អ្នកបានបញ្ចូលរូបភាពពិតហើយ ដូច្នេះរូបភាពពិតនឹងបង្ហាញជំនួសរូបតំណាង។ (ប្រសិនបើលុបរូបទាំងអស់ រូបតំណាងដែលបានជ្រើសនឹងបង្ហាញវិញ។)"
      : (n === 0
          ? "បើមិនមានរូប Pre-wedding សូមជ្រើសរូបតំណាង ១ ដល់ " + MAX_ART + " សន្លឹក (ចុចម្ដងទៀតដើម្បីដកចេញ) ដើម្បីបង្ហាញជំនួសផ្នែករូបភាព។"
          : "✓ បានជ្រើសរូបតំណាង " + n + "/" + MAX_ART + (n >= MAX_ART ? " (អតិបរមា — ចុចរូបដែលបានជ្រើសដើម្បីដកចេញ)" : " — ចុចរូបផ្សេងទៀតដើម្បីបន្ថែម") + " ជំនួសរូបភាព Pre-wedding។");
  }
}
function buildCoverArtSelect(){
  if(!hasOwn(COVER_ART, state.coverArt)) state.coverArt = "none";
  renderPicker("pickCoverArt", Object.keys(COVER_ART).map(k => ({ key:k, title:COVER_ART[k].label, inner: (k === "none" || !COVER_ART[k].file) ? NONE_ICON : artThumb(COVER_ART[k].file, "cover") })),
    state.coverArt, k => { state.coverArt = k; buildCoverArtSelect(); update(); });
  const hint = $("coverArtHint");
  if(hint){
    hint.textContent = state.coverPhoto
      ? "ℹ️ អ្នកបានបញ្ចូលរូបគម្របហើយ ដូច្នេះរូបគម្របពិតនឹងបង្ហាញជំនួសរូបតំណាង។ (ប្រសិនបើលុបរូបគម្រប រូបតំណាងនឹងបង្ហាញវិញ។)"
      : (state.coverArt === "none"
          ? "បើមិនមានរូបគម្រប សូមជ្រើសរូបតំណាងមួយ ដើម្បីបង្ហាញជាផ្ទៃរូបគម្របនៃធៀប។"
          : "✓ កំពុងប្រើ «" + COVER_ART[state.coverArt].label + "» ជំនួសរូបគម្រប។");
  }
}
function kbachThumb(layer, k){
  if(k === "custom") return KBACH_ICONS.custom;
  const u = kbachPresetUrl(layer, k);
  if(!u) return NONE_ICON;
  return `<img class="kbach-thumb" src="${u}" alt="" loading="lazy" onerror="this.style.opacity=.25">`;
}
function buildBlockFrameSelect(){   // four-corner frames around each information block: only the frames whose picture exists are offered
  const g = $("blockFrameGroup"); if(!g) return;
  const keys = Object.keys(BLOCK_FRAMES).filter(k => blockFrameUrls[k]);
  g.style.display = keys.length ? "" : "none";
  if(!keys.length) return;
  if(!state.blockFrame || (state.blockFrame !== "none" && !hasOwn(BLOCK_FRAMES, state.blockFrame))) state.blockFrame = "none";
  const hasLy = (typeof layoutOf_ === "function") && !!layoutOf_(state);
  const items = [{ key:"none", title:hasLy ? "តាមឈុត" : "គ្មាន", inner:NONE_ICON }].concat(keys.map(k => ({ key:k, title:BLOCK_FRAMES[k].label, inner:`<img class="kbach-thumb" src="${blockFrameUrls[k]}" alt="" loading="lazy" onerror="this.style.opacity=.25">` })));
  renderPicker("pickBlockFrame", items, state.blockFrame, k => { state.blockFrame = k; buildBlockFrameSelect(); update(); });
  const box = $("blockFrameSizeBox"), r = $("blockFrameSize");
  if(box && r){
    box.style.display = state.blockFrame !== "none" ? "" : "none";
    const v = Number(state.blockFrameSize) || 100;
    r.value = String(v); $("blockFrameSizeVal").textContent = v + "%";
  }
}
function buildKbachFrameSelect(){
  if(!hasOwn(KBACH_FRAME_STYLES, state.kbachFrame)) state.kbachFrame = "none";
  renderPicker("pickKbach", Object.keys(KBACH_FRAME_STYLES).map(k => ({ key:k, title:KBACH_FRAME_STYLES[k].label, inner:kbachThumb("frame", k) })),
    state.kbachFrame, k => { state.kbachFrame = k; buildKbachFrameSelect(); update(); });
  buildKbachBgSelect();
  buildFrameFxSelect();
  if(typeof refreshFrameUI === "function") refreshFrameUI();
}
// Frame transition while scrolling (only for the full-screen overlay frames frame1–5).
const FRAME_FX_ICONS = {
  none: NONE_ICON,
  fade: PK.svg("0 0 40 40", '<rect x="7" y="9" width="26" height="5" rx="2" fill="currentColor" stroke="none"/><rect x="7" y="18" width="26" height="5" rx="2" fill="currentColor" stroke="none" opacity=".55"/><rect x="7" y="27" width="26" height="5" rx="2" fill="currentColor" stroke="none" opacity=".22"/>'),
  slide: PK.svg("0 0 40 40", '<path d="M20 15V5M15 10l5-5 5 5"/><path d="M20 25v10M15 30l5 5 5-5"/><path d="M8 20h24" opacity=".4" stroke-dasharray="2 3"/>'),
  zoom: PK.svg("0 0 40 40", '<rect x="14" y="14" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/><rect x="8" y="8" width="24" height="24" rx="2" opacity=".5"/><rect x="3.5" y="3.5" width="33" height="33" rx="3" opacity=".25" stroke-dasharray="3 3"/>'),
  blur: PK.svg("0 0 40 40", '<circle cx="20" cy="20" r="4.5" fill="currentColor" stroke="none"/><circle cx="20" cy="20" r="9.5" opacity=".55"/><circle cx="20" cy="20" r="15" opacity=".28" stroke-dasharray="2 3"/>'),
  open: PK.svg("0 0 40 40", '<rect x="15" y="8" width="10" height="24" rx="2" fill="currentColor" stroke="none"/><path d="M12 20H4M7 16l-4 4 4 4"/><path d="M28 20h8M33 16l4 4-4 4"/>'),
  drift: PK.svg("0 0 40 40", '<path d="M14 15L6 7M6 14V7h7"/><path d="M26 25l8 8M34 26v7h-7"/><path d="M20 20h.1" stroke-width="3" opacity=".6"/>')
};
function buildFrameFxSelect(){
  if(!hasOwn(FRAME_FX, state.frameFx)) state.frameFx = "fade";
  const g = $("frameFxGroup"); if(!g) return;
  const id = state.kbachFrame, st = hasOwn(KBACH_FRAME_STYLES, id) ? KBACH_FRAME_STYLES[id] : null;
  g.style.display = (id && id !== "none" && st && st.mode !== "slice") ? "" : "none";
  renderPicker("pickFrameFx", Object.keys(FRAME_FX).map(k => ({ key:k, title:FRAME_FX[k].label, inner:FRAME_FX_ICONS[k] })),
    state.frameFx, k => { state.frameFx = k; buildFrameFxSelect(); update(); });
  const h = $("frameFxHint");
  if(h) h.textContent = "«" + FRAME_FX[state.frameFx].label + "» — " + (state.frameFx === "none" ? "ស៊ុមនៅជាប់អេក្រង់ជានិច្ច ពេលរមូរ។" : "រមូរចុះក្រោមក្នុងផ្ទាំង Preview ដើម្បីមើលចលនា។");
}
function buildKbachBgSelect(){
  if(!hasOwn(KBACH_BG_STYLES, state.kbachBg)) state.kbachBg = "none";
  renderPicker("pickKbachBg", Object.keys(KBACH_BG_STYLES).map(k => ({ key:k, title:KBACH_BG_STYLES[k].label, inner:kbachThumb("bg", k) })),
    state.kbachBg, k => { state.kbachBg = k; buildKbachBgSelect(); if(typeof refreshFrameUI === "function") refreshFrameUI(); update(); });
}
function buildTextAnimSelect(){
  if(!hasOwn(TEXT_ANIM_STYLES, state.textAnim)) state.textAnim = "fadeup";
  renderPicker("pickAnim", Object.keys(TEXT_ANIM_STYLES).map(k => ({ key:k, title:TEXT_ANIM_STYLES[k].label, inner:ANIM_ICONS[k] })),
    state.textAnim, k => {
      state.textAnim = k; buildTextAnimSelect();
      try{ sessionStorage.removeItem("wib-anim-seen"); }catch(e){}   // replay the animation in the preview straight away
      update();
    });
  buildTextFxSelect();
  buildFallingFxSelect();
}
// ឥទ្ធិពលធ្លាក់ (ផ្កា · ព្រិល · ផ្កាយ …) — ម្ចាស់ធៀបជ្រើសមួយ ហើយភ្ញៀវឃើញតែមួយនោះ (គ្មានប៊ូតុងសម្រាប់ភ្ញៀវ)
// ប្រអប់ #pickFallFx បើមិនទាន់មានក្នុង index.html នឹងត្រូវបង្កើតដោយចម្លងទម្រង់ពីប្រអប់ «ឥទ្ធិពលអក្សរ» (#pickTextFx)។
function ensureFallFxGroup_(){
  if($("pickFallFx")) return true;
  const src = $("pickTextFx"); if(!src) return false;
  const g = src.closest(".pick-group"); if(!g || !g.parentNode) return false;
  const c = g.cloneNode(true);
  const pk = c.querySelector("#pickTextFx");
  if(!pk) return false;
  c.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
  pk.id = "pickFallFx"; pk.innerHTML = "";
  let titled = false;
  Array.prototype.slice.call(c.children).forEach(ch => {
    if(ch === pk || ch.contains(pk)) return;
    if(!titled){ ch.textContent = "🌸 ឥទ្ធិពលធ្លាក់ (ភ្ញៀវឃើញតែមួយដែលអ្នកជ្រើស)"; titled = true; }
    else ch.remove();
  });
  g.parentNode.insertBefore(c, g.nextSibling);
  return true;
}
function buildFallingFxSelect(){
  if(!ensureFallFxGroup_()) return;
  if(!hasOwn(EFFECTS, state.effect)) state.effect = "none";
  renderPicker("pickFallFx", Object.keys(EFFECTS).map(k => ({ key:k, title:EFFECTS[k].label,
    inner: k === "none" ? NONE_ICON : '<span style="font-size:22px;line-height:1;font-style:normal">' + EFFECTS[k].icon + '</span>' })),
    state.effect, k => { state.effect = k; buildFallingFxSelect(); update(); });
}
function buildTextFxSelect(force){
  if(!hasOwn(TEXT_FX_STYLES, state.textFx)) state.textFx = "none";
  // the colours of the effect are the colours of the page: the layout's own palette, or the chosen theme (same as the page is drawn with)
  const th = ((typeof layoutTheme_ === "function") ? layoutTheme_(state) : null) || THEMES[state.theme] || THEMES.gold;
  const el = $("pickTextFx");
  if(el && force) el._pkSig = null;   // new colour-mix swatches follow the theme colours
  renderPicker("pickTextFx", Object.keys(TEXT_FX_STYLES).map(k => {
    const sw = textFxSwatchCss(k, th.accent1, th.accent2);
    return { key:k, title:TEXT_FX_STYLES[k].label,
      inner: '<span class="tfx tfx-' + k + '"' + (sw ? ' style="' + sw + '"' : '') + '>កខ</span>' };
  }), state.textFx, k => { state.textFx = k; buildTextFxSelect(); update(); });
}
function buildCoverStyleSelect(){
  if(!hasOwn(COVER_STYLES, state.openStyle)) state.openStyle = "door";
  const ly = (typeof layoutOf_ === "function") ? layoutOf_(state) : null;
  const items = COVER_STYLE_KEYS.map(k => ({ key:k, title:COVER_STYLES[k].label, inner:COVER_ICONS[k] || COVER_STYLES[k].icon }));
  // with a layout on, the first choice is "តាមឈុត" = the layout's own opening screen (the default)
  if(ly) items.unshift({ key:"__layout", title:"តាមឈុត", inner:`<span class="pick-swatch" style="background:${ly.swatch || "#ddd"}"></span>` });
  renderPicker("pickCover", items, (ly && state.lyOpen !== "classic") ? "__layout" : state.openStyle, k => {
      if(k === "__layout") state.lyOpen = "layout"; else { state.openStyle = k; state.lyOpen = "classic"; }
      buildCoverStyleSelect();
      try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}   // show the new style in the preview straight away
      update();
    });
  buildSealSelect();
  $("coverAlways").checked = !!state.coverAlways;
  $("wishesOn").checked = !state.wishesOff;
  refreshMusicUI();
}
// ត្រាមាស — ជម្រើសតែមួយ ប្រើបានគ្រប់អេក្រង់បើក ទាំងមាន និងគ្មានឈុត (Layout មិនកំណត់ត្រាទៀតទេ)
function sealThumb_(k){
  const e = SEAL_BUTTONS[k], u = lySealUrls_(e.file, e.legacy);
  return `<img class="seal-thumb" src="${u[0]}" data-fb="${u.slice(1).join("|")}" alt="" onerror="var a=(this.getAttribute('data-fb')||'').split('|').filter(Boolean);if(a.length){this.setAttribute('data-fb',a.slice(1).join('|'));this.src=a[0];}else{this.style.display='none';}">`;
}
function sealDefaultSize_(s){
  const k = hasOwn(COVER_STYLES, s.openStyle) ? s.openStyle : "door";
  if(SEAL_BTN_STYLES.indexOf(k) >= 0) return 128;
  const sp = lySealSpec_(Object.assign({}, s, { sealSize:0 }));
  return sp ? sp.size : 84;
}
function buildSealSelect(){
  const g = $("sealBtnGroup"); if(!g) return;
  if(!hasOwn(SEAL_BUTTONS, state.sealBtn)) state.sealBtn = "none";
  g.style.display = "";
  renderPicker("pickSeal", Object.keys(SEAL_BUTTONS).map(k => ({ key:k, title:SEAL_BUTTONS[k].label,
    inner: k === "none" ? NONE_ICON : sealThumb_(k) })),
    state.sealBtn, k => {
      state.sealBtn = k; buildSealSelect();
      try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}   // show it in the preview straight away
      update();
    });
  const box = $("sealSizeBox"), r = $("sealSize");
  if(box && r){
    box.style.display = state.sealBtn !== "none" ? "" : "none";
    const auto = !(Number(state.sealSize) > 0), v = auto ? sealDefaultSize_(state) : Number(state.sealSize);
    r.value = String(v);
    $("sealSizeVal").textContent = auto ? "ស្វ័យប្រវត្តិ (" + v + " px)" : v + " px";
  }
}
// ប្រភេទផ្កា — បង្ហាញតែពេល layout ដែលបានជ្រើសមាន sets (l5: កុលាបស · ផ្ការំដួល · លីលីឈូក)
function buildFlowerSetSelect(){
  const g = $("flowerSetGroup"); if(!g) return;
  const ly = (typeof layoutOf_ === "function") ? layoutOf_(state) : null;
  const sets = (ly && ly.sets) ? ly.sets : null;
  g.style.display = sets ? "" : "none";
  if(!sets) return;
  const keys = Object.keys(sets);
  if(!hasOwn(sets, state.flowerSet)) state.flowerSet = hasOwn(sets, ly.defaultSet) ? ly.defaultSet : keys[0];
  renderPicker("pickFlowerSet", keys.map(k => ({ key:k, title:sets[k].label,
    inner:'<img class="flower-thumb" src="' + lyUrl_(sets[k].thumb) + '" alt="" onerror="this.style.display=\'none\'"><span class="flower-cap">' + escapeHtml(sets[k].label) + '</span>' })),
    state.flowerSet, k => {
      state.flowerSet = k; buildFlowerSetSelect();
      try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}   // show the new flowers on the cover straight away
      update();
    });
}
$("wishesOn").addEventListener("change", e => {
  state.wishesOff = !e.target.checked;
  update();
});
$("coverAlways").addEventListener("change", e => {
  state.coverAlways = e.target.checked;
  try{ sessionStorage.removeItem("wib-cover-seen"); }catch(err){}
  refreshMusicUI();
  update();
});

function buildTimeline(){
  const list = $("timelineList");
  list.innerHTML = state.timeline.map((item,i) => `
    <div class="item-card" data-i="${i}">
      <div class="tl-head"><button class="icon-btn tl-remove" type="button" title="លុប">×</button></div>
      <div class="row2 en-pair">
        <div class="tl-col">
          <input type="text" class="tl-time-in" value="${escapeHtml(item.time)}" placeholder="ម៉ោង (ខ្មែរ)">
          <input type="text" class="tl-name-in" value="${escapeHtml(item.name)}" placeholder="ឈ្មោះកម្មវិធី (ខ្មែរ)">
        </div>
        <div class="tl-col en-field">
          <input type="text" class="tl-time-en-in" value="${escapeHtml(item.timeEn)}" placeholder="Time (English)">
          <input type="text" class="tl-name-en-in" value="${escapeHtml(item.nameEn)}" placeholder="Program Name (English)">
        </div>
      </div>
    </div>`).join("");
  list.querySelectorAll(".item-card").forEach(row => {
    const i = +row.dataset.i;
    row.querySelector(".tl-time-in").addEventListener("input", e => { state.timeline[i].time = e.target.value; scheduleUpdate(); });
    row.querySelector(".tl-name-in").addEventListener("input", e => { state.timeline[i].name = e.target.value; scheduleUpdate(); });
    row.querySelector(".tl-time-en-in").addEventListener("input", e => { state.timeline[i].timeEn = e.target.value; scheduleUpdate(); });
    row.querySelector(".tl-name-en-in").addEventListener("input", e => { state.timeline[i].nameEn = e.target.value; scheduleUpdate(); });
    row.querySelector(".tl-remove").addEventListener("click", () => { state.timeline.splice(i,1); buildTimeline(); update(); });
  });
}

function buildCoverPhoto(){
  if(typeof buildCoverArtSelect === "function") buildCoverArtSelect();
  const grid = $("coverGrid");
  if(state.coverPhoto){
    grid.innerHTML = ""; grid.style.display = "none";      // the picture itself is shown below (with its × button)
  } else {
    grid.style.display = "";
    grid.innerHTML = `<div class="photo-add-row">
      <span>+ បញ្ចូលរូបភាពគម្រប</span>
      <input type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" id="coverInput">
    </div>`;
    $("coverInput").addEventListener("change", async e => {
      const file = e.target.files[0];
      if(!file) return;
      if(!isJpgOrPng_(file)){ e.target.value = ""; setImgStatus("coverStatus", "សូមជ្រើសរើសរូបភាព JPG ឬ PNG ប៉ុណ្ណោះ"); return; }
      setImgStatus("coverStatus", "កំពុងបង្រួមរូបភាព...");
      try{
        const data = await compressImage(file, IMG_COVER);
        state.coverPhoto = data; state.coverPhotoName = file.name;
        buildCoverPhoto(); update();
        setImgStatus("coverStatus", "បានបង្រួម៖ " + fmtSize(file.size) + " → " + fmtSize(dataUrlBytes(data)));
        wibNotify_("បានដាក់រូបភាពគម្រប");
      }catch(err){
        setImgStatus("coverStatus", "មិនអាចបើករូបភាពនេះបានទេ សូមជ្រើសរើសរូបភាព JPG/PNG ផ្សេង");
      }
    });
  }
  buildCoverFocus();
}
// Cover and Pre-wedding photos accept JPG or PNG only (checked by type and by file extension, because some pickers ignore the accept filter).
function isJpgOrPng_(file){
  const ext = ((file && file.name || "").split(".").pop() || "").toLowerCase();
  return !!file && (/^image\/(jpeg|jpg|png)$/i.test(file.type || "") || ((!file.type) && /^(jpe?g|png)$/.test(ext)));
}
(function bindCoverClear(){
  const x = $("coverClear");
  if(!x) return;
  x.addEventListener("pointerdown", e => e.stopPropagation());     // do not move the focus point when tapping ×
  x.addEventListener("click", e => {
    e.stopPropagation();
    state.coverPhoto = null; state.coverPhotoName = "";
    setImgStatus("coverStatus", ""); buildCoverPhoto(); update();
    wibNotify_("បានលុបរូបភាពគម្រប");
  });
})();

// ---------- Owner's KHQR (wedding gift): one for the groom's side, one for the bride's side ----------
const IMG_KHQR = { maxDim:1000, quality:0.92 };   // gentle compression so the QR stays scannable
const KHQR_SLOTS = [
  { key:"khqrGroom", title:"ខាងកូនកម្លោះ (Groom's side)" },
  { key:"khqrBride", title:"ខាងកូនក្រមុំ (Bride's side)" }
];
function buildKhqr(){
  const box = $("khqrSlots");
  if(!box) return;
  box.innerHTML = KHQR_SLOTS.map(sl => `<div class="khqr-slot"><h4>${sl.title}</h4>
${state[sl.key]
  ? `<div class="frame-prev khqr-prev"><img src="${state[sl.key]}" alt="KHQR"><button class="photo-clear cover-x" type="button" data-clear="${sl.key}" title="លុប KHQR" aria-label="លុប KHQR">×</button></div>
<p class="guest-empty-hint">${fmtSize(dataUrlBytes(state[sl.key]))} · ឯកសារភ្ញៀវនីមួយៗនឹងធំបន្ថែមប្រហែលនេះ</p>`
  : `<div class="photo-add-row"><span>+ បញ្ចូលរូប KHQR</span><input type="file" accept="image/*" data-pick="${sl.key}"></div>`}
<p class="guest-empty-hint" data-status="${sl.key}"></p></div>`).join("");
  box.querySelectorAll("[data-pick]").forEach(inp => inp.addEventListener("change", async e => {
    const key = inp.dataset.pick, file = e.target.files[0];
    if(!file) return;
    const st = box.querySelector(`[data-status="${key}"]`);
    if(st) st.textContent = "កំពុងរៀបចំរូប KHQR...";
    try{
      state[key] = await compressImage(file, IMG_KHQR);
      buildKhqr(); update();
      wibNotify_("បានដាក់រូប KHQR");
    }catch(err){
      if(st) st.textContent = "មិនអាចបើករូបភាពនេះបានទេ សូមជ្រើសរើសរូបភាព JPG/PNG ផ្សេង";
    }
  }));
  box.querySelectorAll("[data-clear]").forEach(btn => btn.addEventListener("click", e => {
    e.stopPropagation();
    state[btn.dataset.clear] = null;
    buildKhqr(); update();
    wibNotify_("បានលុប KHQR");
  }));
}

// ---------- Colour guide for guests: gift procession / evening / tent, several colours each ----------
const DRESS_PALETTE_SHOWN = 6;   // swatches shown per section (first N of DRESS_PALETTE); the + button still allows any custom colour
function buildDressColors(){
  const box = $("dressBox");
  if(!box) return;
  if(!state.dressColors || typeof state.dressColors !== "object") state.dressColors = {};
  DRESS_CATS.forEach(c => { if(!Array.isArray(state.dressColors[c.key])) state.dressColors[c.key] = []; });
  box.innerHTML = DRESS_CATS.map(c => {
    const cur = state.dressColors[c.key];
    return `<div class="dress-cat" data-cat="${c.key}"><h4>${c.km}<small>${c.en}</small><span class="dress-count">${cur.length}/${DRESS_MAX}</span></h4>
<div class="dress-pal">${DRESS_PALETTE.slice(0, DRESS_PALETTE_SHOWN).map(p => { const on = cur.indexOf(p.hex) >= 0; return `<button type="button" class="dress-sw${on ? " on" : ""}" data-hex="${p.hex}" title="${p.km} · ${p.en}" aria-label="${p.km}" aria-pressed="${on}" style="background:${p.hex}"></button>`; }).join("")}<label class="dress-custom" title="ពណ៌ផ្ទាល់ខ្លួន (Custom)"><input type="color" value="#c9a227" data-custom aria-label="ពណ៌ផ្ទាល់ខ្លួន"><span>＋</span></label></div>
<div class="dress-chosen">${cur.map(h => `<span class="dress-chip"><i style="background:${h}"></i>${escapeHtml(dressColorName(h, "km"))}<button type="button" data-rm="${h}" aria-label="ដកចេញ">×</button></span>`).join("")}</div></div>`;
  }).join("");
  const add = (cat, hex, toggle) => {
    const a = state.dressColors[cat], i = a.indexOf(hex);
    if(i >= 0){ if(toggle) a.splice(i, 1); else return; }
    else if(a.length < DRESS_MAX) a.push(hex);
    else return;
    buildDressColors(); update();
  };
  box.querySelectorAll(".dress-cat").forEach(sec => {
    const cat = sec.dataset.cat;
    sec.querySelectorAll(".dress-sw").forEach(b => b.addEventListener("click", () => add(cat, b.dataset.hex, true)));
    sec.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => add(cat, b.dataset.rm, true)));
    const cu = sec.querySelector("[data-custom]");
    if(cu) cu.addEventListener("change", () => add(cat, String(cu.value).toLowerCase(), false));
  });
}

function buildCoverFocus(){
  const box = $("coverFocusBox");
  if(!box) return;
  const has = !!state.coverPhoto;
  box.style.display = has ? "block" : "none";
  if(!has) return;
  if($("focusImg").getAttribute("src") !== state.coverPhoto) $("focusImg").src = state.coverPhoto;
  $("focusDot").style.left = state.coverFocusX + "%";
  $("focusDot").style.top = state.coverFocusY + "%";
  $("coverBlur").value = state.coverBlur;   $("coverBlurVal").textContent = state.coverBlur ? state.coverBlur + " px" : "បិទ";
  $("coverSharp").value = state.coverSharp; $("coverSharpVal").textContent = state.coverSharp + "%";
  $("coverVeil").value = state.coverVeil;   $("coverVeilVal").textContent = state.coverVeil ? state.coverVeil + "%" : "បិទ";
}
(function bindCoverFocus(){
  const pick = $("focusPick");
  if(!pick) return;
  let dragging = false;
  function setFromEvent(e){
    const r = pick.getBoundingClientRect();
    if(!r.width || !r.height) return;
    state.coverFocusX = Math.max(0, Math.min(100, Math.round((e.clientX - r.left) / r.width * 100)));
    state.coverFocusY = Math.max(0, Math.min(100, Math.round((e.clientY - r.top) / r.height * 100)));
    $("focusDot").style.left = state.coverFocusX + "%";
    $("focusDot").style.top = state.coverFocusY + "%";
    scheduleUpdate();
  }
  pick.addEventListener("pointerdown", e => { dragging = true; try{ pick.setPointerCapture(e.pointerId); }catch(err){} setFromEvent(e); e.preventDefault(); });
  pick.addEventListener("pointermove", e => { if(dragging) setFromEvent(e); });
  const stop = () => { if(dragging) wibNotify_("ចំណុចផ្តោតរូបគម្រប"); dragging = false; };
  pick.addEventListener("pointerup", stop);
  pick.addEventListener("pointercancel", stop);
  $("coverBlur").addEventListener("input", e => { state.coverBlur = +e.target.value; $("coverBlurVal").textContent = state.coverBlur ? state.coverBlur + " px" : "បិទ"; scheduleUpdate(); });
  $("coverSharp").addEventListener("input", e => { state.coverSharp = +e.target.value; $("coverSharpVal").textContent = state.coverSharp + "%"; scheduleUpdate(); });
  $("coverVeil").addEventListener("input", e => { state.coverVeil = +e.target.value; $("coverVeilVal").textContent = state.coverVeil ? state.coverVeil + "%" : "បិទ"; scheduleUpdate(); });
  $("coverFocusReset").addEventListener("click", () => {
    state.coverBlur = defaultState.coverBlur; state.coverFocusX = defaultState.coverFocusX;
    state.coverFocusY = defaultState.coverFocusY; state.coverSharp = defaultState.coverSharp; state.coverVeil = defaultState.coverVeil;
    buildCoverFocus(); update();
    wibNotify_("កំណត់រូបគម្របឡើងវិញ");
  });
})();

function buildContacts(){
  const list = $("contactList");
  list.innerHTML = state.contacts.map((c,i) => `
    <div class="item-card" data-i="${i}">
      <div class="tl-row" style="grid-template-columns:1fr 110px 30px;">
        <input type="text" class="ct-name-in" value="${escapeHtml(c.name)}" placeholder="ឈ្មោះ (ខ្មែរ)">
        <input type="text" class="ct-phone-in" value="${escapeHtml(c.phone)}" placeholder="លេខទូរស័ព្ទ">
        <button class="icon-btn ct-remove" type="button" title="លុប">×</button>
      </div>
      <div class="lang-tag en-field">English name</div>
      <div class="tl-row en-row en-field">
        <input type="text" class="ct-name-en-in" style="grid-column:1/-1;" value="${escapeHtml(c.nameEn)}" placeholder="Name (English)">
      </div>
    </div>`).join("");
  list.querySelectorAll(".item-card").forEach(row => {
    const i = +row.dataset.i;
    row.querySelector(".ct-name-in").addEventListener("input", e => { state.contacts[i].name = e.target.value; scheduleUpdate(); });
    row.querySelector(".ct-phone-in").addEventListener("input", e => { state.contacts[i].phone = e.target.value; scheduleUpdate(); });
    row.querySelector(".ct-name-en-in").addEventListener("input", e => { state.contacts[i].nameEn = e.target.value; scheduleUpdate(); });
    row.querySelector(".ct-remove").addEventListener("click", () => { state.contacts.splice(i,1); buildContacts(); update(); });
  });
}

function buildPhotos(){
  if(typeof buildGalleryArtSelect === "function") buildGalleryArtSelect();
  if(state.photos.length !== state.photoNames.length){
    state.photoNames = state.photos.map((_,i) => state.photoNames[i] || `រូបភាព ${i+1}`);
  }
  const paired = state.photos.map((src,i) => ({src, name: state.photoNames[i]})).filter(p => p.src);
  state.photos = paired.map(p => p.src);
  state.photoNames = paired.map(p => p.name);
  const grid = $("photoGrid");
  const existing = paired.length ? paired.map((p,i) => `
    <div class="photo-tile" data-i="${i}">
      <img src="${p.src}" alt="" draggable="false">
      <button class="photo-drag" type="button" title="អូសដើម្បីប្តូរលំដាប់" aria-label="អូសដើម្បីប្តូរលំដាប់ (ឬប្រើព្រួញ)"><svg viewBox="0 0 10 14" width="10" height="14" aria-hidden="true" fill="currentColor"><circle cx="2.5" cy="2.5" r="1.4"/><circle cx="7.5" cy="2.5" r="1.4"/><circle cx="2.5" cy="7" r="1.4"/><circle cx="7.5" cy="7" r="1.4"/><circle cx="2.5" cy="11.5" r="1.4"/><circle cx="7.5" cy="11.5" r="1.4"/></svg></button>
      <button class="photo-clear" type="button" data-i="${i}" aria-label="លុបរូបភាព">×</button>
    </div>`).join("") : "";
  const addTile = state.photos.length < MAX_PHOTOS
    ? `<div class="photo-add-row">
        <span>+ បញ្ចូលរូបភាព (${state.photos.length}/${MAX_PHOTOS})</span>
        <input type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" id="addPhotoInput" multiple>
      </div>`
    : "";
  grid.innerHTML = existing + addTile;
  if(state.photos.length > MAX_PHOTOS) setImgStatus("photoStatus", "មានរូប " + state.photos.length + " សន្លឹក — កំណត់ត្រឹម " + MAX_PHOTOS + " សន្លឹក សូមលុបរូបដែលលើស");

  const addInput = $("addPhotoInput");
  if(addInput){
    addInput.addEventListener("change", async e => {
      const allFiles = Array.from(e.target.files || []);
      const files = allFiles.filter(isJpgOrPng_);          // JPG / PNG only
      const skippedType = allFiles.length - files.length;
      const remaining = MAX_PHOTOS - state.photos.length;
      const toAdd = files.slice(0, remaining);
      if(!toAdd.length){ e.target.value = ""; if(skippedType) setImgStatus("photoStatus", "សូមជ្រើសរើសរូបភាព JPG ឬ PNG ប៉ុណ្ណោះ"); return; }
      setImgStatus("photoStatus", "កំពុងបង្រួមរូបភាព...");
      let before = 0, after = 0, ok = 0, failed = 0;
      for(const file of toAdd){
        try{
          const data = await compressImage(file, IMG_GALLERY);
          state.photos.push(data);
          state.photoNames.push(file.name);
          before += file.size; after += dataUrlBytes(data); ok++;
        }catch(err){ failed++; }
      }
      buildPhotos(); update();
      let msg = ok ? "បានបង្រួម " + ok + " សន្លឹក៖ " + fmtSize(before) + " → " + fmtSize(after) : "";
      if(failed) msg += (msg ? " · " : "") + "មិនអាចបើករូបភាព " + failed + " សន្លឹក";
      if(files.length > remaining) msg += (msg ? " · " : "") + "បន្ថែមបានត្រឹម " + MAX_PHOTOS + " សន្លឹក";
      if(skippedType) msg += (msg ? " · " : "") + "រំលង " + skippedType + " ឯកសារ ដែលមិនមែន JPG/PNG";
      setImgStatus("photoStatus", msg);
      if(ok) wibNotify_("បានបន្ថែមរូបភាព " + ok + " សន្លឹក");
    });
  }
  grid.querySelectorAll(".photo-clear").forEach(btn => {
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const i = +e.target.dataset.i;
      state.photos.splice(i,1);
      state.photoNames.splice(i,1);
      buildPhotos(); update();
      wibNotify_("បានលុបរូបភាព");
    });
  });
  // Reorder: drag the handle (mouse or touch) onto another photo, or focus the handle and press an arrow key.
  const movePhoto = (from, to) => {
    if(to < 0 || to >= state.photos.length || to === from) return;
    const [ph] = state.photos.splice(from, 1); state.photos.splice(to, 0, ph);
    const [nm] = state.photoNames.splice(from, 1); state.photoNames.splice(to, 0, nm);
    buildPhotos(); update();
    wibNotify_("បានប្តូរលំដាប់រូបភាព");
    const again = grid.querySelector(`.photo-tile[data-i="${to}"] .photo-drag`);
    if(again && document.activeElement === document.body) again.focus();
  };
  grid.querySelectorAll(".photo-drag").forEach(h => {
    const tile = h.closest(".photo-tile");
    const from = +tile.dataset.i;
    h.addEventListener("keydown", e => {
      const d = (e.key === "ArrowLeft" || e.key === "ArrowUp") ? -1 : (e.key === "ArrowRight" || e.key === "ArrowDown") ? 1 : 0;
      if(!d) return;
      e.preventDefault();
      movePhoto(from, from + d);
      const again = grid.querySelector(`.photo-tile[data-i="${from + d}"] .photo-drag`);
      if(again) again.focus();
    });
    h.addEventListener("pointerdown", e => {
      if(e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY;
      let over = -1;
      try{ h.setPointerCapture(e.pointerId); }catch(err){}
      tile.classList.add("dragging");
      const tiles = Array.from(grid.querySelectorAll(".photo-tile"));
      const onMove = ev => {
        tile.style.transform = `translate(${ev.clientX - sx}px, ${ev.clientY - sy}px) scale(1.04)`;
        over = -1;
        tiles.forEach((t, k) => {
          t.classList.remove("drop-target");
          if(k === from) return;
          const r = t.getBoundingClientRect();
          if(ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom){ over = k; t.classList.add("drop-target"); }
        });
      };
      const end = ev => {
        h.removeEventListener("pointermove", onMove);
        h.removeEventListener("pointerup", end);
        h.removeEventListener("pointercancel", end);
        if(ev.type === "pointerup" && over >= 0){ movePhoto(from, over); }
        else{
          tile.classList.remove("dragging"); tile.style.transform = "";
          tiles.forEach(t => t.classList.remove("drop-target"));
        }
      };
      h.addEventListener("pointermove", onMove);
      h.addEventListener("pointerup", end);
      h.addEventListener("pointercancel", end);
    });
  });
}
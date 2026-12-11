/* ==========================================================================
   wib-ui.js — image/music processing, guest files, publish, payment, backup, tabs, startup
   Load order in index.html:  wib-data.js → wib-render.js → wib-pickers.js → wib-ui.js
   (they share one global scope, so keep this order)
   ========================================================================== */
const IMG_COVER   = { maxDim:1600, quality:0.78 }; // cover photo compression
const IMG_GALLERY = { maxDim:1200, quality:0.72 }; // pre-wedding photos compression

function setImgStatus(id, text){ const el = $(id); if(el) el.textContent = text || ""; }
function fmtSize(bytes){
  if(bytes >= 1048576) return (bytes/1048576).toFixed(1) + " MB";
  return Math.max(1, Math.round(bytes/1024)) + " KB";
}
function dataUrlBytes(s){ return Math.round((s.length - s.indexOf(",") - 1) * 0.75); }

// Resize (longest side <= maxDim) and re-encode as JPEG. PNG transparency
// becomes a white background. Falls back to the original file on any error.
function compressImage(file, opts){
  return new Promise((resolve, reject) => {
    if(!file.type || file.type.indexOf("image/") !== 0){ reject(new Error("not_image")); return; }
    const fallback = () => {
      const r = new FileReader();
      r.onload = ev => resolve(ev.target.result);
      r.onerror = () => reject(new Error("read_failed"));
      r.readAsDataURL(file);
    };
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try{
        const scale = Math.min(1, opts.maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL("image/jpeg", opts.quality);
        URL.revokeObjectURL(url);
        resolve(out);
      }catch(err){ URL.revokeObjectURL(url); fallback(); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); fallback(); };
    img.src = url;
  });
}

// ---------- Background music: MP3 trim (no re-encode) + IndexedDB storage ----------
const MAX_MUSIC_INPUT_BYTES = 50 * 1024 * 1024; // largest song file staff may pick (it gets trimmed)
const MAX_MUSIC_OUT_BYTES = 2 * 1024 * 1024;    // size cap of the trimmed song embedded in every guest file

function fmtTime(sec){
  sec = Math.max(0, Math.round(sec));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
function parseTime(str){
  const parts = String(str).trim().split(":").map(x => Number(x));
  if(!parts.length || parts.length > 3 || parts.some(x => !isFinite(x) || x < 0)) return null;
  return parts.reduce((acc, x) => acc * 60 + x, 0);
}
function musicMaxSeconds(){
  const v = Number($("musicMaxSel").value);
  return v > 0 ? v : Infinity;
}

// MP3 frames borrow bits from earlier frames (bit reservoir). Keeps whole frames from `startSeconds`,
// dropping ID3 tags / album art; returns { data, seconds, totalSeconds } or null on non-MP3 bytes.
function trimMp3(u8, maxSeconds, maxBytes, startSeconds){
  startSeconds = startSeconds > 0 ? startSeconds : 0;
  const len = u8.length;
  const BR1 = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
  const BR2 = [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
  const SR = { 3:[44100,48000,32000], 2:[22050,24000,16000], 0:[11025,12000,8000] };

  function header(p){
    if(p + 4 > len || u8[p] !== 0xFF || (u8[p+1] & 0xE0) !== 0xE0) return null;
    const ver = (u8[p+1] >> 3) & 3, layer = (u8[p+1] >> 1) & 3;
    if(ver === 1 || layer !== 1) return null;
    const bi = u8[p+2] >> 4, si = (u8[p+2] >> 2) & 3;
    if(bi === 0 || bi === 15 || si === 3) return null;
    const rate = SR[ver][si], kbps = (ver === 3 ? BR1 : BR2)[bi], pad = (u8[p+2] >> 1) & 1;
    const size = Math.floor((ver === 3 ? 144000 : 72000) * kbps / rate) + pad;
    return { ver, rate, kbps, size, samples: ver === 3 ? 1152 : 576,
             mono: (u8[p+3] >> 6) === 3, crc: (u8[p+1] & 1) === 0 };
  }
  function isFrame(p){
    const h = header(p);
    if(!h || p + h.size > len) return null;
    const q = p + h.size;
    if(q === len || len - q <= 300 || header(q)) return h;
    return null;
  }
  function isInfoFrame(p, h){
    const at = p + 4 + (h.crc ? 2 : 0) + (h.ver === 3 ? (h.mono ? 17 : 32) : (h.mono ? 9 : 17));
    const tag = String.fromCharCode(u8[at] || 0, u8[at+1] || 0, u8[at+2] || 0, u8[at+3] || 0);
    const v = String.fromCharCode(u8[p+36] || 0, u8[p+37] || 0, u8[p+38] || 0, u8[p+39] || 0);
    return tag === "Xing" || tag === "Info" || v === "VBRI";
  }

  let pos = 0;
  if(len > 10 && u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33){
    pos = 10 + (((u8[6] & 0x7F) << 21) | ((u8[7] & 0x7F) << 14) | ((u8[8] & 0x7F) << 7) | (u8[9] & 0x7F));
    if(u8[5] & 0x10) pos += 10;
  }

  const PREROLL = 4;
  let recent = [];
  let start = -1, cut = -1, kept = 0, total = 0, end = 0, frames = 0, elapsed = 0, seenFirst = false;
  while(pos + 4 <= len){
    const h = isFrame(pos);
    if(!h){ pos++; continue; }
    if(!seenFirst){
      seenFirst = true;
      if(isInfoFrame(pos, h)){ pos += h.size; continue; }
    }
    const sec = h.samples / h.rate;
    if(start < 0){
      if(elapsed >= startSeconds){ start = recent.length ? recent[0] : pos; }
      else{
        recent.push(pos); if(recent.length > PREROLL) recent.shift();
        elapsed += sec; total += sec; pos += h.size; end = pos; frames++;
        continue;
      }
    }
    if(cut < 0 && (kept + sec > maxSeconds || (pos + h.size - start) > maxBytes)) cut = pos;
    if(cut < 0) kept += sec;
    total += sec;
    pos += h.size;
    end = pos;
    frames++;
  }
  if(frames === 0 || start < 0) return null;
  if(cut < 0) cut = end;
  if(cut <= start) return null;
  return { data: u8.subarray(start, cut), seconds: kept, totalSeconds: total };
}

function readAsArrayBuffer(file){
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });
}
function blobToDataUrl(blob){
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
function guessAudioMime(name, type){
  if(type && type.indexOf("audio/") === 0) return type;
  const ext = (name.split(".").pop() || "").toLowerCase();
  return ({ mp3:"audio/mpeg", m4a:"audio/mp4", aac:"audio/aac", wav:"audio/wav", ogg:"audio/ogg", oga:"audio/ogg", opus:"audio/ogg" })[ext] || "audio/mpeg";
}

// ---- IndexedDB storage for the song (too big for localStorage) — single project per device ----
const MUSIC_DB = "wib-music-static", MUSIC_STORE = "tracks", MUSIC_KEY = "main";
function musicDb(){
  return new Promise((resolve, reject) => {
    if(!window.indexedDB){ reject(new Error("IndexedDB unavailable")); return; }
    const req = indexedDB.open(MUSIC_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(MUSIC_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function musicStoreOp(mode, fn){
  const db = await musicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(MUSIC_STORE, mode);
    const req = fn(tx.objectStore(MUSIC_STORE));
    tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
}
async function persistMusic(){
  try{
    if(musicAsset) await musicStoreOp("readwrite", st => st.put(musicAsset, MUSIC_KEY));
    else await musicStoreOp("readwrite", st => st.delete(MUSIC_KEY));
  }catch(e){
    const st = $("musicStatus");
    if(st && musicAsset) st.textContent += " (មិនអាចរក្សាទុកចម្រៀងក្នុង browser នេះបានទេ — ត្រូវជ្រើសរើសម្តងទៀតពេលបើកថ្មី)";
  }
}
// ---------- Custom frame image (JPG / PNG / GIF): processing + IndexedDB storage + Builder UI ----------
const FRAME_KEY = "frame";
const MAX_FRAME_INPUT_BYTES = 15 * 1024 * 1024;   // biggest file staff may pick (JPG/PNG get shrunk)
const MAX_FRAME_OUT_BYTES = 1.5 * 1024 * 1024;     // cap of a JPG/PNG after shrinking, embedded in every guest file
const MAX_FRAME_GIF_BYTES = 3 * 1024 * 1024;       // GIFs are not re-encoded (would stop the animation), so just capped
function frameFileKind(file){
  const ext = ((file.name || "").split(".").pop() || "").toLowerCase();
  if(file.type === "image/gif" || ext === "gif") return "gif";
  if(file.type === "image/png" || ext === "png") return "png";
  if(file.type === "image/jpeg" || file.type === "image/jpg" || ext === "jpg" || ext === "jpeg") return "jpg";
  return "";
}
function readAsDataUrl_(file){
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = ev => resolve(ev.target.result);
    r.onerror = () => reject(new Error("read_failed"));
    r.readAsDataURL(file);
  });
}
function loadImgEl_(file){
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("decode_failed")); };
    img.src = url;
  });
}
// PNG keeps its transparency: shrink to a smaller PNG until it fits the size cap.
async function shrinkPng_(file){
  const img = await loadImgEl_(file);
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  for(const maxDim of [1600, 1200, 900, 700]){
    const scale = Math.min(1, maxDim / longest);
    const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(img, 0, 0, w, h);
    const out = c.toDataURL("image/png");
    if(dataUrlBytes(out) <= MAX_FRAME_OUT_BYTES) return out;
  }
  return null;
}
async function buildFrameAsset(file){
  const kind = frameFileKind(file);
  if(!kind) throw new Error("type");
  if(file.size > MAX_FRAME_INPUT_BYTES) throw new Error("input_big");
  let dataUrl;
  if(kind === "gif"){
    if(file.size > MAX_FRAME_GIF_BYTES) throw new Error("gif_big");
    dataUrl = await readAsDataUrl_(file);
    if(!/^data:image\/gif;base64,/i.test(dataUrl)) dataUrl = dataUrl.replace(/^data:[^;,]*/i, "data:image/gif");
  }else if(kind === "png"){
    if(file.size <= MAX_FRAME_OUT_BYTES){
      dataUrl = await readAsDataUrl_(file);                     // already small: keep the original untouched
      const img = await loadImgEl_(file);
      if(Math.max(img.naturalWidth, img.naturalHeight) > 2400) dataUrl = await shrinkPng_(file);
    }else{
      dataUrl = await shrinkPng_(file);
    }
    if(!dataUrl) throw new Error("png_big");
    if(!/^data:image\/png;base64,/i.test(dataUrl)) dataUrl = dataUrl.replace(/^data:[^;,]*/i, "data:image/png");
  }else{
    dataUrl = await compressImage(new File([file], file.name, { type: "image/jpeg" }), { maxDim: 1600, quality: 0.85 });
    if(dataUrlBytes(dataUrl) > MAX_FRAME_OUT_BYTES) dataUrl = await compressImage(new File([file], file.name, { type: "image/jpeg" }), { maxDim: 1100, quality: 0.78 });
  }
  if(!BK_IMG_RE.test(dataUrl)) throw new Error("bad_data");
  return { name: String(file.name || "frame").slice(0, 200), size: dataUrlBytes(dataUrl), type: dataUrl.slice(5, dataUrl.indexOf(";")), dataUrl };
}
const BG_KEY = "bg";
function sanitizeFrameAsset_(rec){
  if(!rec || typeof rec !== "object" || typeof rec.dataUrl !== "string" || !BK_IMG_RE.test(rec.dataUrl)) return null;
  return { name: String(rec.name || "image").slice(0, 200), size: (typeof rec.size === "number" && isFinite(rec.size)) ? rec.size : dataUrlBytes(rec.dataUrl),
           type: rec.dataUrl.slice(5, rec.dataUrl.indexOf(";")), dataUrl: rec.dataUrl };
}
// One upload box per slot: the FRAME image (on top) and the BACKGROUND image (behind). Same behaviour, own storage key.
const IMG_SLOTS = [];
function makeImageSlot(c){
  const S = { c };
  IMG_SLOTS.push(S);
  const id = n => c.prefix + n, el = n => $(id(n));
  const box = $(c.prefix + "CustomBox");
  if(!box) return S;
  box.className = "frame-custom-box"; box.style.display = "none";
  box.innerHTML = `<p class="photo-hint" style="margin:0 0 10px;">${c.hint}</p>
<input type="file" id="${id("File")}" accept="image/png,image/jpeg,image/gif,.png,.jpg,.jpeg,.gif" style="display:none;">
<button class="add-btn" id="${id("AddBtn")}" type="button"></button>
<div class="frame-prev" id="${id("Prev")}" style="display:none;"><img id="${id("PrevImg")}" alt=""><button class="photo-clear cover-x" type="button" id="${id("Clear")}" title="លុបរូបភាព" aria-label="លុបរូបភាព">×</button></div>
<p class="guest-empty-hint" id="${id("Status")}" style="padding-top:8px;white-space:pre-line;"></p>
<div id="${id("Opts")}" style="display:none;">
${c.fits.map(f => `<label class="chk-row"><input type="radio" name="${c.prefix}Fit" value="${f[0]}"><span>${f[1]}</span></label>`).join("")}
<label style="margin-top:10px;">ភាពច្បាស់ <b id="${id("OpacityVal")}"></b></label>
<input type="range" id="${id("Opacity")}" min="10" max="100" step="1" style="width:100%;">
${c.snapKey ? `<label class="chk-row" style="margin-top:10px;"><input type="checkbox" id="${id("Snap")}"><span>ស៊ុមជាប់គែមអេក្រង់ស្វ័យប្រវត្តិ (កាត់ចន្លោះទទេសងខាងចេញ)</span></label>` : ""}
${c.spreadKey ? `<label style="margin-top:10px;">រុញស៊ុមចេញទៅគែម (ឱ្យស៊ុមត្រូវកាត់ពាក់កណ្ដាល) <b id="${id("SpreadVal")}"></b></label>
<input type="range" id="${id("Spread")}" min="0" max="40" step="1" style="width:100%;">` : ""}
${c.spreadEndKey ? `<label style="margin-top:10px;">ពេលអូសចុះក្រោម ស៊ុមពង្រីកបន្ថែម (ណែនាំ ៤–៨% ដើម្បីនៅឃើញស៊ុមខ្លះ) <b id="${id("SpreadEndVal")}"></b></label>
<input type="range" id="${id("SpreadEnd")}" min="0" max="30" step="1" style="width:100%;">` : ""}
${c.blurKey ? `<label style="margin-top:10px;">កម្រិតព្រិល <b id="${id("BlurVal")}"></b></label>
<input type="range" id="${id("Blur")}" min="0" max="40" step="1" style="width:100%;">` : ""}
</div>`;
  S.refresh = () => {
    const pre = c.prefix === "frame" && hasOwn(KBACH_FRAME_STYLES, state[c.styleKey]) && !!KBACH_FRAME_STYLES[state[c.styleKey]].full;
    const on = state[c.styleKey] === "custom" || pre;
    box.style.display = on ? "" : "none";
    if(!on) return;
    const a = c.get(), has = pre ? true : !!(a && a.dataUrl);
    const hintEl = box.querySelector(".photo-hint"); if(hintEl) hintEl.style.display = pre ? "none" : "";
    el("AddBtn").style.display = pre ? "none" : ""; el("Status").style.display = pre ? "none" : "";
    el("Prev").style.display = (has && !pre) ? "" : "none";
    el("Opts").style.display = has ? "" : "none";
    el("AddBtn").textContent = has ? c.changeText : c.addText;
    if(has && !pre){
      el("PrevImg").src = a.dataUrl;
      const kind = (a.type || "").replace("image/", "").toUpperCase();
      el("Status").textContent = `${a.name} — ${kind} · ${fmtSize(a.size)}\nឯកសារភ្ញៀវនីមួយៗនឹងធំបន្ថែមប្រហែល ${fmtSize(a.dataUrl.length)}`;
    }else{
      el("Status").textContent = "មិនទាន់មានរូបភាពទេ";
    }
    box.querySelectorAll('input[type=radio]').forEach(r => { r.checked = (r.value === state[c.fitKey]); });
    el("Opacity").value = String(state[c.opKey]);
    el("OpacityVal").textContent = state[c.opKey] + "%";
    if(c.spreadEndKey){ const ev2 = Number(state[c.spreadEndKey]); const sv2 = Number.isFinite(ev2) ? ev2 : 6; el("SpreadEnd").value = String(sv2); el("SpreadEndVal").textContent = sv2 + "%"; }
    if(c.snapKey){ el("Snap").checked = state[c.snapKey] !== false; }
    if(c.spreadKey){ const sv = Number(state[c.spreadKey]) || 0; el("Spread").value = String(sv); el("SpreadVal").textContent = sv ? sv + "%" : "បិទ"; }
    if(c.blurKey){ const bv = Number(state[c.blurKey]) || 0; el("Blur").value = String(bv); el("BlurVal").textContent = bv ? bv + " px" : "បិទ"; }
  };
  S.persist = async () => {
    try{
      const a = c.get();
      if(a) await musicStoreOp("readwrite", st => st.put(a, c.key));
      else await musicStoreOp("readwrite", st => st.delete(c.key));
      return true;
    }catch(e){ return false; }
  };
  S.picked = async (file) => {
    if(!file) return;
    el("Status").textContent = "កំពុងរៀបចំរូបភាព...";
    try{
      c.set(await buildFrameAsset(file));
      state[c.styleKey] = "custom";
      const saved = await S.persist();
      S.refresh();
      if(!saved) el("Status").textContent += "\n(មិនអាចរក្សាទុកក្នុង browser នេះបានទេ — ត្រូវជ្រើសរើសម្តងទៀតពេលបើកថ្មី)";
      update();
    }catch(e){
      const msg = ({
        type: "សូមជ្រើសរើសឯកសារ JPG, PNG ឬ GIF ប៉ុណ្ណោះ",
        input_big: `ឯកសារធំពេក (${fmtSize(file.size)}) — សូមជ្រើសរើសឯកសារតូចជាង ${fmtSize(MAX_FRAME_INPUT_BYTES)}`,
        gif_big: `GIF ធំពេក (${fmtSize(file.size)}) — សូមប្រើ GIF តូចជាង ${fmtSize(MAX_FRAME_GIF_BYTES)} (បង្រួមវាតាម ezgif.com ជាដើម)`,
        png_big: "PNG នេះធំពេក សូមប្រើរូបភាពតូចជាងនេះ"
      })[e && e.message] || "មិនអាចអានរូបភាពនេះបានទេ";
      S.refresh();
      el("Status").textContent = msg;
    }
  };
  el("AddBtn").addEventListener("click", () => el("File").click());
  el("File").addEventListener("change", ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; S.picked(f); });
  el("Clear").addEventListener("click", async () => { c.set(null); await S.persist(); S.refresh(); update(); });
  box.querySelectorAll('input[type=radio]').forEach(r => r.addEventListener("change", () => {
    if(!r.checked) return;
    state[c.fitKey] = r.value; scheduleUpdate();
  }));
  el("Opacity").addEventListener("input", ev => {
    state[c.opKey] = Number(ev.target.value) || 100;
    el("OpacityVal").textContent = state[c.opKey] + "%";
    scheduleUpdate();
  });
  if(c.spreadEndKey) el("SpreadEnd").addEventListener("input", ev => {
    state[c.spreadEndKey] = Math.max(0, Math.min(30, Number(ev.target.value) || 0));
    el("SpreadEndVal").textContent = state[c.spreadEndKey] + "%";
    scheduleUpdate();
  });
  if(c.snapKey) el("Snap").addEventListener("change", ev => { state[c.snapKey] = !!ev.target.checked; scheduleUpdate(); });
  if(c.spreadKey) el("Spread").addEventListener("input", ev => {
    state[c.spreadKey] = Math.max(0, Math.min(40, Number(ev.target.value) || 0));
    el("SpreadVal").textContent = state[c.spreadKey] ? state[c.spreadKey] + "%" : "បិទ";
    scheduleUpdate();
  });
  if(c.blurKey) el("Blur").addEventListener("input", ev => {
    state[c.blurKey] = Math.max(0, Math.min(40, Number(ev.target.value) || 0));
    el("BlurVal").textContent = state[c.blurKey] ? state[c.blurKey] + " px" : "បិទ";
    scheduleUpdate();
  });
  return S;
}
makeImageSlot({ prefix:"frame", key:FRAME_KEY, styleKey:"kbachFrame", fitKey:"frameFit", opKey:"frameOpacity", spreadKey:"frameSpread", spreadEndKey:"frameSpreadMore", snapKey:"frameSnap",
  get:() => frameAsset, set:v => { frameAsset = v; },
  hint:"ស៊ុមនៅ <b>ពីលើ</b> ខ្លឹមសារ។ ល្អបំផុតគឺ <b>PNG ឬ GIF</b> ដែលចំកណ្ដាលថ្លា (transparent)។ GIF នឹងមានចលនា។ ទំហំណែនាំ ៩០០ × ១៦០០ px (បញ្ឈរ)។",
  addText:"＋ បញ្ចូលរូបភាពស៊ុម (JPG / PNG / GIF)", changeText:"🔄 ប្តូររូបភាពស៊ុម",
  fits:[["stretch","ទាញពេញអេក្រង់ (ស័ក្តិសមស៊ុម PNG/GIF)"],["cover","រក្សាសមាមាត្រ (អាចកាត់គែមខ្លះ)"]] });
makeImageSlot({ prefix:"bg", key:BG_KEY, styleKey:"kbachBg", fitKey:"bgFit", opKey:"bgOpacity", blurKey:"bgBlur",
  get:() => bgAsset, set:v => { bgAsset = v; },
  hint:"ផ្ទៃខាងក្រោយនៅ <b>ពីក្រោយ</b> ខ្លឹមសារ ហើយនៅជាប់អេក្រង់ខណៈ scroll។ ប្រើ JPG, PNG ឬ GIF ក៏បាន។ ទំហំណែនាំ ៩០០ × ១៦០០ px។ បើអក្សរពិបាកអាន សូមបន្ថយ «ភាពច្បាស់»។",
  addText:"＋ បញ្ចូលរូបភាពផ្ទៃខាងក្រោយ (JPG / PNG / GIF)", changeText:"🔄 ប្តូររូបភាពផ្ទៃខាងក្រោយ",
  fits:[["cover","រក្សាសមាមាត្រ (ពេញអេក្រង់ កាត់គែមបន្តិច)"],["stretch","ទាញពេញអេក្រង់"]] });
function refreshFrameUI(){ IMG_SLOTS.forEach(S => { if(S.refresh) S.refresh(); }); refreshBgBlurUI(); }
// Blur slider for the preset BACKGROUNDS. Hidden for "none" and "custom" (the uploaded image has its own blur slider inside its box).
function refreshBgBlurUI(){
  const g = $("bgBlurGroup"), r = $("bgBlurStd"); if(!g || !r) return;
  g.style.display = (state.kbachBg && state.kbachBg !== "none" && state.kbachBg !== "custom") ? "" : "none";
  const v = Number(state.bgBlur) || 0;
  r.value = String(v); $("bgBlurStdVal").textContent = v ? v + " px" : "បិទ";
}
(function bindSealSize(){
  const r = $("sealSize"), a = $("sealSizeAuto"); if(!r) return;
  r.addEventListener("input", ev => {
    state.sealSize = Math.max(40, Math.min(220, Math.round(Number(ev.target.value)) || 40));
    $("sealSizeVal").textContent = state.sealSize + " px";
    try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}
    scheduleUpdate();
  });
  if(a) a.addEventListener("click", () => {
    state.sealSize = 0; buildSealSelect();
    try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}
    update();
  });
})();
(function bindBlockFrameSize(){
  const r = $("blockFrameSize"); if(!r) return;
  r.addEventListener("input", ev => {
    state.blockFrameSize = Math.max(50, Math.min(200, Number(ev.target.value) || 100));
    $("blockFrameSizeVal").textContent = state.blockFrameSize + "%";
    scheduleUpdate();
  });
})();
(function bindBgBlur(){
  const r = $("bgBlurStd"); if(!r) return;
  r.addEventListener("input", ev => {
    state.bgBlur = Math.max(0, Math.min(40, Number(ev.target.value) || 0));
    $("bgBlurStdVal").textContent = state.bgBlur ? state.bgBlur + " px" : "បិទ";
    scheduleUpdate();
  });
})();
async function loadFrameOnStartup(){
  for(const S of IMG_SLOTS){
    try{ S.c.set(sanitizeFrameAsset_(await musicStoreOp("readonly", st => st.get(S.c.key)))); }
    catch(e){ S.c.set(null); }
  }
  refreshFrameUI();
  if(state.kbachFrame === "custom" || state.kbachBg === "custom") update();
}

// ---- Ready-made songs (PRESET_SONGS in wib-data.js): guest file stores only the song's web address ----
function presetSong_(id){ return PRESET_SONGS.filter(p => p.id === id)[0] || null; }
function presetAsset_(p){
  let url = p.file;
  try{ url = new URL(p.file, location.href).href; }catch(e){}
  return { name: p.name, preset: p.id, url, size: 0, origSize: 0, seconds: p.seconds || null, origSeconds: null, startSeconds: 0, dataUrl: "" };
}
function setSongTitle_(tile, text){
  const t = tile.querySelector(".song-txt");
  if(!t || t.textContent === text) return;
  t.textContent = text;
  fitSongTitles_();
}
// A title that fits in its button stays still; a longer one waits fully visible, slides left until gone, then shows again.
function fitSongTitles_(){
  const g = $("musicGrid");
  if(!g) return;
  Array.prototype.forEach.call(g.querySelectorAll(".song-tile"), tile => {
    const m = tile.querySelector(".song-marq"), t = tile.querySelector(".song-txt");
    if(!m || !t) return;
    t.classList.remove("run"); t.style.animationDuration = "";
    const cw = m.clientWidth;
    if(!cw) return;   // tab hidden: measured again when the grid becomes visible
    const w = t.offsetWidth;
    if(w > cw + 1){ t.style.animationDuration = Math.max(7, Math.round(w / 22)) + "s"; t.classList.add("run"); }
  });
}
function fillPresetSelect_(){
  const g = $("musicGrid");
  if(!g || g.children.length) return;
  const ico = d => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const note = ico('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>');
  const plus = ico('<path d="M12 5v14M5 12h14"/>');
  const body = '<span class="song-marq"><span class="song-txt"></span></span>';
  PRESET_SONGS.forEach(p => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "song-tile"; b.dataset.song = p.id;
    b.title = p.name; b.setAttribute("aria-label", p.name);
    b.innerHTML = note + body;
    setSongTitle_(b, p.name);
    b.addEventListener("click", () => usePresetSong(p.id));
    g.appendChild(b);
  });
  const own = document.createElement("button");
  own.type = "button"; own.className = "song-tile song-own"; own.dataset.song = "__own";
  own.title = "ទាញចូលពីម៉ាស៊ីន"; own.setAttribute("aria-label", "ទាញចូលពីម៉ាស៊ីន");
  own.innerHTML = plus + body;
  setSongTitle_(own, "ទាញចូលពីម៉ាស៊ីន");
  own.addEventListener("click", () => $("musicFile").click());
  g.appendChild(own);
  fitSongTitles_();
  if(typeof ResizeObserver !== "undefined") new ResizeObserver(() => fitSongTitles_()).observe(g);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(fitSongTitles_);
}
function syncPresetSelect_(){
  const g = $("musicGrid");
  if(!g) return;
  const cur = !musicAsset ? "" : (musicAsset.preset ? musicAsset.preset : "__own");
  Array.prototype.forEach.call(g.children, t => {
    const on = t.dataset.song === cur;
    t.classList.toggle("on", on);
    t.setAttribute("aria-pressed", on ? "true" : "false");
    if(t.dataset.song === "__own"){
      const label = (musicAsset && !musicAsset.preset) ? musicAsset.name : "ទាញចូលពីម៉ាស៊ីន";
      t.title = label;
      setSongTitle_(t, label);
    }
  });
  const mf = $("musicMaxField");
  if(mf) mf.style.display = (musicAsset && !musicAsset.preset) ? "" : "none";
}
function usePresetSong(id){
  const p = presetSong_(id);
  if(!p){ musicAsset = null; musicSource = null; refreshMusicUI(); persistMusic(); update(); return; }
  musicAsset = presetAsset_(p);
  musicSource = null;
  try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}
  refreshMusicUI(true);
  persistMusic();
  update();
}

async function loadMusicOnStartup(){
  try{
    const rec = await musicStoreOp("readonly", st => st.get(MUSIC_KEY));
    const num = v => (typeof v === "number" && isFinite(v) && v >= 0) ? v : null;
    musicAsset = (rec && typeof rec.dataUrl === "string" && /^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/i.test(rec.dataUrl))
      ? { name: String(rec.name || "song"), size: num(rec.size) || 0, origSize: num(rec.origSize) || 0, seconds: num(rec.seconds), origSeconds: num(rec.origSeconds), startSeconds: num(rec.startSeconds) || 0, dataUrl: rec.dataUrl }
      : null;
    const pr = rec && rec.preset ? presetSong_(rec.preset) : null;
    if(pr) musicAsset = presetAsset_(pr);
  }catch(e){ musicAsset = null; }
  refreshMusicUI();
  update();
}

function refreshMusicUI(autoplay){
  const prev = $("musicPreview"), st = $("musicStatus");
  if(!prev) return;
  const rm = $("musicRemoveBtn"), startField = $("musicStartField");
  syncPresetSelect_();
  try{ prev.pause(); }catch(e){}
  if(musicAsset){
    prev.src = musicAsset.url || musicAsset.dataUrl;
    prev.style.display = "block";
    rm.style.display = "";
    let line = musicAsset.name;
    const from = musicAsset.startSeconds > 0 ? `ចាប់ពី ${fmtTime(musicAsset.startSeconds)} · ` : "";
    if(musicAsset.seconds) line += ` — ${from}រយៈពេល ${fmtTime(musicAsset.seconds)} (${fmtSize(musicAsset.size)})`;
    else line += ` — ${fmtSize(musicAsset.size)}`;
    if(musicAsset.origSeconds && musicAsset.seconds && musicAsset.origSeconds - musicAsset.seconds > 1){
      line += ` · កាត់ពី ${fmtTime(musicAsset.origSeconds)} (${fmtSize(musicAsset.origSize)})`;
    }
    if(musicSource && musicAsset.origSeconds){
      const maxStart = Math.max(0, Math.floor(musicAsset.origSeconds - 5));
      $("musicStartRange").max = String(maxStart);
      $("musicStartRange").value = String(Math.min(maxStart, Math.round(musicAsset.startSeconds || 0)));
      $("musicStartTxt").value = fmtTime(musicAsset.startSeconds || 0);
      startField.style.display = "";
    }else{
      startField.style.display = "none";
    }
    if(autoplay){ try{ const pr = prev.play(); if(pr && pr.catch) pr.catch(() => {}); }catch(e){} }
    if(musicAsset.preset){
      line = musicAsset.name + (musicAsset.seconds ? ` — រយៈពេល ${fmtTime(musicAsset.seconds)}` : "");
      st.textContent = line + "\nចម្រៀងដែលមានស្រាប់ — មិនបន្ថែមទំហំឯកសារភ្ញៀវទេ" + (/^https?:/i.test(musicAsset.url) ? "" : "\n(ត្រូវបើកតាមគេហទំព័រ GitHub Pages ទើបចម្រៀងដំណើរការក្នុងឯកសារដែលបានផ្សាយ)");
    }else{
      st.textContent = line + `\nឯកសារភ្ញៀវនីមួយៗនឹងធំបន្ថែមប្រហែល ${fmtSize(musicAsset.dataUrl.length)}`;
    }
    st.style.whiteSpace = "pre-line";
  }else{
    prev.removeAttribute("src");
    prev.style.display = "none";
    rm.style.display = "none"; startField.style.display = "none";
    st.textContent = "មិនទាន់មានចម្រៀងទេ";
  }
}

async function buildMusicAsset(src, startSeconds, autoplay){
  const st = $("musicStatus");
  st.style.whiteSpace = "";
  const isMp3 = /\.mp3$/i.test(src.name) || src.type === "audio/mpeg";
  let start = startSeconds > 0 ? startSeconds : 0;
  if(src.totalSeconds) start = Math.min(start, Math.max(0, Math.floor(src.totalSeconds - 5)));
  let trimmed = isMp3 ? trimMp3(src.u8, musicMaxSeconds(), MAX_MUSIC_OUT_BYTES, start) : null;
  if(!trimmed && isMp3 && start > 0){ start = 0; trimmed = trimMp3(src.u8, musicMaxSeconds(), MAX_MUSIC_OUT_BYTES, 0); }
  if(trimmed) src.totalSeconds = trimmed.totalSeconds;

  let data, mime, seconds = null, origSeconds = null;
  if(trimmed){
    data = trimmed.data; mime = "audio/mpeg";
    seconds = trimmed.seconds; origSeconds = trimmed.totalSeconds;
  }else{
    if(src.size > MAX_MUSIC_OUT_BYTES){
      st.textContent = `ឯកសារនេះធំពេក (${fmtSize(src.size)}) ហើយមិនអាចកាត់ស្វ័យប្រវត្តិបានទេ — ប្រព័ន្ធកាត់បានតែ MP3។ សូមបម្លែងជា MP3 ជាមុន ឬប្រើឯកសារតូចជាង ${fmtSize(MAX_MUSIC_OUT_BYTES)}`;
      return false;
    }
    data = src.u8; mime = guessAudioMime(src.name, src.type);
  }

  const dataUrl = await blobToDataUrl(new Blob([data], { type: mime }));
  musicAsset = { name: src.name, size: data.length, origSize: src.size, seconds, origSeconds, startSeconds: trimmed ? start : 0, dataUrl };
  musicSource = src;
  try{ sessionStorage.removeItem("wib-cover-seen"); }catch(e){}
  refreshMusicUI(autoplay);
  persistMusic();
  update();
  return true;
}

async function importMusic(file){
  const st = $("musicStatus");
  st.style.whiteSpace = "";
  if(!(file.type.indexOf("audio/") === 0 || /\.(mp3|m4a|aac|wav|ogg|oga|opus)$/i.test(file.name))){
    st.textContent = "សូមជ្រើសរើសឯកសារសំឡេង (MP3, M4A, WAV …)";
    return;
  }
  if(file.size > MAX_MUSIC_INPUT_BYTES){
    st.textContent = `ឯកសារធំពេក (${fmtSize(file.size)}) — សូមជ្រើសរើសឯកសារតូចជាង ${fmtSize(MAX_MUSIC_INPUT_BYTES)}`;
    return;
  }
  st.textContent = "កំពុងកាត់ចម្រៀង...";
  try{
    const buf = await readAsArrayBuffer(file);
    await buildMusicAsset({ name: file.name, type: file.type, size: file.size, u8: new Uint8Array(buf) }, 0, false);
  }catch(e){
    st.textContent = "មិនអាចអានឯកសារនេះបានទេ";
  }
}
try{ const savedMax = localStorage.getItem("wib-music-max"); if(savedMax !== null) $("musicMaxSel").value = savedMax; }catch(e){}
if(!$("musicMaxSel").value) $("musicMaxSel").value = "60";
$("musicMaxSel").addEventListener("change", async () => {
  try{ localStorage.setItem("wib-music-max", $("musicMaxSel").value); }catch(e){}
  if(musicSource){ await buildMusicAsset(musicSource, musicAsset ? musicAsset.startSeconds : 0, false); }
  else if(musicAsset){ $("musicStatus").textContent += "\n(ជ្រើសរើសឯកសារម្តងទៀត ដើម្បីកាត់តាមរយៈពេលថ្មី)"; }
});

async function setMusicStart(seconds){
  if(!musicSource || !musicAsset) return;
  await buildMusicAsset(musicSource, Math.max(0, Math.round(seconds)), true);
}
$("musicStartRange").addEventListener("input", () => { $("musicStartTxt").value = fmtTime(Number($("musicStartRange").value)); });
$("musicStartRange").addEventListener("change", () => setMusicStart(Number($("musicStartRange").value)));
$("musicStartTxt").addEventListener("change", () => {
  const t = parseTime($("musicStartTxt").value);
  if(t === null){ $("musicStartTxt").value = fmtTime(musicAsset ? musicAsset.startSeconds || 0 : 0); return; }
  setMusicStart(t);
});
$("musicStartBeginBtn").addEventListener("click", () => setMusicStart(0));
$("musicStartEndBtn").addEventListener("click", () => {
  if(!musicAsset || !musicAsset.origSeconds) return;
  const bytesPerSec = musicAsset.size / Math.max(1, musicAsset.seconds);
  const longest = Math.min(musicMaxSeconds(), MAX_MUSIC_OUT_BYTES / bytesPerSec * 0.98, musicAsset.origSeconds);
  setMusicStart(Math.ceil(musicAsset.origSeconds - longest));
});
fillPresetSelect_();
syncPresetSelect_();
$("musicPickBtn").addEventListener("click", () => $("musicFile").click());
$("musicFile").addEventListener("change", e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if(file) importMusic(file);
});
$("musicRemoveBtn").addEventListener("click", () => {
  musicAsset = null; musicSource = null;
  refreshMusicUI();
  persistMusic();
  update();
});

function guestNameList(){
  return $("guestNamesFile").value.split("\n").map(n => n.trim()).filter(Boolean);
}
function updateGuestCount(){
  const el = $("guestCount");
  if(!el) return;
  const n = guestNameList().length;
  el.textContent = n + " នាក់";
  el.style.color = "";
  el.style.fontWeight = "";
}

function safeFileName(name){
  return (name || "guest").trim().replace(/[^\w\u1780-\u17FF]+/g, "_").replace(/^_+|_+$/g, "") || "guest";
}

// ---------------------------------------------------------------------
// Publish once (via a Cloudflare Worker that writes to GitHub Pages),
// then generate unlimited personalized guest links instantly and for
// free — the template already reads ?to=NAME at runtime (see the
// guestParams/guestName code above), so we never need a file per guest.
// ---------------------------------------------------------------------

// ==== REPLACE with your deployed Cloudflare Worker URL ====
const PUBLISH_ENDPOINT = "https://wib-publish-github.konkhmer406424.workers.dev/";

function asciiSafe(str){
  return (str || "")
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]+/g, "")
    .replace(/[^\w-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function hashString(str){
  let hash = 0;
  const s = String(str || "");
  for(let i = 0; i < s.length; i++){
    hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

function slugifyProject(){
  let g = asciiSafe(state.groomNameEn || state.groomName);
  let b = asciiSafe(state.brideNameEn || state.brideName);
  if(!g) g = state.eventMode ? "event" : "groom";
  if(!b && !state.eventMode) b = "bride";
  const d = (state.eventDate || "").trim().replace(/[^\w-]+/g, "");
  const slug = [g, b, d].filter(Boolean).join("-").toLowerCase();
  return slug || "wedding";
}

function getSiteSlug(){
  if(!state.siteSlug){
    state.siteSlug = slugifyProject() + "-" + hashString(Date.now() + "-" + Math.random());
    saveDraft();
  }
  return state.siteSlug;
}

function publishConfigured(){
  return PUBLISH_ENDPOINT && PUBLISH_ENDPOINT.indexOf("YOUR_") !== 0;
}

// See publishWebsite(): recovers a missing state.publishToken by silently
// re-verifying the cached unlock code against the server, when the client is
// still genuinely unlocked (paid-flag valid) but this draft/session never
// received (or lost) its token. Returns true if state.publishToken is now set.
async function ensurePublishToken_(){
  if(state.publishToken) return true;
  if(!isUnlocked()) return false;
  let saved = null;
  try{ saved = JSON.parse(localStorage.getItem(paidFlagKey_()) || "null"); }catch(e){}
  if(!saved || !saved.code) return false;
  if(!APPS_SCRIPT_URL || APPS_SCRIPT_URL.indexOf("REPLACE_WITH") === 0) return false;
  try{
    const params = weddingFingerprintParams_();
    params.set("code", saved.code);
    const resp = await fetch(`${APPS_SCRIPT_URL}?action=verifyCode&${params.toString()}`);
    const data = await resp.json();
    if(data.success && data.publishToken){
      state.publishToken = data.publishToken;
      state.publishTokenKey = unlockKey();
      saveDraft();
      return true;
    }
  }catch(e){ /* network error — treat as not recovered */ }
  return false;
}

// Opens the payment modal straight to the code-entry panel (skips the QR
// step and the choice screen), optionally pre-filling a cached code — used
// when recovery needs the client to confirm/re-submit a code themselves,
// and by the "🔑 មានលេខកូដរួចហើយ" choice button.
function openCodeEntry_(prefillCode){
  $("payOverlay").classList.add("show");
  $("payTitle").textContent = "វាយលេខកូដ";
  $("payAmount").textContent = "";
  $("payChoice").style.display = "none";
  $("payQrSection").style.display = "none";
  $("codeSuccess").classList.remove("show");
  $("codeEntry").classList.add("show");
  $("haveCodeLink").style.display = "none";
  $("codeStatus").textContent = "";
  if(prefillCode) $("unlockCodeInput").value = prefillCode;
}

// Opens the payment modal to the first choice screen: generate a fresh KHQR
// to pay, or enter a code already obtained — instead of jumping straight
// into KHQR generation the way the button used to.
function openPaymentChoice_(){
  $("payOverlay").classList.add("show");
  $("payTitle").textContent = "ចង់បន្តយ៉ាងណា?";
  $("payAmount").textContent = "ជ្រើសរើសមួយខាងក្រោម";
  $("payChoice").style.display = "block";
  $("payQrSection").style.display = "none";
  $("codeEntry").classList.remove("show");
  $("codeSuccess").classList.remove("show");
  $("haveCodeLink").style.display = "none";
}

async function publishWebsite(){
  const statusEl = $("genFilesStatus");

  if(!publishConfigured()){
    statusEl.textContent = "⚠️ មិនទាន់បានកំណត់ PUBLISH_ENDPOINT ទេ — សូមដាក់ Cloudflare Worker URL ចូល code (ស្វែងរក \"PUBLISH_ENDPOINT\")";
    return;
  }
  if(state.publishToken && state.publishTokenKey && state.publishTokenKey !== unlockKey()){
    state.publishToken = "";   // names/date changed since this token was issued -> it is stale; re-verify below
  }
  if(!state.publishToken){
    // isUnlocked() (names + date, valid until the wedding day) and state.publishToken (this session
    // only) can get out of sync — e.g. the draft was reloaded on another
    // device, or cleared and the same names/date retyped. The paid-flag record
    // also keeps the original unlock code, so try a silent re-verify against
    // the server before bothering the client with anything.
    statusEl.textContent = "កំពុងផ្ទៀងផ្ទាត់សិទ្ធិ Publish ឡើងវិញ...";
    const recovered = await ensurePublishToken_();
    if(!recovered){
      // Silent recovery failed. The main button won't reopen this panel on
      // its own (isUnlocked() is still true, so it just calls publishWebsite()
      // again) — so open the code-entry panel directly instead of pointing at
      // a control the client can't actually reach.
      let saved = null;
      try{ saved = JSON.parse(localStorage.getItem(paidFlagKey_()) || "null"); }catch(e){}
      statusEl.textContent = "⚠️ មិនអាច Publish បានទេ — សូមផ្ទៀងផ្ទាត់លេខកូដម្តងទៀតខាងក្រោម";
      openCodeEntry_(saved && saved.code);
      return;
    }
  }

  statusEl.textContent = "កំពុងបោះពុម្ពគេហទំព័រ...";
  const fp = Object.fromEntries(weddingFingerprintParams_().entries());   // normalized, same as unlock/verifyCode
  const slug = getSiteSlug();
  try{ if(typeof aiTranslateOnPublish_ === "function") await aiTranslateOnPublish_(); }catch(e){}   // optional: fill empty English boxes (never the couple's English names)
  const html = renderInvitation(state); // no __guestName — page reads ?to= itself at view time

  try{
    const resp = await fetch(PUBLISH_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: `sites/${slug}/index.html`, content: html,
        token: state.publishToken || "",
        groomName: fp.groomName, brideName: fp.brideName,
        groomNameEn: fp.groomNameEn, brideNameEn: fp.brideNameEn,
        eventDate: fp.eventDate
      })
    });
    const data = await resp.json().catch(() => ({}));
    if(!resp.ok || !data.url){ throw new Error(data.error || ("HTTP " + resp.status)); }

    state.publishedUrl = data.url;
    state.publishTokenKey = unlockKey();
    saveDraft();
    statusEl.textContent = "✅ បោះពុម្ពជោគជ័យ! Link គោល: " + data.url;
    renderPublishedUrl();
    generateGuestLinks();
    wishesRegister_().then(() => renderPublishedUrl()).catch(() => {});   // register site + owner key for wishes
    try{ showExportReminder_(); }catch(remErr){}   // ask the client to back up the project (does not affect publishing)
  }catch(e){
    console.error("Publish failed:", e);
    if(/fingerprint_mismatch/i.test(String(e && e.message || e))){
      state.publishToken = "";   // force a fresh verification next time
      saveDraft();
      // BUGFIX: this branch used to only show a message telling the customer to
      // "re-enter the code", but never actually opened the code-entry panel —
      // there was nowhere for them to do that. Open it directly, the same way
      // the silent-recovery-failed branch above already does.
      let saved = null;
      try{ saved = JSON.parse(localStorage.getItem(paidFlagKey_()) || "null"); }catch(err){}
      statusEl.textContent = "⚠️ ឈ្មោះកូនកម្លោះ/កូនក្រមុំ ឬថ្ងៃពិធី មិនត្រូវនឹងអ្វីដែលបានទូទាត់ទេ។ សូមកែឱ្យដូចពេលទូទាត់ (ទាំងខ្មែរ និង English) ឬវាយលេខកូដម្តងទៀតខាងក្រោម រួចចុច Publish ម្តងទៀត។";
      openCodeEntry_(saved && saved.code);
      return;
    }
    statusEl.textContent = "❌ បោះពុម្ពបរាជ័យ៖ " + (e.message || e);
  }
}

function renderPublishedUrl(){
  const el = $("publishedUrlBox");
  if(!el) return;
  if(!state.publishedUrl){ el.innerHTML = ""; return; }
  el.innerHTML = `<div style="margin-top:8px;font-size:13px;">Link គោល: <a href="${escapeHtml(state.publishedUrl)}" target="_blank" rel="noopener">${escapeHtml(state.publishedUrl)}</a> &nbsp;•&nbsp; <button type="button" id="republishBtn" style="border:none;background:none;color:#1565C0;text-decoration:underline;cursor:pointer;font-size:13px;padding:0;">បោះពុម្ពម្តងទៀត (បើកែខ្លឹមសារ)</button></div>${(typeof wishesConfigured_ === "function" && wishesConfigured_()) ? `<div style="margin-top:8px;font-size:13px;">👑 <a href="${escapeHtml(wishesOwnerUrl_())}" target="_blank" rel="noopener">Link ម្ចាស់កម្មវិធី (លាក់/លុបសារជូនពរ)</a><br><small>បើក link នេះម្តង ក្នុង Phone របស់ម្ចាស់កម្មវិធី រួចនឹងមានប៊ូតុងលាក់/លុបលើគ្រប់សារ។ កុំចែក link នេះឱ្យភ្ញៀវ។</small></div>` : ""}`;
  const rb = $("republishBtn");
  if(rb) rb.addEventListener("click", publishWebsite);
}

// Keeps Khmer (and other non-ASCII) letters as-is in the link; encodes only ASCII
// special characters (space, &, #, ?, %, ...) and invisible zero-width characters.
function guestQuery_(s){
  return String(s).trim().replace(/[\u0000-\u007F\u200B-\u200D\uFEFF]/g, ch => encodeURIComponent(ch));
}

function generateGuestLinks(){
  const statusEl = $("genFilesStatus");
  const names = guestNameList();
  state.guestNamesFileRaw = $("guestNamesFile").value;
  saveDraft();

  if(!state.publishedUrl){
    statusEl.textContent = "សូម Publish គេហទំព័រជាមុនសិន (ចុចប៊ូតុងខាងលើ)";
    return;
  }
  if(!names.length){
    statusEl.textContent = "សូមបញ្ចូលឈ្មោះភ្ញៀវយ៉ាងហោចណាស់ម្នាក់ម្នាក់ក្នុងមួយបន្ទាត់";
    return;
  }

  const results = names.map(name => ({
    name,
    url: state.publishedUrl + (state.publishedUrl.indexOf("?") === -1 ? "?" : "&") + "to=" + guestQuery_(name),
    ok: true
  }));

  renderGuestLinksResult(results);
  statusEl.textContent = `✅ បានបង្កើត Link សម្រាប់ភ្ញៀវទាំង ${names.length} នាក់! ចម្លងផ្ញើទៅភ្ញៀវម្នាក់ៗបានតែម្តង`;
}

function renderGuestLinksResult(results){
  const el = $("guestLinksResult");
  if(!el) return;
  const rows = results.map((r, i) => `
    <tr>
      <td style="padding:6px 8px;border-top:1px solid var(--b-line);">ជូនចំពោះ ${escapeHtml(r.name)}</td>
      <td style="padding:6px 8px;border-top:1px solid var(--b-line);word-break:break-all;">${r.ok ? `<a href="${r.url}" target="_blank" rel="noopener">${r.url}</a>` : '<span style="color:#C0392B;">បរាជ័យ</span>'}</td>
      <td style="padding:6px 8px;border-top:1px solid var(--b-line);">${r.ok ? `<button type="button" class="copy-link-btn" data-idx="${i}" style="font-size:12px;padding:4px 8px;">ចម្លង</button>` : ""}</td>
    </tr>`).join("");

  el.innerHTML = `
    <div style="margin-top:14px;">
      <div style="display:flex;gap:8px;margin-bottom:8px;">
        <button type="button" id="copyAllLinksBtn" class="add-btn" style="flex:1;">ចម្លងទាំងអស់ (ឈ្មោះ + Link)</button>
        <button type="button" id="downloadCsvBtn" class="add-btn" style="flex:1;">ទាញយក CSV(excel)</button>
      </div>
      <div style="max-height:280px;overflow:auto;border:1px solid var(--b-line);border-radius:8px;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead><tr style="background:var(--b-bg);"><th style="text-align:left;padding:6px 8px;">ឈ្មោះ</th><th style="text-align:left;padding:6px 8px;">Link</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;

  // Per-row copy now copies BOTH the name and the link together (one click),
  // same "ជូនចំពោះ <name>: <url>" format used by "ចម្លងទាំងអស់" below — looked
  // up by index into `results` instead of a data-url attribute, so it isn't
  // just the bare link anymore.
  el.querySelectorAll(".copy-link-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const r = results[Number(btn.dataset.idx)];
      if(!r || !r.ok) return;
      const text = `ជូនចំពោះ ${r.name}: ${r.url}`;
      navigator.clipboard.writeText(text).then(() => {
        const old = btn.textContent;
        btn.textContent = "បានចម្លង!";
        setTimeout(() => { btn.textContent = old; }, 1500);
      });
    });
  });

  const copyAllBtn = $("copyAllLinksBtn");
  if(copyAllBtn){
    copyAllBtn.addEventListener("click", () => {
      const text = results.filter(r => r.ok).map(r => `ជូនចំពោះ ${r.name}: ${r.url}`).join("\n");
      navigator.clipboard.writeText(text).then(() => {
        const old = copyAllBtn.textContent;
        copyAllBtn.textContent = "បានចម្លងទាំងអស់!";
        setTimeout(() => { copyAllBtn.textContent = old; }, 1500);
      });
    });
  }

  const csvBtn = $("downloadCsvBtn");
  if(csvBtn){
    csvBtn.addEventListener("click", () => {
      const csv = "ឈ្មោះ,Link\n" + results.filter(r => r.ok)
        .map(r => `"${String(r.name).replace(/"/g, '""')}","${r.url}"`).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "guest-links.csv";
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    });
  }
}

// After unlock (payment or code) and from the main button: publish the site once, then only make links.
function continueAfterUnlock_(){
  if(!state.publishedUrl) publishWebsite();
  else generateGuestLinks();
}
// ---------------------------------------------------------------------
// FREE 48-hour TRIAL link (no payment).
// The invitation is rendered here, sent ONCE to a separate Cloudflare Worker (trial-worker.js) that keeps it
// in KV for 48 hours and then deletes it by itself. Nothing is written to GitHub.
// The Worker adds the watermark and ignores ?to=GuestName when it serves the page.
// Here we also remove the owner's KHQR, an uploaded song and guest names, and shrink the photos.
// ---------------------------------------------------------------------
// ==== REPLACE with your deployed TRIAL Worker URL (ends with /) ====
const TRIAL_ENDPOINT = "https://trial.konkhmer406424.workers.dev/";
const TRIAL_LAST_KEY = "wib-trial-last";
const TRIAL_MAX_BYTES = 8 * 1024 * 1024;   // same limit as the Worker
const TRIAL_COOLDOWN_MS = 15000;
let trialBusy_ = false;

function trialConfigured(){ return TRIAL_ENDPOINT && TRIAL_ENDPOINT.indexOf("YOUR-") === -1; }

// Smaller copy of a photo (data URL) for the trial link only. Returns the original on any problem.
function shrinkDataUrl_(dataUrl, maxDim, quality){
  return new Promise(resolve => {
    if(typeof dataUrl !== "string" || dataUrl.indexOf("data:image/") !== 0){ resolve(dataUrl); return; }
    const img = new Image();
    img.onload = () => {
      try{
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const out = c.toDataURL("image/jpeg", quality);
        resolve(out.length < dataUrl.length ? out : dataUrl);
      }catch(e){ resolve(dataUrl); }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// Random 32-hex ownership key for ONE trial link. Kept only in this browser (localStorage); the Worker stores its hash.
// Sent again with the link's id, it lets the same owner replace the content of the SAME link. It is not a password.
function trialSecret_(){
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
}

function trialErrorText_(code){
  const m = {
    rate_limited: "⚠️ បង្កើតច្រើនពេកហើយ សូមរង់ចាំប្រហែលមួយម៉ោង រួចសាកល្បងម្តងទៀត",
    too_big: "⚠️ ឯកសារធំពេក — សូមកាត់បន្ថយចំនួនរូប ឬលុបស៊ុម/ផ្ទៃខាងក្រោមដែលបាន upload ផ្ទាល់ខ្លួន",
    origin_not_allowed: "⚠️ Worker មិនអនុញ្ញាតគេហទំព័រនេះ (សូមពិនិត្យ ALLOWED_ORIGINS ក្នុង Worker)",
    kv_not_bound: "⚠️ Worker មិនទាន់ភ្ជាប់ KV (Variable name ត្រូវជា TRIALS)",
    bad_secret: "⚠️ កូដសម្គាល់ Link មិនត្រឹមត្រូវ សូមសាកល្បងម្តងទៀត",
    forbidden: "⚠️ Link នេះមានម្ចាស់ផ្សេង សូមសាកល្បងម្តងទៀតដើម្បីបង្កើត Link ថ្មី",
    bad_json: "⚠️ ទិន្នន័យមិនត្រឹមត្រូវ សូមសាកល្បងម្តងទៀត",
    empty: "⚠️ ទិន្នន័យទទេ សូមសាកល្បងម្តងទៀត",
    not_an_invitation: "⚠️ ទិន្នន័យមិនត្រឹមត្រូវ សូមសាកល្បងម្តងទៀត"
  };
  return m[code] || ("❌ បង្កើត Link សាកល្បងមិនបាន៖ " + code);
}

async function createTrialLink(){
  const statusEl = $("trialStatus");
  const btn = $("trialLinkBtn");
  if(trialBusy_) return;
  if(!trialConfigured()){
    statusEl.textContent = "⚠️ មិនទាន់បានកំណត់ TRIAL_ENDPOINT ទេ — សូមដាក់ URL របស់ Trial Worker ក្នុង code (ស្វែងរក \"TRIAL_ENDPOINT\")";
    return;
  }
  if(!(state.groomName || state.brideName || state.groomNameEn || state.brideNameEn)){
    statusEl.textContent = state.eventMode ? "សូមបំពេញឈ្មោះព្រឹត្តិការណ៍ជាមុន" : "សូមបំពេញឈ្មោះកូនកម្លោះ/កូនក្រមុំជាមុន";
    return;
  }
  trialBusy_ = true; btn.disabled = true;
  try{
    statusEl.textContent = "កំពុងរៀបចំ Link សាកល្បង...";
    // Trial copy of the project: no KHQR, no guest names, no secrets, smaller photos.
    const t = Object.assign({}, state, {
      khqrGroom: null, khqrBride: null, guestNamesFileRaw: "",
      publishToken: "", publishTokenKey: "", publishedUrl: ""
    });
    t.coverPhoto = await shrinkDataUrl_(state.coverPhoto, 1100, 0.72);
    t.photos = await Promise.all((state.photos || []).map(p => shrinkDataUrl_(p, 800, 0.68)));

    // An uploaded song is big (up to 2 MB): leave it out. Ready-made songs are only an address, so they stay.
    const savedMusic = musicAsset;
    if(musicAsset && musicAsset.dataUrl) musicAsset = null;
    let html;
    try{ html = renderInvitation(t); } finally { musicAsset = savedMusic; }

    const bytes = new Blob([html]).size;
    if(bytes > TRIAL_MAX_BYTES){ statusEl.textContent = trialErrorText_("too_big"); return; }

    statusEl.textContent = "កំពុងបញ្ជូន (" + (bytes / 1048576).toFixed(1) + " MB)...";
    // The Worker wants { html, slug, secret, id? }. With the id + secret of a link that has not expired yet it REPLACES that
    // link's content (same address, 48 h restart); otherwise it makes a new link.
    let prev = null;
    try{ prev = JSON.parse(localStorage.getItem(TRIAL_LAST_KEY) || "null"); }catch(e){}
    const reuse = !!(prev && typeof prev.id === "string" && /^[a-f0-9]{32}$/.test(prev.secret || "") && prev.expiresAt > Date.now());
    const slug = [state.groomNameEn, state.brideNameEn].filter(Boolean).join(" ");
    const send = async (id, secret) => {
      const payload = { html, slug, secret };
      if(id) payload.id = id;
      const resp = await fetch(TRIAL_ENDPOINT + "create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      return { resp, data };
    };
    let secret = reuse ? prev.secret : trialSecret_();
    let res = await send(reuse ? prev.id : null, secret);
    if(res.data && res.data.error === "forbidden"){ secret = trialSecret_(); res = await send(null, secret); }   // not our link any more -> make a new one
    const resp = res.resp, data = res.data;
    if(!resp.ok || !data.url){ statusEl.textContent = trialErrorText_(data.error || ("HTTP " + resp.status)); return; }

    try{ localStorage.setItem(TRIAL_LAST_KEY, JSON.stringify({ url: data.url, id: data.id, secret, expiresAt: data.expiresAt })); }catch(e){}
    statusEl.textContent = (data.updated ? "✅ បានកែ Link សាកល្បងដដែល — ផុតកំណត់ក្នុង " : "✅ បង្កើត Link សាកល្បងរួចរាល់ — ផុតកំណត់ក្នុង ") + (data.hours || 48) + " ម៉ោង";
    renderTrialBox_();
  }catch(e){
    console.error("Trial link failed:", e);
    statusEl.textContent = "❌ បង្កើត Link សាកល្បងមិនបាន៖ " + (e && e.message ? e.message : e);
  }finally{
    trialBusy_ = false;
    setTimeout(() => { btn.disabled = false; }, TRIAL_COOLDOWN_MS);
  }
}

function renderTrialBox_(){
  const box = $("trialLinkBox");
  if(!box) return;
  let rec = null;
  try{ rec = JSON.parse(localStorage.getItem(TRIAL_LAST_KEY) || "null"); }catch(e){}
  if(!rec || typeof rec.url !== "string" || !/^https:\/\//i.test(rec.url) || !rec.expiresAt || rec.expiresAt <= Date.now()){
    box.innerHTML = "";
    return;
  }
  const hrs = Math.max(1, Math.ceil((rec.expiresAt - Date.now()) / 3600000));
  box.innerHTML = `<div style="margin-top:8px;font-size:13px;line-height:1.8;word-break:break-all;">Link សាកល្បង: <a href="${escapeHtml(rec.url)}" target="_blank" rel="noopener">${escapeHtml(rec.url)}</a> &nbsp;•&nbsp; នៅសល់ ~${hrs} ម៉ោង &nbsp;•&nbsp; <button type="button" id="trialCopyBtn" class="pay-link">ចម្លង</button></div>`;
  const cb = $("trialCopyBtn");
  if(cb) cb.addEventListener("click", async () => {
    try{ await navigator.clipboard.writeText(rec.url); }
    catch(e){
      const ta = document.createElement("textarea");
      ta.value = rec.url; document.body.appendChild(ta); ta.select();
      try{ document.execCommand("copy"); }catch(err){}
      ta.remove();
    }
    cb.textContent = "✓ បានចម្លង";
  });
}
$("trialLinkBtn").addEventListener("click", createTrialLink);
renderTrialBox_();

$("uploadFilesBtn").addEventListener("click", () => {
  if(isUnlocked()) continueAfterUnlock_();
  else openPaymentChoice_();
});

// ---------------------------------------------------------------------
// Bakong KHQR payment gate + Unlock Code + Export/Import
// ---------------------------------------------------------------------
const PAID_FLAG_PREFIX = "wib-paid-unlock:";
let payPollTimer = null;
let payCurrentMd5 = null;
let payIsChecking = false; // guards against overlapping poll requests (slow network)

// The payment is tied to THIS wedding (names + date) and stays valid until the end of the wedding day
// (Cambodia time, UTC+7). After that day the invitation is no longer editable.
// Changing the names or the date requires a new payment (or the matching
// unlock code). Names are trimmed + lowercased before comparing so small
// typing differences (spacing, capitalization) don't cause a mismatch;
// the date is compared as-is.
function normName_(v){
  // NFC-normalize and strip zero-width characters first: some mobile Khmer
  // keyboards insert zero-width spaces between syllable clusters, and the
  // same visible text can be stored as different Unicode byte sequences
  // (NFC vs NFD). Without this, two logically-identical names could compare
  // as different and cause a false "fingerprint mismatch" at publish time.
  return String(v || "")
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
function unlockKey(){
  // The unlock is locked to the KHMER names + the event date only.
  // The English names are optional (some couples use English, some don't) and can be
  // added, changed or removed at any time without paying again.
  return [normName_(state.groomName), normName_(state.brideName), (state.eventDate||"").trim()].join("|");
}
// Older versions also had the English names in the key. Used ONLY to recognise an unlock
// that was saved by an older version, so customers who already paid are not locked out.
function legacyUnlockKey_(){
  return [normName_(state.groomName), normName_(state.brideName), normName_(state.groomNameEn), normName_(state.brideNameEn), (state.eventDate||"").trim()].join("|");
}
// The storage key itself is namespaced per-wedding (not just the stored value),
// so multiple couples/projects built in the same browser don't overwrite
// each other's paid status.
function paidFlagKey_(){ return PAID_FLAG_PREFIX + unlockKey(); }
// Paid access runs until the end of the event day (23:59:59 Cambodia time). With no valid date it never expires.
function paidUntilMs_(){
  const d = (state.eventDate || "").trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return Infinity;
  const t = Date.parse(d + "T23:59:59+07:00");
  return isNaN(t) ? Infinity : t;
}
function paidPeriodActive_(){ return Date.now() <= paidUntilMs_(); }
function isUnlocked(){
  try{
    const d = JSON.parse(localStorage.getItem(paidFlagKey_()) || "null");
    if(!!d && d.key === unlockKey() && paidPeriodActive_()) return true;
    // Saved by an older version (key included the English names)? Accept it and move it to the new key.
    const lk = legacyUnlockKey_();
    const o = JSON.parse(localStorage.getItem(PAID_FLAG_PREFIX + lk) || "null");
    if(o && o.key === lk && paidPeriodActive_()){
      localStorage.setItem(paidFlagKey_(), JSON.stringify({ key: unlockKey(), t: o.t, code: o.code || null }));
      return true;
    }
    return false;
  }catch(e){ return false; }
}
function setUnlocked(code){
  try{ localStorage.setItem(paidFlagKey_(), JSON.stringify({ key: unlockKey(), t: Date.now(), code: code || null })); }catch(e){}
}
function stopPaymentPolling(){
  if(payPollTimer){ clearInterval(payPollTimer); payPollTimer = null; }
  payIsChecking = false;
}
function closePaymentModal(){
  stopPaymentPolling();
  $("payOverlay").classList.remove("show");
  $("payChoice").style.display = "block";
  $("payQrSection").style.display = "none";
  $("codeEntry").classList.remove("show");
  $("codeSuccess").classList.remove("show");
  $("codeStatus").textContent = "";
  $("unlockCodeInput").value = "";
}

function weddingFingerprintParams_(){
  // Send the SAME normalized values used by unlockKey()/isUnlocked() (trimmed,
  // lowercased, extra spaces collapsed). Previously this sent the raw text,
  // so a trivial difference invisible to the eye — a trailing space, a
  // capital vs lowercase letter in an English name — made the client think
  // it was still "unlocked" while the server received different text and
  // rejected it as a mismatch. Keeping both sides normalized the same way
  // fixes that class of false mismatch.
  // Only the KHMER names and the date are locked; the English names are optional and are not sent.
  return new URLSearchParams({
    groomName: normName_(state.groomName), brideName: normName_(state.brideName),
    eventDate: (state.eventDate || "").trim()
  });
}

async function startPayment(){
  // server ទទួលថ្ងៃទទេ ដូច្នេះត្រូវទាមទារនៅទីនេះ
  if(state.eventMode && (!String(state.groomName || "").trim() || !String(state.eventDate || "").trim())){
    alert("សូមបំពេញឈ្មោះព្រឹត្តិការណ៍ (ប្រអប់ខ្មែរ) និងថ្ងៃកម្មវិធី មុនពេលបង់ប្រាក់");
    return;
  }
  if(!APPS_SCRIPT_URL || APPS_SCRIPT_URL.indexOf("REPLACE_WITH") === 0){
    $("genFilesStatus").textContent = "កំហុសការកំណត់៖ សូមដាក់ APPS_SCRIPT_URL ក្នុងកូដសិន (មើលកំណត់ចំណាំក្នុងឯកសារ .gs)";
    return;
  }
  $("payOverlay").classList.add("show");
  $("payTitle").textContent = "ស្កេនដើម្បីទូទាត់ប្រាក់";
  $("payChoice").style.display = "none";
  $("payQrSection").style.display = "block";
  $("codeEntry").classList.remove("show");
  $("codeSuccess").classList.remove("show");
  $("haveCodeLink").style.display = "";
  $("payAmount").textContent = "កំពុងផ្ទុកតម្លៃ... / Loading price...";
  $("payRetryBtn").style.display = "none";
  $("payQrWrap").innerHTML = '<span class="pay-status"><span class="pay-spinner"></span>កំពុងបង្កើត QR...</span>';
  $("payStatus").textContent = "សូមរង់ចាំ...";

  try{
    const params = weddingFingerprintParams_();
    const resp = await fetch(`${APPS_SCRIPT_URL}?action=createPayment&${params.toString()}`);
    const data = await resp.json();
    if(!data.success){
      $("payQrWrap").innerHTML = '<span class="pay-status">មិនអាចបង្កើត QR បានទេ</span>';
      $("payStatus").textContent = data.reason || "សូមព្យាយាមម្តងទៀត";
      $("payRetryBtn").style.display = "block";
      return;
    }
    payCurrentMd5 = data.md5;
    $("payAmount").textContent = data.amount
      ? `${data.amount} ${data.currency || "USD"}`
      : "";
    const cleanImage = (data.image || "").replace(/[\r\n\s]/g, "");
    const imgSrc = cleanImage.indexOf("data:image") === 0
      ? cleanImage
      : `data:image/png;base64,${cleanImage}`;
    // Build the <img> via the DOM instead of innerHTML string interpolation,
    // so the src is assigned as data rather than parsed as markup.
    $("payQrWrap").innerHTML = "";
    const qrImg = document.createElement("img");
    qrImg.alt = "KHQR";
    qrImg.src = imgSrc;
    $("payQrWrap").appendChild(qrImg);
    $("payStatus").textContent = "សូមស្កេនដោយកម្មវិធីធនាគារ ឬ Bakong";
    startPaymentPolling();
  }catch(e){
    $("payQrWrap").innerHTML = '<span class="pay-status">មានបញ្ហាតភ្ជាប់</span>';
    $("payStatus").textContent = "សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត";
    $("payRetryBtn").style.display = "block";
  }
}

function showCodeSuccess_(code, publishToken){
  stopPaymentPolling();
  setUnlocked(code);
  state.publishToken = publishToken || "";
  state.publishTokenKey = unlockKey();
  saveDraft();
  $("payQrSection").style.display = "none";
  $("codeEntry").classList.remove("show");
  $("codeSuccess").classList.add("show");
  $("codeText").textContent = code || "--------";
}

function startPaymentPolling(){
  stopPaymentPolling();
  payIsChecking = false;
  payPollTimer = setInterval(async () => {
    if(!payCurrentMd5) return;
    if(payIsChecking) return; // previous check still in flight (slow network) — skip this tick
    payIsChecking = true;
    try{
      const resp = await fetch(`${APPS_SCRIPT_URL}?action=checkStatus&md5=${encodeURIComponent(payCurrentMd5)}`);
      const data = await resp.json();
      if(data.success){
        showCodeSuccess_(data.code, data.publishToken);
      } else if(data.status === "expired"){
        stopPaymentPolling();
        $("payQrWrap").innerHTML = '<span class="pay-status">QR ផុតកំណត់ហើយ</span>';
        $("payStatus").textContent = "សូមបង្កើត QR ថ្មី";
        $("payRetryBtn").style.display = "block";
      } else if(data.status === "scanned"){
        $("payStatus").textContent = "បានស្កេនហើយ កំពុងរង់ចាំបញ្ជាក់ការទូទាត់...";
      }
    }catch(e){ /* transient network error — keep polling */ }
    finally{ payIsChecking = false; }
  }, 3000);
}

$("payCancelBtn").addEventListener("click", closePaymentModal);
$("payRetryBtn").addEventListener("click", startPayment);
$("choiceGenerateQrBtn").addEventListener("click", startPayment);
$("choiceHaveCodeBtn").addEventListener("click", () => openCodeEntry_());

$("codeContinueBtn").addEventListener("click", () => {
  closePaymentModal();
  continueAfterUnlock_();
});

// ---- "Already have a code?" — verify against server, works on any device ----
$("haveCodeLink").addEventListener("click", () => {
  const showing = $("codeEntry").classList.toggle("show");
  $("payQrSection").style.display = showing ? "none" : "block";
  $("codeSuccess").classList.remove("show");
  stopPaymentPolling();
});

$("codeSubmitBtn").addEventListener("click", async () => {
  const code = $("unlockCodeInput").value.trim().toUpperCase();
  if(!code){ $("codeStatus").textContent = "សូមវាយលេខកូដ"; return; }
  if(!APPS_SCRIPT_URL || APPS_SCRIPT_URL.indexOf("REPLACE_WITH") === 0){
    $("codeStatus").textContent = "កំហុសការកំណត់៖ សូមដាក់ APPS_SCRIPT_URL ក្នុងកូដសិន";
    return;
  }
  $("codeStatus").textContent = "កំពុងផ្ទៀងផ្ទាត់...";
  try{
    const params = weddingFingerprintParams_();
    params.set("code", code);
    const resp = await fetch(`${APPS_SCRIPT_URL}?action=verifyCode&${params.toString()}`);
    const data = await resp.json();
    if(data.success){
      $("codeStatus").textContent = "";
      setUnlocked(code);
      state.publishToken = data.publishToken || "";
      state.publishTokenKey = unlockKey();
      saveDraft();
      closePaymentModal();
      continueAfterUnlock_();
    } else {
      const knownReasons = {
        mismatch: "លេខកូដត្រឹមត្រូវ ប៉ុន្តែឈ្មោះ/ថ្ងៃមិនត្រូវគ្នា — សូមបំពេញឈ្មោះកូនកម្លោះ/ក្រមុំ និងថ្ងៃពិធីឲ្យដូចដើមឲ្យបានត្រឹមត្រូវ",
        expired: "លេខកូដនេះផុតសុពលភាពហើយ",
        invalid: "លេខកូដមិនត្រឹមត្រូវ"
      };
      // Fall back to whatever the server actually said, instead of always
      // showing "invalid code" for errors we don't recognize (e.g. a
      // server-side problem unrelated to the code itself).
      $("codeStatus").textContent = knownReasons[data.reason] || data.reason || "លេខកូដមិនត្រឹមត្រូវ";
    }
  }catch(e){
    $("codeStatus").textContent = "មានបញ្ហាតភ្ជាប់ សូមព្យាយាមម្តងទៀត";
  }
});

$("codeCopyBtn").addEventListener("click", () => {
  const text = $("codeText").textContent;
  if(navigator.clipboard){ navigator.clipboard.writeText(text).catch(()=>{}); }
  $("codeCopyBtn").textContent = "✓";
  setTimeout(() => { $("codeCopyBtn").textContent = "⧉"; }, 1200);
});

function restoreGuestFilesUI(){
  $("guestNamesFile").value = state.guestNamesFileRaw || "";
  renderPublishedUrl();
  $("guestNamesFile").addEventListener("input", updateGuestCount);
  updateGuestCount();
}

function buildTemplateChips(){
  const specs = [
    { id:"tpl-heroTitle-km", pair:"tpl-heroTitle-en", items:TEMPLATES.heroTitle.km, target:"heroTitle", toggleLabel:"មើលគំរូ", hideLabel:"លាក់គំរូ" },
    { id:"tpl-heroTitle-en", items:TEMPLATES.heroTitle.en, target:"heroTitleEn", toggleLabel:"Show templates", hideLabel:"Hide templates" },
    { id:"tpl-eyebrow-km", pair:"tpl-eyebrow-en", items:TEMPLATES.eyebrow.km, target:"eyebrow", toggleLabel:"មើលគំរូ", hideLabel:"លាក់គំរូ" },
    { id:"tpl-eyebrow-en", items:TEMPLATES.eyebrow.en, target:"eyebrowEn", toggleLabel:"Show templates", hideLabel:"Hide templates" },
    { id:"tpl-welcome-km", pair:"tpl-welcome-en", items:TEMPLATES.welcomeText.km, target:"welcomeText", toggleLabel:"មើលគំរូ", hideLabel:"លាក់គំរូ" },
    { id:"tpl-welcome-en", items:TEMPLATES.welcomeText.en, target:"welcomeTextEn", toggleLabel:"Show templates", hideLabel:"Hide templates" },
    { id:"tpl-thanks-km", pair:"tpl-thanks-en", items:TEMPLATES.thanksText.km, target:"thanksText", toggleLabel:"មើលគំរូ", hideLabel:"លាក់គំរូ" },
    { id:"tpl-thanks-en", items:TEMPLATES.thanksText.en, target:"thanksTextEn", toggleLabel:"Show templates", hideLabel:"Hide templates" }
  ];
  function truncate(text, max){
    return text.length > max ? text.slice(0, max).trim() + "…" : text;
  }
  const built = {};   // id -> { spec, list }  (so a Khmer sample can also fill the English one)
  specs.forEach(spec => {
    const row = $(spec.id);
    if(!row) return;
    row.className = "template-preview-wrap";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "tpl-toggle-btn";
    toggleBtn.textContent = spec.toggleLabel + " (" + spec.items.length + ")";

    const list = document.createElement("div");
    list.className = "template-preview-list";
    list.style.display = "none";
    list.innerHTML = spec.items.map((text,i) =>
      `<button type="button" class="template-chip-lg" data-i="${i}" title="${escapeHtml(text)}">
         <span class="tpl-num">គំរូ ${i+1}</span>
         <span class="tpl-text">${truncate(text, 90).replace(/</g,"&lt;")}</span>
       </button>`
    ).join("");

    toggleBtn.addEventListener("click", () => {
      const expanded = list.style.display !== "none";
      list.style.display = expanded ? "none" : "flex";
      toggleBtn.textContent = (expanded ? spec.toggleLabel : spec.hideLabel) + " (" + spec.items.length + ")";
      toggleBtn.classList.toggle("expanded", !expanded);
    });

    row.innerHTML = "";
    row.appendChild(toggleBtn);
    row.appendChild(list);
    built[spec.id] = { spec, list };

    list.querySelectorAll(".template-chip-lg").forEach(chip => {
      chip.addEventListener("click", () => {
        const text = spec.items[+chip.dataset.i];
        state[spec.target] = text;
        const el = $(spec.target);
        if(el) el.value = text;
        // Khmer sample N → English sample N too (the English box is filled only when it is empty or still holds a sample, never over the person's own English text)
        const pr = spec.pair && built[spec.pair];
        if(pr){
          const cur = String(state[pr.spec.target] || "").trim(), en = pr.spec.items[+chip.dataset.i];
          if(en && (!cur || pr.spec.items.indexOf(state[pr.spec.target]) >= 0)){
            state[pr.spec.target] = en;
            const el2 = $(pr.spec.target); if(el2) el2.value = en;
            pr.list.querySelectorAll(".template-chip-lg").forEach(c => c.classList.toggle("chosen", +c.dataset.i === +chip.dataset.i));
          }
        }
        list.querySelectorAll(".template-chip-lg").forEach(c => c.classList.remove("chosen"));
        chip.classList.add("chosen");
        list.style.display = "none";   // choice made: fold the list away again
        toggleBtn.textContent = spec.toggleLabel + " (" + spec.items.length + ")";
        toggleBtn.classList.remove("expanded");
        update();
      });
    });
  });
}

function buildTimelineTemplates(){
  const row = $("tpl-timeline");
  if(!row) return;
  row.className = "template-preview-wrap";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "tpl-toggle-btn";
  toggleBtn.textContent = "ជ្រើសរើសគំរូកម្មវិធីពិធី (" + TIMELINE_PRESETS.length + ")";

  const list = document.createElement("div");
  list.className = "template-preview-list";
  list.style.display = "none";
  list.innerHTML = TIMELINE_PRESETS.map((preset,i) => {
    const previewKm = preset.items.map(it => it.name).join(" → ");
    return `<button type="button" class="template-chip-lg" data-i="${i}" title="${escapeHtml(previewKm)}">
       <span class="tpl-num">${(preset.label+" · "+preset.labelEn).replace(/</g,"&lt;")}</span>
       <span class="tpl-text">${previewKm.replace(/</g,"&lt;")} — (${preset.items.length} ចំណុច)</span>
     </button>`;
  }).join("");

  toggleBtn.addEventListener("click", () => {
    const expanded = list.style.display !== "none";
    list.style.display = expanded ? "none" : "flex";
    toggleBtn.textContent = (expanded ? "ជ្រើសរើសគំរូកម្មវិធីពិធី" : "លាក់គំរូកម្មវិធីពិធី") + " (" + TIMELINE_PRESETS.length + ")";
    toggleBtn.classList.toggle("expanded", !expanded);
  });

  row.innerHTML = "";
  row.appendChild(toggleBtn);
  row.appendChild(list);

  list.querySelectorAll(".template-chip-lg").forEach(chip => {
    chip.addEventListener("click", () => {
      const preset = TIMELINE_PRESETS[+chip.dataset.i];
      state.timeline = JSON.parse(JSON.stringify(preset.items));
      list.querySelectorAll(".template-chip-lg").forEach(c => c.classList.remove("chosen"));
      chip.classList.add("chosen");
      list.style.display = "none";   // choice made: fold the list away again
      toggleBtn.textContent = "ជ្រើសរើសគំរូកម្មវិធីពិធី (" + TIMELINE_PRESETS.length + ")";
      toggleBtn.classList.remove("expanded");
      buildTimeline();
      update();
    });
  });
}

function bindSimpleFields(){
  const map = {
    groomName:"groomName", brideName:"brideName", eyebrow:"eyebrow",
    groomNameEn:"groomNameEn", brideNameEn:"brideNameEn", eyebrowEn:"eyebrowEn", heroTitle:"heroTitle", heroTitleEn:"heroTitleEn",
    eventDate:"eventDate", startTime:"startTime",
    welcomeText:"welcomeText", host1F:"host1F", host1M:"host1M", host2F:"host2F", host2M:"host2M",
    welcomeTextEn:"welcomeTextEn", host1FEn:"host1FEn", host1MEn:"host1MEn", host2FEn:"host2FEn", host2MEn:"host2MEn",
    thanksText:"thanksText", thanksTextEn:"thanksTextEn",
    venueName:"venueName", venueAddr:"venueAddr",
    venueNameEn:"venueNameEn", venueAddrEn:"venueAddrEn",
    venueMapLink:"venueMapLink",
    venueCoords:"venueCoords",
    videoUrl:"videoUrl"
  };
  ["nameSplit", "hostsSplit"].forEach(id => {   // tick-boxes: names in two colours · parents in two blocks (on unless turned off)
    const cb = $(id); if(!cb) return;
    cb.checked = state[id] !== false;
    cb.onchange = () => { state[id] = cb.checked; update(); };
  });
  { const cb = $("heroTitleOff"); if(cb){ cb.checked = !!state.heroTitleOff; cb.onchange = () => { state.heroTitleOff = cb.checked; update(); }; } }   // hide the big wedding title
  { const sel = $("hostsTop"); if(sel){ sel.value = state.hostsTop || "auto"; sel.onchange = () => { state.hostsTop = sel.value; update(); }; } }   // parents at the top: auto | on | off
  Object.entries(map).forEach(([id,key]) => {
    const el = $(id);
    el.value = state[key] || "";
    const oneLine = el.classList.contains("one-line");
    if(oneLine) el.onkeydown = ev => { if(ev.key === "Enter") ev.preventDefault(); };   // single-line texts: no manual line breaks
    el.oninput = () => {
      if(oneLine && /[\r\n]/.test(el.value)) el.value = el.value.replace(/\s*[\r\n]+\s*/g, " ");
      state[key] = el.value;
      if(id === "eventDate") updateEventDateReadback_();
      scheduleUpdate();
    };
  });
  updateEventDateReadback_();
}
// Shows the date spelled out in Khmer (e.g. "ថ្ងៃអាទិត្យ ទី២២ ខែវិច្ឆិកា ឆ្នាំ2026") next to
// the date field, so staff/customers can confirm the day and month regardless of whether
// their browser's native date picker happens to display MM/DD/YYYY, DD/MM/YYYY, etc.
function updateEventDateReadback_(){
  const el = $("eventDateReadback");
  if(!el) return;
  const lunar = (typeof khDateReadback === "function" && state.eventDate) ? khDateReadback(state.eventDate) : "";
  el.textContent = state.eventDate ? kmDate(state.eventDate) + (lunar ? "\n" + lunar : "") : "";
  el.style.whiteSpace = "pre-line";
}

function update(){
  if(typeof applyEnLang_ === "function") applyEnLang_();   // show/hide English boxes + switch
  saveDraft();
  renderPreview_();
}

// Preview: draws the invitation in the iframe. __editSel keeps the element selected by the click-to-edit sheet (wib-edit.js);
// wibSetPreview_ keeps the preview scroll position when it is redrawn.
function renderPreview_(){
  const html = renderInvitation(Object.assign({}, state, { __preview:true, __editSel:(window.WIB_ED && WIB_ED.sel) || null, __editSec:(window.WIB_ED && WIB_ED.secSel) || null }));
  if(typeof wibSetPreview_ === "function") wibSetPreview_(html); else $("frame").srcdoc = html;
}

let updateTimer = null;
function scheduleUpdate(){
  saveDraft();
  if(updateTimer) clearTimeout(updateTimer);
  updateTimer = setTimeout(() => {
    renderPreview_();
  }, 450);
}

$("addTimeline").addEventListener("click", () => {
  state.timeline.push({time:"", name:"", timeEn:"", nameEn:""});
  buildTimeline();
  update();
});

$("addContact").addEventListener("click", () => {
  state.contacts.push({name:"", phone:"", nameEn:""});
  buildContacts();
  update();
});

// Mobile tabs
const tabEdit = $("tabEdit"), tabPreview = $("tabPreview"), panel = $("panel");
tabEdit.addEventListener("click", () => { panel.classList.remove("hide"); tabEdit.classList.add("active"); tabPreview.classList.remove("active"); });
tabPreview.addEventListener("click", () => { panel.classList.add("hide"); tabPreview.classList.add("active"); tabEdit.classList.remove("active"); });

// Resizable panel
const resizer = $("resizer"), appEl = document.querySelector(".app");
let resizing = false;
function setPanelWidth(px){
  const clamped = Math.max(280, Math.min(720, px));
  appEl.style.gridTemplateColumns = clamped + "px 6px 1fr";
  try{ localStorage.setItem("wib-panelw", clamped); }catch(e){}
}
try{
  const savedW = localStorage.getItem("wib-panelw");
  if(savedW) setPanelWidth(+savedW);
}catch(e){}
resizer.addEventListener("mousedown", () => {
  resizing = true;
  resizer.classList.add("active");
  document.body.style.userSelect = "none";
});
window.addEventListener("mousemove", e => {
  if(!resizing) return;
  setPanelWidth(e.clientX);
});
window.addEventListener("mouseup", () => {
  if(!resizing) return;
  resizing = false;
  resizer.classList.remove("active");
  document.body.style.userSelect = "";
});
resizer.addEventListener("touchstart", () => { resizing = true; }, {passive:true});
window.addEventListener("touchmove", e => {
  if(!resizing) return;
  setPanelWidth(e.touches[0].clientX);
}, {passive:true});
window.addEventListener("touchend", () => { resizing = false; });

buildThemeSelect();
buildFontSelects();
buildCoverStyleSelect();
buildGalleryStyleSelect();
buildGalleryArtSelect();
buildCoverArtSelect();
buildKbachFrameSelect();
buildTextAnimSelect();
buildTimeline();
buildTimelineTemplates();
buildContacts();
buildPhotos();
buildCoverPhoto();
buildKhqr();
buildDressColors();
buildTemplateChips();
bindSimpleFields();
restoreGuestFilesUI();
update();
refreshMusicUI();
// ---------------------------------------------------------------------
// Ready-made templates: apply a whole look in one click; only EMPTY text fields are filled with samples.
// Photos, cover photo, song, map/video links, guest names and publish info are never touched.
// ---------------------------------------------------------------------
function refreshAllBuildersFromState_(){
  buildThemeSelect(); buildFontSelects(); buildCoverStyleSelect(); buildGalleryStyleSelect(); buildGalleryArtSelect(); buildCoverArtSelect();
  buildKbachFrameSelect(); buildBlockFrameSelect(); buildFlowerSetSelect(); buildTextAnimSelect(); buildTimeline(); buildTimelineTemplates(); buildContacts();
  buildPhotos(); buildCoverPhoto(); buildKhqr(); buildDressColors(); buildTemplateChips(); bindSimpleFields(); update();
}
function buildPresetCards(){
  const box = $("presetList");
  if(!box) return;
  box.innerHTML = Object.keys(INVITATION_PRESETS).map(id => {
    const p = INVITATION_PRESETS[id];
    const on = state.layout === id ? " on" : "";
    return `<button type="button" class="preset-card${on}" data-id="${id}" title="${p.desc}"><span class="preset-swatch" style="background:${p.swatch}"></span><span class="preset-txt"><b>${p.label}</b><small>${p.desc}</small></span></button>`;
  }).join("") + `<button type="button" class="preset-card${(!state.layout || state.layout === "none") ? " on" : ""}" data-id="__none" title="ប្រើការរចនាធម្មតា"><span class="preset-swatch" style="background:repeating-linear-gradient(45deg,#e9e9e9,#e9e9e9 6px,#fff 6px,#fff 12px)"></span><span class="preset-txt"><b>គ្មានឈុត</b><small>រចនាធម្មតា — ជ្រើសពណ៌ ស៊ុម ផ្ទៃ និងការបើកដោយខ្លួនឯង</small></span></button>`;
  box.querySelectorAll(".preset-card").forEach(b => b.addEventListener("click", () => { if(b.dataset.id === "__none") clearLayout(); else applyPreset(b.dataset.id); }));
  if(typeof buildFlowerSetSelect === "function") buildFlowerSetSelect();   // flower-type picker (only for a layout that has sets, e.g. l5)
}
function clearLayout(){
  state.layout = "none";
  saveDraft();
  refreshAllBuildersFromState_();
  buildPresetCards();
  const st = $("presetStatus");
  if(st) st.textContent = "បានបិទឈុតកំណត់ជាស្រេច — ត្រឡប់ទៅការរចនាធម្មតា (ពណ៌ ស៊ុម ផ្ទៃ ការបើក ជ្រើសដោយខ្លួនឯង)។";
}
function applyPreset(id){
  const p = INVITATION_PRESETS[id];
  if(!p) return;
  Object.assign(state, JSON.parse(JSON.stringify(p.design)));   // full design set, cloned (galleryArts etc.) so the preset itself is never modified
  const fill = (k, v) => { if(!String(state[k] || "").trim()) state[k] = v; };
  if(!state.eventMode){ fill("groomName", SAMPLE_NAMES.km[0]); fill("brideName", SAMPLE_NAMES.km[1]);
  fill("groomNameEn", SAMPLE_NAMES.en[0]); fill("brideNameEn", SAMPLE_NAMES.en[1]); }
  fill("eyebrow", TEMPLATES.eyebrow.km[p.tpl]); fill("eyebrowEn", TEMPLATES.eyebrow.en[p.tpl]);
  fill("welcomeText", TEMPLATES.welcomeText.km[p.tpl]); fill("welcomeTextEn", TEMPLATES.welcomeText.en[p.tpl]);
  fill("host1F", "ឪពុកកូនកម្លោះ"); fill("host1M", "ម្តាយកូនកម្លោះ"); fill("host2F", "ឪពុកកូនក្រមុំ"); fill("host2M", "ម្តាយកូនក្រមុំ");
  fill("host1FEn", "Father of the Groom"); fill("host1MEn", "Mother of the Groom"); fill("host2FEn", "Father of the Bride"); fill("host2MEn", "Mother of the Bride");
  fill("eventDate", "2026-12-12"); fill("startTime", p.startTime);
  fill("venueName", "សាលមង្គលការ (ឈ្មោះគំរូ)"); fill("venueNameEn", "Sample Wedding Hall");
  fill("venueAddr", "ភ្នំពេញ ព្រះរាជាណាចក្រកម្ពុជា"); fill("venueAddrEn", "Phnom Penh, Cambodia");
  if(state.timeline.every(r => !r.time && !r.name && !r.timeEn && !r.nameEn)){
    state.timeline = JSON.parse(JSON.stringify(TIMELINE_PRESETS[p.timeline].items));
  }
  if(state.contacts.every(c => !c.name && !c.phone && !c.nameEn)){
    state.contacts = [
      { name:"គ្រួសារកូនកម្លោះ", phone:"012 345 678", nameEn:"Groom's family" },
      { name:"គ្រួសារកូនក្រមុំ", phone:"098 765 432", nameEn:"Bride's family" }
    ];
  }
  state = migrateStyle_(state);
  saveDraft();
  refreshAllBuildersFromState_();
  buildPresetCards();
  const st = $("presetStatus");
  const lyNow = (typeof layoutOf_ === "function") ? layoutOf_(state) : null;
  const lyNote = (lyNow && lyNow.hint) ? " " + lyNow.hint : "";   // sentence comes from the layout file (hint:"…")
  if(st) st.textContent = `✅ បានប្រើឈុត «${p.label}» — ឥឡូវបញ្ចូលរូបភាព ចម្រៀង Link ផែនទី និង Link វិឌីអូ។${lyNote} ត្រូវប្តូរឈ្មោះ ថ្ងៃ និងទីតាំងគំរូ មុនផ្ញើឲ្យភ្ញៀវ។`;
}
buildPresetCards();

// ---------------------------------------------------------------------
// Backup / restore the whole project as a .json file.
//  - The song (kept in IndexedDB) is included only if the customer agrees when exporting.
//  - publishToken (the secret that allows publishing) is NEVER written to the file, and never read from one.
//  - Everything read from a file goes through normalizeImported(): unknown fields are dropped, values are
//    checked, so a broken or hand-edited file cannot break the app or inject code into the guest pages.
// ---------------------------------------------------------------------
const BACKUP_APP_ID = "wedding-invitation-builder-profile";
const BK_IMG_RE = /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
const BK_AUDIO_RE = /^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/i;
function bkStr(v, max){ return (typeof v === "string") ? (max ? v.slice(0, max) : v) : ""; }
function bkImg(v){ return (typeof v === "string" && BK_IMG_RE.test(v)) ? v : null; }
function normalizeImported(raw){
  const s = JSON.parse(JSON.stringify(defaultState));
  const r = (raw && typeof raw === "object" && !Array.isArray(raw)) ? raw : {};
  legacyFill_(r);
  ["groomName","brideName","eyebrow","groomNameEn","brideNameEn","eyebrowEn","heroTitle","heroTitleEn","welcomeText","host1","host2","host1F","host1M","host2F","host2M","host1FEn","host1MEn","host2FEn","host2MEn",
   "welcomeTextEn","thanksText","thanksTextEn","host1En","host2En","venueName","venueAddr","venueNameEn","venueAddrEn","coverPhotoName"
  ].forEach(k => { s[k] = bkStr(r[k], 20000); });
  s.venueMapLink = /^https?:\/\/\S+$/i.test(bkStr(r.venueMapLink, 2000).trim()) ? bkStr(r.venueMapLink, 2000).trim() : "";
  s.guestNamesFileRaw = bkStr(r.guestNamesFileRaw, 500000);
  s.theme = (typeof r.theme === "string" && hasOwn(THEMES, r.theme)) ? r.theme : defaultState.theme;
  ["kbachFrame","blockFrame","blockFrameSize","lyColor","lyOpen","kbachBg","frameFit","frameOpacity","frameSpread","frameSpreadMore","frameSnap","frameFx","bgFit","bgOpacity","bgBlur","fontKm","fontEn","galleryStyle","coverArt","textAnim","layout","venueCoords","videoUrl","coverBlur","coverFocusX","coverFocusY","coverSharp","coverVeil","sealBtn","sealSize","textFx","effect","flowerSet","coverZoom","coverOff"]
    .forEach(k => { if(r[k] !== undefined) s[k] = r[k]; });
  s.galleryArts = Array.isArray(r.galleryArts) ? r.galleryArts : (typeof r.galleryArt === "string" ? [r.galleryArt] : []);   // cleaned by migrateStyle_
  if(!hasOwn(COVER_ART, s.coverArt)) s.coverArt = "none";
  if(r.kbachFrame === undefined && typeof r.frameStyle === "string") s.kbachFrame = r.frameStyle;
  s.openStyle = r.openStyle === "envelope" ? "rings" : (r.openStyle === "book" ? "heart" : r.openStyle);
  s.coverAlways = !!r.coverAlways;
  s.wishesOff = !!r.wishesOff; s.musicOff = !!r.musicOff;
  if(typeof r.enLang === "boolean") s.enLang = r.enLang;
  if(typeof r.wishKey === "string") s.wishKey = r.wishKey.slice(0, 40);
  s.nameSplit = r.nameSplit !== false; s.hostsSplit = r.hostsSplit !== false;
  s.hostsTop = (r.hostsTop === "on" || r.hostsTop === "off") ? r.hostsTop : "auto"; s.heroTitleOff = !!r.heroTitleOff;
  s.eventDate = /^\d{4}-\d{2}-\d{2}$/.test(r.eventDate || "") ? r.eventDate : "";
  s.startTime = /^\d{2}:\d{2}$/.test(r.startTime || "") ? r.startTime : "";
  const list = (v, keys) => (Array.isArray(v) ? v : []).filter(x => x && typeof x === "object").slice(0, 200)
    .map(x => { const o = {}; keys.forEach(k => { o[k] = bkStr(x[k], 500); }); return o; });
  s.timeline = Array.isArray(r.timeline) ? list(r.timeline, ["time","name","timeEn","nameEn"]) : s.timeline;
  s.contacts = Array.isArray(r.contacts) ? list(r.contacts, ["name","phone","nameEn"]) : s.contacts;
  const names = Array.isArray(r.photoNames) ? r.photoNames : [];
  s.photos = []; s.photoNames = [];
  (Array.isArray(r.photos) ? r.photos : []).forEach((p, i) => {
    const ok = bkImg(p);
    if(ok && s.photos.length < MAX_PHOTOS){ s.photos.push(ok); s.photoNames.push(bkStr(names[i], 200) || ("រូបភាព " + s.photos.length)); }
  });
  s.coverPhoto = bkImg(r.coverPhoto);
  if(!s.coverPhoto) s.coverPhotoName = "";
  s.khqrGroom = bkImg(r.khqrGroom || r.khqrImage);
  s.khqrBride = bkImg(r.khqrBride);
  s.dressColors = r.dressColors;   // cleaned by migrateStyle_
  s.pos = r.pos;   // cleaned by migrateStyle_ (free position / size of the texts, wib-edit.js)
  s.secOrder = r.secOrder; s.secTitles = r.secTitles; s.secOff = r.secOff; s.photoAdj = r.photoAdj; s.blocks = r.blocks; s.eventMode = r.eventMode; s.secSubs = r.secSubs; s.est = r.est;   // cleaned by migrateStyle_ (section order + edited headings, wib-edit.js)
  s.siteSlug = /^[A-Za-z0-9_-]{1,120}$/.test(r.siteSlug || "") ? r.siteSlug : "";
  s.publishedUrl = /^https:\/\/[^\s"'<>]+$/.test(r.publishedUrl || "") ? r.publishedUrl : "";
  s.publishToken = "";   // never taken from a file
  return migrateStyle_(s);
}
function exportProject(){
  const statusEl = $("backupStatus");
  const name = [state.groomNameEn || state.groomName, state.brideNameEn || state.brideName].filter(Boolean).join(" & ") || "invitation";
  let includeMusic = false;
  if(musicAsset && !musicAsset.preset && typeof musicAsset.dataUrl === "string"){
    includeMusic = window.confirm(`រួមបញ្ចូលចម្រៀង "${musicAsset.name}" ក្នុងឯកសារ .json ផងដែរឬទេ?\nOK = រួមបញ្ចូល (ឯកសារធំបន្ថែមប្រហែល ${fmtSize(musicAsset.dataUrl.length)})\nCancel = មិនរួមបញ្ចូល`);
  }
  const copy = JSON.parse(JSON.stringify(state));
  delete copy.publishToken;                       // secret: must not end up in a file that gets shared
  delete copy.publishTokenKey;
  const payload = { app: BACKUP_APP_ID, version: 1, name, exportedAt: Date.now(), state: copy };
  if(includeMusic) payload.music = JSON.parse(JSON.stringify(musicAsset));
  else if(musicAsset && musicAsset.preset) payload.music = { preset: musicAsset.preset, name: musicAsset.name };
  if(frameAsset && state.kbachFrame === "custom") payload.frame = JSON.parse(JSON.stringify(frameAsset));
  if(bgAsset && state.kbachBg === "custom") payload.bg = JSON.parse(JSON.stringify(bgAsset));
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = safeFileName(name) + "-profile.json";
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  let note = "";
  if(musicAsset && musicAsset.preset) note = " (រួមទាំងចម្រៀងដែលបានជ្រើស)";
  else if(musicAsset && !includeMusic) note = " (ចម្រៀងមិនរួមជាមួយឯកសារនេះទេ ត្រូវជ្រើសរើសម្តងទៀតលើ device ថ្មី)";
  else if(includeMusic) note = " (រួមទាំងចម្រៀង)";
  statusEl.textContent = `បាននាំចេញ "${name}" ជាឯកសារ .json — រក្សាទុកក្នុងទីកន្លែងសុវត្ថិភាព${note}`;
}
function importProject(file){
  const statusEl = $("backupStatus");
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try{
      const payload = JSON.parse(ev.target.result);
      if(!payload || payload.app !== BACKUP_APP_ID || !payload.state){
        statusEl.textContent = "ឯកសារនេះមិនត្រឹមត្រូវទេ (ត្រូវជាឯកសារ .json ដែលបាននាំចេញពីកម្មវិធីនេះ)";
        return;
      }
      if(!window.confirm("ការនាំចូលនឹងជំនួសព័ត៌មាន រូបភាព និងការកំណត់ទាំងអស់ដែលកំពុងកែក្នុង browser នេះ។\nបើចង់រក្សាកំណែបច្ចុប្បន្ន សូមចុច Cancel រួច Export ទុកសិន។\nបន្តនាំចូល?")) return;
      const next = normalizeImported(payload.state);
      // Same project as the one being edited: keep its publish permission so re-publishing still works.
      if(next.siteSlug && next.siteSlug === state.siteSlug && state.publishToken){ next.publishToken = state.publishToken; next.publishTokenKey = state.publishTokenKey; }
      try{ localStorage.setItem("wib-draft-v2", JSON.stringify(next)); }
      catch(e){ statusEl.textContent = "ទំហំ browser ពេញ — មិនអាចនាំចូលបានទេ (ឯកសារធំពេក)"; return; }
      let musicNote = " · ឯកសារនេះគ្មានចម្រៀងទេ (ចម្រៀងដែលមានស្រាប់ក្នុង browser នេះនៅដដែល)";
      const m = payload.music;
      if(m && typeof m === "object"){
        if(m.preset && presetSong_(m.preset)){
          try{ await musicStoreOp("readwrite", st => st.put({ preset: m.preset, name: presetSong_(m.preset).name }, MUSIC_KEY)); musicNote = " · រួមទាំងចម្រៀង"; }
          catch(e){ musicNote = " · មិនអាចរក្សាទុកចម្រៀងក្នុង browser នេះបានទេ"; }
        }else if(typeof m.dataUrl === "string" && BK_AUDIO_RE.test(m.dataUrl)){
          const num = v => (typeof v === "number" && isFinite(v) && v >= 0) ? v : null;
          const asset = { name: bkStr(m.name, 200) || "song", size: num(m.size) || 0, origSize: num(m.origSize) || 0, seconds: num(m.seconds), origSeconds: num(m.origSeconds), startSeconds: num(m.startSeconds) || 0, dataUrl: m.dataUrl };
          try{ await musicStoreOp("readwrite", st => st.put(asset, MUSIC_KEY)); musicNote = " · រួមទាំងចម្រៀង"; }
          catch(e){ musicNote = " · មិនអាចរក្សាទុកចម្រៀងក្នុង browser នេះបានទេ"; }
        }else{
          musicNote = " · ចម្រៀងក្នុងឯកសារមិនត្រឹមត្រូវ (មិនបាននាំចូល)";
        }
      }
      for(const [pk, dbKey, lbl] of [["frame", FRAME_KEY, "ស៊ុមរូបភាព"], ["bg", BG_KEY, "ផ្ទៃខាងក្រោយ"]]){
        const im = sanitizeFrameAsset_(payload[pk]);
        if(!im) continue;
        try{ await musicStoreOp("readwrite", st => st.put(im, dbKey)); musicNote += " · រួមទាំង" + lbl; }
        catch(e){ musicNote += " · មិនអាចរក្សាទុក" + lbl + "បានទេ"; }
      }
      state = next;                      // so nothing in memory can overwrite the imported draft
      statusEl.textContent = "បាននាំចូលជោគជ័យ" + musicNote + " — កំពុងផ្ទុកទំព័រឡើងវិញ...";
      setTimeout(() => location.reload(), 900);
    }catch(err){
      statusEl.textContent = "មិនអាចអានឯកសារនេះបានទេ";
    }
  };
  reader.readAsText(file);
}
$("backupExportBtn").addEventListener("click", exportProject);

// ---------------------------------------------------------------------
// After a successful Publish: remind the client to back up the project (.json).
// The backup keeps the Link គោល (siteSlug/publishedUrl) and every name/date exactly as paid for, so on a new
// device or browser they can Import it and re-enter the unlock code. Shown after every successful publish
// (the content may have changed); it disappears once they export or dismiss it.
// ---------------------------------------------------------------------
function hideExportReminder_(){
  const el = $("exportReminder");
  if(el) el.innerHTML = "";
}
function showExportReminder_(){
  const el = $("exportReminder");
  if(!el) return;
  el.innerHTML = `<div class="export-reminder" role="status">
    <div>💾 <b>កុំភ្លេច Export ទុក!</b> ឯកសារ .json រក្សា <b>Link គោល</b> ឈ្មោះ និងថ្ងៃពិធីដូចដែលបានទូទាត់។
    ពេលប្តូរ device ឬ browser គ្រាន់តែ Import ឯកសារនេះ រួចវាយលេខកូដ (Unlock code) ម្តងទៀត។ សូមរក្សាទុកក្នុងទីកន្លែងសុវត្ថិភាព ជាមួយលេខកូដ។</div>
    <div class="er-actions">
      <button type="button" class="er-btn" id="erExportBtn">⬇ Export (.json) ឥឡូវនេះ</button>
      <button type="button" class="er-dismiss" id="erDismissBtn">ទុកសិន</button>
    </div>
  </div>`;
  $("erExportBtn").addEventListener("click", () => { exportProject(); markExported_(); });
  $("erDismissBtn").addEventListener("click", hideExportReminder_);
}
function markExported_(){
  const el = $("exportReminder");
  if(!el || !el.firstElementChild) return;
  el.innerHTML = `<div class="export-reminder done" role="status">✅ បាន Export រួចហើយ — សូមរក្សាឯកសារ .json នោះទុកជាមួយលេខកូដ។</div>`;
  setTimeout(hideExportReminder_, 8000);
}
// exporting from the normal backup button also counts (only if the reminder is currently showing)
$("backupExportBtn").addEventListener("click", () => { if($("exportReminder") && $("exportReminder").querySelector(".er-btn")) markExported_(); });
$("backupImportBtn").addEventListener("click", () => $("backupImportFile").click());
$("backupImportFile").addEventListener("change", e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = "";
  if(file) importProject(file);
});

probeCoverImages().then(changed => { if(changed) update(); });
probeBlockFrames().then(() => buildBlockFrameSelect());   // four-corner frames for the information blocks (images/blockframes/)   // opening screens drawn from pictures in images/open/ (if any)
loadMusicOnStartup();
loadFrameOnStartup();

// ===== Panel tabs (Style / Info / Features) =====
(function(){
  const panelEl = document.getElementById("panel");
  const headEl = document.getElementById("panelHead");
  const tabsEl = document.getElementById("panelTabs");
  if(!panelEl || !tabsEl) return;
  const btns = Array.from(tabsEl.querySelectorAll(".ptab"));
  const panes = Array.from(panelEl.querySelectorAll(".tab-pane"));
  function syncHeadH(){
    if(headEl) panelEl.style.setProperty("--head-h", headEl.offsetHeight + "px");
  }
  syncHeadH();
  window.addEventListener("resize", syncHeadH);
  if(typeof ResizeObserver !== "undefined" && headEl) new ResizeObserver(syncHeadH).observe(headEl);
  function openTab(name, keepScroll){
    btns.forEach(b => {
      const on = b.dataset.tab === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    panes.forEach(p => p.classList.toggle("active", p.dataset.pane === name));
    try{ localStorage.setItem("wib-tab", name); }catch(e){}
    if(!keepScroll){
      // if the user has scrolled past Backup/Templates, return to the top of the tab content
      const limit = tabsEl.offsetTop - (headEl ? headEl.offsetHeight : 0);
      if(panelEl.scrollTop > limit) panelEl.scrollTop = Math.max(0, limit);
    }
    window.dispatchEvent(new Event("resize")); // let pickers redraw after becoming visible
  }
  btns.forEach(b => b.addEventListener("click", () => openTab(b.dataset.tab)));
  let saved = "style";
  try{ saved = localStorage.getItem("wib-tab") || "style"; }catch(e){}
  if(!panes.some(p => p.dataset.pane === saved)) saved = "style";
  openTab(saved, true);
})();

// ===== PWA: register the service worker (only works on https:// or localhost) =====
if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
}
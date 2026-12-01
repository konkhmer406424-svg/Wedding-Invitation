/* wib-translate.js — optional English version. Load AFTER wib-ui.js in index.html.
   - English boxes stay hidden until the user ticks "🌐 បន្ថែមភាសាអង់គ្លេស" (state.enLang). Ticking it shows the boxes AND auto-fills the empty ones (editable).
   - The language switcher on the invitation (Preview / published) appears only when English is on (wibEnOn_ in wib-render.js).
   - Auto-fill only touches EMPTY English boxes, never what the user typed; publishWebsite calls aiTranslateOnPublish_() to fill any left empty.
   - The couple's English names are part of the payment unlock fingerprint, so once the invitation is unlocked they are NOT touched. */
const TRANSLATE_ENDPOINT = "https://wib-translate.konkhmer406424.workers.dev";   // ==== REPLACE with your Worker URL (no trailing /) ====
const TR_PAIRS = [   // [Khmer field, English field, type]
  ["groomName", "groomNameEn", "person"], ["brideName", "brideNameEn", "person"],
  ["eyebrow", "eyebrowEn", "text"], ["welcomeText", "welcomeTextEn", "text"],
  ["host1F", "host1FEn", "parent"], ["host1M", "host1MEn", "parent"], ["host2F", "host2FEn", "parent"], ["host2M", "host2MEn", "parent"],
  ["venueName", "venueNameEn", "place"], ["venueAddr", "venueAddrEn", "address"], ["thanksText", "thanksTextEn", "text"]
];
const TR_COUPLE_EN = ["groomNameEn", "brideNameEn"];
let trBusy_ = false;
function trCid_(){   // anonymous browser id: counts the free quota per browser (not per shared mobile IP)
  try{ let c = localStorage.getItem("wib-cid"); if(!c){ c = "c" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2, 8); localStorage.setItem("wib-cid", c); } return c; }
  catch(e){ return ""; }
}
function trPaid_(){   // unlock code + the names/date it was bought for (the Worker re-checks with Apps Script)
  try{
    if(typeof isUnlocked === "function" && isUnlocked()){
      const d = JSON.parse(localStorage.getItem(paidFlagKey_()) || "null");
      if(d && d.code) return { code: d.code, fp: Object.fromEntries(weddingFingerprintParams_().entries()) };
    }
  }catch(e){}
  return null;
}

function trConfigured_(){ return TRANSLATE_ENDPOINT && TRANSLATE_ENDPOINT.indexOf("YOUR") === -1; }

async function aiTranslateMissing_(opts){
  opts = opts || {};
  if(trBusy_ || !trConfigured_()) return { n: 0, skippedCouple: false, error: trConfigured_() ? "busy" : "not_configured" };
  const unlocked = typeof isUnlocked === "function" && isUnlocked();
  const skipCouple = !!opts.skipCouple || unlocked;
  const todo = TR_PAIRS.filter(p => String(state[p[0]] || "").trim() && !String(state[p[1]] || "").trim() && !(skipCouple && TR_COUPLE_EN.indexOf(p[1]) > -1));
  const coupleSkipped = skipCouple && TR_PAIRS.some(p => TR_COUPLE_EN.indexOf(p[1]) > -1 && String(state[p[0]] || "").trim() && !String(state[p[1]] || "").trim());
  if(!todo.length) return { n: 0, skippedCouple: coupleSkipped };
  trBusy_ = true;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
  try{
    const r = await fetch(TRANSLATE_ENDPOINT + "/translate", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify(Object.assign({ cid: trCid_(), fields: todo.map(p => ({ id: p[1], text: state[p[0]], type: p[2] })) }, trPaid_() || {})) });
    const d = await r.json();
    if(!d.ok) return { n: 0, skippedCouple: coupleSkipped, error: d.error || "failed", limit: d.limit };
    let n = 0;
    todo.forEach(p => {
      const v = d.result && d.result[p[1]];
      if(typeof v === "string" && v.trim() && !String(state[p[1]] || "").trim()){   // never overwrite what the user typed meanwhile
        state[p[1]] = v.trim(); n++;
        const el = document.getElementById(p[1]); if(el) el.value = state[p[1]];
      }
    });
    if(n){ try{ saveDraft(); }catch(e){} try{ scheduleUpdate(); }catch(e){} }
    return { n, skippedCouple: coupleSkipped, remaining: d.remaining, paid: !!d.paid };
  }catch(e){ return { n: 0, skippedCouple: coupleSkipped, error: "failed" }; }
  finally{ clearTimeout(tm); trBusy_ = false; }
}
async function aiTranslateOnPublish_(){ if(typeof wibEnOn_ === "function" && wibEnOn_(state)) await aiTranslateMissing_({ skipCouple: true }); }

function applyEnLang_(){
  const on = typeof wibEnOn_ === "function" ? wibEnOn_(state) : true;
  document.body.classList.toggle("no-en", !on);
  const cb = document.getElementById("enLang"), box = document.getElementById("enLangBox"), note = document.getElementById("enUnlockNote");
  if(cb) cb.checked = on;
  if(box) box.style.display = on ? "" : "none";
  if(note) note.style.display = (on && typeof isUnlocked === "function" && isUnlocked()) ? "block" : "none";
}
function trMarkEnFields_(){   // tag each English box (and its 2-column row) so CSS can hide them
  document.querySelectorAll('input[id$="En"],textarea[id$="En"],select[id$="En"]').forEach(e => {
    if(e.id === "enLang") return;
    const f = e.closest(".field"); if(!f) return;
    f.classList.add("en-field"); if(f.parentElement) f.parentElement.classList.add("en-pair");
  });
}
(function bindEnLang_(){
  trMarkEnFields_();
  const btn = document.getElementById("aiTranslateBtn"), msg = document.getElementById("aiTranslateMsg"), cb = document.getElementById("enLang");
  async function run(){
    if(!btn) return;
    btn.disabled = true; msg.textContent = "កំពុងបកប្រែ...";
    const r = await aiTranslateMissing_();
    btn.disabled = false;
    if(r.error === "not_configured") msg.textContent = "សូមបំពេញប្រអប់ English ដោយដៃ";
    else if(r.error === "free_limit") msg.textContent = "ការបកប្រែឥតគិតថ្លៃអស់ហើយ — បង់ប្រាក់ (unlock) ដើម្បីបកប្រែបន្ត ឬបំពេញ English ដោយដៃ";
    else if(r.error === "total_limit") msg.textContent = "អស់កម្រិតបកប្រែសម្រាប់លេខកូដនេះហើយ — សូមបំពេញ English ដោយដៃ";
    else if(r.error === "daily_limit") msg.textContent = "ប្រព័ន្ធបកប្រែជាប់រវល់ថ្ងៃនេះ — សូមបំពេញ English ដោយដៃ ឬសាកល្បងថ្ងៃស្អែក";
    else if(r.error) msg.textContent = "⚠️ បកប្រែមិនបាន សូមព្យាយាមម្តងទៀត ឬបំពេញដោយដៃ";
    else if(r.n) msg.textContent = "✅ បានបកប្រែ " + r.n + " ប្រអប់ — សូមពិនិត្យឈ្មោះ និងទីកន្លែង (កែបាន)" + (r.paid === false ? " · ឥតគិតថ្លៃ នៅសល់ " + r.remaining + " ដង" : "") + (r.skippedCouple ? " · ឈ្មោះ English កូនកម្លោះ/កូនក្រមុំ សូមវាយដោយដៃ" : "");
    else msg.textContent = r.skippedCouple ? "ឈ្មោះ English កូនកម្លោះ/កូនក្រមុំ សូមវាយដោយដៃ" : "គ្មានអ្វីត្រូវបកប្រែ (ប្រអប់ English មានអក្សររួចហើយ ឬប្រអប់ខ្មែរនៅទទេ)";
  }
  if(cb) cb.addEventListener("change", async () => {
    state.enLang = cb.checked; try{ saveDraft(); }catch(e){}
    applyEnLang_(); try{ scheduleUpdate(); }catch(e){}
    if(cb.checked) await run();          // opens the boxes AND fills the empty ones right away
  });
  if(btn) btn.addEventListener("click", run);
  applyEnLang_();
})();

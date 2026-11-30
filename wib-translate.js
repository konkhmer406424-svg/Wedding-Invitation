/* wib-translate.js — Khmer -> English auto-fill (via your own Cloudflare Worker). Load AFTER wib-ui.js in index.html.
   - Button "✨ បកប្រែទៅអង់គ្លេសស្វ័យប្រវត្តិ": fills ONLY the English boxes that are still empty (never overwrites your edits).
   - Optional tick "បកប្រែស្វ័យប្រវត្តិពេល Publish": same fill right before publishing (publishWebsite calls aiTranslateOnPublish_()).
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
      body: JSON.stringify({ fields: todo.map(p => ({ id: p[1], text: state[p[0]], type: p[2] })) }) });
    const d = await r.json();
    if(!d.ok) return { n: 0, skippedCouple: coupleSkipped, error: d.error || "failed" };
    let n = 0;
    todo.forEach(p => {
      const v = d.result && d.result[p[1]];
      if(typeof v === "string" && v.trim() && !String(state[p[1]] || "").trim()){   // never overwrite what the user typed meanwhile
        state[p[1]] = v.trim(); n++;
        const el = document.getElementById(p[1]); if(el) el.value = state[p[1]];
      }
    });
    if(n){ try{ saveDraft(); }catch(e){} try{ scheduleUpdate(); }catch(e){} }
    return { n, skippedCouple: coupleSkipped };
  }catch(e){ return { n: 0, skippedCouple: coupleSkipped, error: "failed" }; }
  finally{ clearTimeout(tm); trBusy_ = false; }
}
async function aiTranslateOnPublish_(){ if(state.aiAutoEn) await aiTranslateMissing_({ skipCouple: true }); }

(function bindAiTranslate_(){
  const btn = document.getElementById("aiTranslateBtn"), msg = document.getElementById("aiTranslateMsg"), cb = document.getElementById("aiAutoEn");
  if(cb){ cb.checked = !!state.aiAutoEn; cb.addEventListener("change", () => { state.aiAutoEn = cb.checked; try{ saveDraft(); }catch(e){} }); }
  if(!btn) return;
  btn.addEventListener("click", async () => {
    btn.disabled = true; msg.textContent = "កំពុងបកប្រែ...";
    const r = await aiTranslateMissing_();
    btn.disabled = false;
    if(r.error === "not_configured") msg.textContent = "⚠️ មិនទាន់កំណត់ TRANSLATE_ENDPOINT";
    else if(r.error) msg.textContent = "⚠️ បកប្រែមិនបាន សូមព្យាយាមម្តងទៀត ឬសរសេរដោយដៃ";
    else if(r.n) msg.textContent = "✅ បានបកប្រែ " + r.n + " ប្រអប់ — សូមពិនិត្យឈ្មោះ និងទីកន្លែងម្តងទៀត" + (r.skippedCouple ? " (ឈ្មោះ English កូនកម្លោះ/កូនក្រមុំមិនត្រូវបានប៉ះពាល់ ព្រោះបានបង់ប្រាក់រួចហើយ)" : "");
    else msg.textContent = r.skippedCouple ? "ឈ្មោះ English កូនកម្លោះ/កូនក្រមុំមិនត្រូវបានប៉ះពាល់ ព្រោះបានបង់ប្រាក់រួចហើយ — សូមវាយដោយដៃ" : "គ្មានអ្វីត្រូវបកប្រែ (ប្រអប់ English មានអក្សររួចហើយ ឬប្រអប់ខ្មែរនៅទទេ)";
  });
})();

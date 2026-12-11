/* ==========================================================================
   wib-data.js — themes, fonts, labels, templates, image folders, default state, saved draft
   Load order in index.html:  wib-data.js → wib-render.js → wib-pickers.js → wib-ui.js
   (they share one global scope, so keep this order)
   ========================================================================== */
const THEMES = {
  gold:{ label:"មាស", swatch:"linear-gradient(135deg,#B8912E,#6B2D5C)",
    bg:"#FBF8EF", ink:"#3B2A1C", accent1:"#B8912E", accent2:"#6B2D5C",
    card:"#FFFFFF", border:"rgba(184,145,46,0.22)", radius:"4px",
    ornate:true },
  rose:{ label:"ផ្កាកុលាប", swatch:"linear-gradient(135deg,#A8465A,#C9A227)",
    bg:"#FFF3F0", ink:"#402530", accent1:"#A8465A", accent2:"#C9A227",
    card:"#FFFFFF", border:"rgba(168,70,90,0.2)", radius:"4px",
    ornate:true },
  minimal:{ label:"សាមញ្ញ", swatch:"linear-gradient(135deg,#1F1B16,#6B6142)",
    bg:"#F7F4EE", ink:"#1F1B16", accent1:"#1F1B16", accent2:"#6B6142",
    card:"#FFFFFF", border:"rgba(31,27,22,0.15)", radius:"0px",
    ornate:false },
  royal:{ label:"នគរ", swatch:"linear-gradient(135deg,#1B3A6B,#C9A227)",
    bg:"#F5F6FA", ink:"#1B2440", accent1:"#1B3A6B", accent2:"#C9A227",
    card:"#FFFFFF", border:"rgba(27,58,107,0.18)", radius:"4px",
    ornate:true },
  emerald:{ label:"ម្រកត", swatch:"linear-gradient(135deg,#1F5C45,#C9A227)",
    bg:"#F2F8F5", ink:"#1E3B2F", accent1:"#1F5C45", accent2:"#C9A227",
    card:"#FFFFFF", border:"rgba(31,92,69,0.18)", radius:"4px",
    ornate:true },
  blush:{ label:"ផ្កាឈូក", swatch:"linear-gradient(135deg,#C76B84,#E0A458)",
    bg:"#FFF8F5", ink:"#4A2E2A", accent1:"#C76B84", accent2:"#E0A458",
    card:"#FFFFFF", border:"rgba(199,107,132,0.18)", radius:"4px",
    ornate:true },
  ruby:{ label:"ក្រហមទទឹម", swatch:"linear-gradient(135deg,#9B1C31,#C9A227)",
    bg:"#FFF5F3", ink:"#3A1A1F", accent1:"#9B1C31", accent2:"#C9A227",
    card:"#FFFFFF", border:"rgba(155,28,49,0.2)", radius:"4px",
    ornate:true },
  burgundy:{ label:"ស្រាក្រហម", swatch:"linear-gradient(135deg,#6D1F3A,#D4A24C)",
    bg:"#FBF3F1", ink:"#35181F", accent1:"#6D1F3A", accent2:"#D4A24C",
    card:"#FFFFFF", border:"rgba(109,31,58,0.2)", radius:"4px",
    ornate:true },
  terracotta:{ label:"ដីឥដ្ឋ", swatch:"linear-gradient(135deg,#B5563A,#D9A441)",
    bg:"#FFF6EF", ink:"#3F2A22", accent1:"#B5563A", accent2:"#D9A441",
    card:"#FFFFFF", border:"rgba(181,86,58,0.2)", radius:"4px",
    ornate:true },
  coral:{ label:"ផ្កាថ្ម", swatch:"linear-gradient(135deg,#D4574A,#F0B46A)",
    bg:"#FFF6F2", ink:"#40251F", accent1:"#D4574A", accent2:"#C99A3C",
    card:"#FFFFFF", border:"rgba(212,87,74,0.2)", radius:"4px",
    ornate:true },
  rosegold:{ label:"មាសផ្កាឈូក", swatch:"linear-gradient(135deg,#B76E79,#D8A47F)",
    bg:"#FFF5F2", ink:"#44292C", accent1:"#B76E79", accent2:"#B98660",
    card:"#FFFFFF", border:"rgba(183,110,121,0.22)", radius:"4px",
    ornate:true },
  mocha:{ label:"កាហ្វេ", swatch:"linear-gradient(135deg,#7A5238,#C9A27A)",
    bg:"#FAF5EF", ink:"#35261C", accent1:"#7A5238", accent2:"#B38B5D",
    card:"#FFFFFF", border:"rgba(122,82,56,0.2)", radius:"4px",
    ornate:true },
  sage:{ label:"បៃតងស្លឹកឈើ", swatch:"linear-gradient(135deg,#5F7F57,#C9A66B)",
    bg:"#F5F8F2", ink:"#2A3626", accent1:"#5F7F57", accent2:"#B38F4F",
    card:"#FFFFFF", border:"rgba(95,127,87,0.22)", radius:"4px",
    ornate:true },
  teal:{ label:"បៃតងទឹកសមុទ្រ", swatch:"linear-gradient(135deg,#1F7A7A,#E0A458)",
    bg:"#F1F9F8", ink:"#173A3A", accent1:"#1F7A7A", accent2:"#C58A32",
    card:"#FFFFFF", border:"rgba(31,122,122,0.2)", radius:"4px",
    ornate:true },
  sky:{ label:"ផ្ទៃមេឃ", swatch:"linear-gradient(135deg,#3C7DB5,#E8B64C)",
    bg:"#F2F8FC", ink:"#1B2F42", accent1:"#2F6FA6", accent2:"#C99A2E",
    card:"#FFFFFF", border:"rgba(47,111,166,0.2)", radius:"4px",
    ornate:true },
  dustyblue:{ label:"ខៀវស្រអាប់", swatch:"linear-gradient(135deg,#5B7C99,#D8B4A0)",
    bg:"#F4F7F9", ink:"#25323E", accent1:"#4F6F8D", accent2:"#B98F78",
    card:"#FFFFFF", border:"rgba(79,111,141,0.2)", radius:"4px",
    ornate:true },
  lavender:{ label:"ស្វាយខ្ចី", swatch:"linear-gradient(135deg,#7A5BA6,#D4A5C7)",
    bg:"#F8F5FC", ink:"#2E2540", accent1:"#7A5BA6", accent2:"#B7799F",
    card:"#FFFFFF", border:"rgba(122,91,166,0.2)", radius:"4px",
    ornate:true },
  plum:{ label:"ស្វាយចាស់", swatch:"linear-gradient(135deg,#5B2A6E,#C9A227)",
    bg:"#F9F4FA", ink:"#2D1A36", accent1:"#5B2A6E", accent2:"#C9A227",
    card:"#FFFFFF", border:"rgba(91,42,110,0.2)", radius:"4px",
    ornate:true },
  charcoal:{ label:"ប្រផេះខ្មៅ", swatch:"linear-gradient(135deg,#34383F,#B9976B)",
    bg:"#F5F5F4", ink:"#24272C", accent1:"#34383F", accent2:"#A98558",
    card:"#FFFFFF", border:"rgba(52,56,63,0.18)", radius:"2px",
    ornate:false }
};

const KM_WEEKDAYS = ["អាទិត្យ","ចន្ទ","អង្គារ","ពុធ","ព្រហស្បតិ៍","សុក្រ","សៅរ៍"];
const KM_MONTHS = ["មករា","កុម្ភៈ","មីនា","មេសា","ឧសភា","មិថុនា","កក្កដា","សីហា","កញ្ញា","តុលា","វិច្ឆិកា","ធ្នូ"];
const EN_WEEKDAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const EN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const LABELS = {
  km:{ countdownTitle:"រាប់ថយក្រោយ", countdownSub:"រយៈពេលដែលនៅសល់រហូតដល់ថ្ងៃមង្គលការ",
    days:"ថ្ងៃ", hours:"ម៉ោង", minutes:"នាទី", seconds:"វិនាទី", congrats:"សូមអបអរសាទរ!",
    programTitle:"កម្មវិធីនៃពិធីមង្គលការ", galleryTitle:"រូបភាពនៃពួកយើង",
    gallerySub:"ដាក់រូបភាព pre-wedding របស់អ្នកជំនួសកន្លែងទាំងនេះ", videoTitle:"វិឌីអូនៃពួកយើង", videoSub:"សូមចុចលេងដើម្បីទស្សនា", venueTitle:"ទីតាំងកម្មវិធី",
    mapBtn:"មើលទីតាំងលើ Google Maps", calBtn:"📅 រក្សាទុកក្នុង Calendar", contactsTitle:"ទំនាក់ទំនង",
    contactsSub:"សម្រាប់ព័ត៌មានលម្អិត សូមទាក់ទងមកកាន់", thanks:"អរគុណ", and:"និង", hostG:"ខាងកូនកម្លោះ", hostB:"ខាងកូនក្រមុំ",
    giftTitle:"ចំណងដៃ", giftSub:"ស្កេន KHQR ដោយកម្មវិធីធនាគារ ដើម្បីផ្ញើចំណងដៃជូនគូស្វាមីភរិយា", giftGroom:"ខាងកូនកម្លោះ", giftBride:"ខាងកូនក្រមុំ",
    dressTitle:"ពណ៌សម្លៀកបំពាក់", dressSub:"ភ្ញៀវអាចរៀបចំសម្លៀកបំពាក់តាមពណ៌ខាងក្រោម",
    giftSave:"⬇ រក្សាទុករូប KHQR", thanksTitle:"សេចក្ដីថ្លែងអំណរគុណ និងសូមអភ័យទោស", giftHint:"ប្រើទូរស័ព្ទតែមួយ? រក្សាទុករូបនេះ រួចបើកក្នុងកម្មវិធីធនាគារ ដើម្បីស្កេនពីរូបភាព",
    navHome:"ទំព័រដើម", navMenu:"ម៉ឺនុយ", navWelcome:"ការអញ្ជើញ", navCountdown:"រាប់ថយក្រោយ", navProgram:"កម្មវិធី", navDress:"ពណ៌សម្លៀកបំពាក់", navGallery:"រូបភាព", navVideo:"វិឌីអូ", navVenue:"ទីតាំង", navContacts:"ទំនាក់ទំនង", navGift:"ចំណងដៃ", navThanks:"អរគុណ", navWishes:"សារជូនពរ",
    toggleKm:"ខ្មែរ", toggleEn:"English" },
  en:{ countdownTitle:"Countdown", countdownSub:"Time remaining until our special day",
    days:"Days", hours:"Hours", minutes:"Minutes", seconds:"Seconds", congrats:"Congratulations!",
    programTitle:"Wedding Program", galleryTitle:"Our Moments Together",
    gallerySub:"Your pre-wedding photos will appear here", videoTitle:"Our Video", videoSub:"Tap play to watch", venueTitle:"Event Location",
    mapBtn:"View on Google Maps", calBtn:"📅 Save to Calendar", contactsTitle:"Contact Us",
    contactsSub:"For more details, please reach out to", thanks:"Thank You", and:"&", hostG:"Groom's side", hostB:"Bride's side",
    giftTitle:"Wedding Gift", giftSub:"Scan the KHQR with your banking app to send a gift to the couple", giftGroom:"Groom's Side", giftBride:"Bride's Side",
    dressTitle:"Dress Colours", dressSub:"Guests are warmly invited to dress in these colours",
    giftSave:"⬇ Save KHQR image", thanksTitle:"Gratitude & Humble Apology", giftHint:"On the same phone? Save this image, then scan it from your banking app's gallery.",
    navHome:"Home", navMenu:"Menu", navWelcome:"Invitation", navCountdown:"Countdown", navProgram:"Program", navDress:"Dress code", navGallery:"Gallery", navVideo:"Video", navVenue:"Location", navContacts:"Contact", navGift:"Gift", navThanks:"Thanks", navWishes:"Wishes",
    toggleKm:"ខ្មែរ", toggleEn:"English" }
};

// Falling effect: the invitation OWNER picks ONE in the Builder (state.effect, picker "ការទម្លាក់"); guests see only that one.
// The guest-side toggle buttons (🌸 ❄️ ✨) are removed — FALLING_FX_ENABLED stays false (kept only so older code that reads it still works).
// To add a new type later: add it to EFFECTS below + add a draw function and a size/speed/count branch in fxStart() in wib-render.js.
const FALLING_FX_ENABLED = false;
const EFFECTS = {
  none:{ label:"គ្មាន", icon:"–" },
  petals:{ label:"ផ្កាធ្លាក់", icon:"🌸" },
  snow:{ label:"ព្រិលធ្លាក់", icon:"❄️" },
  stars:{ label:"ផ្កាយធ្លាក់", icon:"✨" }
};


// ---- Font styles: chosen separately from the colour theme (Khmer and English each have their own) ----
const FONT_KM = {
  moul:{ name:"Moul", display:"'Moul',serif", body:"'Kantumruy Pro',sans-serif" },
  suwannaphum:{ name:"Suwannaphum", display:"'Suwannaphum',serif", body:"'Battambang',sans-serif" },
  koulen:{ name:"Koulen", display:"'Koulen','Battambang',serif", body:"'Kantumruy Pro',sans-serif" },
  odormeanchey:{ name:"Odor Mean Chey", display:"'Odor Mean Chey','Battambang',serif", body:"'Kantumruy Pro',sans-serif" },
  angkor:{ name:"Angkor", display:"'Angkor',serif", body:"'Battambang',sans-serif" },
  moulpali:{ name:"Moulpali", display:"'Moulpali',serif", body:"'Kantumruy Pro',sans-serif" }
};
const FONT_EN = {
  greatVibes:{ name:"Great Vibes", display:"'Great Vibes',cursive", body:"'Cormorant Garamond',serif" },
  parisienne:{ name:"Parisienne", display:"'Parisienne',cursive", body:"'Cormorant Garamond',serif" },
  playfair:{ name:"Playfair Display", display:"'Playfair Display',serif", body:"'Cormorant Garamond',serif" },
  ebGaramond:{ name:"EB Garamond", display:"'EB Garamond',serif", body:"'EB Garamond',serif" },
  tangerine:{ name:"Tangerine", display:"'Tangerine',cursive", body:"'Cormorant Garamond',serif" },
  marckScript:{ name:"Marck Script", display:"'Marck Script',cursive", body:"'Cormorant Garamond',serif" }
};
// What each theme used to force. Only used to keep old drafts / saved projects looking exactly as before.
const THEME_FONT_DEFAULTS = {
  gold:["moul","greatVibes"], rose:["suwannaphum","parisienne"], minimal:["koulen","playfair"],
  royal:["odormeanchey","ebGaramond"], emerald:["angkor","tangerine"], blush:["moulpali","marckScript"],
  ruby:["moul","parisienne"], burgundy:["odormeanchey","playfair"], terracotta:["suwannaphum","greatVibes"],
  coral:["moulpali","marckScript"], rosegold:["suwannaphum","parisienne"], mocha:["angkor","ebGaramond"],
  sage:["angkor","tangerine"], teal:["koulen","playfair"], sky:["moulpali","ebGaramond"],
  dustyblue:["suwannaphum","playfair"], lavender:["moulpali","parisienne"], plum:["odormeanchey","greatVibes"],
  charcoal:["koulen","playfair"]
};
// ---- Photo gallery layout: chosen separately from colour/font/theme ----
const GALLERY_STYLES = {
  grid:{ label:"ក្រឡាចត្រង្គ (រូបធំ-តូចឆ្លាស់)" },
  classic:{ label:"ក្រឡាចត្រង្គ (ស្មើគ្នា)" },
  polaroid:{ label:"រូបថតប៉ូឡារ៉ូអ៊ីត" },
  square:{ label:"ក្រឡាការ៉េ" },
  mosaic:{ label:"ម៉ូសាអ៊ិក (ចម្រុះទំហំ — លេចធ្លោ)" }
};
// What each colour theme used to force, before the layout became its own choice. Only used to keep old
// drafts/projects looking the same as before.
// ---- Text animation when the guest scrolls (chosen separately from colour/font/theme) ----
// ---- រូបតំណាង (Stand-in pictures) — បង្ហាញពេលគ្មានរូប Cover ឬគ្មានរូប Pre-wedding ----
// ដាក់ឯកសាររូបទុកក្នុង GitHub តាម folder ដូចខាងក្រោម (ក្នុង images/) ហើយប្រើ ASSET_VERSION ដូចគ្នា។
//   images/covers/   → cover1.webp … cover5.webp      (បង្ហាញជារូបគម្រប ពេញក្រោមឈ្មោះ — ណែនាំរូបបញ្ឈរ ឧ. 1080×1920 ឬ 1080×1620)
//   images/gallery/  → gallery1.webp … gallery6.webp  (បង្ហាញក្នុងផ្នែក "រូបភាពនៃពួកយើង" — ណែនាំ 1200×1200 ឬ 1200×900)
// ចង់ប្តូរឈ្មោះក្នុងបញ្ជី (label), ប្តូរប្រភេទឯកសារ (jpg / webp) ឬបន្ថែមជម្រើសថ្មី គ្រាន់តែកែ/ថែមបន្ទាត់ខាងក្រោម។
// ជម្រើសបណ្ដុំរូបភាពអាចមានរូបច្រើនសន្លឹក (ម្ចាស់ធៀបជ្រើសបានច្រើនជម្រើស សរុបអតិបរមា ៦ សន្លឹក = MAX_ART) ដោយសរសេរ files:["a.png","b.png","c.png"] (បង្ហាញតាមទម្រង់ gallery ដែលបានជ្រើស)។
const COVER_ART = {
  none:{ label:"មិនប្រើរូបតំណាង" },
  cover1:{ label:"រូបតំណាងទី១", file:"cover1.webp" },
  cover2:{ label:"រូបតំណាងទី២", file:"cover2.webp" },
  cover3:{ label:"រូបតំណាងទី៣", file:"cover3.webp" },
  cover4:{ label:"រូបតំណាងទី៤", file:"cover4.webp" },
  cover5:{ label:"រូបតំណាងទី៥", file:"cover5.webp" }
};
const GALLERY_ART = {
  none:{ label:"មិនប្រើរូបតំណាង" },
  gallery1:{ label:"រូបតំណាងទី១", files:["gallery1.webp"] },
  gallery2:{ label:"រូបតំណាងទី២", files:["gallery2.webp"] },
  gallery3:{ label:"រូបតំណាងទី៣", files:["gallery3.webp"] },
  gallery4:{ label:"រូបតំណាងទី៤", files:["gallery4.webp"] },
  gallery5:{ label:"រូបតំណាងទី៥", files:["gallery5.webp"] },
  gallery6:{ label:"រូបតំណាងទី៦", files:["gallery6.webp"] }
};
function artUrl(file, kind){ return (assetBase() + ASSET_DIRS[kind || "gallery"] + file + "?v=" + ASSET_VERSION).replace(/'/g, "%27"); }   // kind: "cover" | "gallery"
function coverArtUrl(s){
  const k = s && s.coverArt;
  if(!k || !Object.prototype.hasOwnProperty.call(COVER_ART, k) || !COVER_ART[k].file) return "";
  return artUrl(COVER_ART[k].file, "cover");
}
function galleryArtUrls(s){
  const ks = Array.isArray(s && s.galleryArts) ? s.galleryArts : [];
  const out = [];
  ks.forEach(k => {
    if(Object.prototype.hasOwnProperty.call(GALLERY_ART, k) && Array.isArray(GALLERY_ART[k].files)) GALLERY_ART[k].files.forEach(f => out.push(artUrl(f, "gallery")));
  });
  return out.slice(0, MAX_ART);
}
// ឥទ្ធិពលអក្សរ (Text effect) — ប្រើលើចំណងជើងផ្នែក + ឈ្មោះកូនកម្លោះ-ក្រមុំ (ធ្វើរចនាក្នុង buildTextFxCss, wib-render.js)
const TEXT_FX_STYLES = {
  none:{ label:"គ្មាន" },
  gradient:{ label:"ពណ៌ឆ្លាស់ (Gradient)" },
  bevel:{ label:"ឆ្លាក់ផុស (Divot)" },
  glow:{ label:"ពន្លឺមាសព័ទ្ធ (Glow)" },
  shadow:{ label:"ស្រមោល + ការឆ្លុះ (Shadow + Reflection)" },
  luxury:{ label:"ពេញលេញ (ទាំងអស់បញ្ចូលគ្នា)" },
  gold3d:{ label:"មាសទំនើបចាំងពន្លឺ (Shiny Gold 3D)" },
  neon:{ label:"នេអុងបំភាយពន្លឺ (Neon Glow)" },
  glass:{ label:"កញ្ចក់ថ្លា (Glass)" },
  popart:{ label:"ជ្រុងប៉បអាត (Pop Art)" },
  chrome:{ label:"លោហៈប្រាក់ (Chrome)" },
  // ម៉ូតថ្មី ៤ ក្រុម × (២ / ៣ / ៤ ពណ៌) — ពណ៌លាយពីពណ៌ធីម (accent1 + accent2)
  ls2:{ label:"ស្រមោលវែង ២ ពណ៌ (Long Shadow)" },
  ls3:{ label:"ស្រមោលវែង ៣ ពណ៌ (Long Shadow)" },
  ls4:{ label:"ស្រមោលវែង ៤ ពណ៌ (Long Shadow)" },
  wc2:{ label:"ទឹកពណ៌ ២ ពណ៌ (Watercolor)" },
  wc3:{ label:"ទឹកពណ៌ ៣ ពណ៌ (Watercolor)" },
  wc4:{ label:"ទឹកពណ៌ ៤ ពណ៌ (Watercolor)" },
  sn2:{ label:"នេអុងទន់ ២ ពណ៌ (Soft Neon)" },
  sn3:{ label:"នេអុងទន់ ៣ ពណ៌ (Soft Neon)" },
  sn4:{ label:"នេអុងទន់ ៤ ពណ៌ (Soft Neon)" },
  ol2:{ label:"គ្រោងអក្សរ ២ ពណ៌ (Outline)" },
  ol3:{ label:"គ្រោងអក្សរ ៣ ពណ៌ (Outline)" },
  ol4:{ label:"គ្រោងអក្សរ ៤ ពណ៌ (Outline)" }
};
// swatch របស់ម៉ូតថ្មីក្នុង picker (style ក្នុងខ្លួន ព្រោះគ្មាន CSS .tfx-ls2 ...) — ប្រើពណ៌ពិតរបស់ធីមដែលកំពុងជ្រើស
function textFxMixHex_(a, b, p){
  const f = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "").trim()); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : null; };
  const x = f(a), y = f(b);
  if(!x || !y) return a;
  return "#" + x.map((v, i) => Math.max(0, Math.min(255, Math.round(v * p / 100 + y[i] * (100 - p) / 100))).toString(16).padStart(2, "0")).join("");
}
function textFxSwatchCss(k, a1, a2){
  const m = /^(ls|wc|sn|ol)([234])$/.exec(k);
  if(!m) return "";
  const n = +m[2], H = textFxMixHex_, hi = H(a2, "#ffffff", 55), deep = H(a1, "#000000", 70);
  const st = n === 2 ? [a2, a1] : (n === 3 ? [hi, a2, a1] : [hi, a2, a1, deep]);
  const lt = p => st.map(c => H(c, "#ffffff", p));
  const rgba = (c, al) => { const v = H(c, "#000000", 100); return "rgba(" + [1, 3, 5].map(i => parseInt(v.substr(i, 2), 16)).join(",") + "," + al + ")"; };
  const clip = arr => "background:linear-gradient(180deg," + arr.join(",") + ");-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;";
  const base = "display:inline-block;";
  if(m[1] === "ls"){
    const dk = n === 2 ? H(a1, "#000000", 45) : (n === 3 ? H(a2, "#000000", 40) : deep);
    const ring = ["1px 0", "-1px 0", "0 1px", "0 -1px"].map(o => "drop-shadow(" + o + " 0 " + dk + ")").join(" ");
    return base + clip(st) + "filter:" + ring + " " + Array(5).fill("drop-shadow(1px 1px 0 " + dk + ")").join(" ") + ";";
  }
  if(m[1] === "wc")
    return base + clip(st).replace("180deg", "100deg") + "-webkit-text-stroke:.6px " + rgba(a1, .55) + ";filter:drop-shadow(0 1px 2px " + rgba(a1, .5) + ") drop-shadow(0 0 6px " + rgba(a2, .4) + ");";
  if(m[1] === "sn"){
    const sizes = [4, 9, 16, 26];
    return base + clip(lt(32)) + "filter:drop-shadow(0 0 2px rgba(255,255,255,.95)) " + st.map((c, i) => "drop-shadow(0 0 " + sizes[i] + "px " + c + ")").join(" ") + ";";
  }
  const g2 = n === 2 ? "" : (n === 3 ? "drop-shadow(1px 1px 0 " + a2 + ")" : "drop-shadow(1px 1px 0 " + a2 + ") drop-shadow(2px 2px 0 " + hi + ")");
  return base + clip(st.map(c => rgba(c, .38))) + "-webkit-text-stroke:1.1px " + deep + ";paint-order:stroke fill;" + (g2 ? "filter:" + g2 + ";" : "");
}
const TEXT_ANIM_STYLES = {
  fadeup:{ label:"លេចឡើងពីក្រោម (Fade up)" },
  words:{ label:"ស្រាយម្តងមួយពាក្យ (Word by word)" },
  blur:{ label:"ព្រិលទៅច្បាស់ (Blur in)" },
  none:{ label:"គ្មាន" }
};
const THEME_GALLERY_DEFAULTS = { gold:"grid", rose:"polaroid", minimal:"square", royal:"grid", emerald:"grid", blush:"grid",
  ruby:"grid", burgundy:"grid", terracotta:"grid", coral:"polaroid", rosegold:"polaroid", mocha:"classic",
  sage:"grid", teal:"grid", sky:"grid", dustyblue:"classic", lavender:"polaroid", plum:"grid", charcoal:"square" };

// ===== រូបស៊ុម / ផ្ទៃខាងក្រោយ ជាឯកសាររូបភាព (PNG) នៅលើ GitHub =====
// ដាក់ឯកសារក្នុង  images/frames/  (frame1.webp … frame5.webp)  និង  images/backgrounds/  (bg1.webp … bg5.webp)
// FRAME (ត្រួតពីលើខ្លឹមសារ)៖ រូប PNG ថ្លា បញ្ឈរ ទំហំ 1024×1280 (4:5) ដែលកណ្ដាលទុកថ្លា។
//   កន្លះលើនៃរូប (បន្ទាត់ 0–640) នៅដើមទំព័រ និងកន្លះក្រោម (640–1280) នៅចុងទំព័រ → រមូរចុះក្រោមទើបឃើញផ្កាខាងក្រោម ហើយមិនលាតខុសសមាមាត្រលើទូរស័ព្ទ។
//   ដូច្នេះរូបតុបតែងត្រូវនៅក្នុងកន្លះលើ ឬកន្លះក្រោម កុំឱ្យឆ្លងកណ្ដាល។ លើកុំព្យូទ័រ ទទឹងអតិបរមាស្មើ 680px (ស្មើទទឹងធៀប)។
//   ចង់ប្រើរូបស៊ុមបួនជ្រុងបែបចាស់ (9-slice 1080×1080) សូមបន្ថែម mode:"slice" ក្នុងបន្ទាត់នោះ។
// ចង់ប្តូររូប គ្រាន់តែ upload រូបថ្មីដាក់ឈ្មោះដូចគ្នា (ជំនួសរូបចាស់) ដោយមិនចាំបាច់កែកូដ។
// ASSET_BASE_OVERRIDE៖ ទុកទទេ = ប្រើ folder តែមួយជាមួយ index.html របស់ Builder នេះ (folder images/ ស្ថិតក្នុងនោះ)។
// បើរូបនៅកន្លែងផ្សេង ដាក់ URL ពេញ ឧ. "https://USERNAME.github.io/REPO/"  (ត្រូវបញ្ចប់ដោយ /)
const ASSET_BASE_OVERRIDE = "";
// folder រូបទាំងអស់ (ទាក់ទងនឹង ASSET_BASE) — ចង់ប្តូរឈ្មោះ folder សូមកែត្រង់នេះតែមួយកន្លែង
const ASSET_DIRS = { frame:"images/frames/", bg:"images/backgrounds/", cover:"images/covers/", gallery:"images/gallery/", layout:"images/layouts/", seal:"images/seals/" };
// ត្រាមាស (Seal) — ប្រើបានទូទៅ៖ ជ្រើសម្តង ប្រើបានគ្រប់អេក្រង់បើកទាំង ៨ ទាំងមាន និងគ្មានឈុត (Layout) ហើយដូរបានគ្រប់ពេល។
// ទីតាំងរូប៖ images/seals/  (WebP/PNG ថ្លា)។ ដើម្បីបន្ថែមត្រាថ្មី ដាក់ឯកសារក្នុង folder នោះ ហើយបន្ថែមមួយបន្ទាត់ខាងក្រោម។
//   file  = ឈ្មោះឯកសារក្នុង images/seals/ (ប្រយ័ត្នអក្សរធំ/តូច — GitHub Pages ញែកអក្សរធំតូច)
//   size  = ទំហំលំនាំដើម (px) សម្រាប់ស្រោមសំបុត្រ/ចុចបើក (អ្នកប្រើអាចកែទំហំបាន)    under:true = ដាក់ក្រោមឈ្មោះ (ចុចបើក)
const SEAL_BUTTONS = {
  none:{ label:"ប៊ូតុងធម្មតា" },
  seal1:{ label:"ត្រា ១ (ឈូក)",      file:"seal1.webp", size:86 },
  seal2:{ label:"ត្រា ២ (LT Media)", file:"seal2.webp", size:108 },
  seal3:{ label:"ត្រា ៣ (ចិញ្ចៀន)",  file:"seal3.webp", size:86 },
  seal4:{ label:"ត្រា ៤ (បេះដូង)",   file:"seal4.webp", size:150, under:true },
  seal5:{ label:"ត្រា ៥ (ក្បាច់)",    file:"seal5.webp", size:96 },
  seal6:{ label:"ត្រា ៦ (ស្លឹកឈើ)",  file:"seal6.webp", size:96 }
};
const SEAL_BTN_STYLES = ["door","curtain","lock","rings","lotus","heart"];   // អេក្រង់បើកបែបដើម ៦ (ត្រាជំនួសប៊ូតុង)
const SEAL_ALL_STYLES = SEAL_BTN_STYLES.concat(["seal","tap"]);              // ត្រាប្រើបានគ្រប់ ៨ (ស្រោមសំបុត្រ + ចុចបើក ក៏ប្រើដែរ)
const ASSET_VERSION = "6";   // ប្តូរលេខនេះ (2, 3 …) ពេលជំនួសរូបថ្មី ដើម្បីបំបាត់ cache
function assetBase(){
  if(ASSET_BASE_OVERRIDE) return ASSET_BASE_OVERRIDE;
  try{ return new URL("./", location.href).href; }catch(e){ return "./"; }
}
const KBACH_FRAME_STYLES = {   // FRAME: នៅពីលើខ្លឹមសារ ជាប់គែមអេក្រង់
  none:{ label:"គ្មាន" },
  frame1:{ label:"ស៊ុមទី១", file:"frame1.webp", full:true },
  frame2:{ label:"ស៊ុមទី២", file:"frame2.webp", full:true },
  frame3:{ label:"ស៊ុមទី៣", file:"frame3.webp", full:true },
  frame4:{ label:"ស៊ុមទី៤", file:"frame4.webp", full:true },   // full:true = one full-screen picture (like the custom frame) instead of top/bottom halves; supports auto-snap / spread / open
  frame5:{ label:"ស៊ុមទី៥", file:"frame5.webp", full:true },
  custom:{ label:"រូបភាពផ្ទាល់ខ្លួន (JPG / PNG / GIF)" }
};
// ចលនារបស់ស៊ុម (frame1–5) ពេលអូសចុះក្រោម៖ ស៊ុមបាត់បន្តិចម្ដងៗតាមចម្ងាយដែលអូស (ត្រឡប់មកវិញពេលអូសឡើងលើ)។
const FRAME_FX = {
  none:{ label:"ជាប់ជានិច្ច (គ្មានចលនា)" },
  fade:{ label:"រលាយបាត់" },
  slide:{ label:"រុញចេញ (លើឡើងលើ ក្រោមចុះក្រោម)" },
  zoom:{ label:"ពង្រីករួចបាត់" },
  blur:{ label:"ព្រិលរួចបាត់" },
  drift:{ label:"បក់ផ្លុំចេញ" },
  open:{ label:"ពង្រីកចេញសងខាង (ទុកគែមសងខាង)" }
};
const KBACH_BG_STYLES = {      // BACKGROUND: នៅពីក្រោយខ្លឹមសារ ជាប់អេក្រង់
  none:{ label:"គ្មាន" },
  bg1:{ label:"ផ្ទៃទី១", file:"bg1.webp" },
  bg2:{ label:"ផ្ទៃទី២", file:"bg2.webp" },
  bg3:{ label:"ផ្ទៃទី៣", file:"bg3.webp" },
  bg4:{ label:"ផ្ទៃទី៤", file:"bg4.webp" },
  bg5:{ label:"ផ្ទៃទី៥", file:"bg5.webp" },
  custom:{ label:"រូបភាពផ្ទាល់ខ្លួន (JPG / PNG / GIF)" }
};
function kbachPresetUrl(layer, key){
  const m = (layer === "bg") ? KBACH_BG_STYLES : KBACH_FRAME_STYLES;
  if(!Object.prototype.hasOwnProperty.call(m, key) || !m[key].file) return "";
  return (assetBase() + ASSET_DIRS[layer === "bg" ? "bg" : "frame"] + m[key].file + "?v=" + ASSET_VERSION).replace(/'/g, "%27");
}
// ឈ្មោះចាស់ (កូដគូរ) → រូបថ្មី  ដើម្បីឱ្យ draft / backup ចាស់នៅតែដំណើរការ
const KBACH_OLD_FRAME_MAP = { floralcorners:"frame1", leafborder:"frame2", goldline:"frame3", hangflowers:"frame4" };
const KBACH_OLD_BG_MAP = { diagbranch:"bg1", fullwrap:"bg2", onecorner:"bg3", bottomgarland:"bg4", sidebranch:"bg5", scatter:"bg1" };
const KBACH_WM_KEYS = ["diagbranch","fullwrap","onecorner","bottomgarland","sidebranch","scatter"];   // old frame values that are really backgrounds

// ---- Ready-made invitation templates: one click sets colour, fonts, cover animation, frame, gallery layout and
// text animation, and fills EMPTY text fields with sample content. Staff then only add photos, song, map and video. ----
const SAMPLE_NAMES = { km:["សុវណ្ណ","ស្រីល័ក្ខ"], en:["Sovann","Srey Leak"] };

const ocDarkText = c => `.open-cover.oc-s-${c} .oc-guest{color:#fff;opacity:.92;text-shadow:0 1px 8px rgba(0,0,0,.5);}
.open-cover.oc-s-${c} .oc-names{color:#fff;font-weight:700;text-shadow:0 1px 0 rgba(0,0,0,.75),0 2px 0 rgba(0,0,0,.6),0 3px 0 rgba(0,0,0,.45),0 4px 0 rgba(0,0,0,.3),0 8px 18px rgba(0,0,0,.65);}
.open-cover.oc-s-${c} .oc-hint{color:#fff;opacity:.85;text-shadow:0 1px 6px rgba(0,0,0,.55);}
.open-cover.oc-s-${c} .oc-btn{background:#fff;color:var(--ink);box-shadow:0 8px 22px rgba(0,0,0,.4);}`;

const LOTUS_PETALS = [   // [closed angle, open angle, closed scale, layer tint %]
  [-14,-72,.80,40],[-7,-36,.80,40],[0,0,.80,40],[7,36,.80,40],[14,72,.80,40],
  [-10,-54,.86,58],[-3,-18,.86,58],[3,18,.86,58],[10,54,.86,58],
  [-6,-32,.92,76],[0,0,.94,76],[6,32,.92,76]
];

const COVER_STYLES = {
  door:{
    label:"ទ្វារ", finishMs:1500,
    icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="7" height="18" rx="1"/><rect x="13" y="3" width="7" height="18" rx="1"/><path d="M9 12v1.5M15 12v1.5"/></svg>',
    parts:c => ({ behind:'<div class="oc-leaf oc-leaf-l"></div><div class="oc-leaf oc-leaf-r"></div>' }),
    css:`.oc-s-door{background:radial-gradient(ellipse at 50% 50%,color-mix(in srgb,var(--accent-2) 45%,var(--bg)) 0%,var(--bg) 75%);perspective:1800px;}
.oc-leaf{position:absolute;top:0;bottom:0;width:50%;z-index:2;background:linear-gradient(90deg,color-mix(in srgb,var(--accent-1) 68%,#000),var(--accent-1) 42%,color-mix(in srgb,var(--accent-1) 78%,#000));box-shadow:inset 0 0 0 5px color-mix(in srgb,var(--accent-2) 55%,transparent),inset 0 0 70px rgba(0,0,0,.4);transition:transform 1.25s cubic-bezier(.66,0,.24,1);}
.oc-leaf::before{content:"";position:absolute;inset:7% 11% 9%;border:2px solid color-mix(in srgb,var(--accent-2) 62%,transparent);border-radius:3px;box-shadow:inset 0 0 26px rgba(0,0,0,.28),0 0 0 1px rgba(0,0,0,.25);}
.oc-leaf::after{content:"";position:absolute;top:76%;width:9px;height:96px;margin-top:-48px;border-radius:5px;background:linear-gradient(90deg,color-mix(in srgb,var(--accent-2) 60%,#fff),var(--accent-2) 55%,color-mix(in srgb,var(--accent-2) 70%,#000));box-shadow:0 3px 8px rgba(0,0,0,.45);}
.oc-leaf-l{left:0;transform-origin:0 50%;}
.oc-leaf-l::after{right:14px;}
.oc-leaf-r{right:0;transform-origin:100% 50%;}
.oc-leaf-r::after{left:14px;}
.open-cover.opening .oc-leaf-l{transform:rotateY(-112deg);}
.open-cover.opening .oc-leaf-r{transform:rotateY(112deg);}
${ocDarkText("door")}`
  },
  curtain:{
    label:"វាំងនន", finishMs:1800,
    icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18"/><path d="M5 4c0 6-1 12-2 16h6c-1-4-2-10-2-16"/><path d="M19 4c0 6 1 12 2 16h-6c1-4 2-10 2-16"/></svg>',
    parts:c => ({ behind:'<div class="oc-drape oc-drape-l"></div><div class="oc-drape oc-drape-r"></div><div class="oc-valance"></div>' }),
    css:`.oc-s-curtain{background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--accent-2) 40%,var(--bg)) 0%,var(--bg) 72%);}
.oc-drape{position:absolute;top:0;bottom:0;width:50.4%;z-index:2;background:repeating-linear-gradient(90deg,rgba(0,0,0,.34) 0,rgba(0,0,0,0) 15px,rgba(255,255,255,.13) 30px,rgba(0,0,0,.34) 46px),linear-gradient(180deg,color-mix(in srgb,var(--accent-1) 88%,#fff) 0%,var(--accent-1) 40%,color-mix(in srgb,var(--accent-1) 62%,#000) 100%);transition:transform 1.6s cubic-bezier(.62,0,.28,1);}
.oc-drape::after{content:"";position:absolute;left:0;right:0;bottom:0;height:12px;background:repeating-linear-gradient(90deg,var(--accent-2) 0 3px,transparent 3px 7px);}
.oc-drape-l{left:0;transform-origin:0 50%;}
.oc-drape-r{right:0;transform-origin:100% 50%;}
.open-cover.opening .oc-drape{transform:scaleX(.15);}
.oc-valance{position:absolute;top:0;left:0;right:0;height:58px;z-index:3;background:linear-gradient(180deg,color-mix(in srgb,var(--accent-1) 60%,#000),var(--accent-1));border-bottom:4px solid var(--accent-2);box-shadow:0 6px 16px rgba(0,0,0,.4);}
.oc-valance::after{content:"";position:absolute;left:0;right:0;top:100%;height:20px;background:radial-gradient(circle at 22px 0,var(--accent-1) 20px,transparent 21px) 0 0/44px 20px repeat-x;filter:drop-shadow(0 4px 3px rgba(0,0,0,.3));}
${ocDarkText("curtain")}`
  },
  lock:{
    label:"សោ", finishMs:1750,
    icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    parts:c => ({
      behind:'<div class="oc-half oc-half-t"></div><div class="oc-half oc-half-b"></div>',
      top:'<div class="oc-lockbox"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="10" y="22" width="28" height="20" rx="4" fill="currentColor" fill-opacity=".15"/><path class="oc-shackle" d="M16 22v-6a8 8 0 0 1 16 0v6"/><circle cx="24" cy="31" r="2.6" fill="currentColor" stroke="none"/><path d="M24 33v4"/></svg></div>'
    }),
    css:`.oc-half{position:absolute;left:0;right:0;height:50.4%;z-index:1;background:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px) 0 0/34px 34px,linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px) 0 0/34px 34px,color-mix(in srgb,var(--accent-1) 26%,#080a0f);transition:transform .95s cubic-bezier(.72,0,.28,1) .6s;}
.oc-half-t{top:0;}
.oc-half-b{bottom:0;}
.oc-half::after{content:"";position:absolute;left:0;right:0;height:2px;background:color-mix(in srgb,var(--accent-2) 45%,#fff);box-shadow:0 0 14px color-mix(in srgb,var(--accent-2) 45%,#fff);opacity:.85;}
.oc-half-t::after{bottom:0;}
.oc-half-b::after{top:0;}
.open-cover.opening .oc-half-t{transform:translateY(-101%);}
.open-cover.opening .oc-half-b{transform:translateY(101%);}
.oc-lockbox{--lk:color-mix(in srgb,var(--accent-2) 45%,#fff);width:116px;height:116px;margin:0 0 26px;border-radius:50%;border:3px solid var(--lk);color:var(--lk);display:grid;place-items:center;box-shadow:0 0 0 8px rgba(255,255,255,.05),0 0 30px color-mix(in srgb,var(--lk) 50%,transparent);transition:border-color .3s ease,color .3s ease,box-shadow .3s ease,opacity .35s ease .62s;animation:oc-led 2.4s ease-in-out infinite;}
.oc-lockbox svg{width:56px;height:56px;overflow:visible;}
.oc-shackle{transition:transform .5s cubic-bezier(.3,1.5,.5,1);transform-box:fill-box;transform-origin:0 100%;}
.open-cover.opening .oc-lockbox{border-color:#3ddc84;color:#3ddc84;box-shadow:0 0 0 8px rgba(61,220,132,.12),0 0 36px rgba(61,220,132,.7);opacity:0;animation:none;}
.open-cover.opening .oc-shackle{transform:translateY(-5px) rotate(-38deg);}
@keyframes oc-led{0%,100%{box-shadow:0 0 0 8px rgba(255,255,255,.05),0 0 22px color-mix(in srgb,var(--lk) 40%,transparent);}50%{box-shadow:0 0 0 8px rgba(255,255,255,.08),0 0 38px color-mix(in srgb,var(--lk) 75%,transparent);}}
${ocDarkText("lock")}`
  },
  rings:{
    label:"ចិញ្ចៀន", finishMs:1900,
    icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="15" r="5.5"/><circle cx="15.5" cy="15" r="5.5"/><path d="M12 2l1 2.2 2.2 1-2.2 1L12 8.4l-1-2.2L8.8 5.2l2.2-1z"/></svg>',
    parts:c => ({ mid:'<div class="oc-rings"><i class="oc-ring oc-ring-a"></i><i class="oc-ring oc-ring-b"></i><span class="oc-rspark">&#10022;</span></div>' }),
    css:`.oc-s-rings{background:radial-gradient(ellipse at 50% 42%,color-mix(in srgb,var(--accent-2) 22%,transparent) 0%,transparent 62%),var(--bg);}
.oc-rings{position:relative;width:210px;height:112px;margin:8px auto 34px;transition:transform .7s ease 1.15s,opacity .5s ease 1.3s;animation:oc-rglow 2.6s ease-in-out infinite;}
@keyframes oc-rglow{0%,100%{filter:drop-shadow(0 6px 10px rgba(0,0,0,.22));}50%{filter:drop-shadow(0 6px 18px color-mix(in srgb,var(--accent-2) 55%,transparent));}}
.oc-ring{position:absolute;top:4px;width:104px;height:104px;border-radius:50%;background:conic-gradient(from 30deg,var(--c1),#fff 18%,var(--c1) 38%,var(--c2) 62%,#fff 80%,var(--c1));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 11px),#000 calc(100% - 10px));mask:radial-gradient(farthest-side,transparent calc(100% - 11px),#000 calc(100% - 10px));transition:transform 1s cubic-bezier(.5,0,.2,1);}
.oc-ring-a{left:0;--c1:color-mix(in srgb,var(--accent-1) 80%,#fff);--c2:var(--accent-1);}
.oc-ring-b{right:0;--c1:color-mix(in srgb,var(--accent-2) 65%,#fff);--c2:var(--accent-2);}
.open-cover.opening .oc-ring-a{transform:translateX(34px) rotate(140deg);}
.open-cover.opening .oc-ring-b{transform:translateX(-34px) rotate(-140deg);}
.oc-rspark{position:absolute;left:50%;top:-14px;margin-left:-15px;font-size:30px;line-height:1;color:var(--accent-1);opacity:0;transform:scale(.2) rotate(-40deg);transition:opacity .4s ease .75s,transform .6s cubic-bezier(.3,1.6,.5,1) .75s;}
.open-cover.opening .oc-rspark{opacity:1;transform:scale(1) rotate(0);}
.open-cover.opening .oc-rings{transform:scale(1.5);opacity:0;animation:none;}
@media(max-height:640px){.oc-rings{transform:scale(.8);margin-bottom:14px;}}`
  },
  lotus:{
    label:"ផ្កាឈូក", finishMs:1900,
    icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20c-3-2-4-6-3-10 1 2 2 3 3 4 1-1 2-2 3-4 1 4 0 8-3 10z"/><path d="M12 20c-5 0-8-3-9-7 3 0 5 1 6.5 3"/><path d="M12 20c5 0 8-3 9-7-3 0-5 1-6.5 3"/></svg>',
    parts:c => ({ mid:'<div class="oc-lotus">' + LOTUS_PETALS.map(pt => `<svg class="oc-petal" viewBox="0 0 64 118" aria-hidden="true" style="--a0:${pt[0]}deg;--a1:${pt[1]}deg;--s0:${pt[2]};--tint:${pt[3]}%"><path d="M32 117C4 92 4 34 32 1C60 34 60 92 32 117Z"/></svg>`).join("") + '<b class="oc-core"></b><em class="oc-water"></em></div>' }),
    css:`.oc-s-lotus{background:radial-gradient(ellipse at 50% 46%,color-mix(in srgb,var(--accent-2) 24%,transparent) 0%,transparent 60%),var(--bg);}
.oc-lotus{position:relative;width:250px;height:200px;margin:4px auto 24px;transition:transform 1s cubic-bezier(.6,0,.3,1) 1s,opacity .6s ease 1.5s;}
.oc-petal{position:absolute;left:50%;bottom:16px;width:64px;height:118px;margin-left:-32px;transform-origin:50% 100%;transform:rotate(var(--a0)) scale(var(--s0));transition:transform 1.05s cubic-bezier(.3,1.25,.4,1);overflow:visible;}
.oc-petal path{fill:color-mix(in srgb,var(--accent-1) var(--tint),#fff);stroke:rgba(255,255,255,.75);stroke-width:1.5;}
.open-cover.opening .oc-petal{transform:rotate(var(--a1)) scale(1);}
.oc-core{position:absolute;left:50%;bottom:14px;width:40px;height:40px;margin-left:-20px;border-radius:50%;background:radial-gradient(circle,#fff6cf 0%,var(--accent-2) 70%);box-shadow:0 0 30px color-mix(in srgb,var(--accent-2) 80%,transparent);opacity:0;transform:scale(.3);transition:opacity .6s ease .5s,transform .8s ease .5s;}
.open-cover.opening .oc-core{opacity:1;transform:scale(1);}
.open-cover.opening .oc-lotus{transform:scale(7);opacity:0;}
.oc-water{position:absolute;left:6%;right:6%;bottom:0;height:22px;border-radius:50%;border:2px solid color-mix(in srgb,var(--accent-1) 35%,transparent);}
@media(max-height:640px){.oc-lotus{transform-origin:50% 100%;height:170px;}}`
  },
  heart:{
    label:"បេះដូង", finishMs:1900,
    icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21C5 15.5 3 11.5 3 8.500a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 3-2 7-9 12.5z"/><path d="M12 6.5 10 10l3 2.500-2 4"/></svg>',
    parts:c => {
      const hs = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M50 86C10 56 2 34 2 22 2 10 12 2 24 2c10 0 20 6 26 16C56 8 66 2 76 2c12 0 22 8 22 20 0 12-8 34-48 64Z"/></svg>';
      return { mid:'<div class="oc-heart"><i class="oc-hglow"></i><div class="oc-hbeat"><div class="oc-hh oc-hh-l">' + hs + '</div><div class="oc-hh oc-hh-r">' + hs + '</div></div><u class="oc-hp">&#9829;</u><u class="oc-hp">&#9829;</u><u class="oc-hp">&#9829;</u><u class="oc-hp">&#9829;</u><u class="oc-hp">&#9829;</u></div>' };
    },
    css:`.oc-s-heart{background:radial-gradient(ellipse at 50% 42%,color-mix(in srgb,var(--accent-2) 20%,transparent) 0%,transparent 62%),var(--bg);}
.oc-heart{position:relative;width:170px;height:153px;margin:4px auto 32px;transition:transform .7s ease 1.15s,opacity .5s ease 1.3s;}
.oc-hglow{position:absolute;inset:-30%;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--accent-2) 45%,transparent) 0%,transparent 65%);opacity:0;transition:opacity .6s ease .35s;}
.open-cover.opening .oc-hglow{opacity:1;}
.oc-hbeat{position:absolute;inset:0;animation:oc-beat 1.5s ease-in-out infinite;}
@keyframes oc-beat{0%,56%,100%{transform:scale(1);}14%{transform:scale(1.09);}28%{transform:scale(1);}42%{transform:scale(1.06);}}
.oc-hh{position:absolute;inset:0;transition:transform .95s cubic-bezier(.5,0,.2,1),opacity .6s ease .5s;}
.oc-hh svg{width:100%;height:100%;display:block;overflow:visible;}
.oc-hh path{fill:var(--accent-1);stroke:var(--accent-2);stroke-width:2.5;stroke-linejoin:round;}
.oc-hh-l{clip-path:polygon(0 0,50% 0,46% 20%,54% 40%,47% 60%,53% 80%,50% 100%,0 100%);transform-origin:50% 100%;}
.oc-hh-r{clip-path:polygon(50% 0,100% 0,100% 100%,50% 100%,53% 80%,47% 60%,54% 40%,46% 20%);transform-origin:50% 100%;}
.open-cover.opening .oc-hbeat{animation:none;}
.open-cover.opening .oc-hh-l{transform:translateX(-58%) rotate(-16deg);opacity:0;}
.open-cover.opening .oc-hh-r{transform:translateX(58%) rotate(16deg);opacity:0;}
.oc-hp{position:absolute;left:50%;top:50%;margin:-9px 0 0 -9px;font-size:18px;line-height:1;text-decoration:none;color:var(--accent-1);opacity:0;transform:translate(0,0) scale(.3);transition:transform .9s cubic-bezier(.2,.8,.3,1) .35s,opacity .9s ease .35s;}
.oc-hp:nth-of-type(1){--x:-84px;--y:-62px;}
.oc-hp:nth-of-type(2){--x:80px;--y:-70px;}
.oc-hp:nth-of-type(3){--x:-96px;--y:22px;}
.oc-hp:nth-of-type(4){--x:92px;--y:30px;}
.oc-hp:nth-of-type(5){--x:0;--y:-96px;}
.open-cover.opening .oc-hp{opacity:.95;transform:translate(var(--x),var(--y)) scale(1);}
.open-cover.opening .oc-heart{transform:scale(1.4);opacity:0;}
@media(max-height:640px){.oc-heart{transform:scale(.78);margin-bottom:6px;}.open-cover.opening .oc-heart{transform:scale(1.1);}}`
  }
};

// ---------------------------------------------------------------------
// PICTURE MODE for the opening screens (door · curtain · rings · lotus · heart).
// Put the pictures in  images/open/<colour>/  (or images/open/ for pictures shared by all colours) — .webp or .png. When ALL required pictures of a screen are there, that screen is drawn from
// the pictures (code only moves them: swing / slide / fade / zoom). Until then the old drawn version is used, so nothing breaks.
//   door     door-left · door-right                      (two leaves, each fills half the screen, opaque)
//   curtain  curtain-left · curtain-right  [+ curtain-top = valance, optional]
//   rings    rings-a | rings-b                           (transparent)
//   lotus    lotus-closed · lotus-open                   (transparent, SAME canvas size and position)
//   heart    heart-a | heart-b                           (transparent)
// ---------------------------------------------------------------------
const COVER_IMG_DIR = "images/open/";
// Two versions of the heart and of the rings were supplied — change the name here to switch ("heart-a" | "heart-b" , "rings-a" | "rings-b").
const COVER_IMG_PICK = { heart:"heart-a", rings:"rings-a" };
// COLOUR SETS: images/open/<colour>/<file>.webp  (a file that is missing in a colour folder is taken from images/open/ itself — e.g. the lotus and rings-b are the same for every colour).
const COVER_VARIANTS = ["red", "green", "blue", "purple", "brown", "black"];
// which colour set goes with which theme (a theme not listed here is matched by its accent colour; anything else falls back to red)
const COVER_VARIANT_OF_THEME = {
  rose:"red", ruby:"red", burgundy:"red", terracotta:"red", coral:"red", blush:"red", rosegold:"red",
  emerald:"green", sage:"green", teal:"green",
  royal:"blue", sky:"blue", dustyblue:"blue",
  lavender:"purple", plum:"purple",
  gold:"brown", mocha:"brown",
  minimal:"black", charcoal:"black"
};
const COVER_VARIANT_HUE = { red:0, green:150, blue:220, purple:285, brown:28 };
function coverVariantOf_(s){
  const th = s && s.theme;
  if(th && Object.prototype.hasOwnProperty.call(COVER_VARIANT_OF_THEME, th)) return COVER_VARIANT_OF_THEME[th];
  try{
    const hex = String((THEMES[th] || {}).accent1 || "").replace("#", "");
    if(/^[0-9a-fA-F]{6}$/.test(hex)){
      const r = parseInt(hex.slice(0,2),16)/255, g = parseInt(hex.slice(2,4),16)/255, b = parseInt(hex.slice(4,6),16)/255;
      const mx = Math.max(r,g,b), mn = Math.min(r,g,b), df = mx - mn;
      if(df < 0.08) return "black";
      let h = mx === r ? ((g - b) / df) % 6 : (mx === g ? (b - r) / df + 2 : (r - g) / df + 4);
      h = ((h * 60) + 360) % 360;
      let best = "red", bd = 999;
      Object.keys(COVER_VARIANT_HUE).forEach(k => { const dd = Math.min(Math.abs(h - COVER_VARIANT_HUE[k]), 360 - Math.abs(h - COVER_VARIANT_HUE[k])); if(dd < bd){ bd = dd; best = k; } });
      return best;
    }
  }catch(e){}
  return "red";
}
const COVER_IMG = {
  door:   { req:{ left:"door-left", right:"door-right" }, opt:{} },
  curtain:{ req:{ left:"curtain-left", right:"curtain-right" }, opt:{ top:"curtain-top" } },
  rings:  { req:{ main:COVER_IMG_PICK.rings }, opt:{} },
  lotus:  { req:{ closed:"lotus-closed", open:"lotus-open" }, opt:{} },
  heart:  { req:{ main:COVER_IMG_PICK.heart }, opt:{} }
};
const coverImgUrls = {};   // style -> colour ("" = images/open/ itself) -> { left:url, right:url … } — only when every required picture exists
const coverImgSeen_ = {};
function coverImgUrl_(path, ext){ return (assetBase() + COVER_IMG_DIR + path + "." + ext + "?v=" + ASSET_VERSION).replace(/'/g, "%27"); }
function coverImgExists_(url){   // a cheap HEAD request (the picture itself is not downloaded); falls back to loading it when HEAD is not possible (file://)
  if(coverImgSeen_[url]) return coverImgSeen_[url];
  return coverImgSeen_[url] = new Promise(resolve => {
    const viaImage = () => { const im = new Image(); im.onload = () => resolve(true); im.onerror = () => resolve(false); im.src = url; };
    if(typeof fetch !== "function" || /^file:/.test(location.protocol)){ viaImage(); return; }
    fetch(url, { method:"HEAD", cache:"no-store" }).then(r => {
      const ct = r.headers.get("content-type") || "";
      resolve(!!r.ok && (!ct || /image/i.test(ct)));
    }).catch(viaImage);
  });
}
async function coverImgFind_(variant, name){   // url of  <variant>/<name>.webp|png , else  <name>.webp|png , else ""
  const dirs = variant ? [variant + "/", ""] : [""];
  for(const dir of dirs) for(const ext of ["webp", "png"]){
    const u = coverImgUrl_(dir + name, ext);
    if(await coverImgExists_(u)) return u;
  }
  return "";
}
function probeCoverImages(){   // promise: true when something changed (so the preview should be redrawn)
  const jobs = [];
  Object.keys(COVER_IMG).forEach(key => {
    ["", ...COVER_VARIANTS].forEach(variant => jobs.push((async () => {
      const c = COVER_IMG[key], urls = {}, ks = Object.keys(c.req);
      const got = await Promise.all(ks.map(k => coverImgFind_(variant, c.req[k])));
      const before = JSON.stringify((coverImgUrls[key] || {})[variant] || null);
      if(got.some(u => !u)){ if(coverImgUrls[key]) delete coverImgUrls[key][variant]; return before !== "null"; }
      ks.forEach((k, i) => { urls[k] = got[i]; });
      for(const k of Object.keys(c.opt)){ const u = await coverImgFind_(variant, c.opt[k]); if(u) urls[k] = u; }
      (coverImgUrls[key] = coverImgUrls[key] || {})[variant] = urls;
      return before !== JSON.stringify(urls);
    })()));
  });
  jobs.push(probeCoverDeco_());
  return Promise.all(jobs).then(r => r.some(Boolean)).catch(() => false);
}
function coverImgFor_(key, s){   // pictures for this screen in the colour of the theme (else red, else any colour, else images/open/)
  const m = coverImgUrls[key]; if(!m) return null;
  const order = [coverVariantOf_(s), "red", ""].concat(COVER_VARIANTS);
  for(const v of order) if(m[v]) return m[v];
  return null;
}
// ---- cover decoration (frame + background) for the screens that only show one small object: rings · lotus · heart · envelope (seal) · tap ----
// images/open/<colour>/cover-frame.webp   full-screen frame, transparent centre (portrait ~1080x1920)
// images/open/<colour>/cover-bg.webp      full-screen background (portrait ~1080x1920)
// (or images/open/cover-frame.webp / cover-bg.webp for ALL colours). Without them the cover shows the frame / background chosen for the invitation (Style tab).
const COVER_DECO_STYLES = ["rings", "lotus", "heart", "seal", "tap"];
const COVER_DECO = { frame:"cover-frame", bg:"cover-bg" };
const coverDecoUrls = {};   // colour ("" = images/open/ itself) -> { frame:url, bg:url }
function coverDecoFor_(s){
  const m = coverDecoUrls, v = coverVariantOf_(s);
  const o = m[v] && (m[v].frame || m[v].bg) ? m[v] : (m[""] && (m[""].frame || m[""].bg) ? m[""] : null);
  return o;
}
function probeCoverDeco_(){
  return Promise.all(["", ...COVER_VARIANTS].map(async variant => {
    const o = {};
    for(const k of Object.keys(COVER_DECO)){ const u = await coverImgFind_(variant, COVER_DECO[k]); if(u) o[k] = u; }
    const before = JSON.stringify(coverDecoUrls[variant] || null), after = JSON.stringify(Object.keys(o).length ? o : null);
    if(after === "null") delete coverDecoUrls[variant]; else coverDecoUrls[variant] = o;
    return before !== after;
  })).then(r => r.some(Boolean));
}
// ---------------------------------------------------------------------
// BLOCK FRAMES — a four-corner frame that goes around EACH information block (welcome message · dress colours · location · contact · gift/KHQR),
// like the flower corners of l5, but from one ordinary frame picture (corners + edges, centre transparent).
// The SAME picture is also the frame of the cover screen (before the invitation is opened) — one picture, two jobs. Only when no layout is chosen.
// Pictures: images/blockframes/frame-lN.webp (or .png). A frame shows up in the Style tab by itself once its file exists.
//   iw     = width of the picture file in pixels (used to draw the same frame full-screen on the cover)
//   slice  = [top, right, bottom, left] — size in PICTURE pixels of the corner pieces (what is cut off each side; the rest of each side is the edge that is stretched/tiled)
//   w      = width (CSS px, phone, at 100%) the LEFT corner piece is drawn at; the other sides keep the same proportion
//   pad    = space (px) kept free inside the block so the text does not touch the frame
//   repeat = "round" tiles the edge piece (patterns) | "stretch" stretches it (plain lines)
// A block that is too small for its frame makes the whole frame shrink (the browser does this) so the corners never overlap.
// ---------------------------------------------------------------------
const BLOCK_FRAME_DIR = "images/blockframes/";
const BLOCK_FRAMES = {
  fl1:{ label:"ស៊ុម l1", file:"frame-l1", iw:648, slice:[198,198,198,198], w:54, pad:34, repeat:"round" },
  fl2:{ label:"ស៊ុម l2", file:"frame-l2", iw:648, slice:[114,114,114,114], w:40, pad:26, repeat:"round" },
  fl3:{ label:"ស៊ុម l3", file:"frame-l3", iw:648, slice:[144,144,144,144], w:38, pad:30, repeat:"round" },
  fl4:{ label:"ស៊ុម l4", file:"frame-l4", iw:648, slice:[348,315,396,315], w:100, pad:36, repeat:"round" },
  fl5:{ label:"ស៊ុម l5", file:"frame-l5", iw:648, slice:[324,105,345,105], w:34, pad:22, repeat:"stretch" },
  fl6:{ label:"ស៊ុម l6", file:"frame-l6", iw:648, slice:[198,198,198,198], w:54, pad:34, repeat:"round" },   // no picture yet — these numbers are a guess, tune them when the picture is added
  fl7:{ label:"ស៊ុម l7", file:"frame-l7", iw:648, slice:[120,120,120,120], w:42, pad:28, repeat:"round" },
  fl8:{ label:"ស៊ុម l8", file:"frame-l8", iw:648, slice:[345,315,396,315], w:100, pad:36, repeat:"round" },
  fl9:{ label:"ស៊ុម l9", file:"frame-l9", iw:648, slice:[204,204,204,204], w:58, pad:40, repeat:"round" },
  fl10:{ label:"ស៊ុម l10", file:"frame-l10", iw:648, slice:[198,198,198,198], w:58, pad:40, repeat:"round" },
  fl11:{ label:"ស៊ុម l11", file:"frame-l11", iw:648, slice:[198,198,198,198], w:54, pad:34, repeat:"round" },   // no picture yet — these numbers are a guess, tune them when the picture is added
  fl12:{ label:"ស៊ុម l12", file:"frame-l12", iw:648, slice:[198,198,198,198], w:54, pad:34, repeat:"round" },   // no picture yet — these numbers are a guess, tune them when the picture is added
  fl13:{ label:"ស៊ុម l13", file:"frame-l13", iw:1152, slice:[342,576,343,576], w:120, pad:40, repeat:"round" },
  fl14:{ label:"ស៊ុម l14", file:"frame-l14", iw:1152, slice:[354,576,355,576], w:120, pad:40, repeat:"round" },
  fl15:{ label:"ស៊ុម l15", file:"frame-l15", iw:1152, slice:[346,576,346,576], w:120, pad:40, repeat:"round" }
};
const blockFrameUrls = {};   // key -> url of the picture, only for the files that exist
function blockFrameUrl_(k){
  if(blockFrameUrls[k]) return blockFrameUrls[k];
  return (assetBase() + BLOCK_FRAME_DIR + BLOCK_FRAMES[k].file + ".webp?v=" + ASSET_VERSION).replace(/'/g, "%27");
}
async function blockFrameFind_(name){
  for(const ext of ["webp", "png"]){
    const u = (assetBase() + BLOCK_FRAME_DIR + name + "." + ext + "?v=" + ASSET_VERSION).replace(/'/g, "%27");
    if(await coverImgExists_(u)) return u;
  }
  return "";
}
function probeBlockFrames(){   // promise: true when the list of available frames changed
  return Promise.all(Object.keys(BLOCK_FRAMES).map(async k => {
    const u = await blockFrameFind_(BLOCK_FRAMES[k].file);
    const before = blockFrameUrls[k] || "";
    if(u) blockFrameUrls[k] = u; else delete blockFrameUrls[k];
    return before !== u;
  })).then(r => r.some(Boolean)).catch(() => false);
}
const COVER_IMG_STYLES = {
  door:{
    parts:(c, u) => ({ behind:'<div class="oc-leaf oc-leaf-l"></div><div class="oc-leaf oc-leaf-r"></div>' }),
    css:(u) => `.oc-s-door{background:radial-gradient(ellipse at 50% 50%,color-mix(in srgb,var(--accent-2) 45%,var(--bg)) 0%,var(--bg) 75%);perspective:1800px;}
.oc-leaf{position:absolute;top:0;bottom:0;width:50%;z-index:2;background-repeat:no-repeat;background-size:cover;background-position:center;will-change:transform;transition:transform 1.25s cubic-bezier(.66,0,.24,1);}
.oc-leaf-l{left:0;transform-origin:0 50%;background-image:url('${u.left}');}
.oc-leaf-r{right:0;transform-origin:100% 50%;background-image:url('${u.right}');}
.open-cover.opening .oc-leaf-l{transform:rotateY(-112deg);}
.open-cover.opening .oc-leaf-r{transform:rotateY(112deg);}
${ocDarkText("door")}`
  },
  curtain:{
    parts:(c, u) => ({ behind:'<div class="oc-drape oc-drape-l"></div><div class="oc-drape oc-drape-r"></div>' + (u.top ? '<img class="oc-valance-img" src="' + u.top + '" alt="" decoding="async">' : '') }),
    css:(u) => `.oc-s-curtain{background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--accent-2) 40%,var(--bg)) 0%,var(--bg) 72%);}
.oc-drape{position:absolute;top:0;bottom:0;width:50.4%;z-index:2;background-repeat:no-repeat;background-size:100% 100%;will-change:transform;transition:transform 1.6s cubic-bezier(.62,0,.28,1);}
.oc-drape-l{left:0;transform-origin:0 50%;background-image:url('${u.left}');}
.oc-drape-r{right:0;transform-origin:100% 50%;background-image:url('${u.right}');}
.open-cover.opening .oc-drape{transform:scaleX(.15);}
.oc-valance-img{position:absolute;top:0;left:0;width:100%;height:auto;z-index:3;pointer-events:none;display:block;}
${ocDarkText("curtain")}`
  },
  rings:{
    parts:(c, u) => ({ mid:'<div class="oc-rimg"><img src="' + u.main + '" alt="" decoding="async"></div>' }),
    css:(u) => `.oc-s-rings{background:radial-gradient(ellipse at 50% 42%,color-mix(in srgb,var(--accent-2) 22%,transparent) 0%,transparent 62%),var(--bg);}
.oc-rimg{width:min(74vw,320px);margin:8px auto 30px;transition:transform .7s ease 1.15s,opacity .5s ease 1.3s;animation:oc-rimg-glow 2.6s ease-in-out infinite;}
.oc-rimg img{display:block;width:100%;height:auto;}
@keyframes oc-rimg-glow{0%,100%{filter:drop-shadow(0 6px 10px rgba(0,0,0,.22));}50%{filter:drop-shadow(0 6px 18px color-mix(in srgb,var(--accent-2) 55%,transparent));}}
.open-cover.opening .oc-rimg{transform:scale(1.5);opacity:0;animation:none;}
@media(max-height:640px){.oc-rimg{width:min(56vw,240px);margin-bottom:14px;}}
@media(prefers-reduced-motion:reduce){.oc-rimg{animation:none;}}`
  },
  lotus:{
    parts:(c, u) => ({ mid:'<div class="oc-limg"><img class="oc-limg-c" src="' + u.closed + '" alt="" decoding="async"><img class="oc-limg-o" src="' + u.open + '" alt="" decoding="async"></div>' }),
    css:(u) => `.oc-s-lotus{background:radial-gradient(ellipse at 50% 46%,color-mix(in srgb,var(--accent-2) 24%,transparent) 0%,transparent 60%),var(--bg);}
.oc-limg{position:relative;width:min(74vw,320px);margin:4px auto 24px;transition:transform 1s cubic-bezier(.6,0,.3,1) 1s,opacity .6s ease 1.5s;}
.oc-limg img{display:block;width:100%;height:auto;}
.oc-limg .oc-limg-o{position:absolute;left:0;top:0;opacity:0;transition:opacity .9s ease .25s;}
.oc-limg .oc-limg-c{transition:opacity .9s ease .25s;}
.open-cover.opening .oc-limg .oc-limg-c{opacity:0;}
.open-cover.opening .oc-limg .oc-limg-o{opacity:1;}
.open-cover.opening .oc-limg{transform:scale(7);opacity:0;}
@media(max-height:640px){.oc-limg{width:min(56vw,240px);transform-origin:50% 100%;}}`
  },
  heart:{
    parts:(c, u) => ({ mid:'<div class="oc-himg"><i class="oc-hglow"></i><img src="' + u.main + '" alt="" decoding="async"></div>' }),
    css:(u) => `.oc-s-heart{background:radial-gradient(ellipse at 50% 42%,color-mix(in srgb,var(--accent-2) 20%,transparent) 0%,transparent 62%),var(--bg);}
.oc-himg{position:relative;width:min(60vw,250px);margin:4px auto 28px;transition:transform .7s ease 1.15s,opacity .5s ease 1.3s;}
.oc-himg img{position:relative;display:block;width:100%;height:auto;animation:oc-himg-beat 1.5s ease-in-out infinite;}
@keyframes oc-himg-beat{0%,56%,100%{transform:scale(1);}14%{transform:scale(1.09);}28%{transform:scale(1);}42%{transform:scale(1.06);}}
.oc-himg .oc-hglow{position:absolute;inset:-30%;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--accent-2) 45%,transparent) 0%,transparent 65%);opacity:0;transition:opacity .6s ease .35s;}
.open-cover.opening .oc-himg .oc-hglow{opacity:1;}
.open-cover.opening .oc-himg img{animation:none;}
.open-cover.opening .oc-himg{transform:scale(1.4);opacity:0;}
@media(max-height:640px){.oc-himg{width:min(46vw,190px);margin-bottom:6px;}}
@media(prefers-reduced-motion:reduce){.oc-himg img{animation:none;}}`
  }
};

const OC_BASE_CSS = `
.open-cover{position:fixed;inset:0;z-index:300;overflow:hidden;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.open-cover.finish{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .6s ease,visibility .6s;}
.oc-inner{position:relative;z-index:5;height:100%;max-width:440px;margin:0 auto;padding:28px 24px;display:flex;flex-direction:column;align-items:center;justify-content:center;}
.oc-fade{transition:opacity .35s ease,transform .35s ease;}
.open-cover.opening .oc-fade{opacity:0 !important;transform:translateY(-6px);pointer-events:none;}
.oc-guest{margin:0 0 12px;font-size:15px;color:var(--ink);opacity:.85;line-height:1.7;}
.oc-guest span{font-family:var(--body-font-en);font-style:italic;opacity:.8;}
.oc-names{font-size:clamp(28px,8vw,44px);line-height:1.5;margin:0 0 28px;}
.oc-btn{border:none;cursor:pointer;background:var(--accent-1);color:#fff;border-radius:999px;padding:14px 30px;display:inline-flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 8px 22px color-mix(in srgb,var(--accent-1) 35%,transparent);font-family:var(--body-font);animation:oc-pulse 2.6s ease-in-out infinite;}
.open-cover.opening .oc-btn{animation:none;}
.oc-btn .oc-km{font-size:16px;font-weight:600;line-height:1.6;}
.oc-btn .oc-en{font-size:12.5px;opacity:.9;font-family:var(--body-font-en);font-style:italic;}
.oc-hint{margin:18px 0 0;font-size:13px;color:var(--ink);opacity:.65;line-height:1.7;}
.oc-hint span{font-family:var(--body-font-en);font-style:italic;display:block;}
.oc-hint + .oc-hint{margin-top:8px;}
.oc-btn:focus-visible,.music-btn:focus-visible{outline:2px solid var(--accent-2);outline-offset:3px;}
body.oc-noscroll{overflow:hidden;}
@keyframes oc-pulse{0%,100%{transform:scale(1);}50%{transform:scale(1.045);}}
@media(prefers-reduced-motion:reduce){.open-cover *,.open-cover.finish{transition:none !important;animation:none !important;}}
`;

const MUSIC_BTN_CSS = `
.music-dock{position:fixed;right:16px;bottom:calc(var(--lt-bar-h,0px) + 18px);z-index:100;display:flex;align-items:center;pointer-events:none;}
.music-dock .music-btn{bottom:auto !important;}   /* the trial page's own CSS moves .music-btn with bottom:...; keep the button inside the dock so it stays next to its title */
.music-btn{pointer-events:auto;position:relative;z-index:2;flex:0 0 56px;box-sizing:border-box;width:56px;height:56px;padding:0;border-radius:50%;border:2.5px solid var(--accent-1);color:var(--accent-1);cursor:pointer;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;
  background:radial-gradient(circle at center,transparent 0 17%,color-mix(in srgb, var(--accent-1) 30%, transparent) 17.5% 18.5%,transparent 19% 32%,color-mix(in srgb, var(--accent-1) 15%, transparent) 32.5% 33.5%,transparent 34% 45%,color-mix(in srgb, var(--accent-1) 15%, transparent) 45.5% 46.5%,transparent 47%),conic-gradient(from 20deg,color-mix(in srgb, var(--accent-1) 12%, var(--ctl-bg, var(--card))) 0 22%,var(--ctl-bg, var(--card)) 22% 50%,color-mix(in srgb, var(--accent-1) 12%, var(--ctl-bg, var(--card))) 50% 72%,var(--ctl-bg, var(--card)) 72% 100%),var(--card);
  box-shadow:0 0 0 3px color-mix(in srgb, var(--accent-1) 24%, transparent),0 3px 12px rgba(0,0,0,.22);}
.music-btn svg{width:22px;height:22px;filter:drop-shadow(0 0 3px var(--card));}
.music-btn.on .ico-off{display:none;}
.music-btn:not(.on) .ico-on{display:none;}
.music-btn.on{animation:mb-spin 3.6s linear infinite;}
@keyframes mb-spin{to{transform:rotate(360deg);}}
.mb-title{pointer-events:none;box-sizing:border-box;display:flex;align-items:center;justify-content:flex-end;height:30px;width:0;margin:0 -28px 0 0;padding:0 34px 2px 9px;transform:skewX(14deg);border:0;border-left:2px solid var(--accent-1);border-bottom:2px solid var(--accent-1);border-radius:0;overflow:hidden;background:transparent;color:var(--accent-1);opacity:0;visibility:hidden;transition:width .5s ease,opacity .25s ease,visibility .5s;}
.music-dock.on .mb-title{opacity:1;visibility:visible;width:var(--mbw,190px);}
.mb-marq{flex:none;transform:skewX(-14deg);display:block;max-width:150px;overflow:hidden;white-space:nowrap;text-align:left;text-overflow:ellipsis;font-size:13px;font-weight:700;line-height:1.7;text-shadow:0 0 3px var(--card),0 0 6px var(--card);}
.mb-txt{display:inline-block;min-width:100%;}
.mb-marq.run{-webkit-mask-image:linear-gradient(90deg,#000 0,#000 86%,transparent 100%);mask-image:linear-gradient(90deg,#000 0,#000 86%,transparent 100%);}
.mb-marq.run .mb-txt{animation:mb-run 10s linear infinite;}
@keyframes mb-run{0%{transform:none;opacity:0;}6%{opacity:1;}30%{transform:none;opacity:1;}100%{transform:translateX(-100%);opacity:1;}}
@media (prefers-reduced-motion:reduce){.mb-title{transition:none;}.music-btn.on{animation:none;}.mb-marq.run .mb-txt{animation:none;}.mb-marq.run{-webkit-mask-image:none;mask-image:none;}}
`;


const TEMPLATES = {
  heroTitle:{
    km:["សិរីសួស្តីអាពាហ៍ពិពាហ៍","មង្គលអាពាហ៍ពិពាហ៍","សិរីមង្គលអាពាហ៍ពិពាហ៍"],
    en:["Wedding Ceremony","Wedding Invitation","The Wedding Of"]
  },
  eyebrow:{
    km:[
      "សូមគោរពអញ្ជើញអ្នកមកចូលរួមព្រឹត្តិការណ៍ដ៏មានតម្លៃមួយនេះ",
      "ក្នុងជីវិតមានតែថ្ងៃមួយប៉ុណ្ណោះ ដែលយើងចង់ឲ្យអ្នកនៅជាមួយ",
      "អញ្ជើញអ្នកមកចែករំលែកភាពរីករាយក្នុងថ្ងៃសំខាន់របស់យើង"
    ],
    en:[
      "You are cordially invited to join us in celebrating our special day",
      "Together with our families, we joyfully invite you to share in our wedding day",
      "Join us as we begin our forever — your presence means the world to us"
    ]
  },
  welcomeText:{
    km:[
      "ក្តីស្រឡាញ់ពីរដួងចិត្តបានលូតលាស់ ហើយថ្ងៃមួយដ៏មានអត្ថន័យបំផុតកំពុងតែមកដល់។ សូមគោរពអញ្ជើញលោកអ្នកជាទីគោរពស្រឡាញ់ ចូលរួមជាភ្ញៀវកិត្តិយសក្នុងពិធីមង្គលការនេះ។",
      "ពួកយើងទាំងពីរនាក់មានក្តីរីករាយយ៉ាងខ្លាំង ដែលទទួលបានឱកាសចែករំលែកថ្ងៃពិសេសនេះជាមួយអ្នក។ វត្តមានរបស់អ្នកនឹងធ្វើឲ្យថ្ងៃនេះកាន់តែមានអត្ថន័យសម្រាប់ពួកយើង។",
      "សុបិនចង់បានរបស់យើងកំពុងនឹងក្លាយជាការពិត។ សូមអញ្ជើញអ្នកមកចែករំលែកភាពសប្បាយរីករាយ និងក្តីស្រឡាញ់ជាមួយពួកយើង។"
    ],
    en:[
      "Two hearts have grown into one, and the most meaningful day is finally here. We warmly invite you, our cherished guest, to join us as an honored guest at our wedding celebration.",
      "We are so happy to share this special chapter of our lives with you. Your presence would mean so much to us as we begin our journey together as husband and wife.",
      "Our story is just beginning, and we would love for you to be part of it. Please join us for a celebration of love, laughter, and new beginnings."
    ]
  },
  thanksText:{
    km:[
      "ក្នុងនាមក្រុមគ្រួសារទាំងសងខាង យើងខ្ញុំសូមគោរពថ្លែងអំណរគុណយ៉ាងជ្រាលជ្រៅ ចំពោះវត្តមាន និងពរជ័យដ៏មានតម្លៃរបស់លោក លោកស្រី អ្នកនាង កញ្ញា ក្នុងពិធីអាពាហ៍ពិពាហ៍នេះ។ យើងខ្ញុំសូមអភ័យទោស ប្រសិនបើមិនបានអញ្ជើញដោយផ្ទាល់ មានការខកខានក្នុងការទទួលរាក់ទាក់ ឬមានកំហុសឆ្គងក្នុងការសរសេរនាម និងងារ។ សូមមេត្តាទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់ពីយើងខ្ញុំ។",
      "អរគុណអ្នកទាំងអស់គ្នា ដែលបានចំណាយពេលមកចែករំលែកក្តីសុខក្នុងថ្ងៃពិសេសរបស់ពួកយើង។ វត្តមាន និងពាក្យជូនពររបស់អ្នក ធ្វើឲ្យថ្ងៃនេះកាន់តែមានន័យ។ ប្រសិនបើយើងមិនបានអញ្ជើញអ្នកដោយផ្ទាល់ ឬមានអ្វីខ្វះចន្លោះក្នុងការទទួលរាក់ទាក់ សូមអភ័យទោសពីពួកយើងអស់ពីចិត្ត។",
      "សូមអរគុណចំពោះវត្តមាន និងពរជ័យរបស់លោកអ្នក។ សូមអភ័យទោស ប្រសិនបើមានការខកខាន ឬខ្វះចន្លោះណាមួយក្នុងពិធីនេះ។"
    ],
    en:[
      "On behalf of both our families, we extend our deepest gratitude for your honoured presence and blessings at this wedding celebration. We humbly ask your forgiveness should our invitation not have reached you in person, or should any name or title have been written incorrectly. Please accept our highest respect.",
      "Thank you from the bottom of our hearts for taking the time to celebrate with us. Your presence and warm wishes made our day truly special. If we were unable to invite you in person, or if anything fell short of your comfort, please forgive us.",
      "Thank you for being part of our special day. We sincerely apologise for any oversight or inconvenience."
    ]
  }
};

const TIMELINE_PRESETS = [
  {
    label:"ពីរថ្ងៃ (ចូលរោងពីល្ងាច)",
    labelEn:"Two Days (Pavilion opens the evening before)",
    items:[
      {time:"ថ្ងៃទី១ · ៤:០០ រសៀល", name:"ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ត", timeEn:"Day 1 · 4:00 PM", nameEn:"Monks' Chanting & Blessing"},
      {time:"៥:០០ ល្ងាច", name:"ពិធីចងដៃ", timeEn:"5:00 PM", nameEn:"Wrist-Tying Blessing Ceremony"},
      {time:"៥:៣០ ល្ងាច", name:"ពិធីកាត់ខានស្លា", timeEn:"5:30 PM", nameEn:"Areca Blossom Cutting Ceremony"},
      {time:"៦:០០ ល្ងាច", name:"អាហារល្ងាច", timeEn:"6:00 PM", nameEn:"Dinner"},
      {time:"ថ្ងៃទី២ · ៦:៣០ ព្រឹក", name:"ពិធីហែជំនូន", timeEn:"Day 2 · 6:30 AM", nameEn:"Gift Procession"},
      {time:"៧:៣០ ព្រឹក", name:"ពិធីរាប់ផ្លែឈើ", timeEn:"7:30 AM", nameEn:"Fruit Counting Ceremony"},
      {time:"៨:៣០ ព្រឹក", name:"ពិធីកាត់សក់បង្កក់សេរី", timeEn:"8:30 AM", nameEn:"Hair-Cutting Ceremony"},
      {time:"៩:៣០ ព្រឹក", name:"ពិធីបង្វិលពពិល", timeEn:"9:30 AM", nameEn:"Candle Circling Ceremony"},
      {time:"១០:៣០ ព្រឹក", name:"ពិធីចូលបន្ទប់ផ្សំដំណេក (ព្រះថោងតោងស្បៃ)", timeEn:"10:30 AM", nameEn:"Nuptial Chamber Ceremony (Preah Thong Holds the Scarf)"},
      {time:"១២:០០ ថ្ងៃត្រង់", name:"អាហារថ្ងៃត្រង់", timeEn:"12:00 PM", nameEn:"Lunch"},
      {time:"៥:០០ ល្ងាច", name:"ទទួលភ្ញៀវអាហារល្ងាច", timeEn:"5:00 PM", nameEn:"Evening Reception & Dinner"},
      {time:"៦:៣០ ល្ងាច", name:"ពិធីកាត់នំឬផ្លែឈើ", timeEn:"6:30 PM", nameEn:"Cake (or Fruit) Cutting Ceremony"},
      {time:"៧:៣០ ល្ងាច", name:"ពិធីថ្លែងអំណរគុណភ្ញៀវកេរ្តិ៍យស", timeEn:"7:30 PM", nameEn:"Thank-You Speech to Honoured Guests"},
      {time:"៨:០០ ល្ងាច", name:"រាំអោប", timeEn:"8:00 PM", nameEn:"Slow Dance"}
    ]
  },
  {
    label:"ពិធីមួយថ្ងៃ",
    labelEn:"One-Day Wedding",
    items:[
      {time:"៦:៣០ ព្រឹក", name:"ពិធីហែជំនូន", timeEn:"6:30 AM", nameEn:"Gift Procession"},
      {time:"៧:០០ ព្រឹក", name:"ពិធីរាប់ផ្លែឈើ", timeEn:"7:00 AM", nameEn:"Fruit Counting Ceremony"},
      {time:"៧:៣០ ព្រឹក", name:"ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ត", timeEn:"7:30 AM", nameEn:"Monks' Chanting & Blessing"},
      {time:"៨:៣០ ព្រឹក", name:"ពិធីបង្វិលពពិល", timeEn:"8:30 AM", nameEn:"Candle Circling Ceremony"},
      {time:"៩:០០ ព្រឹក", name:"ពិធីកាត់សក់បង្កក់សេរី", timeEn:"9:00 AM", nameEn:"Hair-Cutting Ceremony"},
      {time:"៩:៣០ ព្រឹក", name:"ពិធីចូលបន្ទប់ផ្សំដំណេក (ព្រះថោងតោងស្បៃ)", timeEn:"9:30 AM", nameEn:"Nuptial Chamber Ceremony (Preah Thong Holds the Scarf)"},
      {time:"១០:០០ ព្រឹក", name:"ពិធីចងដៃ", timeEn:"10:00 AM", nameEn:"Wrist-Tying Blessing Ceremony"},
      {time:"១០:៣០ ព្រឹក", name:"ពិធីកាត់ខានស្លា", timeEn:"10:30 AM", nameEn:"Areca Blossom Cutting Ceremony"},
      {time:"១២:០០ ថ្ងៃត្រង់", name:"អាហារថ្ងៃត្រង់", timeEn:"12:00 PM", nameEn:"Lunch"},
      {time:"៥:០០ ល្ងាច", name:"ទទួលភ្ញៀវអាហារល្ងាច", timeEn:"5:00 PM", nameEn:"Evening Reception & Dinner"},
      {time:"៦:៣០ ល្ងាច", name:"ពិធីកាត់នំឬផ្លែឈើ", timeEn:"6:30 PM", nameEn:"Cake (or Fruit) Cutting Ceremony"},
      {time:"៧:៣០ ល្ងាច", name:"ពិធីថ្លែងអំណរគុណភ្ញៀវកេរ្តិ៍យស", timeEn:"7:30 PM", nameEn:"Thank-You Speech to Honoured Guests"},
      {time:"៨:០០ ល្ងាច", name:"រាំអោប", timeEn:"8:00 PM", nameEn:"Slow Dance"}
    ]
  },
  {
    label:"ពិធីមួយព្រឹក (ចូលរោងពីល្ងាច)",
    labelEn:"Morning Wedding (Pavilion opens the evening before)",
    items:[
      {time:"ថ្ងៃទី១ · ៤:០០ រសៀល", name:"ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ត", timeEn:"Day 1 · 4:00 PM", nameEn:"Monks' Chanting & Blessing"},
      {time:"៥:០០ ល្ងាច", name:"ពិធីចងដៃ", timeEn:"5:00 PM", nameEn:"Wrist-Tying Blessing Ceremony"},
      {time:"៥:៣០ ល្ងាច", name:"ពិធីកាត់ខានស្លា", timeEn:"5:30 PM", nameEn:"Areca Blossom Cutting Ceremony"},
      {time:"៦:០០ ល្ងាច", name:"អាហារល្ងាច", timeEn:"6:00 PM", nameEn:"Dinner"},
      {time:"ថ្ងៃទី២ · ៦:៣០ ព្រឹក", name:"ពិធីហែជំនូន", timeEn:"Day 2 · 6:30 AM", nameEn:"Gift Procession"},
      {time:"៧:៣០ ព្រឹក", name:"ពិធីរាប់ផ្លែឈើ", timeEn:"7:30 AM", nameEn:"Fruit Counting Ceremony"},
      {time:"៨:៣០ ព្រឹក", name:"ពិធីកាត់សក់បង្កក់សេរី", timeEn:"8:30 AM", nameEn:"Hair-Cutting Ceremony"},
      {time:"៩:៣០ ព្រឹក", name:"ពិធីបង្វិលពពិល", timeEn:"9:30 AM", nameEn:"Candle Circling Ceremony"},
      {time:"១០:៣០ ព្រឹក", name:"ពិធីចូលបន្ទប់ផ្សំដំណេក (ព្រះថោងតោងស្បៃ)", timeEn:"10:30 AM", nameEn:"Nuptial Chamber Ceremony (Preah Thong Holds the Scarf)"},
      {time:"១១:០០ ព្រឹក", name:"ទទួលភ្ញៀវអាហារថ្ងៃត្រង់", timeEn:"11:00 AM", nameEn:"Lunch Reception"},
      {time:"១២:០០ ថ្ងៃត្រង់", name:"ពិធីកាត់នំឬផ្លែឈើ", timeEn:"12:00 PM", nameEn:"Cake (or Fruit) Cutting Ceremony"},
      {time:"១២:៣០ ថ្ងៃត្រង់", name:"ពិធីថ្លែងអំណរគុណភ្ញៀវកេរ្តិ៍យស", timeEn:"12:30 PM", nameEn:"Thank-You Speech to Honoured Guests"},
      {time:"១:០០ រសៀល", name:"រាំអោប", timeEn:"1:00 PM", nameEn:"Slow Dance"}
    ]
  }
];


// Every design field a template controls. Each template starts from this base, so choosing a template ALWAYS
// replaces the whole look (nothing is left over from the previous template). Text, photos, song, links are never here.
const PRESET_DESIGN_BASE = {
  theme:"gold", fontKm:"moul", fontEn:"greatVibes", galleryStyle:"grid", galleryArts:[], coverArt:"none",
  kbachFrame:"none", frameFit:"stretch", frameOpacity:100, frameFx:"fade", frameSpread:0, frameSpreadMore:6, frameSnap:true,
  kbachBg:"none", bgFit:"cover", bgOpacity:100, bgBlur:0,
  blockFrame:"none", blockFrameSize:100, lyColor:"layout", lyOpen:"layout",
  textAnim:"fadeup", openStyle:"door", layout:"none", sealBtn:"none", sealSize:0,
  coverBlur:22, coverFocusX:50, coverFocusY:35, coverSharp:60, coverVeil:35
};
const INVITATION_PRESETS = {};   // filled by the layout files: wib-layout-l1.js, wib-layout-l2.js … (each adds INVITATION_PRESETS.lN)

const defaultState = {
  theme:"gold",
  fontKm:"moul",
  fontEn:"greatVibes",
  galleryStyle:"grid",
  galleryArts:[],
  coverArt:"none",
  kbachFrame:"none", kbachBg:"bg1",
  frameFit:"stretch", frameOpacity:100, frameFx:"fade", frameSpread:0, frameSpreadMore:6, frameSnap:true,
  bgFit:"cover", bgOpacity:100, bgBlur:0,
  blockFrame:"none", blockFrameSize:100, lyColor:"layout", lyOpen:"layout", nameSplit:true, hostsSplit:true,
  textAnim:"fadeup",
  textFx:"none",
  effect:"none",   // ឥទ្ធិពលធ្លាក់ដែលម្ចាស់ធៀបជ្រើស (none · petals · snow · stars) — ភ្ញៀវឃើញតែមួយនេះ
  pos:{},   // ទីតាំង/ទំហំសេរី: {"groomName:0":{x,y,s}} — x,y = % នៃទទឹងទំព័រ · s = មាត្រដ្ឋាន (wib-edit.js)
  secOrder:[],   // លំដាប់ផ្នែកក្នុងធៀប (ឧ. ["welcome","countdown",…]) — ទទេ = លំនាំដើម (wib-edit.js)
  secTitles:{},  // ក្បាលពាក្យផ្នែកដែលកែ៖ {"program":{km:"…",en:"…"}} — ទទេ = ពាក្យលំនាំដើម
  secOff:[],     // ផ្នែកដែលមិនប្រើ (លាក់ពីធៀប) ឧ. ["gallery","video"]
  eventMode:false,   // true = កម្មវិធីផ្សេង (មិនមែនអាពាហ៍ពិពាហ៍)៖ groomName = ឈ្មោះព្រឹត្តិការណ៍, brideName ទទេ, លាក់ឪពុកម្តាយ
  blocks:[],   // ប្លុកបន្ថែម៖ [{id,type:"text"|"photo"|"link"|"divider",…}] — បង្ហាញបន្ទាប់ពីផ្នែកអាពាហ៍ពិពាហ៍ (wib-edit.js · ប្លុក)
  coverZoom:100, coverOff:false,   // រូបគម្រប៖ ពង្រីក 100–300% (រំកិលតាម coverFocusX/Y) · coverOff = មិនប្រើរូបគម្រប
  photoAdj:{},   // រូប Pre-wedding ម្តងមួយ៖ {"0":{z:100–300,x:0–100,y:0–100}}
  openStyle:"door",
  coverAlways:false,
  sealBtn:"none", sealSize:0,
  flowerSet:"set1",   // ប្រភេទផ្កា របស់ layout ដែលមាន sets (l5): set1 | set2 | set3
  groomName:"", brideName:"",
  heroTitle:"", heroTitleEn:"", heroTitleOff:false, hostsTop:"auto",
  eyebrow:"",
  groomNameEn:"", brideNameEn:"",
  eyebrowEn:"",
  eventDate:"", startTime:"",
  welcomeText:"",
  host1:"",
  host2:"",
  host1F:"", host1M:"", host2F:"", host2M:"",   // father / mother of each side (Khmer)
  welcomeTextEn:"",
  thanksText:"", thanksTextEn:"",
  host1En:"",
  host2En:"",
  host1FEn:"", host1MEn:"", host2FEn:"", host2MEn:"",   // father / mother of each side (English)
  timeline:[
    {time:"", name:"", timeEn:"", nameEn:""},
    {time:"", name:"", timeEn:"", nameEn:""},
    {time:"", name:"", timeEn:"", nameEn:""},
    {time:"", name:"", timeEn:"", nameEn:""}
  ],
  venueName:"",
  venueAddr:"",
  venueNameEn:"",
  venueAddrEn:"",
  venueMapLink:"",
  coverBlur:22, coverFocusX:50, coverFocusY:35, coverSharp:60, coverVeil:35,
  venueCoords:"",
  videoUrl:"",
  contacts:[
    {name:"", phone:"", nameEn:""},
    {name:"", phone:"", nameEn:""}
  ],
  photos:[],
  photoNames:[],
  coverPhoto:null,
  coverPhotoName:"",
  khqrGroom:null,
  khqrBride:null,
  dressColors:{ procession:[], evening:[], tent:[] },
  guestNamesFileRaw:"",
  publishToken:""
};
const MAX_PHOTOS = 10;  // Pre-wedding photos the owner can upload
const MAX_ART = 6;      // Stand-in pictures (from GitHub) the owner can choose when there are no photos of their own
const DRESS_MAX = 6;    // colours per dress-code section
// Colour guide for guests (gift procession outfits / evening reception / tent). Edit names or add colours here.
const DRESS_CATS = [
  { key:"procession", km:"ពេលហែជំនូន (ឈុតកូនកម្លោះ-កូនក្រមុំ)", en:"Gift Procession (Bride & Groom's outfits)" },
  { key:"evening",    km:"ពេលល្ងាច (ពិសារអាហារ)",                 en:"Evening Reception" },
  { key:"tent",       km:"ពណ៌រោង",                                 en:"Tent / Hall Colour" }
];
const DRESS_PALETTE = [
  { hex:"#ffffff", km:"ស",             en:"White" },
  { hex:"#f5ebdd", km:"ក្រែម",          en:"Cream" },
  { hex:"#c9a227", km:"មាស",           en:"Gold" },
  { hex:"#f4d03f", km:"លឿង",           en:"Yellow" },
  { hex:"#e67e22", km:"ទឹកក្រូច",       en:"Orange" },
  { hex:"#f6c6a0", km:"ទឹកក្រូចខ្ចី",   en:"Peach" },
  { hex:"#c0392b", km:"ក្រហម",         en:"Red" },
  { hex:"#7b1e3a", km:"ក្រហមស្រា",     en:"Burgundy" },
  { hex:"#f4a6b7", km:"ផ្កាឈូកខ្ចី",    en:"Pink" },
  { hex:"#c77c8a", km:"ផ្កាឈូកចាស់",    en:"Dusty Rose" },
  { hex:"#c3b1e1", km:"ស្វាយខ្ចី",      en:"Lavender" },
  { hex:"#7b4fa2", km:"ស្វាយ",          en:"Purple" },
  { hex:"#8ec5e8", km:"ខៀវមេឃ",        en:"Sky Blue" },
  { hex:"#2f6fa6", km:"ខៀវ",           en:"Blue" },
  { hex:"#1b2a4e", km:"ខៀវចាស់",       en:"Navy" },
  { hex:"#1f7a7a", km:"បៃតងទឹកសមុទ្រ",  en:"Teal" },
  { hex:"#a8d5ba", km:"បៃតងខ្ចី",       en:"Mint" },
  { hex:"#2e8b57", km:"បៃតង",          en:"Green" },
  { hex:"#1f5c45", km:"បៃតងចាស់",      en:"Emerald" },
  { hex:"#7a5238", km:"ត្នោត",          en:"Brown" },
  { hex:"#9aa0a6", km:"ប្រផេះ",         en:"Grey" },
  { hex:"#1a1a1a", km:"ខ្មៅ",           en:"Black" }
];
function dressColorName(hex, lang){
  const p = DRESS_PALETTE.find(x => x.hex === String(hex).toLowerCase());
  return p ? (lang === "en" ? p.en : p.km) : String(hex).toUpperCase();   // custom colour -> show its code
}
const COVER_STYLE_KEYS = ["door","curtain","lock","rings","lotus","heart","seal","tap"];   // keep in sync with COVER_STYLES below

// Background song (one per project, this device). Kept out of `state` — far too big for
// localStorage — and stored in IndexedDB instead (see the Music block below).
// Ready-made songs (files in the songs/ folder, 90s, ~1MB each). Guest files point at them by address, not embedded.
const PRESET_SONGS = [
  { id: "thngai-del-pouk-yeung-rong-cham", name: "ថ្ងៃដែលពួកយើងរង់ចាំ — ថុល សុភិទិ", file: "songs/thngai-del-pouk-yeung-rong-cham.mp3", seconds: 90 },
  { id: "thngai-mongkul-yeung", name: "ថ្ងៃមង្គលយើង", file: "songs/thngai-mongkul-yeung.mp3", seconds: 90 },
  { id: "soriya-all3rgy", name: "សូរិយា — ALL3RGY ft. Jenna Norodom", file: "songs/soriya-all3rgy.mp3", seconds: 90 },
  { id: "beautiful-in-white", name: "Beautiful in White — Westlife", file: "songs/beautiful-in-white.mp3", seconds: 90 },
  { id: "when-two-forever-begin", name: "When Two Forever Begin", file: "songs/when-two-forever-begin.mp3", seconds: 90 }
];
let musicAsset = null;   // { name, size, dataUrl, seconds, origSeconds, startSeconds } or null
// Custom decorative frame image (JPG / PNG / GIF), one per project on this device. Stored in IndexedDB (same
// database as the song, key "frame") because it is too big for localStorage. See the Frame image block below.
let frameAsset = null;   // { name, size, type, dataUrl } or null
let bgAsset = null;      // same shape — custom background image (behind the content)
let musicSource = null;  // the file as picked (kept in memory only), so length/start can change without re-picking


// Old drafts/backups: map removed style values onto the new ones so nothing looks broken.
const _ho = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// Data saved before these style options existed: fonts / gallery layout / frame used to be forced by the theme.
function legacyFill_(r){
  if(r && typeof r === "object" && !Array.isArray(r)){
    const fd = THEME_FONT_DEFAULTS[r.theme] || THEME_FONT_DEFAULTS.gold;
    if(r.fontKm === undefined) r.fontKm = fd[0];
    if(r.fontEn === undefined) r.fontEn = fd[1];
    if(r.galleryStyle === undefined) r.galleryStyle = THEME_GALLERY_DEFAULTS[r.theme] || "grid";
    if(r.kbachFrame === undefined && typeof r.frameStyle === "string") r.kbachFrame = r.frameStyle;
    // The decorative frame used to be one list; the faint patterns are now the BACKGROUND and the frame is separate.
    if(r.kbachBg === undefined && r.kbachFrame !== undefined){
      if(KBACH_WM_KEYS.indexOf(r.kbachFrame) >= 0){ r.kbachBg = r.kbachFrame; r.kbachFrame = "none"; }
      else r.kbachBg = "none";
    }
  }
  return r;
}
// Parents: one input per parent (father / mother) so a long line can never wrap and break a name.
// The old single "parents" line ("លោក … និងលោកស្រី …" / "Mr. … & Mrs. …") is split ONCE when an old project is opened; if it cannot be split the whole text goes to the father line.
function splitParents_(txt, km){
  const t = String(txt || "").trim(); if(!t) return ["", ""];
  const re = km ? /^(.*?\S)\s*(?:និង|&)\s*((?:លោកស្រី|អ្នកស្រី|អ្នកនាង|កញ្ញា|លោក).*)$/s
                : /^(.*?\S)\s*(?:&|and)\s*((?:Mrs|Ms|Mr|Madam|Miss|Dr|Lady|Lord)\b.*)$/is;
  const m = re.exec(t);
  return m ? [m[1].trim(), m[2].trim()] : [t, ""];
}
/* កម្មវិធីផ្សេង៖ brideName ត្រូវទទេ (ទុកតម្លៃចាស់ក្នុង brideStash ដើម្បីដាក់វិញពេលបិទ) */
function eventNames_(s){
  ["brideName", "brideNameEn"].forEach(k => {
    if(s.eventMode){
      if(s[k]){ s.brideStash = Object.assign({}, s.brideStash, { [k]: s[k] }); s[k] = ""; }
    }else if(s.brideStash && s.brideStash[k]){
      if(!s[k]) s[k] = s.brideStash[k];
      delete s.brideStash[k];
    }
  });
}
function migrateStyle_(s){
  if(!s || typeof s !== "object") return s;
  // parents: father / mother in their own inputs (see splitParents_)
  [["host1","host1F","host1M",true],["host2","host2F","host2M",true],["host1En","host1FEn","host1MEn",false],["host2En","host2FEn","host2MEn",false]].forEach(([old, f, m, km]) => {
    s[f] = String(s[f] || ""); s[m] = String(s[m] || "");
    const o = String(s[old] || "").trim();
    if(o && !s[f].trim() && !s[m].trim()){ const p = splitParents_(o, km); s[f] = p[0]; s[m] = p[1]; }
    s[old] = "";
  });
  if(!Object.prototype.hasOwnProperty.call(EFFECTS, s.effect)) s.effect = "none";   // falling effect chosen by the invitation owner
  if(typeof s.frameStyle === "string" && s.kbachFrame === undefined) s.kbachFrame = s.frameStyle;
  if(s.fontKm === "battambang") s.fontKm = "koulen";          // removed (too thin) -> bold display font
  else if(s.fontKm === "bokor") s.fontKm = "odormeanchey";    // removed (too thin) -> ornamental display font
  delete s.frameStyle;
  if(s.openStyle === "envelope") s.openStyle = "rings";
  if(s.openStyle === "book") s.openStyle = "heart";
  const fd = THEME_FONT_DEFAULTS[s.theme] || THEME_FONT_DEFAULTS.gold;
  if(!_ho(FONT_KM, s.fontKm)) s.fontKm = fd[0];
  if(!_ho(FONT_EN, s.fontEn)) s.fontEn = fd[1];
  if(!_ho(GALLERY_STYLES, s.galleryStyle)) s.galleryStyle = THEME_GALLERY_DEFAULTS[s.theme] || "grid";
  if(!Array.isArray(s.galleryArts)) s.galleryArts = [];
  if(typeof s.galleryArt === "string" && s.galleryArt !== "none" && !s.galleryArts.length) s.galleryArts = [s.galleryArt];   // old single choice
  delete s.galleryArt;
  s.galleryArts = s.galleryArts.filter((k, i, a) => _ho(GALLERY_ART, k) && k !== "none" && a.indexOf(k) === i).slice(0, MAX_ART);
  if(!_ho(COVER_ART, s.coverArt)) s.coverArt = "none";
  if(!_ho(TEXT_ANIM_STYLES, s.textAnim)) s.textAnim = "fadeup";
  if(!_ho(TEXT_FX_STYLES, s.textFx)) s.textFx = "none";
  if(KBACH_WM_KEYS.indexOf(s.kbachFrame) >= 0){ s.kbachBg = s.kbachFrame; s.kbachFrame = "none"; }
  if(KBACH_OLD_FRAME_MAP[s.kbachFrame]) s.kbachFrame = KBACH_OLD_FRAME_MAP[s.kbachFrame];
  if(KBACH_OLD_BG_MAP[s.kbachBg]) s.kbachBg = KBACH_OLD_BG_MAP[s.kbachBg];
  if(!_ho(KBACH_FRAME_STYLES, s.kbachFrame)) s.kbachFrame = defaultState.kbachFrame;
  if(!_ho(KBACH_BG_STYLES, s.kbachBg)) s.kbachBg = "none";
  if(s.bgFit !== "cover" && s.bgFit !== "stretch") s.bgFit = "cover";
  if(!COVER_STYLE_KEYS.includes(s.openStyle)) s.openStyle = "door";
  if(!_ho(SEAL_BUTTONS, s.sealBtn)) s.sealBtn = "none";
  s.sealSize = (Number(s.sealSize) >= 40) ? Math.min(220, Math.round(Number(s.sealSize))) : 0;   // 0 = automatic size
  if(typeof s.flowerSet !== "string") s.flowerSet = "set1";   // checked against the layout's sets when drawing (wib-layouts.js layoutOf_)
  if(typeof s.layout !== "string") s.layout = "none";   // checked against LAYOUTS (wib-layouts.js) when drawing; unknown id = no layout
  if(s.frameFit !== "stretch" && s.frameFit !== "cover") s.frameFit = "stretch";
  if(!_ho(FRAME_FX, s.frameFx)) s.frameFx = "fade";
  const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  s.frameOpacity = num(s.frameOpacity, 10, 100, 100);
  s.frameSpread = num(s.frameSpread, 0, 40, 0);
  s.frameSpreadMore = num(s.frameSpreadMore, 0, 30, 6);
  s.frameSnap = s.frameSnap !== false;
  s.bgOpacity = num(s.bgOpacity, 10, 100, 100);
  s.bgBlur = num(s.bgBlur, 0, 40, 0);
  if(typeof s.blockFrame !== "string" || (s.blockFrame !== "none" && !_ho(BLOCK_FRAMES, s.blockFrame))) s.blockFrame = "none";
  s.blockFrameSize = num(s.blockFrameSize, 50, 200, 100);
  s.lyColor = s.lyColor === "theme" ? "theme" : "layout";      // layout: the layout's own colours · theme: the colour chosen in the Style tab
  s.nameSplit = s.nameSplit !== false;     // groom and bride names in two colours
  s.hostsSplit = s.hostsSplit !== false;   // parents in two blocks (groom's side | bride's side)
  s.hostsTop = (s.hostsTop === "on" || s.hostsTop === "off") ? s.hostsTop : "auto";   // parents at the top of the invitation: auto (per layout) | on (every layout) | off
  s.heroTitleOff = !!s.heroTitleOff;
  s.lyOpen = s.lyOpen === "classic" ? "classic" : "layout";    // layout: the layout's own opening screen · classic: the one chosen in the Style tab
  s.coverBlur = num(s.coverBlur, 0, 40, 22); s.coverFocusX = num(s.coverFocusX, 0, 100, 50);
  s.coverFocusY = num(s.coverFocusY, 0, 100, 35); s.coverSharp = num(s.coverSharp, 30, 95, 60);
  s.coverVeil = num(s.coverVeil, 0, 100, 35);
  s.venueCoords = (typeof s.venueCoords === "string") ? s.venueCoords.slice(0, 80) : "";
  { const po = {}; if(s.pos && typeof s.pos === "object" && !Array.isArray(s.pos)) Object.keys(s.pos).slice(0, 60).forEach(k => { const v = s.pos[k]; if(!/^[A-Za-z]{2,20}:\d{1,2}$/.test(k) || !v || typeof v !== "object") return; const x = Math.max(-100, Math.min(100, Math.round((Number(v.x) || 0) * 10) / 10)), y = Math.max(-100, Math.min(100, Math.round((Number(v.y) || 0) * 10) / 10)), sc = Math.max(0.3, Math.min(4, Math.round((Number(v.s) || 1) * 100) / 100)); if(x || y || sc !== 1) po[k] = { x, y, s: sc }; }); s.pos = po; }
  { const SK = ["welcome","countdown","program","dress","gallery","video","venue","contacts","gift","thanks"];
    s.secOrder = (Array.isArray(s.secOrder) ? s.secOrder : []).filter((k, i, a) => (SK.indexOf(k) >= 0 || /^blk_[A-Za-z0-9_-]{1,24}$/.test(k)) && a.indexOf(k) === i);
    const st = {}; if(s.secTitles && typeof s.secTitles === "object" && !Array.isArray(s.secTitles)) SK.forEach(k => { const v = s.secTitles[k]; if(!v || typeof v !== "object") return; const o = {}; ["km","en"].forEach(l => { if(typeof v[l] === "string" && v[l].trim()) o[l] = v[l].trim().slice(0, 80); }); if(o.km || o.en) st[k] = o; }); s.secTitles = st;
    s.secOff = (Array.isArray(s.secOff) ? s.secOff : []).filter((k, i, a) => (SK.indexOf(k) >= 0 || /^blk_[A-Za-z0-9_-]{1,24}$/.test(k)) && a.indexOf(k) === i);
    s.coverOff = !!s.coverOff; s.eventMode = !!s.eventMode; eventNames_(s); s.musicOff = !!s.musicOff; s.coverZoom = Math.round(num(s.coverZoom, 100, 300, 100));
    const pa = {}; if(s.photoAdj && typeof s.photoAdj === "object" && !Array.isArray(s.photoAdj)) Object.keys(s.photoAdj).slice(0, 24).forEach(k => { const v = s.photoAdj[k]; if(!/^\d{1,2}$/.test(k) || !v || typeof v !== "object") return; const z = Math.round(num(v.z, 100, 300, 100)), x = Math.round(num(v.x, 0, 100, 50)), y = Math.round(num(v.y, 0, 100, 50)); if(z !== 100 || x !== 50 || y !== 50) pa[k] = { z, x, y }; }); s.photoAdj = pa; }
  { // ប្លុកបន្ថែម (s.blocks) — ពិនិត្យតម្លៃ៖ ប្រភេទ ពណ៌ ទំហំ URL (http/https ប៉ុណ្ណោះ) · រូប data:image ឬ https
    const BK_IMG = /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/, BK_URL = /^https?:\/\/[^\s"'<>]{1,1500}$/i, BK_ID = /^[A-Za-z0-9_-]{1,24}$/, BK_COL = /^#[0-9a-fA-F]{6}$/;
    const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
    const seen = {}, out = [];
    (Array.isArray(s.blocks) ? s.blocks : []).slice(0, 30).forEach((b, i) => {
      if(!b || typeof b !== "object") return;
      const type = ["text", "photo", "link", "divider", "countdown"].indexOf(b.type) >= 0 ? b.type : "";
      if(!type) return;
      let id = BK_ID.test(b.id || "") ? b.id : ("b" + i + Date.now().toString(36)); if(seen[id]) id = id.slice(0, 18) + "x" + i; seen[id] = 1;
      const o = { id, type };
      if(type === "text"){
        o.kind = ["heading", "sub", "body"].indexOf(b.kind) >= 0 ? b.kind : "body";
        o.km = str(b.km, 3000); o.en = str(b.en, 3000);
        o.align = ["left", "center", "right"].indexOf(b.align) >= 0 ? b.align : "center";
        const z = Math.round(Number(b.size)); o.size = isFinite(z) ? Math.max(60, Math.min(240, z)) : 100;
        o.color = BK_COL.test(b.color || "") ? b.color.toLowerCase() : ""; o.bg = BK_COL.test(b.bg || "") ? b.bg.toLowerCase() : "";
      }else if(type === "photo"){
        o.urls = (Array.isArray(b.urls) ? b.urls : []).filter(u => typeof u === "string" && (BK_IMG.test(u) || BK_URL.test(u))).slice(0, 8);
        o.cap = str(b.cap, 300); o.capEn = str(b.capEn, 300);
        o.frame = (typeof b.frame === "string" && hasOwn(BLOCK_FRAMES, b.frame)) ? b.frame : "";
      }else if(type === "link"){
        o.kind = ["video", "map", "link", "file"].indexOf(b.kind) >= 0 ? b.kind : "link";
        o.url = (typeof b.url === "string" && BK_URL.test(b.url.trim())) ? b.url.trim() : "";
        o.label = str(b.label, 200); o.labelEn = str(b.labelEn, 200);
      }else if(type === "countdown"){
        const okDate = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") && isFinite(Date.parse(b.date + "T00:00:00Z"));
        o.date = okDate ? b.date : ""; o.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || "") ? b.time : "";
        o.title = str(b.title, 200); o.titleEn = str(b.titleEn, 200); o.done = str(b.done, 200); o.doneEn = str(b.doneEn, 200);
        o.frame = (typeof b.frame === "string" && hasOwn(BLOCK_FRAMES, b.frame)) ? b.frame : "";
      }
      out.push(o);
    });
    s.blocks = out;
    const bkKeys_ = {}; out.forEach(b => { bkKeys_["blk_" + b.id] = 1; });
    const keepK_ = k => k.indexOf("blk_") !== 0 || bkKeys_[k];
    s.secOrder = s.secOrder.filter(keepK_); s.secOff = s.secOff.filter(keepK_);
  }
  s.videoUrl = (typeof s.videoUrl === "string" && /^https?:\/\//i.test(s.videoUrl.trim())) ? s.videoUrl.trim().slice(0, 500) : "";
  const imgRe = /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
  if(typeof s.khqrImage === "string" && !s.khqrGroom) s.khqrGroom = s.khqrImage;   // earlier single-KHQR build
  delete s.khqrImage; delete s.khqrImageName;
  ["khqrGroom", "khqrBride"].forEach(k => { if(typeof s[k] !== "string" || !imgRe.test(s[k])) s[k] = null; });
  const dc = (s.dressColors && typeof s.dressColors === "object") ? s.dressColors : {};
  s.dressColors = {};
  DRESS_CATS.forEach(c => {
    s.dressColors[c.key] = (Array.isArray(dc[c.key]) ? dc[c.key] : [])
      .filter(x => typeof x === "string" && /^#[0-9a-fA-F]{6}$/.test(x)).map(x => x.toLowerCase())
      .filter((x, i, a) => a.indexOf(x) === i).slice(0, DRESS_MAX);
  });
  return s;
}
let state = JSON.parse(JSON.stringify(defaultState));
try{
  const saved = localStorage.getItem("wib-draft-v2");
  if(saved) state = Object.assign(JSON.parse(JSON.stringify(defaultState)), legacyFill_(JSON.parse(saved)));
}catch(e){}
state = migrateStyle_(state);
state.photos = (state.photos || []).filter(Boolean);
state.photoNames = state.photoNames || [];

// Saving is not silent: when the browser storage is full the user is told (instead of showing "saved" with nothing written).
const STORAGE_FULL_MSG = "⚠ ទំហំ browser ពេញ — រក្សាទុកមិនបាន! សូមនាំចេញ (Export) .json ទុកជាមុន រួចកាត់បន្ថយចំនួនរូបភាព ឬទំហំចម្រៀង";
let lastStorageWarn = 0;
function saveDraft(){
  try{ localStorage.setItem("wib-draft-v2", JSON.stringify(state)); return true; }
  catch(e){
    if(Date.now() - lastStorageWarn > 20000){
      lastStorageWarn = Date.now();
      const el = document.getElementById("backupStatus");
      if(el) el.textContent = STORAGE_FULL_MSG;
    }
    return false;
  }
}

function kmDate(dateStr){
  if(!dateStr) return "";
  const d = new Date(dateStr+"T00:00:00");
  return `ថ្ងៃ${KM_WEEKDAYS[d.getDay()]} ទី${d.getDate()} ខែ${KM_MONTHS[d.getMonth()]} ឆ្នាំ${d.getFullYear()}`;
}
function enDate(dateStr){
  if(!dateStr) return "";
  const d = new Date(dateStr+"T00:00:00");
  return `${EN_WEEKDAYS[d.getDay()]}, ${EN_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function escapeHtml(s){
  return (s||"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
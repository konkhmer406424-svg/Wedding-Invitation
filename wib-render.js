/* ==========================================================================
   wib-render.js — builds the invitation HTML/CSS (cover, sections, gallery, music, animations, calendar)
   Load order in index.html:  wib-data.js → wib-render.js → wib-pickers.js → wib-ui.js
   (they share one global scope, so keep this order)
   ========================================================================== */
// ---------- Seal button (ប៊ូតុងត្រា) for the 6 classic opening screens: the seal picture replaces the plain button ----------
const SEAL_BTN_CSS = `
.open-cover .oc-btn.oc-sealbtn{background:none !important;box-shadow:none !important;padding:0;border-radius:0;gap:8px;animation:none;color:var(--ink);}
.open-cover.oc-s-door .oc-sealbtn,.open-cover.oc-s-curtain .oc-sealbtn,.open-cover.oc-s-lock .oc-sealbtn{color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.6);}
.oc-sealwrap{position:relative;display:block;width:var(--seal-size,128px);height:var(--seal-size,128px);animation:oc-sealpop 3.2s ease-in-out infinite;will-change:transform;transition:transform .55s ease,opacity .45s ease;}
.oc-sealwrap::before,.oc-sealwrap::after{content:"";position:absolute;inset:6%;border:2px solid color-mix(in srgb,var(--accent-2) 85%,transparent);border-radius:50%;pointer-events:none;opacity:0;will-change:transform,opacity;animation:oc-sealring 4.2s ease-out infinite;}
.oc-sealwrap::after{animation-delay:2.1s;}
.oc-sealbtn-pic{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 7px rgba(0,0,0,.38));}   /* the shadow sits on the (still) picture, so only the cheap transform animates */
.oc-sealwrap.ly-missing{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23C9A227'/%3E%3Cpath d='M40 30v40l32-20z' fill='%23fff'/%3E%3C/svg%3E") center/62% no-repeat;}
.oc-sealwrap.ly-missing .oc-sealbtn-pic{display:none;}
.oc-sealbtn .oc-km{font-size:15px;font-weight:600;line-height:1.6;}
.oc-sealbtn .oc-en{font-size:12.5px;opacity:.9;}
@keyframes oc-sealpop{0%,100%{transform:scale(1);}50%{transform:scale(1.06);}}
@keyframes oc-sealring{0%{transform:scale(.8);opacity:.9;}100%{transform:scale(1.7);opacity:0;}}
.open-cover.opening .oc-sealwrap{animation:none;transform:scale(1.4) rotate(14deg);opacity:0;}
.open-cover.opening .oc-sealwrap::before,.open-cover.opening .oc-sealwrap::after{animation:none;opacity:0;}
@media(prefers-reduced-motion:reduce){.oc-sealwrap,.oc-sealwrap::before,.oc-sealwrap::after{animation:none !important;}}`;

// ---------- Build the cover-opening + background-music markup for one rendered invitation ----------
// Frame + background of the cover for the screens that only show one small object (see COVER_DECO in wib-data.js).
// Own pictures (images/open/<colour>/cover-frame|cover-bg) win; otherwise the frame / background picked for the invitation are reused (preset pictures only —
// an uploaded custom picture is not copied a second time into the page).
function coverDeco_(key, s){
  const none = { bg:"", frame:"", css:"" };
  if(COVER_DECO_STYLES.indexOf(key) < 0) return none;
  const lyOnS = !!layoutOf_(s);
  const bfk = (s.blockFrame && s.blockFrame !== "none" && hasOwn(BLOCK_FRAMES, s.blockFrame)) ? s.blockFrame : "";
  if(lyOnS && !bfk) return none;   // a layout draws its own cover; only a frame chosen by the staff is added on top
  const pic = lyOnS ? {} : (coverDecoFor_(s) || {});
  const ok = id => id && id !== "none" && id !== "custom";
  let bg = "", frame = "", bfCss = "";
  if(!lyOnS){
    if(pic.bg) bg = `<div class="oc-deco-bg" style="background-image:url('${pic.bg}')" aria-hidden="true"></div>`;
    else if(ok(s.kbachBg)) bg = buildKbachFrameOverlay(s.kbachBg, null, s, "bg");
  }
  if(bfk){
    // the frame chosen for the information blocks is ALSO the frame of the cover (same picture, drawn full-screen: corners keep their shape, edges stretch)
    const f = BLOCK_FRAMES[bfk], [t, r, b, l] = f.slice, iw = f.iw || 648;
    const w = [t, r, b, l].map(v => "calc(var(--cf-k) * " + v + ")").join(" ");
    frame = `<div class="oc-deco-bf" aria-hidden="true"></div>`;
    bfCss = `.oc-deco-bf{position:absolute;inset:0;z-index:6;pointer-events:none;box-sizing:border-box;--cf-k:calc(min(100vw,560px) / ${iw});border:solid transparent;border-width:${w};border-image:url('${blockFrameUrl_(bfk)}') ${t} ${r} ${b} ${l} / ${w} ${f.repeat};}
`;
  }
  else if(pic.frame) frame = `<div class="oc-deco-frame" style="background-image:url('${pic.frame}')" aria-hidden="true"></div>`;
  else if(ok(s.kbachFrame)) frame = buildKbachFrameOverlay(s.kbachFrame, null, s, "frame");
  if(!bg && !frame) return none;
  return { bg, frame, css:`.oc-deco-bg{position:absolute;inset:0;z-index:1;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none;}
.oc-deco-frame{position:absolute;inset:0;z-index:6;background-size:100% 100%;background-position:center;background-repeat:no-repeat;pointer-events:none;}
.open-cover .kb-frame,.open-cover .kb-ov,.open-cover .kbach-custom-frame{z-index:6;}
${bfCss}` };
}
// Four-corner frame around every information block (see BLOCK_FRAMES in wib-data.js). Not used when a layout is on (a layout draws its own).
function blockFrameCssFor_(k, sizePct, SEL){
  const f = BLOCK_FRAMES[k], u = blockFrameUrl_(k);
  const n = Number(sizePct), size = (Number.isFinite(n) ? Math.max(50, Math.min(200, n)) : 100) / 100;
  const [t, r, b, l] = f.slice, q = v => (v / l).toFixed(4);
  const after = SEL.split(",").map(x => x + "::after").join(",");
  const pad = "max(22px,calc(" + f.pad + "px * " + size + ")) !important";
  const bw = "calc(var(--bf-px) * " + q(t) + ") calc(var(--bf-px) * " + q(r) + ") calc(var(--bf-px) * " + q(b) + ") var(--bf-px)";
  return `
${SEL}{position:relative;overflow:visible;--bf-px:calc(min(${f.w}px,${(f.w / 3.9).toFixed(2)}vw) * ${size});padding-left:${pad};padding-right:${pad};padding-top:${pad};padding-bottom:${pad};}
${after}{content:"";position:absolute;inset:calc(-1 * min(var(--bf-px) * .3,14px));border:solid transparent;border-width:${bw};border-image:url('${u}') ${t} ${r} ${b} ${l} / ${bw} ${f.repeat};pointer-events:none;z-index:3;box-sizing:border-box;}
`;
}
function buildBlockFrameCss_(s){
  const k = s && s.blockFrame;
  if(!k || k === "none" || !hasOwn(BLOCK_FRAMES, k)) return "";
  // every information block: welcome · countdown (one frame for the whole row) · programme · pictures · video · dress colours · location · contact · gift
  return blockFrameCssFor_(k, s.blockFrameSize, ".welcome,.dress-card,.venue-card,.contact-card,.gift-card,.countdown,.khcal,.timeline,.gallery,.vid-block");
}
// ស៊ុមពិសេសរបស់ប្លុកនីមួយៗ (រូប · កុងទ័រ) — ឈ្នះស៊ុមរបស់ធៀបទាំងមូល (specificity ខ្ពស់ជាង)
function buildBlockOwnFrameCss_(s){
  return (Array.isArray(s && s.blocks) ? s.blocks : []).map(b => {
    if(!b || (b.type !== "photo" && b.type !== "countdown") || !b.frame || !hasOwn(BLOCK_FRAMES, b.frame) || !/^[A-Za-z0-9_-]{1,24}$/.test(b.id || "")) return "";
    const sc = ".blk-fr-" + b.id;
    return blockFrameCssFor_(b.frame, s.blockFrameSize, sc + " .gallery," + sc + " .countdown");
  }).join("");
}
// កុងទ័រក្នុងប្លុក — រាប់ថយក្រោយទៅកាលបរិច្ឆេទផ្ទាល់ខ្លួន (ម៉ោងកម្ពុជា +07:00 ដូចកុងទ័រធៀប)
function buildBlocksJs_(s){
  if(!(Array.isArray(s && s.blocks) ? s.blocks : []).some(b => b && b.type === "countdown" && /^\d{4}-\d{2}-\d{2}$/.test(b.date || ""))) return "";
  return `<script>(function(){
var els=document.querySelectorAll("[data-cd]"); if(!els.length) return;
function p(n){return String(n).padStart(2,"0");}
var timer=null;
function tick(){
  var now=Date.now(), live=false;
  Array.prototype.forEach.call(els,function(el){
    var t=Date.parse(el.getAttribute("data-cd")); if(!t) return;
    var d=t-now;
    if(d<=0){
      if(el.getAttribute("data-fin")) return;
      el.setAttribute("data-fin","1");
      el.innerHTML='<div class="cd-unit" style="width:auto;padding:16px 26px;"><div class="cd-num" style="font-size:18px;"></div></div>';
      el.querySelector(".cd-num").textContent=el.getAttribute("data-done")||"";
      return;
    }
    live=true;
    var v={d:Math.floor(d/86400000),h:Math.floor((d%86400000)/3600000),m:Math.floor((d%3600000)/60000),s:Math.floor((d%60000)/1000)};
    Array.prototype.forEach.call(el.querySelectorAll("[data-u]"),function(n){ n.textContent=p(v[n.getAttribute("data-u")]); });
  });
  if(!live&&timer){ clearInterval(timer); timer=null; }
}
tick(); timer=setInterval(tick,1000);
})();<\/script>`;
}
// <link rel="preload"> for the pictures of the opening screen (seal, door / curtain / … pictures, cover frame + background), placed at the very top of <head>
// so they start downloading BEFORE the browser reads the big inline data (photos, song) further down the page.
function coverPreloadLinks_(s){
  const urls = [];
  try{
    const ly = layoutOf_(s);
    { const k0 = hasOwn(COVER_STYLES, s.openStyle) ? s.openStyle : "door", sp0 = lySealSpec_(s);   // the chosen seal: same for every opening, with or without a layout
      if(sp0 && SEAL_ALL_STYLES.indexOf(k0) >= 0) urls.push(lySealUrls_(sp0.file, sp0.legacy)[0]); }
    if(ly){
      if(s.blockFrame && s.blockFrame !== "none" && hasOwn(BLOCK_FRAMES, s.blockFrame)) urls.push(blockFrameUrl_(s.blockFrame));
      if(ly.art && ly.art.gate && ly.art.gate.file && s.openStyle === "gate") { urls.push(lyUrl_(ly.art.gate.file)); if(ly.art.gate.tint) urls.push(lyUrl_(ly.art.gate.tint)); }   // l5 gate picture
    }else{
      const key = hasOwn(COVER_STYLES, s.openStyle) ? s.openStyle : "door";
      const iu = (COVER_IMG_STYLES[key] && !s.__noCoverImg) ? coverImgFor_(key, s) : null;
      if(iu) Object.keys(iu).forEach(k => urls.push(iu[k]));
      const bfk = (s.blockFrame && s.blockFrame !== "none" && hasOwn(BLOCK_FRAMES, s.blockFrame)) ? s.blockFrame : "";
      if(bfk) urls.push(blockFrameUrl_(bfk));   // the same picture frames the cover and the information blocks
      if(COVER_DECO_STYLES.indexOf(key) >= 0){ const dc = coverDecoFor_(s); if(dc){ if(dc.bg) urls.push(dc.bg); if(dc.frame && !bfk) urls.push(dc.frame); } }
    }
  }catch(e){}
  return urls.filter((u, i) => u && urls.indexOf(u) === i).map(u => `<link rel="preload" as="image" fetchpriority="high" href="${escapeHtml(u)}">`).join("");
}
function buildMusicParts(s){
  const music = (!s.musicOff && musicAsset && (musicAsset.dataUrl || musicAsset.url)) ? musicAsset : null;
  if(!music && !s.coverAlways) return { css:"", html:"", js:"" };

  const key = hasOwn(COVER_STYLES, s.openStyle) ? s.openStyle : "door";
  const cfg = COVER_STYLES[key];
  const names = [s.groomName || s.groomNameEn, s.brideName || s.brideNameEn].filter(Boolean).map(escapeHtml).join(" & ");
  const g = s.__guestName ? escapeHtml(s.__guestName) : "";
  const previewAttr = s.__preview ? ' data-preview="1"' : "";
  // picture mode: when this screen's pictures exist in images/open/, draw it from the pictures (see COVER_IMG in wib-data.js)
  const imgU = (s.__noCoverImg || !COVER_IMG_STYLES[key]) ? null : coverImgFor_(key, s);
  const p = imgU ? COVER_IMG_STYLES[key].parts({ names, s }, imgU) : cfg.parts({ names, s });
  const deco = coverDeco_(key, s);
  // seal button for the 6 classic screens: the seal chosen in the Style tab, with or without a layout (the envelope + tap screens draw the same seal in wib-layouts.js)
  const sealSp = (SEAL_BTN_STYLES.indexOf(key) >= 0) ? lySealSpec_(s) : null;

  const namesHtml = (names && p.names !== false) ? `<p class="oc-names display oc-fade">${names}</p>` : "";
  // the big wedding title on the opening screen — every opening style, with or without a layout (the layout seal / tap screens already draw it themselves)
  const wTitle = (typeof lyHeroTitleText_ === "function") ? lyHeroTitleText_(s, "km") : "";
  const alreadyT = [p.top, p.mid, p.behind, p.after].join("").indexOf("ly-cover-title") >= 0;
  const wTitleHtml = (wTitle && !alreadyT) ? `<style>.oc-names.oc-wtitle{font-size:clamp(18px,5.4vw,28px);line-height:1.4;margin:0 0 10px;}</style><p class="oc-names oc-wtitle display oc-fade">${escapeHtml(wTitle)}</p>` : "";
  const capHtml = p.btnKm   // a screen can give its own button words (l5 gate: «បើកចូល» / Enter)
    ? `<span class="oc-km">${p.btnKm}</span><span class="oc-en">${p.btnEn || ""}</span>`
    : (g && !p.genericBtn)
    ? `<span class="oc-km">ជូនចំពោះ ${g}</span><span class="oc-en">Dear ${g}</span>`
    : `<span class="oc-km">ចុចដើម្បីបើកធៀបអញ្ជើញ</span><span class="oc-en">Tap to open your invitation</span>`;
  const btnHtml = sealSp
    ? `<button class="oc-btn oc-sealbtn oc-fade" id="openBtn" type="button"><span class="oc-sealwrap"${sealSp.user ? ` style="--seal-size:${sealSp.user}px"` : ""}>${lySealImg_(sealSp, "oc-sealbtn-pic")}</span>${capHtml}</button>`
    : `<button class="oc-btn oc-fade" id="openBtn" type="button">${capHtml}</button>`;
  const hintHtml = ((g && !p.genericBtn) ? `<p class="oc-hint oc-fade">ចុចដើម្បីបើកធៀបអញ្ជើញ<span>Tap to open your invitation</span></p>` : "")
    + (music ? `<p class="oc-hint oc-fade">សូមបើកសំឡេងដើម្បីស្តាប់ចម្រៀង<span>Turn your sound on for the music</span></p>` : "");

  const css = (music ? MUSIC_BTN_CSS : "") + OC_BASE_CSS + (imgU ? COVER_IMG_STYLES[key].css(imgU) : cfg.css) + deco.css + (sealSp ? SEAL_BTN_CSS : "");

  const musicTitle = music ? String(music.name || "").replace(/\.(mp3|m4a|wav|ogg|aac|flac)$/i, "").trim() : "";
  const musicHtml = music ? `
<audio id="bgm" src="${music.url ? escapeHtml(music.url) : music.dataUrl}" loop preload="metadata"></audio>
<div class="music-dock" id="musicDock">${musicTitle ? `<span class="mb-title"><span class="mb-marq" id="musicMarq"><span class="mb-txt" id="musicTxt">${escapeHtml(musicTitle)}</span></span></span>` : ""}<button class="music-btn" id="musicBtn" type="button" aria-pressed="false" aria-label="Music" title="${escapeHtml(musicTitle || "ចម្រៀង / Music")}">
  <svg class="ico-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
  <svg class="ico-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="3" y1="3" x2="21" y2="21"/></svg>
</button></div>` : "";
  const html = musicHtml + `
<div class="open-cover oc-s-${key}" id="openCover" role="dialog" aria-modal="true" aria-label="Open invitation"${previewAttr}>${deco.bg}${p.behind || ""}<div class="oc-inner">${p.top || ""}${wTitleHtml}${namesHtml}${p.mid || ""}${btnHtml}${p.after || ""}${hintHtml}</div>${deco.frame}</div>`;

  const js = `
var ocEl=document.getElementById('openCover');
var bgm=document.getElementById('bgm');
var playMusic=function(){};
if(bgm){
  var mBtn=document.getElementById('musicBtn');
  var mDock=document.getElementById('musicDock');
  var baseVol=0.7;
  var fadeVol=function(){
    var d=bgm.duration, ct=bgm.currentTime, v=baseVol;
    if(d && isFinite(d) && d>8){
      var tail=d-ct;
      if(tail>=0 && tail<3){ v=baseVol*(tail/3); }
      else if(ct<2){ v=baseVol*Math.min(1,0.15+0.85*ct/2); }
    }
    try{ bgm.volume=Math.max(0,Math.min(1,v)); }catch(e){}
  };
  fadeVol();
  bgm.addEventListener('timeupdate',fadeVol);
  var wasPlaying=false;
  var syncMusic=function(){
    if(!mBtn) return;
    var on=!bgm.paused;
    mBtn.classList.toggle('on',on);
    if(mDock) mDock.classList.toggle('on',on);
    mBtn.setAttribute('aria-pressed',on?'true':'false');
  };
  playMusic=function(){
    try{ var pr=bgm.play(); if(pr&&pr.catch){ pr.catch(function(){ syncMusic(); }); } }catch(e){}
  };
  bgm.addEventListener('play',syncMusic);
  bgm.addEventListener('pause',syncMusic);
  var mTxt=document.getElementById('musicTxt'), mMarq=document.getElementById('musicMarq');
  var fitTitle=function(){
    if(!mTxt||!mMarq) return;
    mMarq.classList.remove('run'); mTxt.style.animationDuration='';
    mMarq.style.width='0px';
    var w=mTxt.offsetWidth;
    var cap=Math.max(60,Math.min(150,window.innerWidth-130));
    mMarq.style.width=Math.min(w+1,cap)+'px'; if(mMarq.parentNode){ mMarq.parentNode.style.setProperty('--mbw',(Math.min(w+1,cap)+45)+'px'); }
    if(w>cap){
      mTxt.style.animationDuration=Math.max(7,Math.round(w/22))+'s';
      mMarq.classList.add('run');
    }
  };
  fitTitle();
  window.addEventListener('resize',fitTitle);
  if(document.fonts&&document.fonts.ready){ document.fonts.ready.then(fitTitle); }
  syncMusic();
  if(mBtn){ mBtn.addEventListener('click',function(){ if(bgm.paused){ playMusic(); } else { bgm.pause(); } }); }
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){ wasPlaying=!bgm.paused; bgm.pause(); }
    else if(wasPlaying){ wasPlaying=false; playMusic(); }
  });
}
if(ocEl){
  var seenKey='wib-cover-seen';
  var isPreview=ocEl.getAttribute('data-preview')==='1';
  var alreadySeen=false;
  if(isPreview){ try{ alreadySeen=sessionStorage.getItem(seenKey)==='1'; }catch(e){} }
  if(alreadySeen){
    ocEl.parentNode.removeChild(ocEl);
  }else{
    document.body.classList.add('oc-noscroll');
    var opened=false, reduce=false;
    try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
    ocEl.addEventListener('click',function(){
      if(opened) return;
      opened=true;
      playMusic();
      if(isPreview){ try{ sessionStorage.setItem(seenKey,'1'); }catch(e){} }
      ocEl.classList.add('opening');
      setTimeout(function(){
        ocEl.classList.add('finish');
        document.body.classList.remove('oc-noscroll');
        if(typeof waStart==='function'){ try{ waStart(true); }catch(e){} }
        setTimeout(function(){ if(ocEl.parentNode){ ocEl.parentNode.removeChild(ocEl); } },650);
      },reduce?0:${cfg.finishMs});
    });
  }
}
`;
  return { css, html, js };
}

function buildGalleryHtml(s, theme){
  const placeholderIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5.5-5-4 4-2-2L3 18"/></svg>`;
  const photosForGallery = s.photos.filter(Boolean).length ? s.photos.filter(Boolean) : [null,null,null,null];
  return photosForGallery.map((photo,i) => {
    let extraClass = "";
    if(s.galleryStyle==="grid") extraClass = (i%4===0 || i%4===3) ? " wide" : "";
    if(s.galleryStyle==="polaroid") extraClass = " rot-"+(i%3);
    const adj = (photo && s.photoAdj && s.photoAdj[i]) ? s.photoAdj[i] : null;
    const adjSt = adj ? ` style="object-fit:cover;object-position:${adj.x}% ${adj.y}%;transform:scale(${(adj.z / 100).toFixed(2)});transform-origin:${adj.x}% ${adj.y}%;"` : "";
    const inner = photo
      ? `<img src="${photo}" alt="photo ${i+1}"${adjSt}>`
      : `${placeholderIcon}<span>រូបភាព ${i+1}</span>`;
    return `<div class="gallery-item${extraClass}"><div class="frame${photo?" photo":""}${adj ? " pz" : ""}">${inner}</div></div>`;
  }).join("");
}

// ---------- Video (link embed) ----------
// Turns a pasted link into a safe embed. Only http(s) links are accepted. YouTube / Facebook / TikTok / Vimeo become
// players; a direct .mp4/.webm/.mov file becomes a <video>; any other https link becomes a "watch" button.
function parseVideo(raw){
  const u0 = (raw || "").trim();
  if(!/^https?:\/\//i.test(u0)) return null;
  let u; try{ u = new URL(u0); }catch(e){ return null; }
  const host = u.hostname.replace(/^(www|m|web|mobile)\./, "").toLowerCase();
  const path = u.pathname;
  const okId = x => /^[\w-]{5,30}$/.test(x || "");
  if(host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be"){
    let id = "", vertical = false, m;
    if(host === "youtu.be") id = path.split("/")[1];
    else if((m = path.match(/^\/(shorts|embed|live|v)\/([\w-]+)/))){ id = m[2]; vertical = m[1] === "shorts"; }
    else id = u.searchParams.get("v");
    if(okId(id)) return { kind:"iframe", provider:"youtube", src:"https://www.youtube-nocookie.com/embed/" + id + "?rel=0&playsinline=1", ratio: vertical ? "9/16" : "16/9", vertical, url:u0 };
  }
  if(host === "vimeo.com" || host === "player.vimeo.com"){
    const m = path.match(/(\d{6,12})/);
    if(m){
      // unlisted / private Vimeo videos need their hash (vimeo.com/ID/HASH or ?h=HASH), otherwise the player stays black
      const hm = path.match(/\/\d{6,12}\/([0-9a-f]{8,16})/i);
      const h = u.searchParams.get("h") || (hm ? hm[1] : "");
      return { kind:"iframe", provider:"vimeo", src:"https://player.vimeo.com/video/" + m[1] + (/^[\w]{6,20}$/.test(h) ? "?h=" + h : ""), ratio:"16/9", vertical:false, url:u0 };
    }
  }
  if(host === "tiktok.com"){
    const m = path.match(/\/video\/(\d{8,25})/);
    if(m) return { kind:"iframe", provider:"tiktok", src:"https://www.tiktok.com/embed/v2/" + m[1], ratio:"9/16", vertical:true, url:u0 };
    // short links (vm.tiktok.com, tiktok.com/t/…) hide the video id and cannot be resolved in the browser -> button to open it
  }
  if(host === "facebook.com" || host === "fb.com"){
    // Facebook's video player only embeds PUBLIC videos given by their full address; "share" links redirect and show a black box
    if(!/^\/share\//.test(path) && /\/(videos?|watch|reel|reels)\b|[?&]v=/.test(path + u.search)){
      const vertical = /\/reels?\//.test(path);
      return { kind:"iframe", provider:"facebook", src:"https://www.facebook.com/plugins/video.php?href=" + encodeURIComponent(u0) + "&show_text=false&width=" + (vertical ? 340 : 560), ratio: vertical ? "9/16" : "16/9", vertical, url:u0 };
    }
  }
  if(/\.(mp4|webm|mov|m4v)$/i.test(path)) return { kind:"video", provider:"file", src:u0, ratio:"16/9", vertical:false, url:u0 };
  return { kind:"link", provider:"link", src:u0, url:u0 };
}
// A small map preview for the venue card. Uses the coordinates inside the pasted Google Maps link when there are any,
// otherwise searches by venue name + address. No API key needed. The embed itself is not touchable (so it never
// traps page scrolling on a phone); tapping it opens the full map in a new tab.
function buildMapPreview(s, lang, mapsUrl, venueName, venueAddr){
  let q = "", pin = false;
  const cm = (s.venueCoords || "").trim().match(/^(-?\d{1,3}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  const m = (cm && Math.abs(+cm[1]) <= 90 && Math.abs(+cm[2]) <= 180) ? cm : mapsUrl && (mapsUrl.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/) || mapsUrl.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/) || mapsUrl.match(/[?&](?:q|ll|query)=(-?\d{1,3}\.\d+)(?:,|%2C)(-?\d{1,3}\.\d+)/i));
  if(m){ q = m[1] + "," + m[2]; pin = true; }
  else q = [venueName, venueAddr].map(x => (x || "").trim()).filter(Boolean).join(" ").slice(0, 200);
  if(!q) return { html:"", openUrl:mapsUrl || "" };
  const openUrl = mapsUrl || ("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q));
  // With coordinates: plain map centred on the spot (no Google marker) + our own pin in the theme colour.
  // Without them: Google's search embed (it draws its own red marker).
  const src = "https://www.google.com/maps?" + (pin ? "ll=" : "q=") + encodeURIComponent(q) + "&z=16&output=embed&hl=" + (lang === "km" ? "km" : "en");
  const pinHtml = pin ? `<span class="map-pin-ring"></span><svg class="map-pin" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 1.5C9.4 1.5 1.5 9.6 1.5 19.5 1.5 32.6 20 50.5 20 50.5S38.5 32.6 38.5 19.5C38.5 9.6 30.6 1.5 20 1.5z" fill="var(--accent-1)" stroke="#fff" stroke-width="2.5"/><circle cx="20" cy="19.5" r="7.5" fill="#fff"/><circle cx="20" cy="19.5" r="3.4" fill="var(--accent-2)"/></svg>` : "";
  const label = lang === "km" ? "បើកផែនទី" : "Open map";
  const html = `<div class="map-embed"><iframe src="${escapeHtml(src)}" loading="lazy" tabindex="-1" aria-hidden="true" referrerpolicy="no-referrer-when-downgrade" title="Map"></iframe>${pinHtml}<a class="map-embed-hit" href="${escapeHtml(openUrl)}" target="_blank" rel="noopener" aria-label="${label}"></a><span class="map-embed-tag">&#128205; ${label}</span></div>`;
  return { html, openUrl };
}

function buildVideoHtml(v, lang){
  if(!v) return "";
  if(v.kind === "link"){
    const t = lang === "km" ? "មើលវិឌីអូ" : "Watch video";
    let host = ""; try{ host = new URL(v.src).hostname.replace(/^www\./, ""); }catch(e){}
    return `<a class="video-card" href="${escapeHtml(v.src)}" target="_blank" rel="noopener"><span class="vc-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span><span class="vc-host">${escapeHtml(host)}</span><span class="vc-cta">${t}</span></a>`;
  }
  const style = `--vr:${v.ratio};${v.vertical ? "max-width:340px;" : ""}`;
  if(v.kind === "video"){
    // If the file cannot be played (blocked, wrong format, not a direct link) swap the black box for a "watch video" button.
    const card = buildVideoHtml({ kind:"link", src:v.url, url:v.url }, lang).replace('class="video-card"', 'class="video-card vid-hide"');
    const src = escapeHtml(v.src) + (v.src.indexOf("#") < 0 ? "#t=0.1" : "");   // #t=0.1 makes iOS show the first frame instead of black
    return `<div class="video-wrap" style="${style}"><video src="${src}" controls playsinline preload="metadata" onerror="var w=this.parentNode;w.classList.add('vid-hide');var c=w.nextElementSibling;if(c)c.classList.remove('vid-hide');"></video></div>${card}`;
  }
  const iframe = `<div class="video-wrap" style="${style}"><iframe src="${escapeHtml(v.src)}" loading="lazy" allowfullscreen allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen" referrerpolicy="strict-origin-when-cross-origin" title="Video"></iframe></div>`;
  if(v.provider === "youtube") return iframe;
  // Facebook / TikTok / Vimeo only play if the video is public and embedding is allowed (and not in every in-app browser).
  // The page cannot detect a failed embed, so always offer a plain link underneath.
  const cap = lang === "km" ? "បើមិនឃើញវិឌីអូ សូមចុចទីនេះដើម្បីមើល" : "Video not showing? Tap here to watch";
  return iframe + `<a class="video-open" href="${escapeHtml(v.url)}" target="_blank" rel="noopener">▶ ${cap}</a>`;
}

// តំណនៅបាតធៀបភ្ញៀវ (LT Media) — កែតំណទាំងពីរនៅទីនេះតែមួយកន្លែង
const LT_TG_ICON = "data:image/png;base64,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";
const LT_TELEGRAM_URL = "https://t.me/LTMediakh_bot";
const LT_INVITE_URL = "https://konkhmer406424-svg.github.io/Wedding-Invitation/";   // ទំព័រ Builder — បើប្តូរឈ្មោះ repo ត្រូវកែត្រង់នេះតាម
// ---------- ប្លុកបន្ថែម (s.blocks) — អក្សរ · រូប · Link/វិឌីអូ/ផែនទី · ខណ្ឌ ----------
// បង្ហាញបន្ទាប់ពីផ្នែកអាពាហ៍ពិពាហ៍ · ប្រើពុម្ពអក្សរ ពណ៌ ឥទ្ធិពល ចលនា ជាសកលរបស់ធៀប · ពណ៌/ទំហំ/ផ្ទៃ របស់ប្លុកនីមួយៗអាចកែបាន
function buildBlockHtml_(b, s, t, lang, isPrev, divider, galleryClass){
  if(!b || typeof b !== "object") return "";
  const isKm = lang === "km";
  const id = escapeHtml(String(b.id || ""));
  const frCls = ((b.type === "photo" || b.type === "countdown") && b.frame && hasOwn(BLOCK_FRAMES, b.frame) && /^[A-Za-z0-9_-]{1,24}$/.test(b.id || "")) ? " blk-fr-" + b.id : "";
  const wrap = (cls, inner) => `<section class="blk ${cls}${frCls}" data-blk="${id}"><div class="wrap">${inner}</div></section>`;
  const empty = (kmTxt, enTxt) => isPrev ? `<p class="blk-empty">${isKm ? kmTxt : enTxt}</p>` : "";
  const pick = (a, e) => String(isKm ? (a || "") : (e || a || "")).trim();
  const okUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || "").trim());
  if(b.type === "divider") return wrap("blk-divider", divider);
  if(b.type === "countdown"){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date || "")) return isPrev ? wrap("blk-cd", empty("មិនទាន់កំណត់ថ្ងៃ — ចុចដើម្បីកែ", "No date yet — tap to edit")) : "";
    const LB = LABELS[lang];
    const iso = `${b.date}T${/^\d{2}:\d{2}$/.test(b.time || "") ? b.time : "00:00"}:00+07:00`;
    const title = pick(b.title, b.titleEn), done = pick(b.done, b.doneEn) || LB.congrats;
    const unit = (u, lab) => `<div class="cd-unit"><div class="cd-num" data-u="${u}">00</div><div class="cd-label">${lab}</div></div>`;
    return wrap("blk-cd", `${title ? `<h2 class="section-title display">${escapeHtml(title)}</h2>` : ""}<div class="countdown" data-cd="${iso}" data-done="${escapeHtml(done)}">${unit("d", LB.days)}${unit("h", LB.hours)}${unit("m", LB.minutes)}${unit("s", LB.seconds)}</div>`);
  }
  if(b.type === "text"){
    const txt = pick(b.km, b.en);
    if(!txt) return isPrev ? wrap("blk-text", empty("មិនទាន់មានអត្ថបទ — ចុចដើម្បីកែ", "No text yet — tap to edit")) : "";
    const body = escapeHtml(txt).replace(/\n/g, "<br>");
    const colSt = b.color ? ` style="color:${escapeHtml(b.color)};"` : "";
    const inSt = [`text-align:${["left", "center", "right"].indexOf(b.align) >= 0 ? b.align : "center"};`];
    const z = Math.round(Number(b.size)); if(isFinite(z) && z !== 100) inSt.push(`zoom:${(Math.max(60, Math.min(240, z)) / 100).toFixed(2)};`);
    if(b.bg) inSt.push(`background:${escapeHtml(b.bg)};padding:16px 20px;border-radius:16px;`);
    const el = b.kind === "heading" ? `<h2 class="section-title display blk-t"${colSt}>${body}</h2>`
      : (b.kind === "sub" ? `<p class="section-sub blk-t"${colSt}>${body}</p>` : `<p class="blk-body blk-t"${colSt}>${body}</p>`);
    return wrap("blk-text", `<div class="blk-inner" style="${inSt.join("")}">${el}</div>`);
  }
  if(b.type === "photo"){
    const urls = (Array.isArray(b.urls) ? b.urls : []).filter(Boolean);
    if(!urls.length) return isPrev ? wrap("blk-photo", empty("មិនទាន់មានរូប — ចុចដើម្បីបន្ថែម", "No photo yet — tap to add")) : "";
    const cap = pick(b.cap, b.capEn);
    const cls = urls.length === 1 ? "gallery gallery-style-single" : galleryClass;
    return wrap("blk-photo", `<div class="${cls}">${buildGalleryHtml(Object.assign({}, s, { photos: urls, photoAdj: null }), t)}</div>${cap ? `<p class="section-sub blk-cap">${escapeHtml(cap)}</p>` : ""}`);
  }
  if(b.type === "link"){
    const url = String(b.url || "").trim();
    const label = pick(b.label, b.labelEn);
    if(!okUrl(url)) return isPrev ? wrap("blk-link", empty("មិនទាន់មាន Link — ចុចដើម្បីកែ", "No link yet — tap to edit")) : "";
    const cap = label ? `<p class="section-sub blk-cap">${escapeHtml(label)}</p>` : "";
    if(b.kind === "video"){
      const v = parseVideo(url);
      if(v) return wrap("blk-video", `${cap}<div class="vid-block">${buildVideoHtml(v, lang)}</div>`);
    }
    if(b.kind === "map"){
      const mp = buildMapPreview(Object.assign({}, s, { venueCoords: "" }), lang, url, label, "");
      if(mp.html) return wrap("blk-map", `<div class="venue-card">${label ? `<p class="venue-name display">${escapeHtml(label)}</p>` : ""}${mp.html}${mp.openUrl ? `<a class="map-btn" href="${escapeHtml(mp.openUrl)}" target="_blank" rel="noopener">${LABELS[lang].mapBtn}</a>` : ""}</div>`);
    }
    const ico = b.kind === "file" ? "📎" : (b.kind === "map" ? "📍" : (b.kind === "video" ? "▶" : "🔗"));
    let host = ""; try{ host = new URL(url).hostname.replace(/^www\./, ""); }catch(e){}
    const txt = label || host || (isKm ? "បើក Link" : "Open link");
    return wrap("blk-link", `<a class="blk-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">${ico}</span> ${escapeHtml(txt)}</a>`);
  }
  return "";
}

function buildSection(s, t, lang){
  const L = LABELS[lang];
  const isKm = lang === "km";
  const groom = isKm ? s.groomName : (s.groomNameEn || s.groomName);
  const bride = isKm ? s.brideName : (s.brideNameEn || s.brideName);
  const eyebrow = isKm ? s.eyebrow : (s.eyebrowEn || s.eyebrow);
  const welcome = isKm ? s.welcomeText : (s.welcomeTextEn || s.welcomeText);
  const thanksNote = isKm ? s.thanksText : (s.thanksTextEn || s.thanksText);
  const hp = (a, b) => s.eventMode ? "" : String(isKm ? (s[a] || "") : (s[b] || s[a] || "")).trim();   // one parent (English falls back to the Khmer text when empty)
  const host1F = hp("host1F", "host1FEn"), host1M = hp("host1M", "host1MEn"), host2F = hp("host2F", "host2FEn"), host2M = hp("host2M", "host2MEn");
  const host1 = [host1F, host1M].filter(Boolean).join(" " + L.and + " ");   // one family on one line (only used when the two blocks are turned off)
  const host2 = [host2F, host2M].filter(Boolean).join(" " + L.and + " ");
  const venueName = isKm ? s.venueName : (s.venueNameEn || s.venueName);
  const venueAddr = isKm ? s.venueAddr : (s.venueAddrEn || s.venueAddr);
  const displayDate = isKm ? kmDate(s.eventDate) : enDate(s.eventDate);
  const heroDateHtml = (typeof khHeroDateHtml === "function" && khHeroDateHtml(s.eventDate, lang)) || displayDate;   // Khmer: lunar + solar line; English: "December 12, 2026"
  const calHtml = (typeof khMonthCalendarHtml === "function") ? khMonthCalendarHtml(s.eventDate, lang) : "";   // month calendar above the countdown

  const ornamentSvg = t.ornate
    ? `<svg width="18" height="18" viewBox="0 0 20 20"><path d="M10 2 C10 8 4 8 4 12 C4 16 10 16 10 18 C10 16 16 16 16 12 C16 8 10 8 10 2 Z" fill="none" stroke="var(--accent-2)" stroke-width="1.2"/></svg>`
    : ``;
  const divider = `<div class="divider"><span class="rule"></span>${ornamentSvg}<span class="rule"></span></div>`;

  const timelineRows = s.timeline.map(item => ({
    time: isKm ? item.time : (item.timeEn || item.time),
    name: isKm ? item.name : (item.nameEn || item.name)
  })).filter(r => (r.time || "").trim() || (r.name || "").trim());          // rows left blank are skipped
  const timelineHtml = timelineRows.map(r =>
    `<div class="tl-item"><div class="tl-time">${escapeHtml(r.time)}</div><p class="tl-name">${escapeHtml(r.name)}</p></div>`
  ).join("");

  const galleryHtml = buildGalleryHtml(s, t);
  const galleryClass = "gallery gallery-style-" + (hasOwn(GALLERY_STYLES, s.galleryStyle) ? s.galleryStyle : "grid");

  const mapsUrl = (s.venueMapLink && /^https?:\/\//i.test(s.venueMapLink.trim())) ? s.venueMapLink.trim() : "";   // http(s) only (blocks javascript: links)

  const contactsHtml = (s.contacts||[]).filter(c => c.name || c.phone).map(c => {
    const cname = isKm ? c.name : (c.nameEn || c.name);
    return `<div class="contact-card"><p class="contact-name">${escapeHtml(cname)}</p>${c.phone ? `<a class="contact-phone" href="tel:${escapeHtml(c.phone.replace(/\s+/g,""))}">${escapeHtml(c.phone)}</a>` : ""}</div>`;
  }).join("");

  // Cover photo: sharp in the middle, softly blurred toward the edges and tinted with the theme colour, so the
  // couple stands out. The photo is passed once as a CSS variable and painted by three stacked layers.
  const cnum = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  const cBlur = cnum(s.coverBlur, 0, 40, 22), cFx = cnum(s.coverFocusX, 0, 100, 50), cFy = cnum(s.coverFocusY, 0, 100, 35), cSharp = cnum(s.coverSharp, 30, 95, 60), cVeil = cnum(s.coverVeil, 0, 100, 35);
  const lyOn = layoutOf_(s);   // ready-made layout (wib-layouts.js) or null
  const rawCover = s.coverOff ? "" : (s.coverPhoto || coverArtUrl(s));   // coverOff = មិនប្រើរូបគម្រប
  const cZoom = cnum(s.coverZoom, 100, 300, 100);
  const coverSrc = (lyOn && lyOn.kind !== "behind") ? "" : rawCover;   // uploaded cover photo, otherwise the chosen stand-in picture from GitHub
  const heroStyle = coverSrc ? ` style="--cover:url('${coverSrc}');--fx:${cFx}%;--fy:${cFy}%;--blur:${cBlur}px;--rx:${cSharp}%;--ry:${Math.round(cSharp * 0.93)}%;--veil:${(cVeil / 100).toFixed(2)};${cZoom > 100 ? `--cz:${(cZoom / 100).toFixed(2)};` : ""}"` : "";
  const heroLayers = coverSrc ? `<span class="hb hb-blur"></span><span class="hb hb-sharp"></span><span class="hb hb-tint"></span>` : "";
  // stand-in picture (from GitHub) = shown clean: no blur, no colour veil. Uploaded photo: blur 0 = no blur at all.
  const heroClass = coverSrc ? ("hero has-cover" + (!s.coverPhoto ? " cover-art" : "") + (cBlur === 0 ? " no-blur" : "") + (cZoom > 100 ? " cz" : "")) : "hero";
  const suf = "-" + lang;

  const guestLineText = s.__guestName ? (isKm ? `ជូនចំពោះ ${s.__guestName}` : `Dear ${s.__guestName},`) : "";
  const guestLineAttrs = guestLineText ? "" : ` style="display:none"`;


  // Which sections have something to show? (In the live preview every section stays visible.)
  const isPrev = !!s.__preview;
  const hasWelcome = !!((welcome || "").trim() || (host1 || "").trim() || (host2 || "").trim());
  const hasCountdown = !!(s.eventDate && s.startTime) && !isNaN(Date.parse(`${s.eventDate}T${s.startTime}:00+07:00`));
  const hasProgram = timelineRows.length > 0;
  const hasRealPhotos = s.photos.filter(Boolean).length > 0;
  const artUrls = hasRealPhotos ? [] : galleryArtUrls(s);   // stand-in pictures (from GitHub), only when there are no real photos
  const hasArt = artUrls.length > 0;
  const hasGallery = hasRealPhotos || hasArt;
  const galleryOut = hasArt ? buildGalleryHtml(Object.assign({}, s, { photos: artUrls }), t) : galleryHtml;
  const galleryCls = (hasArt && artUrls.length === 1) ? "gallery gallery-style-single" : galleryClass;
  const videoInfo = parseVideo(s.videoUrl);
  const mapPrev = buildMapPreview(s, lang, mapsUrl, venueName, venueAddr);
  const hasVenue = !!((venueName || "").trim() || (venueAddr || "").trim() || mapsUrl);
  // parents: each parent on his / her own line; two blocks (groom's side | bride's side) — or one line per family when the staff turned the blocks off
  const hostLines = (a, b) => [a, b].filter(Boolean).map(x => `<div class="host-line">${escapeHtml(x)}</div>`).join("");
  const hostsHtml = (s.hostsSplit !== false && (host1 || host2))
    ? `<div class="hosts hosts-split${(host1 && host2) ? "" : " one"}">${host1 ? `<div class="host-side host-g"><div class="host-label">${L.hostG}</div><div class="host-names">${hostLines(host1F, host1M)}</div></div>` : ""}${host2 ? `<div class="host-side host-b"><div class="host-label">${L.hostB}</div><div class="host-names">${hostLines(host2F, host2M)}</div></div>` : ""}</div>`
    : `<div class="hosts">${escapeHtml(host1)}<br>${escapeHtml(host2)}</div>`;
  // Picture-less layouts (kind "none", e.g. l1): parents + invitation text sit at the top of the hero (above the names), like a printed card.
  // Any other layout can opt in with  hostsTop:true  (or opt out of kind "none" with  hostsTop:false)  in its wib-layout-lN.js.
  const hostsTopMode = (s.hostsTop === "on" || s.hostsTop === "off") ? s.hostsTop : "auto";   // builder choice: auto = follow the layout · on = parents at the top of every layout (also with no layout) · off = never
  const topHosts = hostsTopMode === "on" ? true : (hostsTopMode === "off" ? false : !!(lyOn && (lyOn.hostsTop === true || (lyOn.kind === "none" && lyOn.hostsTop !== false))));
  const secOff_ = Array.isArray(s.secOff) ? s.secOff : [];   // ផ្នែកដែលមិនប្រើ
  const welcomeOff = secOff_.indexOf("welcome") >= 0;
  const hasHostsTop = !!((host1 || host2) && topHosts && !welcomeOff), hasWelcomeTop = !!(topHosts && !welcomeOff && (welcome || "").trim());
  // the short invitation line (eyebrow) travels with the top block, so "សូមគោរពអញ្ជើញ…" sits right above the invitation text ("ក្នុងឱកាសដ៏…")
  const eyebrowP = `<p class="eyebrow">${escapeHtml(eyebrow)}</p>`;
  const hasTopBlock = !!(hasHostsTop || hasWelcomeTop);
  const eyebrowInTop = !!(hasTopBlock && String(eyebrow || "").trim());
  const hostsTopHtml = hasTopBlock
    ? `<div class="hero-hosts">${hasHostsTop ? hostsHtml : ""}${(hasHostsTop && (eyebrowInTop || hasWelcomeTop)) ? `<div class="hero-hosts-rule"></div>` : ""}${eyebrowInTop ? eyebrowP : ""}${hasWelcomeTop ? `<p class="hero-invite">${escapeHtml(welcome)}</p>` : ""}</div>` : "";
  // big wedding title above everything in the hero (like the section headings); a layout can ship a default (l1)
  const heroTitleTxt = (typeof lyHeroTitleText_ === "function") ? lyHeroTitleText_(s, lang) : String(isKm ? (s.heroTitle || "") : (s.heroTitleEn || s.heroTitle || "")).trim();
  const heroTitleHtml = heroTitleTxt ? `<h2 class="section-title display hero-title">${escapeHtml(heroTitleTxt)}</h2>` : "";
  const secTitles_ = (s.secTitles && typeof s.secTitles === "object") ? s.secTitles : {};   // ក្បាលពាក្យផ្នែកដែលកែ (wib-edit.js)
  const sb = (k, d) => { const o = (s.secSubs || {})[k]; const v = (o && typeof o[lang] === "string") ? o[lang].trim() : ""; return v ? escapeHtml(v) : d; };
  const tt = (k, d) => { const o = secTitles_[k]; const v = (o && typeof o[lang] === "string") ? o[lang].trim() : ""; return v ? escapeHtml(v) : d; };
  const secWelcome   = (!topHosts && (isPrev || hasWelcome))   ? `<section data-nav="welcome"><div class="wrap"><div class="welcome">
<p>${escapeHtml(welcome)}</p>
${hostsHtml}
</div></div></section>` : "";
  const secCountdown = (isPrev || hasCountdown) ? `<section data-nav="countdown"><div class="wrap">
<h2 class="section-title display">${tt("countdown", L.countdownTitle)}</h2>
<p class="section-sub" data-sub="countdown">${sb("countdown", L.countdownSub)}</p>
${calHtml}
<div class="countdown" id="countdown${suf}">
<div class="cd-unit"><div class="cd-num" id="cd-d${suf}">00</div><div class="cd-label">${L.days}</div></div>
<div class="cd-unit"><div class="cd-num" id="cd-h${suf}">00</div><div class="cd-label">${L.hours}</div></div>
<div class="cd-unit"><div class="cd-num" id="cd-m${suf}">00</div><div class="cd-label">${L.minutes}</div></div>
<div class="cd-unit"><div class="cd-num" id="cd-s${suf}">00</div><div class="cd-label">${L.seconds}</div></div>
</div>${hasCountdown ? `<div class="cal-wrap"><button class="cal-btn" type="button" data-lang="${lang}">${L.calBtn}</button></div>` : ""}</div></section>` : "";
  const secCalOnly   = (!isPrev && !hasCountdown && calHtml) ? `<section><div class="wrap">${calHtml}</div></section>` : "";
  const secProgram   = (isPrev || hasProgram)   ? `<section data-nav="program"><div class="wrap">
<h2 class="section-title display">${tt("program", L.programTitle)}</h2>
<p class="section-sub">${displayDate}</p>
<div class="timeline">${timelineHtml}</div>
</div></section>` : "";
  const secGallery   = (isPrev || hasGallery)   ? `<section data-nav="gallery"><div class="wrap">
<h2 class="section-title display">${tt("gallery", L.galleryTitle)}</h2>
<p class="section-sub" data-sub="gallery">${sb("gallery", L.gallerySub)}</p>
<div class="${galleryCls}">${galleryOut}</div>
</div></section>` : "";
  const secVideo     = videoInfo ? `<section data-nav="video"><div class="wrap">
<h2 class="section-title display">${tt("video", L.videoTitle)}</h2>
<p class="section-sub" data-sub="video">${sb("video", L.videoSub)}</p>
<div class="vid-block">${buildVideoHtml(videoInfo, lang)}</div>
</div></section>` : (isPrev ? `<section data-nav="video"><div class="wrap">
<h2 class="section-title display">${tt("video", L.videoTitle)}</h2>
` + `<p class="section-sub" style="opacity:.6">${isKm ? "មិនទាន់មានលីងវិឌីអូ" : "No video link yet"}</p>` + `</div></section>` : "");
  const secVenue     = (isPrev || hasVenue)     ? `<section data-nav="venue"><div class="wrap">
<h2 class="section-title display">${tt("venue", L.venueTitle)}</h2>
<div class="venue-card">
<p class="venue-name display">${escapeHtml(venueName)}</p>
<p class="venue-addr">${escapeHtml(venueAddr)}</p>
${mapPrev.html}
${mapPrev.openUrl ? `<a class="map-btn" href="${escapeHtml(mapPrev.openUrl)}" target="_blank" rel="noopener">${L.mapBtn}</a>` : ""}
</div>
</div></section>` : "";
  const secContacts  = contactsHtml ? `<section data-nav="contacts"><div class="wrap">
<h2 class="section-title display">${tt("contacts", L.contactsTitle)}</h2>
<p class="section-sub" data-sub="contacts">${sb("contacts", L.contactsSub)}</p>
<div class="contact-grid">${contactsHtml}</div>
</div></section>` : (isPrev ? `<section data-nav="contacts"><div class="wrap">
<h2 class="section-title display">${tt("contacts", L.contactsTitle)}</h2>
` + `<p class="section-sub" style="opacity:.6">${isKm ? "មិនទាន់មានលេខទំនាក់ទំនង" : "No contacts yet"}</p>` + `</div></section>` : "");
  // Owner's KHQR (wedding gift): groom's side / bride's side, each shown only when an image was uploaded
  const imgOk = v => typeof v === "string" && /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(v);
  const gifts = [["khqrGroom", L.giftGroom, "groom"], ["khqrBride", L.giftBride, "bride"]].filter(g => imgOk(s[g[0]]));
  const secGift      = gifts.length ? `<section data-nav="gift"><div class="wrap">
<h2 class="section-title display">${tt("gift", L.giftTitle)}</h2>
<p class="section-sub" data-sub="gift">${sb("gift", L.giftSub)}</p>
<div class="gift-grid">${gifts.map(g => `<div class="gift-card"><p class="gift-who">${g[1]}</p><img class="gift-qr" src="${s[g[0]]}" alt="KHQR">
<a class="gift-save" href="${s[g[0]]}" download="KHQR-${g[2]}.${/^data:image\/png/.test(s[g[0]]) ? "png" : "jpg"}">${L.giftSave}</a></div>`).join("")}</div>
<p class="gift-hint" data-sub="giftHint">${sb("giftHint", L.giftHint)}</p>
</div></section>` : (isPrev ? `<section data-nav="gift"><div class="wrap">
<h2 class="section-title display">${tt("gift", L.giftTitle)}</h2>
` + `<p class="section-sub" style="opacity:.6">${isKm ? "មិនទាន់មានរូប KHQR" : "No KHQR yet"}</p>` + `</div></section>` : "");
  // Colour guide for guests: each part (procession / evening / tent) lists its own colours; empty parts are skipped
  const dressRows = DRESS_CATS.map(cat => {
    const cols = ((s.dressColors && Array.isArray(s.dressColors[cat.key])) ? s.dressColors[cat.key] : []).filter(x => /^#[0-9a-fA-F]{6}$/.test(x)).slice(0, DRESS_MAX);
    if(!cols.length) return "";
    return `<div class="dress-row"><p class="dress-label">${escapeHtml(cat[lang])}</p><div class="dress-dots">${cols.map(x => `<div class="dress-dot"><span style="background:${x}"></span><small>${escapeHtml(dressColorName(x, lang))}</small></div>`).join("")}</div></div>`;
  }).join("");
  const secDress     = dressRows ? `<section data-nav="dress"><div class="wrap">
<h2 class="section-title display">${tt("dress", L.dressTitle)}</h2>
<p class="section-sub" data-sub="dress">${sb("dress", L.dressSub)}</p>
<div class="dress-card">${dressRows}</div>
</div></section>` : (isPrev ? `<section data-nav="dress"><div class="wrap">
<h2 class="section-title display">${tt("dress", L.dressTitle)}</h2>
` + `<p class="section-sub" style="opacity:.6">${isKm ? "មិនទាន់បានជ្រើសពណ៌" : "No colours chosen yet"}</p>` + `</div></section>` : "");
  // Gratitude & humble apology: optional, shown only when the owner wrote something (last block before the footer)
  const secThanks    = (thanksNote || "").trim() ? `<section data-nav="thanks"><div class="wrap">
<h2 class="section-title display">${tt("thanks", L.thanksTitle)}</h2>
<div class="welcome thanks-note"><p>${escapeHtml(thanksNote)}</p></div>
</div></section>` : (isPrev ? `<section data-nav="thanks"><div class="wrap">
<h2 class="section-title display">${tt("thanks", L.thanksTitle)}</h2>
` + `<p class="section-sub" style="opacity:.6">${isKm ? "មិនទាន់មានពាក្យថ្លែងអំណរគុណ" : "No thank-you note yet"}</p>` + `</div></section>` : "");
  // លំដាប់ផ្នែក៖ s.secOrder (ទទេ = លំនាំដើម) · ផ្នែកដែលមិនទាន់មានក្នុងបញ្ជី នៅតាមលំដាប់ដើម
  const secList_ = [["welcome", secWelcome], ["countdown", secCountdown], ["countdown", secCalOnly], ["program", secProgram], ["dress", secDress], ["gallery", secGallery], ["video", secVideo], ["venue", secVenue], ["contacts", secContacts], ["thanks", secThanks]].concat((Array.isArray(s.blocks) ? s.blocks : []).map(b => ["blk_" + (b && b.id), buildBlockHtml_(b, s, t, lang, isPrev, divider, galleryClass)]));   // ប្លុកនីមួយៗជាផ្នែកមួយ (key blk_ID) → ប្រើ secOrder/secOff ដូចផ្នែកដទៃ
  const secOrd_ = Array.isArray(s.secOrder) ? s.secOrder : [];
  const bodySections = secList_.map((x, i) => ({ k: x[0], h: x[1], r: (secOrd_.indexOf(x[0]) < 0 ? 999 : secOrd_.indexOf(x[0])), i })).filter(x => x.h && secOff_.indexOf(x.k) < 0).sort((a, b) => (a.r - b.r) || (a.i - b.i)).reduce((acc, x, i, arr) => acc + ((i && !(x.k.indexOf("blk_") === 0 && arr[i - 1].k.indexOf("blk_") === 0)) ? divider : "") + x.h, "");   // គ្មានខណ្ឌស្វ័យប្រវត្តិរវាងប្លុកជាប់គ្នា (ប្រើប្លុក ❖ ខណ្ឌ ដោយខ្លួនឯង)

  // the two names are two elements, so each gets the text effect on its own, and the bride's is drawn with the accent colours swapped (see .names-b)
  const namesHtml = (s.nameSplit !== false && String(groom || "").trim() && String(bride || "").trim())
    ? `<h1 class="names-wrap"><span class="names display names-g">${escapeHtml(groom)}</span><span class="amp">${escapeHtml(L.and)}</span><span class="names display names-b">${escapeHtml(bride)}</span></h1>`
    : (String(bride || "").trim()
      ? `<h1 class="names display">${escapeHtml(groom)}<span class="amp">${escapeHtml(L.and)}</span>${escapeHtml(bride)}</h1>`
      : `<h1 class="names display">${escapeHtml(groom)}</h1>`);   // ឈ្មោះតែមួយ (កម្មវិធីផ្សេង) — គ្មាន «និង» ហូរចុង
  const lyp = lyHeroParts_(s, lang, { rawCover, artUrls: galleryArtUrls(s) });
  return `<section id="section${suf}" class="lang-section lang-${lang}" style="display:${isKm ? "block" : "none"}">
<p class="guest-line" id="guestLine${suf}"${guestLineAttrs}>${escapeHtml(guestLineText)}</p>
<section class="${heroClass}${lyOn ? " ly-hero ly-" + lyOn.id : ""}" data-nav="home"${heroStyle}>${heroLayers}${lyp.pre}
${heroTitleHtml}${eyebrowInTop ? "" : eyebrowP}${hostsTopHtml}${lyp.mid}
${namesHtml}
<p class="hero-date">${heroDateHtml}</p>${lyp.post}
</section>
${bodySections}
<footer><div class="thanks display" data-sub="footThanks">${sb("footThanks", L.thanks)}</div><div data-foot="1">${[groom, bride].filter(x => String(x || "").trim()).map(x => escapeHtml(x)).join(" " + L.and + " ")}</div><p class="dinv-credit"><span class="dc-l"><a href="${LT_TELEGRAM_URL}" target="_blank" rel="noopener">${isKm ? "ទាក់ទងតាម" : "Contact on"} <img class="dc-tg" src="${LT_TG_ICON}" alt="Telegram"></a><a href="${LT_INVITE_URL}" target="_blank" rel="noopener"><img class="dc-logo" src="${LT_INVITE_URL}logo.png" alt="" onerror="this.remove()"> LT Media</a></span></p></footer>
</section>`;
}

// Transition of the full-screen overlay frames while scrolling down: progress p (0 at the top -> 1 after ~60% of a screen) drives the effect,
// so the frame disappears little by little and comes back when you scroll up. Effects: fade / slide / zoom / blur / drift.
// Auto-snap (frameSnap): find how much empty space the uploaded frame picture has on its left/right sides (transparent columns) and push the
// picture outward by exactly that much, so the outermost pillar/border touches the screen edge from the very first view. Only for "stretch" fit.
function buildFrameSnapJs(s){
  const isFull = s && (s.kbachFrame === "custom" || (hasOwn(KBACH_FRAME_STYLES, s.kbachFrame) && KBACH_FRAME_STYLES[s.kbachFrame].full));
  if(!s || !isFull || s.frameSnap === false || s.frameFit === "cover") return "";
  return `
(function(){
  var el=document.querySelector('.kbach-custom-frame'); if(!el||el.getAttribute('data-snap')!=='1') return;
  var m=/url\\(["']?([^"')]+)["']?\\)/.exec(el.style.backgroundImage||''); if(!m) return;
  var im=new Image();
  im.onload=function(){ try{
    var w=Math.min(240,im.naturalWidth), h=Math.max(1,Math.round(im.naturalHeight*w/im.naturalWidth));
    var c=document.createElement('canvas'); c.width=w; c.height=h;
    var x=c.getContext('2d'); x.drawImage(im,0,0,w,h);
    var d=x.getImageData(0,0,w,h).data, need=Math.max(2,Math.round(h*0.03)), first=-1, last=-1;
    for(var i=0;i<w;i++){ var n=0; for(var j=0;j<h;j++){ if(d[(j*w+i)*4+3]>60) n++; } if(n>=need){ if(first<0) first=i; last=i; } }
    if(first<0) return;
    var a=Math.min(first/w,0.3), b=Math.min((w-1-last)/w,0.3);
    if(a+b>=0.6||(a<0.004&&b<0.004)) return;
    var T=100/(1-a-b), bl=a*T, br=b*T, sp=+el.getAttribute('data-sp0')||0;
    el.setAttribute('data-bl',bl); el.setAttribute('data-br',br);
    el.style.left='-'+(bl+sp)+'%'; el.style.right='-'+(br+sp)+'%';
    if(window.__kbFrameApply) window.__kbFrameApply();
  }catch(e){} };
  if(!/^data:/.test(m[1])) im.crossOrigin='anonymous';
  im.src=m[1];
})();`;
}
function buildFrameFxJs(s){
  const id = s && s.kbachFrame;
  if(!id || id === "none" || !hasOwn(KBACH_FRAME_STYLES, id) || (id !== "custom" && KBACH_FRAME_STYLES[id].mode === "slice")) return "";
  const fx = hasOwn(FRAME_FX, s.frameFx) ? s.frameFx : "fade";
  if(fx === "none") return "";
  return `
(function(){
  var els=[].slice.call(document.querySelectorAll('.kb-ov, .kbach-custom-frame'));
  if(!els.length) return;
  var fx=${JSON.stringify(fx)}, ticking=false;
  try{ if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) fx='fade'; }catch(e){}
  els.forEach(function(el){ var b=parseFloat(el.style.opacity); el._b=isNaN(b)?1:b; el.style.transformOrigin=el.classList.contains('kbach-custom-frame')?'50% 50%':(el.classList.contains('kb-ov-top')?'50% 0':'50% 100%'); });
  function ease(p){ return p*p*(3-2*p); }
  function apply(){
    ticking=false;
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    var p=ease(Math.min(1,Math.max(0,y/Math.max(180,window.innerHeight*0.6))));
    els.forEach(function(el){
      var cu=el.classList.contains('kbach-custom-frame'), d=(cu||el.classList.contains('kb-ov-top'))?-1:1, tr=cu?'':'translateX(-50%)', fl='';
      var keep=(cu&&fx!=='open'), q=keep?p*0.4:p, op=1-q;   /* full-screen frame: every effect is only partial and the outer sides always stay visible */
      if(fx==='open'){ if(cu){ var s0=+el.getAttribute('data-sp0')||0, s1=+el.getAttribute('data-sp1')||0, bb=s0+(Math.max(s1,s0)-s0)*p, bl=+el.getAttribute('data-bl')||0, br=+el.getAttribute('data-br')||0; el.style.left='-'+(bl+bb)+'%'; el.style.right='-'+(br+bb)+'%'; op=1; } else { tr+=' scale('+(1+p*0.45)+')'; } }
      else if(fx==='slide'){ if(keep){ op=1-q; } else { tr+=' translateY('+(d*q*105)+'%)'; op=1-q*q; } }   /* full frame: no vertical move, so nothing slides over the content */
      else if(fx==='zoom'){ tr+=' scale('+(1+q*0.45)+')'; }
      else if(fx==='blur'){ fl='blur('+(q*14)+'px)'; }
      else if(fx==='drift'){ if(keep){ tr+=' scale('+(1+q*0.12)+')'; } else { tr+=' translate('+(d*q*16)+'%,'+(d*q*45)+'%) rotate('+(d*q*7)+'deg)'; } }   /* full frame: only a gentle outward drift (no up/sideways-inward move) */
      if(keep){ var k0=+el.getAttribute('data-sp0')||0, k1=+el.getAttribute('data-sp1')||0, kb=k0+(Math.max(k1,k0)-k0)*p, kl=+el.getAttribute('data-bl')||0, kr=+el.getAttribute('data-br')||0; el.style.left='-'+(kl+kb)+'%'; el.style.right='-'+(kr+kb)+'%'; }   /* push the pillars toward the screen edges: only the outer sides stay */
      el.style.transform=tr; el.style.filter=fl; el.style.opacity=op*el._b;
      el.style.visibility=(p>=0.999&&!cu)?'hidden':'visible';
    });
  }
  window.addEventListener('scroll',function(){ if(!ticking){ ticking=true; (window.requestAnimationFrame||setTimeout)(apply); } },{passive:true});
  window.addEventListener('resize',apply);
  window.__kbFrameApply=apply;
  apply();
})();`;
}
// Does this frame leave only a border free (9-slice / uploaded), so the background must be inset? Full-screen overlay frames: no.
function kbachFrameNeedsInset(id){
  if(!id || id === "none") return false;
  if(id === "custom" || !hasOwn(KBACH_FRAME_STYLES, id)) return true;
  return KBACH_FRAME_STYLES[id].mode === "slice";
}
// Frame (on top) / background (behind) overlay. Preset styles are PNG files from GitHub (see KBACH_FRAME_STYLES / KBACH_BG_STYLES);
// "custom" is an image uploaded by staff, embedded in the invitation.
function buildKbachFrameOverlay(styleId, t, s, layer){
  layer = (layer === "bg") ? "bg" : "frame";
  if(!styleId || styleId === "none") return "";
  if(!hasOwn(layer === "bg" ? KBACH_BG_STYLES : KBACH_FRAME_STYLES, styleId)) return "";
  const cl = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  if(styleId === "custom"){
    // Staff-uploaded image (JPG / PNG / GIF). FRAME = on top (PNG/GIF with a transparent centre works best);
    // BACKGROUND = behind the content.
    const asset = (layer === "bg") ? bgAsset : frameAsset;
    if(!asset || typeof asset.dataUrl !== "string" || !BK_IMG_RE.test(asset.dataUrl)) return "";
    if(layer === "bg"){
      const fitB = (s && s.bgFit === "stretch") ? "100% 100%" : "cover";
      const opB = cl(s && s.bgOpacity, 10, 100, 100) / 100;
      const blB = Math.round(cl(s && s.bgBlur, 0, 40, 0));   // blur in px; the layer grows past the screen so blurred edges never show
      const blCss = blB > 0 ? `filter:blur(${blB}px);inset:${-blB * 2}px;` : "";
      // The hero block paints its own solid colour; keep its soft glow but let the background image show through.
      return `<style>.hero{background:radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--accent-1) 12%, transparent) 0%, transparent 60%) !important;}</style><div class="kbach-custom-bg" style="background-image:url('${asset.dataUrl}');background-size:${fitB};opacity:${opB};${blCss}" aria-hidden="true"></div>`;
    }
    const fit = (s && s.frameFit === "cover") ? "cover" : "100% 100%";
    const op = cl(s && s.frameOpacity, 10, 100, 100) / 100;
    // frameSpread (% of screen width): the picture is made wider than the screen on BOTH sides, so pillars/borders that sit inside the
    // picture slide outward and are only half visible at the edge of the screen (0 = exactly the screen, as before)
    const spr = Math.round(cl(s && s.frameSpread, 0, 40, 0));
    const spr1 = spr + Math.round(cl(s && s.frameSpreadMore, 0, 30, 6));   // spread reached after scrolling (frameFx "open") = start + a small extra, so part of the pillar always stays visible
    const sprCss = spr > 0 ? `left:-${spr}%;right:-${spr}%;` : "";
    return `<div class="kbach-custom-frame" data-snap="${(s && s.frameSnap === false) ? 0 : 1}" data-sp0="${spr}" data-sp1="${spr1}" style="background-image:url('${asset.dataUrl}');background-size:${fit};opacity:${op};${sprCss}" aria-hidden="true"></div>`;
  }
  // រូបភាពរៀបចំស្រាប់ពី GitHub (assets/frames/… និង assets/backgrounds/…)
  const pu = kbachPresetUrl(layer, styleId);
  if(!pu) return "";
  if(layer === "bg"){
    const blP = Math.round(cl(s && s.bgBlur, 0, 40, 0));   // same blur slider as the uploaded background
    const blPCss = blP > 0 ? `filter:blur(${blP}px);inset:${-blP * 2}px;` : "";
    return `<style>.hero{background:radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--accent-1) 12%, transparent) 0%, transparent 60%) !important;}</style><div class="kbach-custom-bg kb-bg-anim${kbachFrameNeedsInset(s && s.kbachFrame) ? " kb-bg-framed" : ""}" style="background-image:url('${pu}');background-size:cover;background-position:center;${blPCss}" aria-hidden="true"></div>`;
  }
  if(KBACH_FRAME_STYLES[styleId].full){
    // Preset picture that is ONE full-screen overlay (e.g. two pillars, portrait 1080x1920): same rendering as the uploaded frame
    const fitF = (s && s.frameFit === "cover") ? "cover" : "100% 100%";
    const opF = cl(s && s.frameOpacity, 10, 100, 100) / 100;
    const sprF = Math.round(cl(s && s.frameSpread, 0, 40, 0));
    const sprF1 = sprF + Math.round(cl(s && s.frameSpreadMore, 0, 30, 6));
    const sprFCss = sprF > 0 ? `left:-${sprF}%;right:-${sprF}%;` : "";
    return `<div class="kbach-custom-frame" data-snap="${(s && s.frameSnap === false) ? 0 : 1}" data-sp0="${sprF}" data-sp1="${sprF1}" style="background-image:url('${pu}');background-size:${fitF};opacity:${opF};${sprFCss}" aria-hidden="true"></div>`;
  }
  // "slice" = old 9-slice border frame (square picture, corners 3/8). Default = full-screen overlay picture (portrait 1024x1280):
  // the top half sticks to the top edge of the screen and the bottom half to the bottom edge (see buildFrameFxJs: they fade away as you scroll),
  // the middle stays transparent, so the flowers keep
  // their real proportions on any phone and are never stretched or cut in the corners.
  if(KBACH_FRAME_STYLES[styleId].mode === "slice"){
    return `<div class="kb-frame" style="--kb-img:url('${pu}');" aria-hidden="true"><div class="kb-shine"></div></div>`;
  }
  return `<div class="kb-ov kb-ov-top" style="--kb-img:url('${pu}');" aria-hidden="true"></div><div class="kb-ov kb-ov-bot" style="--kb-img:url('${pu}');" aria-hidden="true"></div>`;
}
// ---------- Text animation on scroll (guest invitation) ----------
// Text/blocks start hidden and reveal once when they scroll into view. Everything is added by script and scoped
// under body.wa-on, so if anything fails the invitation simply shows normally. Skipped for reduced-motion users.
function buildTextAnimCss(mode){
  if(mode === "none") return "";
  return `body.wa-on .wa{opacity:0;transition:opacity .9s ease var(--wd,0ms),transform .9s cubic-bezier(.22,1,.36,1) var(--wd,0ms),filter .9s ease var(--wd,0ms);}
body.wa-fadeup .wa{transform:translateY(28px);}
body.wa-words .wa{transform:translateY(20px);}
body.wa-blur .wa{filter:blur(12px);transform:scale(.96);}
body.wa-on .wa.wa-in{opacity:1;transform:none;filter:none;}
body.wa-on .wa-sp .wa-w{opacity:0;transform:translateY(.7em);transition:opacity .7s ease calc(var(--wd,0ms) + var(--wi,0ms)),transform .8s cubic-bezier(.22,1,.36,1) calc(var(--wd,0ms) + var(--wi,0ms));}
body.wa-on .wa-sp .wa-w:not(.wa-e){display:inline-block;}
body.wa-on .wa-sp.wa-in .wa-w{opacity:1;transform:none;}
body.wa-on .wa.wa-now,body.wa-on .wa-sp.wa-now .wa-w{transition:none !important;}
body.wa-on .hero .wa{transition:opacity 1.2s ease var(--wd,0ms),transform 1.3s cubic-bezier(.22,1,.36,1) var(--wd,0ms),filter 1.2s ease var(--wd,0ms);}
body.wa-on.wa-fadeup .hero .wa:not(.wa-in){transform:translateY(46px);}
body.wa-on.wa-blur .hero .wa:not(.wa-in){filter:blur(18px);transform:scale(.9);}
`;
}
// ---------- Text effect (ឥទ្ធិពលអក្សរ): gradient / bevel / glow / shadow + reflection on section titles and the groom-bride names ----------
// Colours come from the theme (--accent-1 / --accent-2), so it matches every theme and layout. Drop-shadow filters are skipped
// while the "blur" scroll animation is on (that animation also uses `filter`).
function buildTextFxCss(fx, ta){
  if(!fx || fx === "none") return "";
  const TS = ".section-title,.hero:not(.has-cover) .names";                // titles + names without a photo
  const TC = ".hero.has-cover .names";                                     // names over a photo
  const WS = ".section-title .wa-w,.hero:not(.has-cover) .names .wa-w";    // words created by the scroll animation
  const WC = ".hero.has-cover .names .wa-w";
  const A = ".hero .names .amp,.hero.has-cover .names .amp,.hero .names-wrap > .amp,.hero.has-cover .names-wrap > .amp";
  const filt = v => (ta === "blur" ? "" : "filter:" + v + " !important;");
  const CLIP = "-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;text-shadow:none;";
  const GRAD  = "background:linear-gradient(180deg,color-mix(in srgb,var(--accent-2) 62%,#fff) 0%,var(--accent-2) 36%,var(--accent-1) 74%,color-mix(in srgb,var(--accent-1) 72%,#000) 100%);" + CLIP;
  const GRADC = "background:linear-gradient(180deg,#fffbe8 0%,color-mix(in srgb,var(--accent-2) 50%,#fff) 42%,color-mix(in srgb,var(--accent-2) 88%,#fff) 100%);" + CLIP;   // lighter, for names over a photo
  const REFLECT = "-webkit-box-reflect:below -.05em linear-gradient(transparent 78%,rgba(255,255,255,.4));margin-bottom:.2em;";
  const REFLECT_N = "-webkit-box-reflect:below -.05em linear-gradient(transparent 86%,rgba(255,255,255,.4));margin-bottom:.35em;";   // names are taller, so more room below
  const grad = (fS, fC, rf, G = GRAD, GC = GRADC) => `${TS}{${G}${fS}${rf ? REFLECT : ""}}${rf ? ".hero:not(.has-cover) .names{margin-bottom:.35em;}" : ""}${TC}{${GC}${fC}${rf ? REFLECT_N : ""}}.hero.has-cover .names::before{display:none;}${WS}{${G}}${WC}{${GC}}${A}{color:transparent;-webkit-text-fill-color:transparent;text-shadow:none;}.hero:not(.has-cover) .names-wrap > .amp,.hero:not(.has-cover) .names-wrap > .amp .wa-w{${G}}.hero.has-cover .names-wrap > .amp,.hero.has-cover .names-wrap > .amp .wa-w{${GC}}.hero:not(.has-cover) .names-wrap > .amp{${fS}}.hero.has-cover .names-wrap > .amp{${fC}}`;   // the dark blob behind photo names would paint OVER the gradient (filter makes a stacking context), so it is hidden and a stronger shadow is used instead
  // ---- 5 looks, ALL built on the same "3-D gold" base (metal gradient + thickness + bevel edge) so they match each other;
  //      each one then pushes ONE ingredient to the front: gradient = metal shine · bevel = thickness · glow = light · shadow = long shadow · luxury = everything + Khmer pattern
  const M = (c, p, w) => `color-mix(in srgb,${c} ${p}%,${w})`;
  const A1 = "var(--accent-1)", A2 = "var(--accent-2)";
  const DK = M(A2, 45, "#000"), DK2 = M(A2, 28, "#000");
  // o: hl = top edge highlight · depth = thickness layers · dx,dy = direction of the thickness · glow = [r1,c1,r2,c2] · sb,sa = soft shadow blur/alpha
  const STACK = o => `drop-shadow(-.5px -.5px 0 rgba(255,255,255,${o.hl})) ` + Array(o.depth).fill(`drop-shadow(${o.dx || 0}px ${o.dy || 1}px 0 ${o.dk || DK})`).join(" ")
    + (o.glow ? ` drop-shadow(0 0 ${o.glow[0]}px ${o.glow[1]}) drop-shadow(0 0 ${o.glow[2]}px ${o.glow[3]})` : "")
    + ` drop-shadow(0 ${o.sb}px ${o.sb}px rgba(0,0,0,${o.sa}))`;
  const FX = (o, oc) => [filt(STACK(o)), filt(STACK(Object.assign({}, o, oc || {}, { sa:.6, sb:(o.sb || 4) + 5 })))];   // [titles / names on plain page, names over a photo (stronger shadow)]
  // fills
  const FOIL  = `background:linear-gradient(180deg,${M(A1,42,"#fff")} 0%,${A1} 30%,${A2} 49%,${M(A2,58,"#000")} 52%,${M(A2,88,"#000")} 70%,${A1} 100%);` + CLIP;   // sharp "horizon" = reflection in polished metal
  const FOILC = `background:linear-gradient(180deg,#fffbe8 0%,${M(A1,62,"#fff")} 38%,${A1} 52%,${M(A2,80,"#fff")} 100%);` + CLIP;
  const SATIN  = `background:linear-gradient(100deg,${M(A1,45,"#fff")} 0%,${A1} 24%,${A2} 46%,${M(A2,66,"#000")} 60%,${A2} 76%,${M(A1,50,"#fff")} 100%);` + CLIP;
  const SATINC = `background:linear-gradient(100deg,#fffbe8 0%,${M(A1,70,"#fff")} 32%,${A1} 58%,${M(A2,72,"#fff")} 100%);` + CLIP;
  const PALE  = `background:linear-gradient(180deg,#fffef4 0%,${M(A1,35,"#fff")} 45%,${A1} 100%);` + CLIP;     // light fill so the halo shows
  const SOLID = `background:linear-gradient(180deg,${M(A1,70,"#fff")} 0%,${A1} 55%,${A2} 100%);` + CLIP;       // calm fill so the thickness shows
  // ---- ម៉ូតថ្មី ៤ ក្រុម × (២ / ៣ / ៤ ពណ៌): ls = Long Shadow · wc = Watercolor · sn = Soft Neon · ol = Outline ----
  // ពណ៌លាយពីពណ៌ធីម (accent-1, accent-2) ដូច្នេះត្រូវនឹងគ្រប់ធីម។ ចំនួនពណ៌ = ចំនួនពណ៌ដែលលាយក្នុងអក្សរ (២ = ស្រាល · ៤ = ហ៊ឺហា)
  const mixKey = /^(ls|wc|sn|ol)([234])$/.exec(fx);
  if(mixKey){
    const n = +mixKey[2];
    const HI = M(A2, 55, "#fff"), DEEP = M(A1, 70, "#000");
    const ST = n === 2 ? [A2, A1] : (n === 3 ? [HI, A2, A1] : [HI, A2, A1, DEEP]);    // top → bottom
    const LT = p => ST.map(c => M(c, p, "#fff"));                                     // lighter copy for names over a photo
    const pos = arr => arr.map((c, i) => c + " " + Math.round(i * 100 / (arr.length - 1)) + "%").join(",");
    const gs = (ang, arr, extra) => `background:linear-gradient(${ang},${pos(arr)});` + CLIP + (extra || "");
    const ring = c => `drop-shadow(1px 0 0 ${c}) drop-shadow(-1px 0 0 ${c}) drop-shadow(0 1px 0 ${c}) drop-shadow(0 -1px 0 ${c})`;   // 1px thicker edge
    if(mixKey[1] === "ls"){   // long shadow: thick edge + long diagonal shadow
      const dk = n === 2 ? M(A1, 45, "#000") : (n === 3 ? M(A2, 40, "#000") : DEEP);
      const LS = (c, sb, sa) => ring(c) + " " + Array(8).fill(`drop-shadow(1px 1px 0 ${c})`).join(" ") + ` drop-shadow(0 ${sb}px ${sb}px rgba(0,0,0,${sa}))`;
      return grad(filt(LS(dk, 5, .28)), filt(LS("rgba(0,0,0,.75)", 10, .6)), false, gs("180deg", ST), gs("180deg", LT(60)));
    }
    if(mixKey[1] === "wc"){   // watercolour: colours bleed sideways, soft halo, thin translucent edge
      const WG = gs("100deg", ST, `-webkit-text-stroke:.7px ${M(A1, 55, "transparent")};paint-order:stroke fill;`);
      const WCC = gs("100deg", LT(55), "-webkit-text-stroke:.6px rgba(255,255,255,.55);paint-order:stroke fill;");
      return grad(filt(`drop-shadow(0 1px 2px ${M(A1, 50, "transparent")}) drop-shadow(0 0 8px ${M(A2, 40, "transparent")})`),
                  filt(`drop-shadow(0 1px 6px rgba(0,0,0,.5)) drop-shadow(0 0 8px ${M(A2, 45, "transparent")})`), false, WG, WCC);
    }
    if(mixKey[1] === "sn"){   // soft neon: one soft halo layer per colour (white-hot core → outer colour)
      const GL = () => "drop-shadow(0 0 2px rgba(255,255,255,.95)) " + ST.map((c, i) => `drop-shadow(0 0 ${[5, 11, 20, 32][i]}px ${c})`).join(" ");
      return grad(filt(GL()), filt(GL() + " drop-shadow(0 2px 6px rgba(0,0,0,.55))"), false, gs("180deg", LT(32)), gs("180deg", LT(70)));
    }
    // outline: translucent colour wash inside, solid outline, 3-4 colours add an offset second line
    const OL = c => `-webkit-text-stroke:1.1px ${c};paint-order:stroke fill;`;
    const wash = arr => arr.map(c => M(c, 38, "transparent"));
    const g2 = n === 2 ? "" : (n === 3 ? `drop-shadow(1px 1px 0 ${A2})` : `drop-shadow(1px 1px 0 ${A2}) drop-shadow(2px 2px 0 ${HI})`);
    return grad(filt(g2 + " drop-shadow(0 1px 2px rgba(0,0,0,.18))"), filt(g2 + " drop-shadow(0 2px 6px rgba(0,0,0,.6))"), false,
                gs("180deg", wash(ST), OL(DEEP)), gs("180deg", wash(LT(60)), OL("#fff")));
  }
  // ---- 5 extra looks from the reference table (fixed colours on purpose, they do NOT follow the theme). Keys: gold3d · neon · glass · popart · chrome ----
  if(fx === "gold3d") fx = "gradient";   // 1 modern shiny gold = the gradient look above
  const HALOS = (c1, c2) => `0 0 3px #fff,0 0 8px ${c1},0 0 18px ${c1},0 0 34px ${c2},0 0 58px ${c2}`;
  if(fx === "neon"){   // 2 neon glow: white-hot core, pink halo, cyan outer glow
    const N = x => `color:#fff !important;-webkit-text-fill-color:#fff !important;text-shadow:${HALOS("#ff2bd6", "#22e6ff")}${x};`;
    return `${TS}{${N("")}}${TC}{${N(",0 2px 8px rgba(0,0,0,.55)")}}`;
  }
  if(fx === "glass"){  // 3 glass: see-through letters, thin white edge, soft light from the top
    const GL = `background:linear-gradient(180deg,rgba(255,255,255,.7) 0%,rgba(255,255,255,.22) 55%,rgba(255,255,255,.08) 100%);` + CLIP + `-webkit-text-stroke:1px rgba(255,255,255,.85);`;
    return grad(filt("drop-shadow(0 2px 6px rgba(0,0,0,.28))"), filt("drop-shadow(0 2px 8px rgba(0,0,0,.6))"), false, GL, GL);
  }
  if(fx === "popart"){ // 4 pop art: bright fill, thick black outline, hard long red shadow
    const LS = (c, n) => Array.from({ length:n }, (_, i) => `${i + 1}px ${i + 1}px 0 ${c}`).join(",");
    const PA = `color:#ffd400 !important;-webkit-text-fill-color:#ffd400 !important;-webkit-text-stroke:2px #111;paint-order:stroke fill;text-shadow:${LS("#ff3d5a", 8)};`;
    return `${TS}{${PA}}${TC}{${PA}}`;
  }
  if(fx === "chrome"){ // 5 chrome / liquid silver: sharp reflection bands, cool tones, hard bevel
    const CH = `background:linear-gradient(180deg,#ffffff 0%,#d5dde8 26%,#6f7f95 47%,#f2f7ff 50%,#a5b6cc 66%,#3b4759 100%);` + CLIP;
    const CHF = filt("drop-shadow(0 -.5px 0 rgba(255,255,255,.9)) drop-shadow(0 1px 0 #2c3646) drop-shadow(0 2px 0 #2c3646) drop-shadow(0 3px 0 #1d2531) drop-shadow(0 5px 5px rgba(0,0,0,.4))");
    return grad(CHF, CHF, false, CH, CH);
  }
  // 1 gradient — polished 3-D gold (metal shine is the star; thin thickness + a hint of glow)
  if(fx === "gradient"){ const f = FX({ hl:.7, depth:3, dy:1, glow:[3, M(A1,55,"transparent"), 9, M(A1,30,"transparent")], sb:4, sa:.3 }); return grad(f[0], f[1], false, FOIL, FOILC); }
  // 2 bevel — chunky 3-D block (thickness is the star; calm gold fill + strong top edge)
  if(fx === "bevel"){ const f = FX({ hl:.9, depth:6, dy:1, dx:.6, dk:DK, sb:5, sa:.38 }); return grad(f[0], f[1], false, SOLID, FOILC); }
  // 3 glow — golden light (halo is the star; pale fill, a little thickness)
  if(fx === "glow"){ const f = FX({ hl:.5, depth:1, dy:1, dk:DK2, glow:[5, A1, 16, M(A2,80,"transparent")], sb:2, sa:.12 }, { glow:[4, A1, 12, M(A2,80,"transparent")] }); return grad(f[0], f[1], false, PALE, PALE); }
  // 4 shadow — long diagonal shadow (shadow is the star; satin gold fill)
  if(fx === "shadow"){ const f = FX({ hl:.6, depth:9, dx:1, dy:1, dk:M(A2,50,"#000"), sb:5, sa:.28 }, { dk:"rgba(0,0,0,.8)" }); return grad(f[0], f[1], true, SATIN, SATINC); }
  // 5 luxury — everything together: polished gold + Khmer lattice pattern inside the letters + thickness + glow + mirror reflection
  if(fx !== "luxury") return "";
  const TILE = "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2728%27 height=%2728%27 viewBox=%270 0 28 28%27%3E%3Cg fill=%27none%27 stroke=%27%235E3E08%27 stroke-opacity=%27.5%27 stroke-width=%27.9%27%3E%3Cpath d=%27M0 14L14 0L28 14L14 28Z%27/%3E%3Cpath d=%27M14 5C17 8 17 11 14 14C11 11 11 8 14 5Z%27/%3E%3Cpath d=%27M14 14C18 13 21 11 21 7M14 14C10 13 7 11 7 7%27 /%3E%3Cpath d=%27M14 14C18 15 21 17 21 21M14 14C10 15 7 17 7 21%27/%3E%3C/g%3E%3Cg fill=%27%235E3E08%27 fill-opacity=%27.45%27%3E%3Ccircle cx=%2714%27 cy=%2714%27 r=%271.6%27/%3E%3Ccircle cx=%270%27 cy=%270%27 r=%271.4%27/%3E%3Ccircle cx=%2728%27 cy=%270%27 r=%271.4%27/%3E%3Ccircle cx=%270%27 cy=%2728%27 r=%271.4%27/%3E%3Ccircle cx=%2728%27 cy=%2728%27 r=%271.4%27/%3E%3C/g%3E%3Cg fill=%27none%27 stroke=%27%23FFF3C2%27 stroke-opacity=%27.45%27 stroke-width=%27.6%27%3E%3Cpath d=%27M14.6 5.6C17.4 8.4 17.4 11 14.8 13.4%27/%3E%3Cpath d=%27M1 14.6L14.6 1%27/%3E%3C/g%3E%3C/svg%3E')";
  const LUX  = `background:${TILE} 0 0/18px 18px,linear-gradient(180deg,${M(A1,42,"#fff")} 0%,${A1} 30%,${A2} 49%,${M(A2,58,"#000")} 52%,${M(A2,88,"#000")} 70%,${A1} 100%);` + CLIP;
  const LUXC = `background:${TILE} 0 0/18px 18px,linear-gradient(180deg,#fffbe8 0%,${M(A1,65,"#fff")} 45%,${A1} 100%);` + CLIP;
  const f = FX({ hl:.7, depth:3, dy:1, glow:[4, M(A1,50,"transparent"), 12, M(A1,28,"transparent")], sb:4, sa:.35 });
  return grad(f[0], f[1], true, LUX, LUXC);
}
function buildTextAnimJs(mode, isPreview){
  if(mode === "none") return { defs:"", init:"" };
  const defs = `
var waMode=${JSON.stringify(mode)};
var waPrev=${isPreview ? "true" : "false"};
var waEls=[], waStarted=false;
var WA_TEXT='.eyebrow,.names,.names-wrap > .amp,.hero-date,.section-title,.section-sub,.welcome p,.hosts,.tl-time,.tl-name,.venue-name,.venue-addr,.contact-name,.gift-hint,.thanks,footer > div:last-child';
var WA_BLOCK='.countdown,.map-btn,.contact-phone,.map-embed,.video-card,.gift-card,.dress-row';
function waReduced(){ try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
function waSplit(el){
  var lang=el.closest('.lang-en')?'en':'km', seg=null;
  try{ if(window.Intl&&Intl.Segmenter){ seg=new Intl.Segmenter(lang,{granularity:'word'}); } }catch(e){}
  var plan=[], words=0;
  Array.prototype.slice.call(el.childNodes).forEach(function(n){
    if(n.nodeType===3){
      var txt=n.nodeValue, pieces=[];
      if(!txt.trim()){ return; }
      if(seg){ Array.from(seg.segment(txt)).forEach(function(x){ pieces.push(x.segment); }); }
      else{ var ps=txt.split(' '); ps.forEach(function(p,j){ pieces.push(p); if(j<ps.length-1){ pieces.push(' '); } }); }
      if(!pieces.length){ pieces=[txt]; }
      words+=pieces.filter(function(p){ return p.trim()!==''; }).length;
      plan.push({n:n,pieces:pieces});
    }else if(n.nodeType===1&&n.tagName!=='BR'){ words++; plan.push({n:n,isEl:true}); }
  });
  if(!words||words>80){ return false; }
  var idx=0, step=Math.min(60,1500/words);
  plan.forEach(function(p){
    if(p.isEl){ p.n.classList.add('wa-w','wa-e'); p.n.style.setProperty('--wi',(idx++*step)+'ms'); return; }
    var frag=document.createDocumentFragment();
    p.pieces.forEach(function(pc){
      if(pc.trim()===''){ frag.appendChild(document.createTextNode(pc)); return; }
      var sp=document.createElement('span'); sp.className='wa-w'; sp.textContent=pc;
      sp.style.setProperty('--wi',(idx++*step)+'ms'); frag.appendChild(sp);
    });
    p.n.parentNode.replaceChild(frag,p.n);
  });
  return true;
}
function waPrepare(){
  if(waReduced()||!('IntersectionObserver' in window)){ return; }
  document.body.classList.add('wa-on','wa-'+waMode);
  Array.prototype.forEach.call(document.querySelectorAll(WA_TEXT),function(el){
    if(waMode==='words'&&waSplit(el)){ el.classList.add('wa-sp'); }else{ el.classList.add('wa'); }
    waEls.push(el);
  });
  Array.prototype.forEach.call(document.querySelectorAll(WA_BLOCK),function(el){ el.classList.add('wa'); waEls.push(el); });
}
function waStart(fromOpen){
  if(waStarted||!waEls.length){ return; }
  waStarted=true;
  var first=true, instant=false;
  if(waPrev){ try{ instant=sessionStorage.getItem('wib-anim-seen')==='1'; sessionStorage.setItem('wib-anim-seen','1'); }catch(e){} }
  // Cover (hero) text always animates when a guest opens the invitation; in the builder preview it replays only when the cover is opened (not on every edit).
  var heroLive=(fromOpen===true)||!waPrev;
  var io=new IntersectionObserver(function(entries){
    var vis=entries.filter(function(e){ return e.isIntersecting; }).sort(function(a,b){ return a.boundingClientRect.top-b.boundingClientRect.top; });
    vis.forEach(function(e,i){
      var el=e.target;
      if(heroLive&&el.closest&&el.closest('.hero')){
        el.style.setProperty('--wd',(el.classList.contains('names')?600:(el.classList.contains('hero-date')?1100:250))+'ms');
        el.classList.add('wa-in'); io.unobserve(el); return;
      }
      if(instant&&first){ el.classList.add('wa-now'); }
      el.style.setProperty('--wd',(Math.min(i,6)*110)+'ms');
      el.classList.add('wa-in');
      io.unobserve(el);
    });
    first=false;
  },{threshold:0.12,rootMargin:'0px 0px -6% 0px'});
  waEls.forEach(function(el){ io.observe(el); });
}
`;
  const init = `try{ waPrepare(); if(!document.querySelector('.open-cover')){ waStart(); } }catch(e){ document.body.classList.remove('wa-on'); }`;
  return { defs, init };
}

// ---------- Fullscreen photo viewer (tap a gallery photo to enlarge) ----------
function buildLightbox(){
  const css = `.frame.photo{cursor:zoom-in;-webkit-tap-highlight-color:transparent;}
.lb{position:fixed;inset:0;z-index:1000;display:none;align-items:center;justify-content:center;background:rgba(10,8,6,.94);opacity:0;transition:opacity .25s ease;touch-action:pan-y pinch-zoom;font-style:normal;}
.lb.open{display:flex;}
.lb.show{opacity:1;}
body.lb-lock{overflow:hidden;}
.lb-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:max(56px,env(safe-area-inset-top,0px)) 12px max(48px,env(safe-area-inset-bottom,0px));}
.lb-img{max-width:100%;max-height:100%;object-fit:contain;border-radius:4px;box-shadow:0 10px 50px rgba(0,0,0,.6);transform:scale(.96);opacity:0;transition:transform .3s cubic-bezier(.22,1,.36,1),opacity .25s ease;user-select:none;-webkit-user-drag:none;}
.lb.show .lb-img{transform:none;opacity:1;}
.lb-btn{position:absolute;z-index:2;border:none;cursor:pointer;color:#fff;background:rgba(255,255,255,.14);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);width:44px;height:44px;border-radius:50%;font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center;transition:background .2s;font-family:sans-serif;}
.lb-btn:hover{background:rgba(255,255,255,.28);}
.lb-close{top:max(14px,env(safe-area-inset-top,0px));right:14px;}
.lb-prev{left:12px;top:50%;margin-top:-22px;}
.lb-next{right:12px;top:50%;margin-top:-22px;}
.lb-count{position:absolute;left:0;right:0;bottom:max(16px,env(safe-area-inset-bottom,0px));text-align:center;color:#fff;opacity:.85;font-size:13px;letter-spacing:.06em;font-family:sans-serif;pointer-events:none;}
.lb.single .lb-prev,.lb.single .lb-next,.lb.single .lb-count{display:none;}
@media(max-width:480px){.lb-prev,.lb-next{width:38px;height:38px;margin-top:-19px;font-size:19px;}.lb-prev{left:6px;}.lb-next{right:6px;}}
@media(prefers-reduced-motion:reduce){.lb,.lb-img{transition:none !important;}}
`;
  const html = `<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Photo viewer"><button class="lb-btn lb-close" id="lbClose" type="button" aria-label="Close">&#10005;</button><button class="lb-btn lb-prev" id="lbPrev" type="button" aria-label="Previous">&#10094;</button><button class="lb-btn lb-next" id="lbNext" type="button" aria-label="Next">&#10095;</button><div class="lb-stage" id="lbStage"><img class="lb-img" id="lbImg" alt=""></div><div class="lb-count" id="lbCount"></div></div>`;
  const js = `
(function(){
  var lb=document.getElementById('lb'); if(!lb) return;
  var img=document.getElementById('lbImg'), cnt=document.getElementById('lbCount');
  var list=[], idx=0, sx=0, sy=0, tracking=false, closing=false;
  function show(i){
    idx=(i+list.length)%list.length;
    img.classList.remove('lb-swap');
    img.src=list[idx].src;
    cnt.textContent=(idx+1)+' / '+list.length;
  }
  function openAt(el){
    var sec=el.closest('.lang-section');
    list=Array.prototype.slice.call((sec||document).querySelectorAll('.frame.photo img'));
    var i=list.indexOf(el); if(i<0){ return; }
    lb.classList.toggle('single',list.length<2);
    show(i);
    closing=false; lb.classList.add('open'); document.body.classList.add('lb-lock');
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(!closing){ lb.classList.add('show'); } }); });
  }
  function closeLb(){
    closing=true; lb.classList.remove('show'); document.body.classList.remove('lb-lock');
    setTimeout(function(){ if(!lb.classList.contains('show')){ lb.classList.remove('open'); img.removeAttribute('src'); } },260);
  }
  document.addEventListener('click',function(e){
    var t=e.target;
    if(t&&t.tagName==='IMG'&&t.closest&&t.closest('.frame.photo')){ openAt(t); }
  });
  document.getElementById('lbClose').addEventListener('click',closeLb);
  document.getElementById('lbPrev').addEventListener('click',function(e){ e.stopPropagation(); show(idx-1); });
  document.getElementById('lbNext').addEventListener('click',function(e){ e.stopPropagation(); show(idx+1); });
  lb.addEventListener('click',function(e){ if(e.target===lb||e.target.id==='lbStage'){ closeLb(); } });
  document.addEventListener('keydown',function(e){
    if(!lb.classList.contains('open')) return;
    if(e.key==='Escape'){ closeLb(); }
    else if(e.key==='ArrowLeft'&&list.length>1){ show(idx-1); }
    else if(e.key==='ArrowRight'&&list.length>1){ show(idx+1); }
  });
  lb.addEventListener('touchstart',function(e){ if(e.touches.length!==1){ tracking=false; return; } tracking=true; sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
  lb.addEventListener('touchend',function(e){
    if(!tracking||list.length<2) return; tracking=false;
    var dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){ show(dx<0?idx+1:idx-1); }
  },{passive:true});
})();`;
  return { css, html, js };
}

// ---------- "Save to Calendar" (.ics) for guests ----------
// Runs inside the guest page: builds a standard iCalendar file (start time in UTC, so every calendar app and
// time zone shows the right local time) with a reminder 3 days before, and downloads it. The guest then taps
// it and their calendar app asks to confirm - browsers cannot write to a calendar silently.
function wibCalendarRuntime(cfg){
  function pad(n){ return String(n).padStart(2, "0"); }
  function utc(d){
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" +
           pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z";
  }
  function esc(v){
    return String(v || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  }
  function bytesOf(ch){ return encodeURIComponent(ch).replace(/%[0-9A-F]{2}/gi, "x").length; }
  function fold(line){                      // RFC 5545: lines are at most 75 octets; continuation lines start with a space
    var chars = Array.from(line), out = [], cur = "", n = 0;
    for(var i = 0; i < chars.length; i++){
      var b = bytesOf(chars[i]);
      if(n + b > 75){ out.push(cur); cur = " "; n = 1; }
      cur += chars[i]; n += b;
    }
    out.push(cur);
    return out.join("\r\n");
  }
  function hash(str){
    var h = 0;
    for(var i = 0; i < str.length; i++){ h = (h * 31 + str.charCodeAt(i)) | 0; }
    return (h >>> 0).toString(36);
  }
  function build(lang){
    var c = cfg[lang] || cfg.km;
    var start = new Date(cfg.start);
    var end = new Date(start.getTime() + cfg.hours * 3600000);
    var lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding Invitation Builder//KM-EN//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:wedding-" + utc(start) + "-" + hash(cfg.seed) + "@invitation",   // same in both languages: saving twice updates, not duplicates
      "DTSTAMP:" + utc(new Date()),
      "DTSTART:" + utc(start),
      "DTEND:" + utc(end),
      "SUMMARY:" + esc(c.title)
    ];
    if(c.loc) lines.push("LOCATION:" + esc(c.loc));
    if(c.desc) lines.push("DESCRIPTION:" + esc(c.desc));
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(c.alarm), "TRIGGER:-P" + cfg.alarmDays + "D", "END:VALARM");
    lines.push("END:VEVENT", "END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }
  function save(lang){
    var blob = new Blob([build(lang)], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "wedding-invitation.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }
  var btns = document.querySelectorAll(".cal-btn");
  for(var i = 0; i < btns.length; i++){
    (function(btn){ btn.addEventListener("click", function(){ save(btn.getAttribute("data-lang") || "km"); }); })(btns[i]);
  }
}
function buildCalendarCfg(s, targetIso){
  const mapsUrl = (s.venueMapLink && /^https?:\/\//i.test(s.venueMapLink.trim())) ? s.venueMapLink.trim() : "";
  const one = lang => {
    const isKm = lang === "km", L = LABELS[lang];
    const groom = isKm ? s.groomName : (s.groomNameEn || s.groomName);
    const bride = isKm ? s.brideName : (s.brideNameEn || s.brideName);
    const venueName = isKm ? s.venueName : (s.venueNameEn || s.venueName);
    const venueAddr = isKm ? s.venueAddr : (s.venueAddrEn || s.venueAddr);
    const names = [groom, bride].filter(x => (x || "").trim()).join(" " + L.and + " ");
    return {
      title: (isKm ? "ពិធីមង្គលការ " : "Wedding of ") + names,
      loc: [venueName, venueAddr].filter(x => (x || "").trim()).join(", "),
      desc: mapsUrl ? ((isKm ? "ទីតាំងលើផែនទី: " : "Map: ") + mapsUrl) : "",
      alarm: isKm ? "ពិធីមង្គលការនៅសល់ ៣ ថ្ងៃទៀត" : "Wedding in 3 days"
    };
  };
  return { start: targetIso, hours: 4, alarmDays: 3, seed: (s.groomName || "") + "|" + (s.brideName || "") + "|" + (s.eventDate || ""), km: one("km"), en: one("en") };
}

// English is optional: explicit switch (s.enLang) wins; older invitations (no switch) count as "on" if any English text exists.
function wibEnOn_(s){
  if(typeof s.enLang === "boolean") return s.enLang;
  return Object.keys(s).some(k => /En$/.test(k) && k !== "fontEn" && typeof s[k] === "string" && s[k].trim());
}
// Link preview (Open Graph): what Telegram / Facebook / WhatsApp show when the invitation link is pasted. Robots do not run JavaScript, so it is plain text in <head>.
// The picture = the layout's opening picture (art.gate.og, absolute URL). Layouts without one still get the title + description.
function buildOgMeta_(s, ly){
  const names = [s.groomName, s.brideName].filter(x => (x || "").trim()).join(" & ");
  const title = names ? "💍 " + names + " · អញ្ជើញចូលរួមពិធីមង្គលការ" : "អញ្ជើញចូលរួមពិធីមង្គលការ";
  const when = s.eventDate ? kmDate(s.eventDate) + (s.startTime ? " · " + s.startTime : "") : "";
  const desc = [when, (s.venueName || "").trim()].filter(Boolean).join(" · ") + (when || s.venueName ? " — " : "") + "ចុចដើម្បីមើលធៀបអញ្ជើញ / Tap to view the invitation";
  const og = (ly && ly.art && ly.art.gate && ly.art.gate.og) ? lyUrl_(ly.art.gate.og) : "";
  const e = escapeHtml;
  return `<meta property="og:type" content="website"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}">`
    + (og ? `<meta property="og:image" content="${e(og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : "")
    + `<meta name="twitter:card" content="${og ? "summary_large_image" : "summary"}"><meta name="description" content="${e(desc)}">`;
}
// ---------- Section dropdown (bottom-centre pill): hidden at the top; once the guest scrolls it shows the section being read, tap = list of sections to jump to ----------
function buildSectionNav_(s){
  const pick = L => ({ home:L.navHome, welcome:L.navWelcome, countdown:L.navCountdown, program:L.navProgram, dress:L.navDress, gallery:L.navGallery, video:L.navVideo, venue:L.navVenue, contacts:L.navContacts, gift:L.navGift, thanks:L.navThanks, wishes:L.navWishes, menu:L.navMenu });
  const cfg = { km: pick(LABELS.km), en: pick(LABELS.en) };
  { const st = (s && s.secTitles && typeof s.secTitles === "object") ? s.secTitles : {}; ["km", "en"].forEach(l => Object.keys(st).forEach(k => { const v = (st[k] && typeof st[k][l] === "string") ? st[k][l].trim() : ""; if(v) cfg[l][k] = v; })); }   // ក្បាលផ្នែកដែលកែ → ក្នុងម៉ឺនុយដែរ
  const css = `<style>
.sn{position:fixed;left:calc(16px + env(safe-area-inset-left,0px));bottom:calc(var(--lt-bar-h,0px) + 18px + env(safe-area-inset-bottom,0px));transform:translate(0,14px);z-index:110;display:flex;flex-direction:column;align-items:flex-start;gap:8px;opacity:0;pointer-events:none;transition:opacity .3s ease,transform .3s ease;font-style:normal;}
.sn.on{opacity:1;pointer-events:auto;transform:translate(0,0);}
.sn-btn{display:flex;align-items:center;gap:8px;max-width:min(60vw,250px);border:1px solid color-mix(in srgb,var(--accent-2) 65%,transparent);background:var(--accent-1);color:#fff;border-radius:999px;padding:10px 16px;font:600 14px/1.25 var(--body-font);cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.28);-webkit-tap-highlight-color:transparent;}
.sn-btn svg{width:14px;height:14px;flex:none;transition:transform .25s ease;}
.sn.open .sn-btn svg{transform:rotate(180deg);}
.sn-lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sn-menu{min-width:190px;max-width:min(80vw,300px);max-height:min(56vh,420px);overflow:auto;background:color-mix(in srgb,var(--card) 52%,transparent);-webkit-backdrop-filter:blur(14px) saturate(1.25);backdrop-filter:blur(14px) saturate(1.25);color:var(--ink);border:1px solid color-mix(in srgb,var(--border) 70%,transparent);border-radius:16px;padding:6px;box-shadow:0 12px 32px rgba(0,0,0,.22);}
.sn-menu[hidden]{display:none;}
.sn-item{display:block;width:100%;text-align:left;border:0;background:none;color:inherit;font:500 15px/1.3 var(--body-font);padding:10px 14px;border-radius:10px;cursor:pointer;}
.sn-item:hover{background:color-mix(in srgb,var(--accent-1) 14%,transparent);}
.sn-item.cur{background:var(--accent-1);color:#fff;}
.sn-item{transition:transform .16s ease,background-color .16s;transform-origin:left center;}
@media(hover:hover){.sn-item:hover{transform:scale(1.1);}.sn-menu{overflow-x:hidden;}.sn-item{width:90%;}}
.sn.sn-en .sn-btn,.sn.sn-en .sn-item{font-family:var(--body-font-en);font-style:normal;}
@media(prefers-reduced-motion:reduce){.sn,.sn-btn svg{transition:none;}}
</style>`;
  const html = `<div class="sn" id="secNav"><div class="sn-menu" id="snMenu" role="menu" hidden></div><button class="sn-btn" id="snBtn" type="button" aria-haspopup="true" aria-expanded="false"><span class="sn-lbl" id="snLbl"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button></div>`;
  const js = `<script>(function(){
var LB=${JSON.stringify(cfg).replace(/</g, "\\u003c")};
var sn=document.getElementById("secNav"),btn=document.getElementById("snBtn"),menu=document.getElementById("snMenu"),lbl=document.getElementById("snLbl");
if(!sn||!btn||!menu) return;
var items=[],ticking=false;
function lang(){var e=document.getElementById("btn-en");return e&&e.classList.contains("active")?"en":"km";}
function collect(){
  items=[]; var r=document.getElementById("section-"+lang()); if(!r) return;
  Array.prototype.forEach.call(r.querySelectorAll("[data-nav]"),function(el){
    if(!el.getClientRects().length) return;
    var k=el.getAttribute("data-nav"); items.push({k:k,el:el,t:LB[lang()][k]||k});
  });
}
function isOpen(){return sn.classList.contains("open");}
function close(){sn.classList.remove("open");menu.hidden=true;btn.setAttribute("aria-expanded","false");}
function reduced(){try{return window.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}}
function currentIndex(){
  var y=window.pageYOffset||document.documentElement.scrollTop||0, line=window.innerHeight*0.38, idx=0;
  items.forEach(function(it,i){ if(it.el.getBoundingClientRect().top<=line) idx=i; });
  if(window.innerHeight+y>=document.documentElement.scrollHeight-4) idx=items.length-1;
  return idx;
}
function mark(n){ Array.prototype.forEach.call(menu.children,function(c,j){c.classList.toggle("cur",j===n);}); }
function build(){
  collect(); var cur=currentIndex(); menu.textContent="";
  items.forEach(function(it,i){
    var b=document.createElement("button"); b.type="button"; b.className="sn-item"+(i===cur?" cur":""); b.setAttribute("role","menuitem"); b.textContent=it.t;
    b.onclick=function(){ mark(i);
      if(it.k==="home") window.scrollTo({top:0,behavior:reduced()?"auto":"smooth"});
      else it.el.scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});
    };
    menu.appendChild(b);
  });
}
function update(){
  ticking=false; collect();
  var y=window.pageYOffset||document.documentElement.scrollTop||0;
  var show=(y>120||isOpen())&&items.length>1&&!document.querySelector(".open-cover");
  sn.classList.toggle("sn-en",lang()==="en");
  if(items.length){ lbl.textContent=items[currentIndex()].t; if(isOpen()) mark(currentIndex()); }
  sn.classList.toggle("on",show);
  if(!show&&isOpen()) close();
}
function req(){ if(!ticking){ ticking=true; requestAnimationFrame(update); } }
btn.addEventListener("click",function(e){
  e.stopPropagation();
  if(isOpen()){ close(); return; }
  build(); menu.hidden=false; sn.classList.add("open"); btn.setAttribute("aria-expanded","true");
  var c=menu.querySelector(".cur"); if(c&&c.scrollIntoView){ try{ c.scrollIntoView({block:"nearest"}); }catch(x){} }
});

document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&isOpen()) close(); });
window.addEventListener("scroll",req,{passive:true});
window.addEventListener("resize",req);
["btn-km","btn-en"].forEach(function(i){var b=document.getElementById(i);if(b)b.addEventListener("click",function(){close();setTimeout(update,60);});});
window.addEventListener("load",function(){setTimeout(update,200);});
update();
})();<\/script>`;
  return css + html + js;
}

function renderInvitation(s){
  const t = layoutTheme_(s);   // colour theme, or the layout's own palette
  const ly = layoutOf_(s);
  const fk = FONT_KM[hasOwn(FONT_KM, s.fontKm) ? s.fontKm : (THEME_FONT_DEFAULTS[s.theme] || THEME_FONT_DEFAULTS.gold)[0]];
  const fe = FONT_EN[hasOwn(FONT_EN, s.fontEn) ? s.fontEn : (THEME_FONT_DEFAULTS[s.theme] || THEME_FONT_DEFAULTS.gold)[1]];
  const targetIso = (s.eventDate && s.startTime) ? `${s.eventDate}T${s.startTime}:00+07:00` : "";
  const kmSection = buildSection(s, t, "km");
  const enSection = buildSection(s, t, "en");
  const LKM = LABELS.km, LEN = LABELS.en;
  const bodyClass = s.__guestName ? " class=\"guest-mode\"" : "";
  const sCover = !ly ? s : (s.lyOpen === "classic" ? Object.assign({}, s, { layout:"none" }) : Object.assign({}, s, { openStyle: ly.openStyle }));   // classic: the opening screen chosen in the Style tab replaces the layout's own
  const mp = buildMusicParts(sCover);
  const ta = hasOwn(TEXT_ANIM_STYLES, s.textAnim) ? s.textAnim : "fadeup";
  const taJs = buildTextAnimJs(ta, !!s.__preview);
  const sFx = ly ? Object.assign({}, s, { kbachFrame:"none", kbachBg:"none" }) : s;   // a layout draws its own frame/background
  const frameFxJs = buildFrameSnapJs(sFx) + buildFrameFxJs(sFx);
  const lbx = buildLightbox();
  const calJs = (targetIso && !isNaN(Date.parse(targetIso))) ? `try{(${wibCalendarRuntime.toString()})(${JSON.stringify(buildCalendarCfg(s, targetIso)).replace(/</g, "\\u003c")});}catch(e){}` : "";

  return `<!DOCTYPE html><html lang="km"><head><meta charset="UTF-8">${coverPreloadLinks_(sCover)}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(s.groomName)} & ${escapeHtml(s.brideName)}</title>
${buildOgMeta_(s, ly)}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Moul&family=Moulpali&family=Battambang:wght@400;700&family=Suwannaphum&family=Angkor&family=Koulen&family=Odor+Mean+Chey&family=Kantumruy+Pro:wght@300;400;500;600;700&family=Great+Vibes&family=Parisienne&family=Playfair+Display:ital,wght@0,500;0,600;1,500;1,600;1,700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&family=Tangerine:wght@400;700&family=Marck+Script&display=swap" rel="stylesheet">
<style>
:root{--bg:${t.bg};--ink:${t.ink};--accent-1:${t.accent1};--accent-2:${t.accent2};--card:${t.card};--ctl-bg:color-mix(in srgb, ${t.card} 26%, transparent);--border:${t.border};--radius:${t.radius};--display-font:${fk.display};--body-font:${fk.body};--display-font-en:${fe.display};--body-font-en:${fe.body};}
*{box-sizing:border-box}
html{background:var(--bg);}
body{margin:0;color:var(--ink);font-family:var(--body-font);line-height:1.8;-webkit-font-smoothing:antialiased;}
.kb-frame{position:fixed;inset:0;z-index:60;pointer-events:none;box-sizing:border-box;border:var(--kb-w) solid transparent;border-image-source:var(--kb-img);border-image-slice:405;border-image-width:var(--kb-w);border-image-repeat:round;animation:kb-glow 6s ease-in-out infinite;}
.kb-ov{position:fixed;left:50%;will-change:transform,opacity;width:min(100%,680px);transform:translateX(-50%);aspect-ratio:1024/640;z-index:60;pointer-events:none;background:var(--kb-img) no-repeat;background-size:100% 200%;}
.kb-ov-top{top:0;background-position:center top;}
.kb-ov-bot{bottom:0;background-position:center bottom;}
.kb-shine{position:absolute;inset:calc(-1 * var(--kb-w));pointer-events:none;-webkit-mask-box-image:var(--kb-img) 405 / var(--kb-w) round;mask-border:var(--kb-img) 405 / var(--kb-w) round;background:linear-gradient(115deg,transparent 38%,rgba(255,246,205,.95) 50%,transparent 62%) 0 0/300% 300%;animation:kb-shine 5.5s ease-in-out infinite;}
.kb-shine{display:none;}   /* shine is a gradient clipped by a border-image mask: browsers without mask-border / -webkit-mask-box-image (e.g. Firefox) would paint it over the whole screen, so keep it hidden there */
@supports ((-webkit-mask-box-image:none) or (mask-border:none)){.kb-shine{display:block;}}
.kb-bg-anim{transform-origin:50% 50%;animation:kb-bgmove 14s ease-in-out infinite alternate;}
.kb-bg-framed{inset:calc(var(--kb-w) * .3);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 14%,#000 86%,transparent 100%),linear-gradient(to bottom,transparent 0,#000 10%,#000 90%,transparent 100%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent 0,#000 14%,#000 86%,transparent 100%),linear-gradient(to bottom,transparent 0,#000 10%,#000 90%,transparent 100%);mask-composite:intersect;}
:root{--kb-w:clamp(96px,24vw,170px);}
@keyframes kb-glow{0%,100%{filter:drop-shadow(0 0 2px rgba(255,205,100,.18));}50%{filter:drop-shadow(0 0 9px rgba(255,205,100,.75));}}
@keyframes kb-shine{0%{background-position:100% 100%;}60%,100%{background-position:0% 0%;}}
@keyframes kb-bgmove{0%{opacity:.78;}100%{opacity:1;}}
@media(prefers-reduced-motion:reduce){.kb-frame,.kb-shine,.kb-bg-anim{animation:none !important;}}
.kbach-custom-bg{position:fixed;inset:0;z-index:-1;pointer-events:none;background-repeat:no-repeat;background-position:center;}
.kbach-custom-frame{position:fixed;inset:0;z-index:60;pointer-events:none;background-repeat:no-repeat;background-position:center;}
.display{font-family:var(--display-font);color:var(--accent-1);}
.lang-en{font-family:var(--body-font-en);font-style:italic;}
.lang-en .display{font-family:var(--display-font-en);font-style:normal;}
.lang-en .hero-date,.lang-en .tl-time,.lang-en .contact-phone,.lang-en .map-btn,.lang-en .cal-btn,.lang-en .cd-label{font-style:normal;}
.wrap{max-width:680px;margin:0 auto;padding:0 24px;}
.hero{padding:52px 24px 36px;text-align:center;background:radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--accent-1) 12%, transparent) 0%, transparent 60%), var(--bg);}
.eyebrow{font-size:17px;color:var(--ink);opacity:.75;margin:0 0 16px;}
.guest-line{position:sticky;top:0;z-index:70;display:block;width:100%;margin:0;padding:13px 20px;font-size:15px;font-weight:700;letter-spacing:.03em;text-align:center;color:#fff;background:linear-gradient(90deg, var(--accent-1), var(--accent-2));box-shadow:0 4px 16px rgba(0,0,0,.2);font-style:normal;}
.lang-en .guest-line{font-style:normal;}
.names{font-size:clamp(36px,10vw,64px);line-height:1.4;margin:0;}
.names .amp,.names-wrap > .amp{display:block;font-family:var(--body-font);font-size:0.4em;color:var(--accent-2);margin:6px 0;}
.lang-en .names .amp,.lang-en .names-wrap > .amp{font-family:var(--body-font-en);font-style:italic;}
.hero-date{margin-top:14px;font-size:19px;color:var(--accent-1);}
.hero.has-cover{position:relative;overflow:hidden;isolation:isolate;padding-top:150px;padding-bottom:100px;min-height:clamp(440px,85vh,720px);display:flex;flex-direction:column;justify-content:center;}
.hb{position:absolute;pointer-events:none;background:var(--cover) var(--fx,50%) var(--fy,35%)/cover no-repeat;}
.hb-blur{inset:calc(var(--blur,22px) * -2);z-index:-3;filter:blur(var(--blur,22px)) saturate(1.08);}
.hero.cz .hb-blur,.hero.cz .hb-sharp{background:none;}.hero.cz .hb-blur::before,.hero.cz .hb-sharp::before{content:"";position:absolute;inset:0;background:var(--cover) var(--fx,50%) var(--fy,35%)/cover no-repeat;transform:scale(var(--cz,1));transform-origin:var(--fx,50%) var(--fy,35%);}
.hb-sharp{inset:0;z-index:-2;-webkit-mask-image:radial-gradient(ellipse var(--rx,60%) var(--ry,56%) at var(--fx,50%) var(--fy,35%),#000 42%,rgba(0,0,0,.55) 68%,transparent 100%);mask-image:radial-gradient(ellipse var(--rx,60%) var(--ry,56%) at var(--fx,50%) var(--fy,35%),#000 42%,rgba(0,0,0,.55) 68%,transparent 100%);}
.hb-tint{inset:0;z-index:-1;background:linear-gradient(180deg,transparent 80%,var(--bg) 100%),radial-gradient(ellipse 88% 82% at var(--fx,50%) var(--fy,35%),transparent 38%,color-mix(in srgb,var(--accent-1) 48%,transparent) 76%,color-mix(in srgb,var(--accent-1) 78%,#000) 100%),linear-gradient(180deg,rgba(0,0,0,.30) 0%,rgba(0,0,0,.36) 45%,rgba(0,0,0,.58) 100%);}
.hb-tint{opacity:var(--veil,.35);}
.hero.no-blur .hb-blur,.hero.cover-art .hb-blur,.hero.cover-art .hb-tint{display:none;}
.hero.no-blur .hb-sharp,.hero.cover-art .hb-sharp{-webkit-mask-image:none;mask-image:none;}
.hero.has-cover .eyebrow{color:#fff;opacity:1;text-shadow:0 0 3px rgba(0,0,0,.8), 0 2px 10px rgba(0,0,0,.75), 0 4px 20px rgba(0,0,0,.55);}
.hero.has-cover .names{position:relative;z-index:1;color:#fff;-webkit-text-stroke:0;font-weight:700;text-shadow:0 1px 0 rgba(0,0,0,.75),0 2px 0 rgba(0,0,0,.6),0 3px 0 rgba(0,0,0,.45),0 4px 0 rgba(0,0,0,.3),0 8px 18px rgba(0,0,0,.65);}
.hero.has-cover .names::before{content:"";position:absolute;left:50%;top:50%;width:125%;height:135%;transform:translate(-50%,-50%);background:radial-gradient(ellipse at center, rgba(0,0,0,.50) 0%, rgba(0,0,0,.30) 45%, transparent 72%);filter:blur(10px);z-index:-1;pointer-events:none;}
.hero.has-cover .names .amp,.hero.has-cover .names-wrap > .amp{color:color-mix(in srgb,var(--accent-2) 40%,#fff);-webkit-text-stroke:0;text-shadow:0 1px 0 rgba(0,0,0,.7),0 2px 0 rgba(0,0,0,.5),0 5px 12px rgba(0,0,0,.6);}
.hero.has-cover .hero-date{color:#fff;opacity:1;text-shadow:0 0 3px rgba(0,0,0,.8), 0 2px 10px rgba(0,0,0,.75), 0 4px 20px rgba(0,0,0,.55);}
section{padding:30px 0;}
.lang-section{padding:0;}
.section-title{font-size:30px;text-align:center;margin:0 0 4px;}
.section-sub{text-align:center;color:var(--ink);opacity:.7;font-size:15px;margin:0 0 18px;}
.divider{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto;max-width:680px;padding:0 24px;}
.divider .rule{height:1px;width:56px;background:linear-gradient(90deg,transparent,var(--accent-2),transparent);}
.welcome{background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:26px 32px;text-align:center;}
.welcome p{font-size:18px;margin:0;}
.hosts{margin-top:14px;font-size:18px;color:var(--accent-1);font-weight:600;}
/* ---- groom / bride names: each name is its own line, so the text effect (colour, shadow, reflection) is drawn on EACH name, exactly the same ---- */
.names-wrap{margin:0;font-size:clamp(36px,10vw,64px);line-height:1.4;font-weight:inherit;color:inherit;}
.names-wrap .names{display:block;}
/* ---- parents: two blocks, groom's side | bride's side ---- */
.hosts-split{display:grid;grid-template-columns:1fr 1fr;margin-top:18px;text-align:center;}
.hosts-split.one{grid-template-columns:1fr;}
.hosts-split .host-side{padding:2px 12px;min-width:0;overflow-wrap:anywhere;}
.hosts-split .host-side + .host-side{border-left:1px solid color-mix(in srgb,var(--accent-2) 55%,transparent);}
.host-label{font-size:.7em;font-weight:500;letter-spacing:.03em;color:var(--ink);opacity:.72;margin-bottom:6px;}
.hosts-split .host-names{font-weight:600;line-height:1.55;color:var(--accent-1);}
.host-line{display:block;}
.hero-hosts{max-width:560px;margin:0 auto 24px;position:relative;z-index:1;}
.hero-hosts .hosts-split{margin-top:4px;font-size:16px;}
.hero-hosts .hosts{margin-top:4px;font-size:16px;}
.hero-hosts-rule{width:min(46%,200px);height:1px;margin:18px auto 16px;background:linear-gradient(90deg,transparent,var(--accent-2),transparent);}
.hero-invite{margin:0;font-size:17px;line-height:1.9;color:var(--ink);}
.hero .hero-title{margin:0 0 22px;position:relative;z-index:1;}
.hero.has-cover .hero-title{background:none !important;-webkit-text-fill-color:#fff !important;color:#fff !important;text-shadow:0 0 3px rgba(0,0,0,.8), 0 2px 10px rgba(0,0,0,.75);}
.hero-hosts .eyebrow{margin:0 0 6px;}
[data-nav]{scroll-margin-top:calc(env(safe-area-inset-top,0px) + 58px);}
.blk-group{display:block;}.blk{padding:10px 0;}.blk-inner{overflow-wrap:anywhere;}.blk-body{margin:0;line-height:1.75;font-size:17px;}.blk-cap{margin-top:10px;}
.blk-empty{margin:0;padding:18px;border:2px dashed color-mix(in srgb,var(--accent-2) 55%,transparent);border-radius:14px;text-align:center;opacity:.6;font-size:15px;}
.blk-link{text-align:center;}.blk-btn{display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:13px 26px;border-radius:999px;background:var(--accent-1);color:#fff;text-decoration:none;font-weight:600;font-size:16px;box-shadow:0 4px 14px rgba(0,0,0,.14);overflow-wrap:anywhere;}
.blk-divider .divider{margin:6px auto;}
@media(max-width:330px){.hosts-split{grid-template-columns:1fr;}.hosts-split .host-side + .host-side{border-left:0;border-top:1px solid color-mix(in srgb,var(--accent-2) 55%,transparent);margin-top:12px;padding-top:12px;}}

.countdown{display:flex;justify-content:center;gap:14px;flex-wrap:wrap;}
.cd-unit{width:76px;padding:16px 0;text-align:center;background:var(--card);border:1px solid var(--border);border-radius:var(--radius);}
.cd-num{font-size:40px;font-weight:800;line-height:1.1;letter-spacing:.5px;font-variant-numeric:tabular-nums;background:none;-webkit-background-clip:border-box;background-clip:border-box;filter:none;color:#fff;-webkit-text-fill-color:#fff;text-shadow:0 1px 0 color-mix(in srgb,var(--accent-1) 45%,#000),0 2px 0 color-mix(in srgb,var(--accent-1) 38%,#000),0 3px 0 color-mix(in srgb,var(--accent-1) 30%,#000),0 4px 0 color-mix(in srgb,var(--accent-1) 22%,#000),0 8px 12px rgba(0,0,0,.45);}
.cd-label{font-size:12px;color:var(--ink);opacity:.7;margin-top:3px;}
.timeline{position:relative;padding-left:26px;border-left:1px solid var(--border);}
.tl-item{position:relative;padding-bottom:28px;}
.tl-item:last-child{padding-bottom:0;}
.tl-item::before{content:"";position:absolute;left:-31px;top:4px;width:8px;height:8px;border-radius:50%;background:var(--accent-2);box-shadow:0 0 0 4px var(--bg);}
.tl-time{font-size:14.5px;color:var(--accent-2);font-weight:600;margin-bottom:3px;font-style:normal;}
.tl-name{font-size:18px;margin:0;}
.frame{border:1px solid var(--border);background:color-mix(in srgb, var(--accent-1) 8%, var(--bg));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--ink);opacity:.6;overflow:hidden;box-shadow:0 8px 20px rgba(0,0,0,.09);transition:transform .45s cubic-bezier(.22,1,.36,1), box-shadow .45s ease;}
.frame.photo{opacity:1;}
.frame.photo:hover{transform:translateY(-5px) scale(1.02);box-shadow:0 16px 34px rgba(0,0,0,.18);}
.frame img{width:100%;height:100%;object-fit:cover;object-position:center 25%;display:block;transition:transform .6s cubic-bezier(.22,1,.36,1);}
.frame.photo:hover img{transform:scale(1.07);}
.frame svg{width:28px;height:28px;}
.frame span{font-size:11.5px;font-style:normal;}
.gallery-style-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;}
.gallery-style-grid .gallery-item.wide{grid-column:span 2;}
.gallery-style-grid .frame{aspect-ratio:4/3;border-radius:var(--radius);padding:0;}
.gallery-style-grid .gallery-item.wide .frame{aspect-ratio:16/9;}
.gallery-style-classic{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;}
.gallery-style-classic .frame{aspect-ratio:4/3;border-radius:var(--radius);padding:0;}
.gallery-style-polaroid{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 8px;padding:6px 4px;}
.gallery-style-polaroid .gallery-item{width:calc(33.333% - 8px);}
.gallery-style-polaroid .frame{aspect-ratio:1/1.05;border-radius:2px;padding:10px 10px 24px;background:var(--card);box-shadow:0 8px 18px rgba(0,0,0,.1);}
.gallery-style-polaroid .frame.photo:hover{transform:translateY(-5px) scale(1.03);}
.gallery-style-polaroid .gallery-item.rot-0 .frame{transform:rotate(-3deg);}
.gallery-style-polaroid .gallery-item.rot-1 .frame{transform:rotate(2.5deg);}
.gallery-style-polaroid .gallery-item.rot-2 .frame{transform:rotate(-1.5deg);}
.gallery-style-polaroid .gallery-item.rot-0 .frame.photo:hover{transform:rotate(-3deg) translateY(-5px) scale(1.04);}
.gallery-style-polaroid .gallery-item.rot-1 .frame.photo:hover{transform:rotate(2.5deg) translateY(-5px) scale(1.04);}
.gallery-style-polaroid .gallery-item.rot-2 .frame.photo:hover{transform:rotate(-1.5deg) translateY(-5px) scale(1.04);}
@media(max-width:480px){.gallery-style-polaroid .gallery-item{width:calc(50% - 8px);}}
.gallery-style-square{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;}
.gallery-style-square .frame{aspect-ratio:1/1;border-radius:0;border:none;box-shadow:none;padding:0;}
.gallery-style-square .frame.photo:hover{transform:none;box-shadow:none;}
@media(max-width:480px){.gallery-style-square{grid-template-columns:repeat(2,1fr);}}
.gallery-style-mosaic{column-count:2;column-gap:8px;}
.gallery-style-mosaic .gallery-item{display:inline-block;width:100%;break-inside:avoid;margin-bottom:8px;}
.gallery-style-mosaic .frame{border-radius:calc(var(--radius) + 8px);padding:0;border-width:2px;position:relative;}
.gallery-style-mosaic .frame::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--accent-2) 55%, transparent);pointer-events:none;}
.gallery-style-mosaic .gallery-item:nth-child(3n+1) .frame{aspect-ratio:3/4;}
.gallery-style-mosaic .gallery-item:nth-child(3n+2) .frame{aspect-ratio:1/1;}
.gallery-style-mosaic .gallery-item:nth-child(3n+3) .frame{aspect-ratio:4/5;}
.gallery-style-single{display:block;max-width:420px;margin:0 auto;}
.gallery-style-single .gallery-item{width:100%;}
.gallery-style-single .frame{display:block;padding:0;border-radius:calc(var(--radius) + 6px);overflow:hidden;box-shadow:0 10px 26px rgba(0,0,0,.12);}
.gallery-style-single .frame img{height:auto;object-fit:contain;}.frame.photo.pz{overflow:hidden;}
.video-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%;aspect-ratio:16/9;border-radius:var(--radius);overflow:hidden;text-decoration:none;color:#fff;font-style:normal;background:radial-gradient(ellipse at 50% 40%,color-mix(in srgb,var(--accent-1) 70%,#000) 0%,color-mix(in srgb,var(--accent-1) 35%,#000) 100%);box-shadow:0 8px 20px rgba(0,0,0,.14);}
.vc-play{width:68px;height:68px;border-radius:50%;background:rgba(255,255,255,.95);color:var(--accent-1);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 22px rgba(0,0,0,.35);transition:transform .25s ease;}
.vc-play svg{width:30px;height:30px;margin-left:3px;}
.video-card:hover .vc-play{transform:scale(1.08);}
.vc-host{font-size:13px;opacity:.8;letter-spacing:.04em;}
.vc-cta{font-size:15px;font-weight:600;}
.map-embed{position:relative;width:100%;aspect-ratio:16/10;margin:0 0 18px;border-radius:calc(var(--radius) - 2px);overflow:hidden;border:1px solid var(--border);background:color-mix(in srgb,var(--accent-1) 8%,var(--bg));box-shadow:0 6px 16px rgba(0,0,0,.1);}
.map-embed iframe{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;}
.map-pin{position:absolute;left:50%;top:50%;z-index:1;width:40px;height:52px;transform:translate(-50%,-100%);pointer-events:none;filter:drop-shadow(0 4px 5px rgba(0,0,0,.4));}
.map-pin-ring{position:absolute;left:50%;top:50%;z-index:1;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:color-mix(in srgb,var(--accent-1) 45%,transparent);pointer-events:none;animation:pin-pulse 2.2s ease-out infinite;}
@keyframes pin-pulse{0%{transform:scale(.6);opacity:.9;}100%{transform:scale(3.4);opacity:0;}}
@media(prefers-reduced-motion:reduce){.map-pin-ring{animation:none;opacity:.4;}}
.map-embed-hit{position:absolute;inset:0;z-index:2;display:block;}
.map-embed-tag{position:absolute;z-index:3;left:10px;bottom:10px;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.94);color:#222;font-size:12.5px;font-style:normal;box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none;}
.vid-hide{display:none!important;}
.video-open{display:block;text-align:center;margin:10px auto 0;font-size:12.5px;color:var(--accent-1);text-decoration:underline;text-underline-offset:3px;opacity:.9;}
.video-open:hover{opacity:1;}
.video-wrap{position:relative;width:100%;margin:0 auto;aspect-ratio:var(--vr,16/9);border-radius:var(--radius);overflow:hidden;border:1px solid var(--border);background:#000;box-shadow:0 8px 20px rgba(0,0,0,.12);}\n.video-wrap iframe,.video-wrap video{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000;}\n.venue-card{background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:36px;text-align:center;}
.venue-name{font-size:25px;margin:0 0 8px;}
.venue-addr{color:var(--ink);opacity:.75;font-size:16px;margin:0 0 16px;}
.map-btn{display:inline-block;padding:12px 26px;border-radius:999px;background:var(--accent-1);color:#fff;text-decoration:none;font-size:14px;font-style:normal;}
.gift-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;}
.gift-card{flex:1 1 220px;max-width:320px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:20px 18px 22px;text-align:center;}
.gift-who{margin:0 0 12px;font-size:16px;color:var(--accent-1);}
.gift-qr{display:block;width:100%;height:auto;border-radius:calc(var(--radius) + 4px);background:#fff;}
.gift-save{display:inline-block;margin-top:16px;padding:11px 26px;border-radius:999px;border:1.5px solid var(--accent-1);background:transparent;color:var(--accent-1);text-decoration:none;font-size:14px;font-style:normal;}
.gift-save:hover,.gift-save:focus-visible{background:var(--accent-1);color:#fff;outline:none;}
.gift-hint{font-size:13px;opacity:.7;margin:14px 0 0;text-align:center;}
.dress-card{background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:8px 22px;}
.dress-row{padding:18px 0;text-align:center;}
.dress-row + .dress-row{border-top:1px solid var(--border);}
.dress-label{margin:0 0 14px;font-size:16px;color:var(--accent-1);}
.dress-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;}
.dress-dot{display:flex;flex-direction:column;align-items:center;gap:7px;width:72px;}
.dress-dot span{display:block;width:46px;height:46px;border-radius:50%;box-shadow:0 0 0 3px var(--card),0 0 0 4px var(--border),0 4px 10px rgba(0,0,0,.12);}
.dress-dot small{font-size:12px;line-height:1.3;opacity:.8;font-style:normal;}
.cal-wrap{text-align:center;margin-top:22px;}
.cal-btn{display:inline-block;padding:11px 26px;border-radius:999px;border:1.5px solid var(--accent-1);background:transparent;color:var(--accent-1);font-family:inherit;font-size:14px;font-style:normal;cursor:pointer;transition:background .2s,color .2s;}
.cal-btn:hover,.cal-btn:focus-visible{background:var(--accent-1);color:#fff;outline:none;}
${typeof KHCAL_CSS === "string" ? KHCAL_CSS : ""}
.contact-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;}
.contact-card{background:var(--card);border:1px solid var(--border);border-radius:var(--radius);padding:22px;text-align:center;}
.contact-name{font-size:17px;margin:0 0 6px;}
.contact-phone{display:inline-block;color:var(--accent-1);font-weight:600;text-decoration:none;font-size:16.5px;font-style:normal;}
/* ---- Glass + 3D cards (countdown, short invitation, venue, contacts): see-through so the animated background shows behind. Tune --glass-a1 / --glass-a2 (higher = more solid) ---- */
.welcome,.cd-unit,.khcal,.venue-card,.contact-card,.dress-card,.gift-card{--glass-a1:58%;--glass-a2:30%;position:relative;background:linear-gradient(160deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,0) 44%),linear-gradient(145deg,color-mix(in srgb,var(--card) var(--glass-a1),transparent),color-mix(in srgb,var(--card) var(--glass-a2),transparent));-webkit-backdrop-filter:blur(3px) saturate(1.25);backdrop-filter:blur(3px) saturate(1.25);border:1px solid rgba(255,255,255,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),inset 1px 0 0 rgba(255,255,255,.3),inset 0 -2px 5px rgba(0,0,0,.06),0 14px 28px -8px rgba(0,0,0,.30),0 4px 10px rgba(0,0,0,.10);}
/* Dress colours: 3D glossy swatches (inset highlight + soft drop shadow) to match the glass cards */
.dress-dot span{box-shadow:0 0 0 3px color-mix(in srgb,var(--card) 80%,transparent),0 0 0 4px var(--border),inset 0 3px 5px rgba(255,255,255,.55),inset 0 -5px 8px rgba(0,0,0,.18),0 8px 14px -3px rgba(0,0,0,.35);}
.dress-row + .dress-row{border-top-color:color-mix(in srgb,var(--border) 70%,rgba(255,255,255,.6));}
/* Countdown: dark-tinted glass tile (theme colour) so the 3D digits stay clear on any background */
.cd-unit{width:80px;padding:12px 0 10px;background:none;border:1.5px solid var(--accent-1);border-radius:18px;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;}
.cd-label{color:#fff;opacity:1;font-weight:700;margin-top:6px;text-shadow:0 1px 0 rgba(0,0,0,.65),0 2px 7px rgba(0,0,0,.7);}
.cd-num{font-size:40px;font-weight:900;line-height:1.1;letter-spacing:.5px;font-variant-numeric:tabular-nums;background:none;-webkit-background-clip:border-box;background-clip:border-box;filter:none;color:#fff;-webkit-text-fill-color:#fff;text-shadow:0 1px 0 color-mix(in srgb,var(--accent-1) 60%,#000),0 2px 0 color-mix(in srgb,var(--accent-1) 52%,#000),0 3px 0 color-mix(in srgb,var(--accent-1) 44%,#000),0 4px 0 color-mix(in srgb,var(--accent-1) 36%,#000),0 5px 0 color-mix(in srgb,var(--accent-1) 28%,#000),0 11px 14px rgba(0,0,0,.5);}
@media(max-width:420px){.countdown{gap:8px;flex-wrap:nowrap;}.cd-unit{width:auto;flex:1 1 0;min-width:0;}.cd-num{font-size:34px;}}
footer{text-align:center;padding:30px 24px 36px;color:var(--ink);opacity:.75;font-size:15px;}
footer .thanks{font-size:22px;color:var(--accent-1);opacity:1;margin-bottom:6px;}
footer .dinv-credit{margin:22px 0 0;font-size:12.5px;line-height:1.6;opacity:.7;}
footer .dinv-credit .dc-t{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px;font-weight:700;}footer .dinv-credit .dc-logo,footer .dinv-credit .dc-tg{width:22px;height:22px;object-fit:contain;vertical-align:middle;}
footer .dinv-credit .dc-l{display:flex;gap:10px 18px;justify-content:center;flex-wrap:wrap;}
footer .dinv-credit a{color:inherit;text-decoration:none;border-bottom:1px dotted currentColor;padding-bottom:1px;}
footer .dinv-credit a:hover{opacity:1;color:var(--accent-1);}
.lang-toggle{position:fixed;top:16px;right:16px;z-index:100;display:flex;background:var(--ctl-bg);border:1px solid color-mix(in srgb, var(--border) 55%, transparent);border-radius:999px;padding:4px;box-shadow:0 2px 8px rgba(0,0,0,.08);}
.lang-toggle button{border:none;background:none;padding:8px 16px;border-radius:999px;font-size:13px;cursor:pointer;color:var(--ink);font-family:'Kantumruy Pro',sans-serif;font-style:normal;font-weight:600;text-shadow:0 0 3px var(--card),0 0 8px var(--card);}
.lang-toggle button.active{background:var(--accent-1);color:#fff;text-shadow:none;box-shadow:0 1px 4px rgba(0,0,0,.25);}
body.guest-mode .lang-toggle{top:62px;}
@media(max-width:480px){.hero{padding:40px 18px 30px;}.welcome{padding:22px 20px;}.lang-toggle{top:10px;right:10px;}.lang-toggle button{padding:7px 12px;font-size:12px;}body.guest-mode .lang-toggle{top:56px;}}
${ly ? buildLayoutCss_(ly) : ""}${buildBlockFrameCss_(s)}${buildBlockOwnFrameCss_(s)}${mp.css}${buildTextAnimCss(ta)}${buildTextFxCss(s.textFx, ta)}${lbx.css}</style></head><body${bodyClass}>
${ly ? buildLayoutLayers_(ly, t) : buildKbachFrameOverlay(s.kbachBg, t, s, "bg") + buildKbachFrameOverlay(s.kbachFrame, t, s, "frame")}
<div class="lang-toggle"${wibEnOn_(s) ? "" : ' style="display:none"'}>
  <button id="btn-km" class="active" type="button">${LKM.toggleKm}</button>
  <button id="btn-en" type="button">${LEN.toggleEn}</button>
</div>
${mp.html}
${lbx.html}
${kmSection}
${enSection}
<script>(function(){
var target=${targetIso ? JSON.stringify(targetIso).replace(/</g,"\\u003c") : "null"};
var t=target?new Date(target).getTime():0;
function pad(n){return String(n).padStart(2,"0");}
var messages={km:"${LKM.congrats}",en:"${LEN.congrats}"};
function tick(){
  if(!t){return;}
  var diff=t-Date.now();
  ["km","en"].forEach(function(lang){
    var el=document.getElementById("countdown-"+lang);
    if(!el) return;
    if(diff<=0){
      el.innerHTML='<div class="cd-unit" style="width:auto;padding:16px 26px;"><div class="cd-num" style="font-size:18px;">'+messages[lang]+'</div></div>';
      var cw=document.querySelector('#section-'+lang+' .cal-wrap'); if(cw) cw.style.display='none';
      return;
    }
    document.getElementById("cd-d-"+lang).textContent=pad(Math.floor(diff/86400000));
    document.getElementById("cd-h-"+lang).textContent=pad(Math.floor((diff%86400000)/3600000));
    document.getElementById("cd-m-"+lang).textContent=pad(Math.floor((diff%3600000)/60000));
    document.getElementById("cd-s-"+lang).textContent=pad(Math.floor((diff%60000)/1000));
  });
  if(diff<=0){clearInterval(timer);}
}
tick();var timer=setInterval(tick,1000);

try{
  var guestParams=new URLSearchParams(window.location.search);
  var guestName=guestParams.get('to');
  if(guestName){
    var gk=document.getElementById('guestLine-km');
    var ge=document.getElementById('guestLine-en');
    if(gk){ gk.textContent='ជូនចំពោះ '+guestName; gk.style.display='block'; }
    if(ge){ ge.textContent='Dear '+guestName+','; ge.style.display='block'; }
    document.body.classList.add('guest-mode');
  }
}catch(e){}
${ly ? lyGuestJs_() : ""}

${calJs}

function setLang(lang){
  document.getElementById("section-km").style.display = lang==="km" ? "block" : "none";
  document.getElementById("section-en").style.display = lang==="en" ? "block" : "none";
  document.getElementById("btn-km").classList.toggle("active", lang==="km");
  document.getElementById("btn-en").classList.toggle("active", lang==="en");
}
document.getElementById("btn-km").addEventListener("click", function(){ setLang("km"); });
document.getElementById("btn-en").addEventListener("click", function(){ setLang("en"); });

var fxColor1=${JSON.stringify(t.accent1)};
var fxColor2=${JSON.stringify(t.accent2)};
var fxType=${JSON.stringify(typeof EFFECTS === "object" && Object.prototype.hasOwnProperty.call(EFFECTS, s.effect) ? s.effect : "none")};   // the owner's choice (state.effect) — guests have no toggle

var fxCanvas=null, fxCtx=null, fxParticles=[], fxAnimId=null;
function fxResize(){ if(fxCanvas){ fxCanvas.width=window.innerWidth; fxCanvas.height=window.innerHeight; } }
function fxStop(){
  if(fxAnimId){ cancelAnimationFrame(fxAnimId); fxAnimId=null; }
  if(fxCanvas){ fxCanvas.remove(); fxCanvas=null; fxCtx=null; }
  window.removeEventListener("resize", fxResize);
}
function fxDrawPetal(p){
  fxCtx.save();
  fxCtx.translate(p.x,p.y);
  fxCtx.rotate(p.angle);
  fxCtx.globalAlpha=p.opacity;
  var pr=p.r*0.6;
  fxCtx.fillStyle=fxColor1;
  for(var i=0;i<5;i++){
    fxCtx.save();
    fxCtx.rotate((Math.PI*2/5)*i);
    fxCtx.beginPath();
    fxCtx.ellipse(0,-pr*0.85,pr*0.5,pr*0.9,0,0,Math.PI*2);
    fxCtx.fill();
    fxCtx.restore();
  }
  fxCtx.fillStyle=fxColor2;
  fxCtx.beginPath();
  fxCtx.arc(0,0,pr*0.35,0,Math.PI*2);
  fxCtx.fill();
  fxCtx.restore();
}
function fxDrawSnow(p){
  fxCtx.save();
  fxCtx.globalAlpha=p.opacity;
  var grad=fxCtx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*1.6);
  grad.addColorStop(0,"rgba(255,255,255,1)");
  grad.addColorStop(.55,"rgba(255,255,255,.8)");
  grad.addColorStop(1,"rgba(255,255,255,0)");
  fxCtx.fillStyle=grad;
  fxCtx.beginPath();
  fxCtx.arc(p.x,p.y,p.r*1.6,0,Math.PI*2);
  fxCtx.fill();
  fxCtx.restore();
}
function fxDrawStar(p){
  fxCtx.save();
  fxCtx.translate(p.x,p.y);
  fxCtx.rotate(p.angle);
  var twinkle=0.55+0.45*Math.sin((p.x+p.y)*0.02+p.angle*3);   // ភ្លឺ/ស្រអាប់ឆ្លាស់គ្នាតាមទីតាំង/ពេលវេលា
  fxCtx.globalAlpha=p.opacity*twinkle;
  fxCtx.shadowColor=fxColor2;
  fxCtx.shadowBlur=p.r*2.5;
  fxCtx.fillStyle=fxColor2;
  var spikes=4, outer=p.r*2, inner=p.r*0.7;
  fxCtx.beginPath();
  for(var si=0; si<spikes*2; si++){
    var rad = si%2===0 ? outer : inner;
    var ang = (Math.PI/spikes)*si;
    fxCtx.lineTo(Math.cos(ang)*rad, Math.sin(ang)*rad);
  }
  fxCtx.closePath();
  fxCtx.fill();
  fxCtx.restore();
}
function fxStart(type){
  fxStop();
  fxType=type;
  if(type==="none") return;
  fxCanvas=document.createElement("canvas");
  fxCanvas.id="fx-canvas";
  fxCanvas.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;";
  document.body.appendChild(fxCanvas);
  fxCtx=fxCanvas.getContext("2d");
  fxResize();
  window.addEventListener("resize", fxResize);

  var fxCount = type==="snow" ? 70 : (type==="stars" ? 50 : 40);
  function fxSpawn(initial){
    return {
      x: Math.random()*fxCanvas.width,
      y: initial ? Math.random()*fxCanvas.height : -10,
      r: type==="snow" ? (2+Math.random()*3) : (type==="petals" ? (5+Math.random()*5) : (2+Math.random()*2)),
      speed: type==="snow" ? (0.6+Math.random()*1.2) : (type==="petals" ? (0.5+Math.random()*1) : (0.8+Math.random()*1.5)),
      drift: Math.random()*1-0.5,
      angle: Math.random()*Math.PI*2,
      spin: (Math.random()*0.02)-0.01,
      sway: Math.random()*Math.PI*2,
      swaySpeed: 0.01+Math.random()*0.02,
      opacity: type==="stars" ? (0.35+Math.random()*0.65) : (0.6+Math.random()*0.4)
    };
  }
  fxParticles=[];
  for(var fi=0; fi<fxCount; fi++){ fxParticles.push(fxSpawn(true)); }

  function fxLoop(){
    fxCtx.clearRect(0,0,fxCanvas.width,fxCanvas.height);
    fxParticles.forEach(function(p){
      p.y+=p.speed;
      p.sway+=p.swaySpeed;
      p.x+=Math.sin(p.sway)*0.6+p.drift*0.2;
      p.angle+=p.spin;
      if(p.y>fxCanvas.height+20 || p.x<-20 || p.x>fxCanvas.width+20){ Object.assign(p, fxSpawn(false)); }
      if(type==="snow") fxDrawSnow(p);
      else if(type==="stars") fxDrawStar(p);
      else fxDrawPetal(p);
    });
    fxAnimId=requestAnimationFrame(fxLoop);
  }
  fxLoop();
}

fxStart(fxType);
${taJs.defs}
${mp.js}
${taJs.init}
${frameFxJs}
${lbx.js}
})();<\/script>
${typeof wishesHtml_ === "function" ? wishesHtml_(s) : ""}${buildSectionNav_(s)}${buildBlocksJs_(s)}${typeof wibPosHtml_ === "function" ? wibPosHtml_(s) : ""}${typeof wibEditHtml_ === "function" ? wibEditHtml_(s) : ""}</body></html>`;
}
/* wib-wishes.js — public wishes with replies (threads). Load in index.html BEFORE wib-render.js.
   Builder: getOwnerKey_, wishesRegister_, wishesOwnerUrl_   Invitation: wishesHtml_(s) -> an INLINE "guest wishes" section (form + list) that the script moves in front of the footer of the visible language */
const WISH_ENDPOINT = "https://wib-wishes.konkhmer406424.workers.dev";   // ==== REPLACE with your Worker URL (no trailing /) ====

function getOwnerKey_(){
  if(!state.wishKey){
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    state.wishKey = Array.from(a, x => x.toString(36).padStart(2, "0")).join("").slice(0, 20);
    saveDraft();
  }
  return state.wishKey;
}
function wishesConfigured_(){ return WISH_ENDPOINT && WISH_ENDPOINT.indexOf("YOUR") === -1; }
async function wishesRegister_(){
  if(!wishesConfigured_()) return null;
  try{
    const r = await fetch(WISH_ENDPOINT + "/register", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: getSiteSlug(), key: getOwnerKey_() }) });
    return await r.json();
  }catch(e){ return null; }
}
// Owner opens the published page with this link once -> that browser stays "owner" (delete / hide buttons appear on every wish)
function wishesOwnerUrl_(){ return state.publishedUrl ? state.publishedUrl.split("#")[0] + "#owner=" + getOwnerKey_() : ""; }

function wishesHtml_(s){
  if(s.wishesOff) return "";                                   // owner switched wishes off in the builder
  const demo = !!s.__preview;                                  // builder Preview: sample data, nothing is saved
  if(!demo && (!wishesConfigured_() || !s.siteSlug)) return "";
  const cfg = { ep: WISH_ENDPOINT, slug: s.siteSlug || "preview", demo: demo };
  const css = `<style>
#wishSec{padding:30px 0;}
#wishSec .wbox{text-align:left;font-style:normal;}
#wishSec .wform{background:color-mix(in srgb,var(--card) 42%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid color-mix(in srgb,var(--border) 70%,transparent);border-radius:var(--radius);padding:18px;margin:0 0 18px;}
#wishSec button{border:1px solid var(--accent-1);background:transparent;color:inherit;border-radius:999px;padding:4px 11px;font:inherit;font-size:13px;cursor:pointer;font-style:normal;}
#wishSec .go{background:var(--accent-1);color:#fff;width:100%;margin-top:8px;padding:11px;font-weight:700;font-size:15px;}
#wishSec .go:disabled{opacity:.6;cursor:default;}
#wishSec .go.s{width:auto;margin:0;padding:5px 14px;font-size:13px;}
#wishSec input,#wishSec textarea{width:100%;box-sizing:border-box;margin:4px 0 8px;padding:10px 12px;border:1px solid #ccc;border-radius:12px;font:inherit;font-size:16px;background:rgba(255,255,255,.82);color:#222;}
#wishSec .row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;align-items:center;}
#wishSec .wl{background:color-mix(in srgb,var(--card) 42%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid color-mix(in srgb,var(--border) 70%,transparent);border-radius:var(--radius);padding:14px 16px;margin:0 0 10px;}
#wishSec .wl.rp{border-left:3px solid var(--accent-1);}
#wishSec .wl.hid{opacity:.55;}
#wishSec .wn{display:block;font-weight:700;font-size:1.05em;color:var(--accent-1);}
#wishSec .wm{display:block;margin-top:2px;white-space:pre-wrap;overflow-wrap:anywhere;}
#wishSec .wd{text-align:right;opacity:.65;}
#wishSec em,#wishSec small{display:block;font-size:12px;font-style:normal;}
#wishSec .wempty{text-align:center;opacity:.75;margin:8px 0;}
</style>`;
  const body = `<section id="wishSec" data-nav="wishes"><div class="divider"><span class="rule"></span><span class="rule"></span></div><div class="wrap"><h2 class="section-title display" id="wTitle"></h2><p class="section-sub" id="wCount"></p><div id="wBox" class="wbox"><div id="wForm" class="wform"></div><div id="wList"></div></div></div></section>`;
  const js = `<script>(function(){
var C=${JSON.stringify(cfg).replace(/</g, "\\u003c")};
var T={km:{title:"សារជូនពរ",cnt:"សារ",nm:"ឈ្មោះរបស់អ្នក",tp:"ជ្រើសគម្រូ ឬសរសេរខ្លួនឯង៖",ph:"សរសេរសារជូនពរ...",rph:"សរសេរចម្លើយ...",send:"បញ្ជូន",err:"មានបញ្ហា សូមព្យាយាមម្តងទៀត",full:"សារពេញកំណត់ហើយ",you:"អ្នក",own:"👑 ម្ចាស់កម្មវិធី៖ អាចលាក់/លុបគ្រប់សារ",pv:"🧪 ឧទាហរណ៍ (Preview) — សារមិនត្រូវបានរក្សាទុកទេ",rp:"↩ ឆ្លើយ",ed:"✏️ កែ",sv:"រក្សាទុក",ca:"បោះបង់",hi:"🙈 លាក់",sh:"👁 បង្ហាញ",de:"🗑 លុប",su:"ប្រាកដទេ? លុប",edd:"បានកែ",h1:"លាក់ដោយអ្នក (មានតែអ្នកឃើញ)",h2:"លាក់ដោយម្ចាស់សារដើម",h3:"លាក់ដោយម្ចាស់កម្មវិធី",dl:"(សារនេះត្រូវបានលុប)",to:"ឆ្លើយទៅ",more:"បង្ហាញបន្ថែម",em:"មិនទាន់មានសារជូនពរ — សូមធ្វើជាអ្នកដំបូង 💛",tpl:["សូមជូនពរឱ្យអ្នកទាំងពីរមានសុភមង្គល ស្រលាញ់គ្នាជារៀងរហូត និងមានអនាគតភ្លឺស្វាង។","សូមអបអរសាទរក្នុងពិធីមង្គលការ! សូមឱ្យគូស្វាមីភរិយាមានសុខភាពល្អ និងសេចក្ដីសុខជានិច្ច។","ជូនពរឱ្យក្រុមគ្រួសារថ្មីនេះ ពោរពេញដោយក្តីស្រលាញ់ សេចក្តីសុខ និងសំណាងល្អគ្រប់ពេល។"]},
en:{title:"Guest Wishes",cnt:"messages",nm:"Your name",tp:"Pick a template or write your own:",ph:"Write your wishes...",rph:"Write a reply...",send:"Send",err:"Something went wrong, please try again",full:"The wall is full",you:"you",own:"👑 Host mode: you can hide/delete any message",pv:"🧪 Preview — messages are not saved",rp:"↩ Reply",ed:"✏️ Edit",sv:"Save",ca:"Cancel",hi:"🙈 Hide",sh:"👁 Show",de:"🗑 Delete",su:"Sure? Delete",edd:"edited",h1:"Hidden by you (only you see it)",h2:"Hidden by the original poster",h3:"Hidden by the host",dl:"(this message was deleted)",to:"Replying to",more:"Show more",em:"No wishes yet — be the first 💛",tpl:["Wishing you both a lifetime of love, happiness, and wonderful adventures together.","Congratulations on your wedding! May your marriage be filled with joy, health, and laughter.","May your new family be blessed with endless love, peace, and good fortune. Cheers to you both!"]}};
var $=function(i){return document.getElementById(i)};
function L(){var e=$("btn-en");return e&&e.classList.contains("active")?"en":"km"}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t=="button")e.type="button";return e}
function fd(ms){var d=new Date(ms);return isNaN(d)?"":d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear()}
var mine={},OWN="",KO="wib-owner-"+C.slug,st={name:new URLSearchParams(location.search).get("to")||"",msg:"",rmsg:"",items:[],more:false,limit:20,edit:null,del:null,rep:null,note:""};
if(!C.demo)try{mine=JSON.parse(localStorage.getItem("wib-mine")||"{}");var m=location.hash.match(/owner=([\\w-]{8,40})/);if(m){localStorage.setItem(KO,m[1]);history.replaceState(null,"",location.pathname+location.search)}OWN=localStorage.getItem(KO)||""}catch(e){}
function save(){if(C.demo)return;try{localStorage.setItem("wib-mine",JSON.stringify(mine))}catch(e){}}
var DM=C.demo?{n:0,l:[{id:"s1",parent:null,path:",",depth:0,name:"ម៉ាក់ធំ",message:"សូមជូនពរឱ្យអ្នកទាំងពីរមានសុភមង្គលជារៀងរហូត។",at:Date.now()-9e6,edited:false,hb:0,del:false},{id:"s2",parent:"s1",path:",s1,",depth:1,name:"Sophea",toName:"ម៉ាក់ធំ",message:"Thank you so much! 💛",at:Date.now()-8e6,edited:false,hb:0,del:false}]}:null;
function demoApi(p,b){var l=DM.l,w;
 if(p.indexOf("/wishes")==0)return{wishes:l.filter(function(x){return !l.some(function(y){return y.hb&&x.path.indexOf(","+y.id+",")>-1})}),more:false,owner:false};
 if(p=="/wish"){var par=b.parent?l.filter(function(x){return x.id==b.parent})[0]:null;w={id:"d"+(++DM.n),parent:par?par.id:null,path:par?par.path+par.id+",":",",depth:par?par.depth+1:0,name:b.name||"ភ្ញៀវ",toName:par?par.name:null,message:b.message,at:Date.now(),edited:false,hb:0,del:false};l.push(w);return{ok:true,wish:w}}
 w=l.filter(function(x){return x.id==b.id})[0];if(!w)return{error:"not_found"};
 if(b.act=="edit"){w.message=b.message;w.edited=true}else if(b.act=="hide")w.hb=1;else if(b.act=="unhide")w.hb=0;else if(b.act=="delete")DM.l=l.filter(function(x){return x.id!=w.id&&x.path.indexOf(","+w.id+",")<0});
 return{ok:true}}
function api(p,b){if(C.demo)return Promise.resolve(demoApi(p,b));var o={headers:{"Content-Type":"application/json"}};if(OWN)o.headers["X-Owner-Key"]=OWN;if(b){o.method="POST";o.body=JSON.stringify(b)}return fetch(C.ep+p,o).then(function(r){return r.json()})}
function load(){api("/wishes?slug="+encodeURIComponent(C.slug)+"&limit="+st.limit+"&mine="+encodeURIComponent(Object.keys(mine).join(","))).then(function(r){if(r.owner===false&&OWN){OWN="";try{localStorage.removeItem(KO)}catch(e){}}st.items=r.wishes||[];st.more=!!r.more;renderList()}).catch(function(){})}
function setNote(x){st.note=x||"";var n=$("wNote");if(n)n.textContent=st.note}
function fail(r){setNote(r&&r.error=="full"?T[L()].full:T[L()].err);var g=$("wSend");if(g)g.disabled=false;renderList()}
function tok(){return "t"+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)}
function post(message,parent,done){var tk=tok();api("/wish",{slug:C.slug,name:st.name,message:message,tk:tk,parent:parent||undefined}).then(function(r){if(r.ok){mine[r.wish.id]={tk:tk};save();setNote("");done();load()}else fail(r)}).catch(fail)}
function act(w,a,x){var b={slug:C.slug,id:w.id,act:a,tk:(mine[w.id]||{}).tk,tks:{}};(w.path||"").split(",").forEach(function(i){if(i&&mine[i])b.tks[i]=mine[i].tk});if(x)for(var k in x)b[k]=x[k];
 api("/wish/act",b).then(function(r){if(r.ok){if(a=="delete")delete mine[w.id];save();st.edit=st.del=null;load()}else fail(r)}).catch(fail)}
function item(w,kids,box){var t=T[L()],own=!!mine[w.id],anc=(w.path||"").split(",").some(function(i){return i&&mine[i]}),mod=OWN||own||anc;
 var d=el("div","wl"+(w.depth?" rp":"")+(w.hb?" hid":""));d.style.marginLeft=Math.min(w.depth,3)*12+"px";
 if(w.del){d.appendChild(el("span","wm",t.dl))}
 else{d.appendChild(el("b","wn",w.name+(own?" ("+t.you+")":"")));if(w.toName)d.appendChild(el("small","","↪ "+t.to+" "+w.toName));
  if(st.edit===w.id){var e=el("textarea");e.rows=3;e.maxLength=400;e.value=w.message;d.appendChild(e);var s1=el("button","go s",t.sv),c1=el("button","",t.ca),rr=el("div","row");s1.onclick=function(){act(w,"edit",{message:e.value})};c1.onclick=function(){st.edit=null;renderList()};rr.append(s1,c1);d.appendChild(rr)}
  else{d.appendChild(el("span","wm",w.message+(w.edited?" · "+t.edd:"")));if(w.hb)d.appendChild(el("em","",t["h"+w.hb]));
   d.appendChild(el("small","wd",fd(w.at)));
   var bar=el("div","row");function B(l,f){var b=el("button","",l);b.onclick=f;bar.appendChild(b)}
   if(!w.hb&&w.depth<4)B(t.rp,function(){st.rep=st.rep===w.id?null:w.id;st.rmsg="";renderList()});
   if(own&&w.hb<2)B(t.ed,function(){st.edit=w.id;renderList()});
   if(mod)B(w.hb?t.sh:t.hi,function(){act(w,w.hb?"unhide":"hide")});
   if(mod)B(st.del===w.id?t.su:t.de,function(){if(st.del===w.id)act(w,"delete");else{st.del=w.id;renderList()}});
   if(bar.children.length)d.appendChild(bar)}
  if(st.rep===w.id){var ta=el("textarea");ta.rows=3;ta.maxLength=400;ta.placeholder=t.rph;ta.value=st.rmsg;ta.oninput=function(){st.rmsg=ta.value};d.appendChild(ta);var g=el("button","go s",t.send);g.onclick=function(){if(st.rmsg.trim().length<2)return;g.disabled=true;post(st.rmsg,w.id,function(){st.rep=null;st.rmsg=""})};d.appendChild(g)}}
 box.appendChild(d);(kids[w.id]||[]).forEach(function(k){item(k,kids,box)})}
function renderForm(){var t=T[L()],box=$("wForm");box.textContent="";
 var nm=el("input");nm.type="text";nm.placeholder=t.nm;nm.maxLength=60;nm.value=st.name;nm.oninput=function(){st.name=nm.value};box.appendChild(nm);
 box.appendChild(el("div","",t.tp));var r=el("div","row"),ta=el("textarea");
 t.tpl.forEach(function(x,i){var b=el("button","",i+1);b.title=x;b.onclick=function(){st.msg=ta.value=x};r.appendChild(b)});box.appendChild(r);
 ta.rows=4;ta.maxLength=400;ta.placeholder=t.ph;ta.value=st.msg;ta.oninput=function(){st.msg=ta.value};box.appendChild(ta);
 var g=el("button","go",t.send);g.id="wSend";g.onclick=function(){if(st.msg.trim().length<2)return;g.disabled=true;post(st.msg,null,function(){st.msg="";ta.value="";g.disabled=false})};box.appendChild(g);
 var n=el("small","",st.note);n.id="wNote";box.appendChild(n)}
function renderList(){var t=T[L()],box=$("wList");box.textContent="";
 var live=st.items.filter(function(w){return !w.del}).length;$("wCount").textContent=live?live+" "+t.cnt:"";
 if(OWN)box.appendChild(el("small","",t.own));if(C.demo)box.appendChild(el("small","",t.pv));
 var by={},kids={},roots=[];st.items.forEach(function(w){by[w.id]=w;kids[w.id]=[]});
 st.items.forEach(function(w){if(!w.parent)roots.push(w);else if(by[w.parent])kids[w.parent].push(w)});
 roots.sort(function(a,b){return b.at-a.at});for(var k in kids)kids[k].sort(function(a,b){return a.at-b.at});
 if(!roots.length)box.appendChild(el("p","wempty",t.em));
 roots.forEach(function(w){item(w,kids,box)});
 if(st.more){var mb=el("button","go s",t.more);mb.style.marginTop="10px";mb.onclick=function(){st.limit+=20;load()};box.appendChild(mb)}}
function render(){$("wTitle").textContent=T[L()].title;renderForm();renderList()}
// the section lives in the visible language block, right before its footer (the page has one block per language)
function place(){var sec=$("wishSec"),ls=document.querySelectorAll(".lang-section"),vis=null,i;
 for(i=0;i<ls.length;i++){if(ls[i].style.display!=="none"){vis=ls[i];break}}
 if(!sec||!vis)return;var f=vis.querySelector("footer");
 if(f){if(sec.parentNode!==vis||sec.nextElementSibling!==f)vis.insertBefore(sec,f)}else if(sec.parentNode!==vis)vis.appendChild(sec)}
["btn-km","btn-en"].forEach(function(i){var b=$(i);if(b)b.addEventListener("click",function(){setTimeout(function(){place();render()},0)})});
if(window.__WIB_DEMO)window.__wishDemo=function(on){OWN=on?"demoownerkey1234":"";renderList()};
place();render();load();
})();<\/script>`;
  return css + body + js;
}

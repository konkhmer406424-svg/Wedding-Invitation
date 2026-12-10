/* ប៊ូតុងរើសពណ៌ Builder — ចងចាំពណ៌ក្នុង browser នេះ */
(function(){
  var KEY="wib-neon-color", DEF="#b45cff";
  var COLORS=[DEF,"#35c8f5","#34d399","#ff6fae","#d4a62a","#ff7a45","#ef4d5a"];
  function apply(c){
    var n=parseInt(c.slice(1),16);
    var light=(0.299*(n>>16)+0.587*((n>>8)&255)+0.114*(n&255))>140;
    var r=document.documentElement.style;
    r.setProperty("--neon",c); r.setProperty("--neon-ink",light?"#111118":"#ffffff");
  }
  function save(c){ apply(c); try{ localStorage.setItem(KEY,c); }catch(e){} }
  var saved=DEF; try{ saved=localStorage.getItem(KEY)||DEF; }catch(e){}
  if(!/^#[0-9a-f]{6}$/i.test(saved)) saved=DEF;
  apply(saved);

  var box=document.createElement("div"); box.className="nc";
  var pop=document.createElement("div"); pop.hidden=true;
  var btn=document.createElement("button"); btn.type="button"; btn.textContent="🎨";
  btn.title="ពណ៌ Builder"; btn.setAttribute("aria-label",btn.title);
  btn.onclick=function(){ pop.hidden=!pop.hidden; };
  COLORS.forEach(function(c){
    var b=document.createElement("button"); b.type="button"; b.style.background=c;
    b.setAttribute("aria-label",c);
    b.onclick=function(){ save(c); own.value=c; };
    pop.appendChild(b);
  });
  var own=document.createElement("input"); own.type="color"; own.value=saved; own.title="ពណ៌ផ្ទាល់ខ្លួន";
  own.oninput=function(){ save(own.value); };
  pop.appendChild(own);
  function mode(m){ document.documentElement.classList.toggle("nl",m==="light"); try{ localStorage.setItem(KEY+"-mode",m); }catch(e){} }
  try{ mode(localStorage.getItem(KEY+"-mode")||"dark"); }catch(e){}
  [["light","ផ្ទៃស"],["dark","ផ្ទៃខ្មៅ"]].forEach(function(x){
    var b=document.createElement("button"); b.type="button"; b.className="nc-mode"; b.textContent=x[1];
    b.onclick=function(){ mode(x[0]); };
    pop.appendChild(b);
  });
  box.appendChild(pop); box.appendChild(btn); document.body.appendChild(box);
})();

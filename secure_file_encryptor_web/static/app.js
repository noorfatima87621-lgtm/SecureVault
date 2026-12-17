const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=n=>n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";
function count(e,v){const t=+v||0,s=performance.now();(function f(n){const p=Math.min((n-s)/800,1);e.textContent=Math.round(t*p);p<1&&requestAnimationFrame(f)})(s)}
const ic=n=>`<svg class="i"><use href="#${n}"/></svg>`;
function toast(m,t=""){const e=document.createElement("div");e.className="toast "+t;e.textContent=m;$("#toasts").append(e);setTimeout(()=>e.remove(),3500)}
const store=(k,v)=>{try{v===undefined?0:localStorage.setItem(k,v);return localStorage.getItem(k)}catch(e){return null}};

/* sidebar */
const mob=()=>innerWidth<=900,B=document.body;
if(store("sv-col")=="1"&&!mob())B.classList.add("collapsed");
$("#tog").onclick=()=>{if(mob())B.classList.toggle("open");else{B.classList.toggle("collapsed");store("sv-col",B.classList.contains("collapsed")?"1":"0")}};
$("#ov").onclick=()=>B.classList.remove("open");

/* shared rows */
const badge=h=>h.ok?'<span class="bdg ok">Success</span>':'<span class="bdg er">Failed</span>';
const opb=o=>`<span class="bdg">${o=="encrypt"?"Encryption":"Decryption"}</span>`;
function table(rows,empty){
  if(!rows.length)return`<div class="empty"><div class="ico">${ic("history")}</div><h3>${empty}</h3><p>Operations will appear here.</p></div>`;
  return`<table><thead><tr><th>File Name</th><th>Operation</th><th>Size</th><th>Date &amp; Time</th><th>Status</th></tr></thead><tbody>`+
  rows.map(h=>`<tr><td>${esc(h.name)}</td><td>${opb(h.op)}</td><td>${fmt(h.size)}</td><td>${esc(h.time)}</td><td>${badge(h)}</td></tr>`).join("")+"</tbody></table>";
}

/* modal */
let refresh=null;
$$("[data-clear]").forEach(b=>b.onclick=()=>$("#modal").classList.add("on"));
$("#no").onclick=()=>$("#modal").classList.remove("on");
$("#yes").onclick=async()=>{
  const r=await fetch("/api/history",{method:"DELETE"});$("#modal").classList.remove("on");
  if(r.ok){toast("History cleared");refresh&&refresh()}else toast("Could not clear history","er");
};

/* dashboard */
if($("#recent")){refresh=async()=>{
  const s=await (await fetch("/api/stats")).json();
  $$("[data-s]").forEach(e=>count(e,s[e.dataset.s]));
  $("#recent").innerHTML=table(s.recent,"No activity yet");
};refresh()}

/* history */
if($("#hist")){let all=[];
  const draw=()=>{const q=$("#q").value.toLowerCase(),f=$("#f").value;
    $("#hist").innerHTML=table(all.filter(h=>h.name.toLowerCase().includes(q)&&(!f||h.op==f)),all.length?"No matching records":"No history yet")};
  refresh=async()=>{all=await (await fetch("/api/history")).json();draw()};
  $("#q").oninput=draw;$("#f").onchange=draw;refresh();
}

/* settings */
if($("#theme")){$("#theme").value=store("sv-theme")||"light";
  $("#theme").onchange=e=>{const v=e.target.value;store("sv-theme",v);
    document.documentElement.dataset.theme=v=="system"?(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):v;toast("Theme updated")}}

/* encrypt / decrypt tool */
const tool=$(".tool");
if(tool){
  const mode=tool.dataset.mode,inp=$("input[type=file]",tool),dz=$(".dz",tool),pw=$(".pw",tool),go=$(".go",tool),
        prog=$(".prog",tool),res=$(".res",tool),label=$("span",go).textContent;
  const pick=()=>{const f=inp.files[0];$(".finfo",tool).classList.toggle("on",!!f);res.classList.remove("on");
    if(f){$(".fn",tool).textContent=f.name;$(".fm",tool).textContent=fmt(f.size)+" · "+(f.type||"unknown type")}};
  dz.onclick=()=>inp.click();dz.onkeydown=e=>e.key=="Enter"&&inp.click();inp.onchange=pick;
  ["dragover","dragenter"].forEach(n=>dz.addEventListener(n,e=>{e.preventDefault();dz.classList.add("over")}));
  ["dragleave","drop"].forEach(n=>dz.addEventListener(n,e=>{e.preventDefault();dz.classList.remove("over")}));
  dz.addEventListener("drop",e=>{inp.files=e.dataTransfer.files;pick()});
  $(".eye",tool).onclick=e=>{const s=pw.type=="password";pw.type=s?"text":"password";e.currentTarget.innerHTML=ic(s?"eyeoff":"eye")};
  if(mode=="encrypt")pw.oninput=()=>{const v=pw.value;let s=0;
    if(v.length>=8)s++;if(v.length>=12)s++;if(/[a-z]/.test(v)&&/[A-Z]/.test(v))s++;if(/\d/.test(v)&&/[^A-Za-z0-9]/.test(v))s++;
    $(".meter i",tool).style.cssText=`width:${v?(s+1)*20:0}%;background:${["#DC2626","#F97316","#EAB308","#84CC16","#16A34A"][s]}`;
    $(".st",tool).textContent=v?"Strength: "+["Very weak","Weak","Fair","Good","Strong"][s]:""};
  const show=(ok,msg,extra="")=>{res.className="res on "+(ok?"ok":"er");$(".m",res).innerHTML=`<b>${ok?'<svg class="ck" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>Success':"Error"}</b><br>${esc(msg)}${extra}`;$(".dl",res).style.display=ok?"":"none"};
  let hx;const hexOn=()=>{const h=$(".hex",tool);h.classList.add("on");hx=setInterval(()=>{h.textContent=Array.from({length:96},()=>"0123456789abcdef"[Math.random()*16|0]).join("")},60)};
  const hexOff=()=>{clearInterval(hx);$(".hex",tool).classList.remove("on")};
  go.onclick=async()=>{
    const f=inp.files[0];
    if(!f)return toast("Please choose a file","er");if(!pw.value)return toast("Please enter a password","er");
    const fd=new FormData();fd.append("mode",mode);fd.append("password",pw.value);fd.append("file",f);
    go.disabled=true;$("span",go).textContent="Processing...";prog.classList.add("on");hexOn();res.classList.remove("on");
    try{
      const r=await fetch("/api/process",{method:"POST",body:fd});
      if(!r.ok){let e="Something went wrong.";try{e=(await r.json()).error||e}catch(_){}show(false,e);toast(e,"er");return}
      const name=r.headers.get("X-Filename"),blob=await r.blob(),dl=$(".dl",res);
      dl.href=URL.createObjectURL(blob);dl.download=name;
      show(true,(mode=="encrypt"?"File encrypted: ":"File decrypted: ")+name,`<small>SHA-256: ${esc(r.headers.get("X-Output-SHA256"))}</small>`);
      toast(mode=="encrypt"?"File encrypted":"File decrypted");
    }catch(e){show(false,"Could not reach the server.");toast("Server unreachable","er")}
    finally{go.disabled=false;$("span",go).textContent=label;prog.classList.remove("on");hexOff()}
  };
}

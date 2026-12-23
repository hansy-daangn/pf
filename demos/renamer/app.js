/* Renamer 화면. 규칙·이름 만들기는 core.js(공개판 코드), 검사는 check.js
   규칙·소재명·이력은 이 화면의 메모리에만 두고, 새로 열면 기본값으로 돌아감 */
const $=id=>document.getElementById(id);
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(cls,text,fn){const b=el("button",cls,text);b.type="button";b.onclick=fn;return b;}

let RULES=normRules(DEFAULT_RULES),SAVED=clone(RULES);
const HIST=[{label:"기본 규칙",rules:clone(RULES)}];
let MATS=SEED.slice();
const st={sel:{},short:{},fresh:{},text:{material:"keyword-spring"}};
/* 파일이 없을 때 직접 고르는 값. 파일을 넣으면 유형·해상도는 파일에서 읽음 */
const own={type:"image",res:"1080x1080",date:null};
const SIZES=["1080x1080","1080x1350","1080x1920","1200x628","1920x1080"];
let files=[],pickedFile=0,view="main",focusKey=null,openSlot="service";

const slotBy=k=>RULES.slots.find(s=>s.key===k);
const active=()=>RULES.slots.filter(s=>s.on);
function fixSel(){RULES.slots.forEach(s=>{if(s.kind!=="choice")return;const cur=st.sel[s.key];
  if(cur===null||(cur!=null&&(st.fresh[s.key]||s.values.some(v=>v.v===cur))))return;st.sel[s.key]=s.def!=null?s.def:null;});}
function ctxOf(f){return f?{type:typeFor(f.name),res:f.res||"",date:own.date,mtime:null}:{...own,mtime:null};}
const extNow=()=>files[pickedFile]?extOf(files[pickedFile].name):own.type==="video"?".mp4":".png";

/* ---------- 완성된 파일명 ---------- */
let before={};
function renderName(){
  fixSel();const box=$("big"),ctx=ctxOf(files[pickedFile]),now={};box.replaceChildren();
  const list=active().map(s=>[s,tokenFor(s,ctx)]).filter(([s,t])=>t||s.key==="material");
  list.forEach(([s,t],i)=>{
    if(i)box.append(el("span","sep",RULES.sep),el("wbr"));
    const b=btn(t?"":"none",t||"소재명",()=>focusSlot(s.key));b.dataset.key=s.key;b.title=s.label;if(focusKey===s.key)b.dataset.on="";
    now[s.key]=t;box.append(b);
    if(before[s.key]!=null&&before[s.key]!==t&&!matchMedia("(prefers-reduced-motion:reduce)").matches)
      b.animate([{opacity:.25},{opacity:1}],{duration:300,easing:"cubic-bezier(.32,.72,0,1)"});
  });
  box.append(el("span","ext",extNow()));before=now;fitName();
}
/* 긴 이름은 글자를 줄여 한 줄에 둠(아래 칸이 밀리지 않게). 그래도 넘치면 줄바꿈 */
function fitName(){
  const box=$("big");box.style.fontSize="";box.classList.remove("one");if(innerWidth<=900)return;box.classList.add("one");
  const w=box.scrollWidth,W=box.clientWidth,s=parseFloat(getComputedStyle(box).fontSize);
  if(w>W)box.style.fontSize=Math.max(24,Math.floor(s*W/w*10)/10-.2)+"px";
  if(box.scrollWidth>W)box.classList.remove("one");
}
addEventListener("resize",fitName);document.fonts.ready.then(()=>fitName());
const nameNow=()=>buildName(ctxOf(files[pickedFile]))+extNow();
function mark(key){focusKey=key;$("big").querySelectorAll("button").forEach(b=>{if(b.dataset.key===key)b.dataset.on="";else delete b.dataset.on;});}
function focusSlot(key){
  if(view!=="main"){openSlot=key;renderRules();mark(key);return;}
  const c=$("slots").querySelector('[data-slot="'+key+'"]');if(!c)return;mark(key);
  (c.querySelector("[aria-pressed=true]")||c.querySelector("input,button")).focus();
}
let msgT;
function say(text,label,fn){const m=$("msg");clearTimeout(msgT);m.replaceChildren(text||"");if(text&&label)m.append(btn("link",label,()=>{say("");fn();}));if(text)msgT=setTimeout(()=>say(""),label?20000:4000);}
let copyT;
$("copy").onclick=async()=>{
  const t=nameNow();let ok=true;
  try{await navigator.clipboard.writeText(t);}catch(e){const a=el("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.append(a);a.select();ok=document.execCommand("copy");a.remove();$("copy").focus();}
  clearTimeout(copyT);if(!ok){say("복사하지 못했어요. 이름을 끌어서 선택해 주세요");return;}
  $("copy").classList.add("done");say("");$("msg").textContent=t;clearTimeout(msgT);
  copyT=setTimeout(()=>{$("copy").classList.remove("done");if($("msg").textContent===t)say("");},1600);
};

/* ---------- 조각 고르기 ---------- */
function opt(on,label,code,fn){const b=btn("opt","",fn);b.append(el("b","",label));if(code&&code!==label)b.append(el("small","",code));b.setAttribute("aria-pressed",!!on);return b;}
function fill(label,val,on){const i=el("input","fill");i.type="text";i.placeholder=label;i.setAttribute("aria-label",label);i.autocomplete="off";i.spellcheck=false;i.value=val||"";
  i.onchange=()=>on(i.value.trim(),i);i.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)i.blur();};return i;}
/* 다시 그려도 누르던 단추의 포커스는 그대로 */
function keep(box,draw){const a=document.activeElement,s=box.contains(a)&&a.closest("[data-slot]");const at=s?[s.dataset.slot,[...s.querySelectorAll("button,input")].indexOf(a)]:null;
  draw();if(at){const c=box.querySelector('[data-slot="'+at[0]+'"]'),t=c&&c.querySelectorAll("button,input")[at[1]];if(t)t.focus({preventScroll:true});}}
function changed(){renderName();renderFiles();}
function renderSlots(){keep($("slots"),()=>{
  fixSel();const box=$("slots"),list=active();box.replaceChildren();
  box.style.gridTemplateColumns=list.map(s=>s.key==="material"?"minmax(0,2.1fr)":s.key==="service"?"minmax(0,1.35fr)":"minmax(0,1fr)").join(" ");
  const f=files[pickedFile];
  list.forEach(s=>{
    const c=el("div","slot");c.dataset.slot=s.key;c.setAttribute("role","group");c.setAttribute("aria-label",s.label);
    const h=el("h2","",s.label);c.append(h);c.addEventListener("focusin",()=>mark(s.key));
    const set=fn=>()=>{fn();changed();renderSlots();};
    if(s.auto==="type"){
      if(f)h.append(el("span","","파일에서 읽음"));
      const cur=ctxOf(f).type;s.values.forEach(v=>{const b=opt(cur===v.id,v.l,v.v,set(()=>{own.type=v.id;}));b.disabled=!!f&&cur!==v.id;if(b.disabled)b.hidden=true;c.append(b);});
    }else if(s.auto==="res"){
      if(f){h.append(el("span","","파일에서 읽음"));c.append(f.res?opt(true,f.res,"",()=>{}):el("p","note",f.ready?"해상도를 읽지 못했어요":"읽는 중"));}
      else{SIZES.forEach(v=>c.append(opt(own.res===v,v,"",set(()=>{own.res=v;}))));
        c.append(fill("직접 입력",SIZES.includes(own.res)?"":own.res,(v,i)=>{if(!v)return;const m=RES.exec(v);if(!m){i.value="";say("해상도는 1080x1080처럼 써요");return;}own.res=m[1]+"x"+m[2];changed();renderSlots();}));}
    }else if(s.auto==="date"){
      const d=new Date(),at=n=>fmtDate(new Date(d.getFullYear(),d.getMonth()+n,n?1:d.getDate()).getTime(),s.fmt),now=at(0),cur=own.date||now;
      [["이번 달",0],["지난달",-1],["다음 달",1]].forEach(([l,n])=>c.append(opt(cur===at(n),l,at(n),set(()=>{own.date=n?at(n):null;}))));
      c.append(fill("직접 입력",[at(0),at(-1),at(1)].includes(cur)?"":cur,(v,i)=>{if(!v)return;const o=readDate(v);if(!o){i.value="";say("날짜는 "+now+"처럼 써요");return;}own.date=writeDate(o,s.fmt);changed();renderSlots();}));
    }else if(s.kind==="choice"){
      const cur=st.sel[s.key];
      s.values.forEach(v=>c.append(opt(cur===v.v,v.l,(s.short||st.short[s.key])&&v.s?v.s:v.v,set(()=>{st.sel[s.key]=v.v;delete st.fresh[s.key];}))));
      if(s.optional)c.append(opt(cur==null,"없음","",set(()=>{st.sel[s.key]=null;delete st.fresh[s.key];})));
      c.append(fill("직접 입력",st.fresh[s.key]||"",v=>{setChoice(s,v);changed();renderSlots();}));
    }else material(s,c);
    box.append(c);
  });
});}
/* 목록에 있는 값이면 그 값으로, 없으면 새 값으로(파일 이름을 바꾸면 규칙에 저장) */
function setChoice(s,t){
  if(!t){if(st.fresh[s.key]){delete st.fresh[s.key];st.sel[s.key]=null;}return;}
  delete st.fresh[s.key];const q=t.toLowerCase(),v=s.values.find(x=>[x.l,x.v,x.s].some(y=>y&&y.toLowerCase()===q));
  if(v)st.sel[s.key]=v.v;else{const c=clean(t);st.sel[s.key]=c||null;if(c)st.fresh[s.key]=t;}
}
/* 소재명: 쓰는 대로 이름이 바뀜. 시리즈는 누르면 붙고 다시 누르면 빠짐 */
function material(s,c){
  const i=fill(s.label,st.text[s.key],()=>{});i.classList.add("wide");c.append(i);
  if(s.key!=="material"){i.oninput=()=>{st.text[s.key]=i.value;changed();};i.onchange=()=>{i.value=clean(i.value);};return;}
  const ser=el("div","tags"),mats=el("div","tags");c.append(ser,mats);
  const draw=()=>{
    const q=i.value.trim().toLowerCase(),now=(s.series||[]).find(p=>i.value.startsWith(p+"-"));
    ser.replaceChildren(...(s.series||[]).map(p=>{const b=btn("",p,()=>{const name=now?i.value.slice(now.length+1):i.value;i.value=p===now?name:p+"-"+name;put();ser.querySelector('[data-p="'+p+'"]').focus();});b.dataset.p=p;b.setAttribute("aria-pressed",p===now);return b;}));
    const full=MATS.some(m=>matName(m).toLowerCase()===q),has=m=>full||!q||matName(m).toLowerCase().includes(q)||(now&&q===now.toLowerCase()+"-");
    mats.replaceChildren(...MATS.filter(has).slice(0,12).map(m=>{const b=btn("",matName(m),()=>{pickMat(m);renderSlots();changed();});b.setAttribute("aria-pressed",matName(m).toLowerCase()===q);
      b.title="오른쪽 클릭하면 목록에서 빠져요";b.oncontextmenu=e=>{e.preventDefault();dropMat(m);};return b;}));
  };
  const put=()=>{st.text.material=i.value;draw();changed();};
  i.oninput=put;i.onchange=()=>{i.value=clean(i.value);st.text.material=i.value;draw();changed();};draw();
}
function pickMat(m){
  st.text.material=matName(m);
  const has=(k,v)=>{const s=slotBy(k);return s&&(v==null||(s.values||[]).some(x=>x.v===v));};
  if(m.service&&has("service",m.service)){st.sel.service=m.service;delete st.fresh.service;}
  if("division" in m&&has("division",m.division)){st.sel.division=m.division==null?null:m.division;delete st.fresh.division;}
}
function dropMat(m){const i=MATS.indexOf(m);if(i<0)return;MATS.splice(i,1);renderSlots();
  say("'"+matName(m)+"' 뺐어요","되돌리기",()=>{MATS.splice(Math.min(i,MATS.length),0,m);renderSlots();});}
function addMat(n){n=clean(n||"");const p=((slotBy("material")||{}).series||[]).find(x=>n.startsWith(x+"-"));if(p)n=n.slice(p.length+1);if(!n)return;const rec={n};if(p)rec.series=p;
  if(st.sel.service)rec.service=st.sel.service;if(slotBy("division"))rec.division=st.sel.division==null?null:st.sel.division;
  const i=MATS.findIndex(m=>m.n.toLowerCase()===n.toLowerCase());if(i>=0)MATS.splice(i,1);MATS.unshift(rec);}

/* ---------- 이름 검사 ---------- */
const paste=$("paste");
function renderCheck(){
  const out=$("result"),r=checkName(paste.value);out.replaceChildren();$("fix").disabled=!r||r.ok;$("fix").onclick=()=>r&&!r.ok&&useFixed(r);if(!r){out.append(el("p","note","틀린 조각과 고친 이름이 여기에 나와요"));return;}
  const read=el("p","read");
  r.parts.forEach((p,k)=>{r.lost.filter(m=>m.at===k).forEach(m=>read.append(el("span","bad",m.s.label+" 없음"),el("i","",RULES.sep)));
    if(k)read.append(el("i","",RULES.sep),el("wbr"));read.append(p.why?el("span","bad",p.t||" "):p.t);});
  r.lost.filter(m=>m.at>=r.parts.length).forEach(m=>read.append(el("i","",RULES.sep),el("wbr"),el("span","bad",m.s.label+" 없음")));
  read.append(el("i","",r.tail+r.ext));
  if(r.ok){out.append(read,el("p","good","규칙에 맞는 이름이에요"));return;}
  const ul=el("ul","why");
  r.parts.filter(p=>p.why).forEach(p=>{const li=el("li");li.append(el("b","",p.t||RULES.sep+RULES.sep),el("em","",p.fix?"→ "+p.fix:""),el("span","",p.why));ul.append(li);});
  r.lost.forEach(m=>{const li=el("li"),v=r.val.get(m.s.key);li.append(el("b","",m.s.label),el("em","",v?"→ "+v:""),el("span","",v?"빠졌어요":"빠졌어요. 위에서 고른 값을 넣어요"));ul.append(li);});
  out.append(read,ul);
}
/* 고친 값을 위의 조각에 넣음. 알 수 없는 조각은 지금 고른 값 그대로 */
function useFixed(r){
  if(files.length)clearFiles();
  RULES.slots.forEach(s=>{if(!s.on)return;const v=r.val.get(s.key);
    if(s.auto==="type"){const x=s.values.find(x=>x.v===v);if(x)own.type=x.id;}
    else if(s.auto==="res"){if(v)own.res=v;}
    else if(s.auto==="date"){if(v)own.date=v===fmtDate(null,s.fmt)?null:v;}
    else if(s.kind==="choice"){delete st.fresh[s.key];if(!r.unknown.includes(s)){const x=v&&s.values.find(x=>x.v===v||x.s===v);st.sel[s.key]=x?x.v:null;}}
    else if(v)st.text[s.key]=v;});
  focusKey=null;renderSlots();changed();paste.value=nameNow();renderCheck();say("고친 이름을 넣었어요");
}
paste.oninput=renderCheck;paste.onfocus=()=>setTimeout(()=>paste.select(),0);

/* ---------- 파일 이름 바꾸기 (공개판과 같은 방식: 브라우저의 파일 접근 권한) ---------- */
const SUPPORTED=!!(window.showOpenFilePicker&&window.FileSystemFileHandle&&typeof FileSystemFileHandle.prototype.move==="function");
let batch=0;
function clearFiles(){files=[];pickedFile=0;batch++;renderFiles();}
function startBatch(){files=[];pickedFile=0;if(view!=="main")show("main");return ++batch;}
function plans(){const out=[],used={};
  files.forEach(f=>{const ext=extOf(f.name),base=buildName(ctxOf(f));let c=base+ext,d=2;while(used[c.toLowerCase()]){c=base+"_v"+d+ext;d++;}used[c.toLowerCase()]=1;out.push({f,handle:f.handle,from:f.name,to:c});});return out;}
async function addHandle(h){
  if(!h||h.kind!=="file")return;for(const f of files){if(f.handle===h||(f.handle.isSameEntry&&await f.handle.isSameEntry(h)))return;}
  const rec={handle:h,name:h.name,res:""};files.push(rec);renderFiles();
  try{rec.res=await getRes(await h.getFile(),h.name);}catch(e){}
  rec.ready=true;all();
}
async function ensureRW(h){if(!h.queryPermission)return true;try{const o={mode:"readwrite"};return(await h.queryPermission(o))==="granted"||(await h.requestPermission(o))==="granted";}catch(e){return false;}}
async function pickFiles(){try{const hs=await window.showOpenFilePicker({multiple:true}),id=startBatch();for(const h of hs){if(id!==batch)return;await addHandle(h);}}
  catch(e){if(e&&e.name!=="AbortError")say("파일을 열지 못했어요. "+((e&&e.message)||e));}}
/* 예시 파일: 메모리 안의 실제 이미지·영상 파일. 해상도 읽기와 이름 바꾸기는 진짜 파일과 같은 길을 지남 */
function memFile(name,blob){const h={kind:"file",name,async getFile(){return new File([blob],h.name,{type:blob.type});},async move(n){h.name=n;}};return h;}
function png(w,h){const c=el("canvas");c.width=w;c.height=h;c.getContext("2d").fillRect(0,0,w,h);return new Promise(r=>c.toBlob(r,"image/png"));}
function mp4(w,h){
  const u32=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],asc=s=>[...s].map(c=>c.charCodeAt(0)),box=(t,b)=>[...u32(b.length+8),...asc(t),...b],z=n=>Array(n).fill(0);
  const avc=box("avc1",[...z(24),w>>8,w&255,h>>8,h&255,...z(50)]);
  const trak=box("trak",box("mdia",[...box("hdlr",[...z(8),...asc("vide"),...z(12)]),...box("minf",box("stbl",box("stsd",[...z(4),...u32(1),...avc])))]));
  return new Blob([new Uint8Array([...box("ftyp",asc("isom0000isom")),...box("moov",trak)])],{type:"video/mp4"});
}
async function sample(){const id=startBatch();const L=[["최종_진짜최종.png",await png(1080,1080)],["제목 없음-2.png",await png(1200,628)],["편집본(3).mp4",mp4(1080,1920)]];for(const [n,b] of L){if(id!==batch)return;await addHandle(memFile(n,b));}}
function renderFiles(){
  const n=files.length,go=$("go");go.hidden=$("empty").hidden=!n;go.textContent=n+"개 이름 바꾸기";go.disabled=files.some(f=>!f.ready);
  const box=$("files"),top=box.querySelector(".plan"),y=top?top.scrollTop:0;
  if(!n){if(box.dataset.empty)return;box.dataset.empty="1";const d=el("div","drop");
    d.append(el("p","","유형과 해상도를 파일에서 읽어 한 번에 바꿔요"));
    d.append(btn("btn sub","예시 파일 3개 넣기",sample));d.lastChild.id="sample";
    if(SUPPORTED)d.append(btn("btn sub","내 파일 고르기",pickFiles));else d.append(el("p","note","내 파일은 Chrome이나 Edge에서 바꿀 수 있어요"));
    box.replaceChildren(d);return;}
  delete box.dataset.empty;const ul=el("ul","plan"),a=document.activeElement,was=box.contains(a)?[...box.querySelectorAll("button")].indexOf(a):-1;
  plans().forEach((p,k)=>{const li=el("li"),b=btn("","",()=>{pickedFile=k;all();});b.append(el("span","",p.from),el("b","",p.f.ready?p.to:"읽는 중"));if(k===pickedFile)b.setAttribute("aria-current","true");li.append(b);ul.append(li);});
  box.replaceChildren(ul);ul.scrollTop=y;if(was>=0){const t=box.querySelectorAll("button")[was];if(t)t.focus({preventScroll:true});}
}
$("go").onclick=()=>renameAll();$("empty").onclick=()=>{clearFiles();all();$("sample").focus();};
async function renameAll(){
  const p=plans(),done=[],bad=[];$("go").disabled=true;
  for(const it of p){try{if(!await ensureRW(it.handle)){bad.push(it.from+": 권한이 거부됐어요");continue;}if(it.to!==it.from)await it.handle.move(it.to);done.push({handle:it.handle,from:it.from});}catch(e){bad.push(it.from+": "+((e&&e.message)||e));}}
  const left=files.filter(f=>!done.some(d=>d.handle===f.handle));files=left;pickedFile=0;
  if(done.length){addMat(st.text.material);saveFresh();}all();
  say(bad.length?(done.length?done.length+"개 바꿨어요. ":"")+bad[0]+(bad.length>1?" 외 "+(bad.length-1)+"개":""):done.length+"개 바꿨어요",done.length?"되돌리기":"",async()=>{
    let n=0;const id=startBatch();for(const d of done){try{if(d.handle.name!==d.from)await d.handle.move(d.from);n++;if(id===batch)await addHandle(d.handle);}catch(e){}}
    all();say(n===done.length?"되돌렸어요":(done.length-n)+"개는 되돌리지 못했어요");});
}
/* 직접 쓴 새 값은 이름을 바꿀 때 규칙에 더함 */
function saveFresh(){const add=RULES.slots.filter(s=>s.kind==="choice"&&st.fresh[s.key]&&!s.values.some(v=>v.v===st.sel[s.key]));if(!add.length)return;
  const label=add.map(s=>s.label+"에 "+st.fresh[s.key]).join(", ")+" 추가";
  add.forEach(s=>{const v={v:st.sel[s.key],l:st.fresh[s.key]};s.values.push(v);const b=SAVED.slots.find(x=>x.key===s.key);if(b)b.values.push({...v});delete st.fresh[s.key];});HIST.unshift({label,rules:clone(SAVED)});}
(()=>{let depth=0;const stop=e=>{e.preventDefault();};
  document.addEventListener("dragenter",e=>{stop(e);depth++;document.body.classList.add("drag");});document.addEventListener("dragover",stop);
  document.addEventListener("dragleave",e=>{stop(e);depth=Math.max(0,depth-1);if(!depth)document.body.classList.remove("drag");});
  document.addEventListener("drop",async e=>{stop(e);depth=0;document.body.classList.remove("drag");
    if(!SUPPORTED){say("내 파일은 Chrome이나 Edge에서 바꿀 수 있어요");return;}
    const hs=(await Promise.all([...e.dataTransfer.items].filter(i=>i.kind==="file"&&i.getAsFileSystemHandle).map(i=>i.getAsFileSystemHandle().catch(()=>null)))).filter(Boolean);if(!hs.length)return;
    const id=startBatch();for(const h of hs){if(id!==batch)return;
      if(h.kind==="directory"){if(!await ensureRW(h)){say("폴더 권한이 거부됐어요");continue;}for await(const x of h.values()){if(id!==batch)return;if(x.kind==="file"&&typeFor(x.name))await addHandle(x);}}else await addHandle(h);}});
})();

/* ---------- 규칙 ---------- */
const isDirty=()=>JSON.stringify(RULES)!==JSON.stringify(SAVED);
function edited(){renderRules();renderName();}
function undoable(text,prev){say(text,"되돌리기",()=>{RULES=prev;edited();});}
function renderRules(){
  const box=$("order");box.replaceChildren();if(!slotBy(openSlot))openSlot=RULES.slots[0].key;
  RULES.slots.forEach((s,i)=>{const row=el("div","ord");row.dataset.k=s.key;
    const b=opt(openSlot===s.key,s.label,s.on?"":"뺌",()=>{if(row.dataset.moved)return;openSlot=s.key;renderRules();mark(s.key);$("order").querySelector('[data-k="'+s.key+'"] button').focus();});
    b.title="누르면 편집, 끌면 순서 변경 (Alt+위아래)";b.addEventListener("pointerdown",e=>startDrag(e,row));
    b.onkeydown=e=>{const d=e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0,to=i+d;if(!e.altKey||!d||to<0||to>=RULES.slots.length)return;e.preventDefault();moveSlot(s.key,to);edited();$("order").children[to].querySelector("button").focus();};
    row.append(b);box.append(row);});
  const add=fill("항목 더하기","",label=>{if(!label)return;let i=1;while(RULES.slots.some(s=>s.key==="c"+i))i++;const at=RULES.slots.findIndex(x=>x.key==="resolution");openSlot="c"+i;
    RULES.slots.splice(at<0?RULES.slots.length:at,0,{key:openSlot,label,kind:"choice",on:true,optional:true,values:[]});edited();const n=$("detail").querySelector(".new input");if(n)n.focus();});
  box.append(add);detail(slotBy(openSlot));renderHist();
}
function moveSlot(key,to){const s=slotBy(key),rest=RULES.slots.filter(x=>x!==s);rest.splice(to,0,s);RULES.slots=rest;}
function startDrag(e,row){
  if(e.button)return;const box=$("order"),y0=e.clientY,rect=row.getBoundingClientRect();let on=false,to=null;
  const move=ev=>{const dy=ev.clientY-y0;if(!on&&Math.abs(dy)<5)return;on=true;row.classList.add("dragging");row.style.transform="translateY("+dy+"px)";
    const mid=rect.top+rect.height/2+dy;to=null;for(const it of box.querySelectorAll(".ord")){if(it===row)continue;const r=it.getBoundingClientRect();if(mid<r.top+r.height/2){to=it.dataset.k;break;}}};
  const up=ev=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",up);
    row.classList.remove("dragging");row.style.transform="";if(!on||ev.type==="pointercancel")return;row.dataset.moved="1";
    const rest=RULES.slots.filter(x=>x.key!==row.dataset.k);moveSlot(row.dataset.k,to?rest.findIndex(x=>x.key===to):rest.length);setTimeout(edited,0);};
  window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",up);
}
/* 한 줄 = 값 하나. 지우면 삭제, 마지막 빈 줄에 쓰면 추가 */
function lines(d,arr,cells,make){
  const cls="vals"+(cells.length===1?" one":"");
  if(cells.length>1){const h=el("div",cls);cells.forEach(c=>h.append(el("span","note",c.ph)));d.append(h);}
  arr.forEach(o=>{const r=el("div",cls);cells.forEach(c=>r.append(fill(c.ph,c.get(o),v=>{
    if(!v&&c.must){const prev=clone(RULES);arr.splice(arr.indexOf(o),1);edited();undoable("삭제했어요",prev);return;}c.set(o,v);renderName();renderHist();})));r.querySelectorAll("input").forEach((i,k)=>{i.placeholder=cells[k].must?"":"–";});d.append(r);});
  const r=el("div",cls+" new"),ins=cells.map((c,k)=>fill(k?c.ph:c.ph+" 더하기","",()=>{}));
  const commit=again=>{if(!ins[0].value.trim())return;const o=make(ins.map(e=>e.value.trim()));if(!o){say("이미 있어요");ins.forEach(e=>e.value="");return;}arr.push(o);edited();if(again){const n=$("detail").querySelector(".new input");if(n)n.focus();}};
  ins.forEach(e=>{e.onkeydown=ev=>{if(ev.key==="Enter"&&!ev.isComposing)commit(true);};});
  r.addEventListener("focusout",ev=>{if(!r.contains(ev.relatedTarget))setTimeout(()=>{if(r.isConnected)commit(false);},0);});r.append(...ins);d.append(r);
}
function detail(s){
  const d=$("detail");d.replaceChildren();const name=fill("항목 이름",s.label,v=>{if(v)s.label=v;edited();});name.classList.add("wide");d.append(name);
  if(s.kind==="choice"){
    lines(d,s.values,[{ph:"값",must:true,get:v=>v.l,set:(v,x)=>{v.l=x;}},
      {ph:"파일명",must:true,get:v=>v.v,set:(v,x)=>{const was=v.v;v.v=x;if(s.def===was)s.def=x;if(st.sel[s.key]===was)st.sel[s.key]=x;}},
      {ph:"약어",get:v=>v.s,set:(v,x)=>{if(x)v.s=x;else delete v.s;}}],
      ([l,v,a])=>{const c=clean(v||l);if(!c||s.values.some(x=>x.v===c))return null;const o={v:c,l};if(a)o.s=a;return o;});
  }
  if(s.key==="material"){d.append(el("p","note","시리즈: 소재명 앞에 붙는 말"));const arr=(s.series||[]).map(p=>({p})),push=arr.push.bind(arr),splice=arr.splice.bind(arr),save=()=>{s.series=arr.map(o=>o.p);};
    arr.push=o=>{push(o);save();};arr.splice=(...a)=>{splice(...a);save();};
    lines(d,arr,[{ph:"시리즈",must:true,get:o=>o.p,set:(o,x)=>{o.p=x;save();}}],([p])=>arr.some(o=>o.p===p)?null:{p});}
  if(s.auto==="type")s.values.forEach(v=>{const r=el("div","vals two");r.append(el("span","",v.l),fill(v.l+" 파일명",v.v,(x,e)=>{if(x)v.v=x;else e.value=v.v;renderName();renderHist();}));d.append(r);});
  if(s.auto==="res")d.append(el("p","note","가로x세로. 파일에서 읽어요"));
  if(s.auto==="date"){const t=el("div","tools");["YYMM","YYYYMM","YYMMDD","YYYYMMDD"].forEach(f=>t.append(opt(s.fmt===f,fmtDate(null,f),"",()=>{s.fmt=f;own.date=null;edited();})));d.append(t);}
  const t=el("div","tools");
  if(s.kind==="choice"&&s.values.some(v=>v.s))t.append(btn("link",s.short?"전체 이름으로 쓰기":"약어로 쓰기",()=>{if(s.short)delete s.short;else s.short=true;edited();}));
  if(BUILTIN.includes(s.key)||!s.on)t.append(btn("link",s.on?"이름에서 빼기":"이름에 넣기",()=>{s.on=!s.on;edited();}));
  else t.append(btn("link","항목 삭제",()=>{const prev=clone(RULES);RULES.slots=RULES.slots.filter(x=>x!==s);edited();undoable("삭제했어요",prev);}));
  d.append(t);
}
function renderHist(){
  const box=$("hist");box.replaceChildren(...HIST.map(h=>opt(JSON.stringify(h.rules)===JSON.stringify(RULES),h.label,"",()=>{const mine=clone(RULES);RULES=normRules(h.rules);edited();undoable("불러왔어요",mine);})));
  const t=el("div","tools"),go=btn("btn","규칙 저장",()=>{SAVED=clone(RULES);const d=new Date();HIST.unshift({label:(d.getMonth()+1)+"월 "+d.getDate()+"일 "+p2(d.getHours())+":"+p2(d.getMinutes())+" 저장",rules:clone(RULES)});renderHist();say("저장했어요. 체험판이라 이 화면에만 남아요");});
  go.disabled=!isDirty();go.id="save";t.append(go);if(isDirty())t.append(btn("link","변경 취소",()=>{const mine=clone(RULES);RULES=clone(SAVED);edited();undoable("취소했어요",mine);}));box.append(t);
}

/* ---------- 화면 ---------- */
function all(){renderSlots();renderName();renderFiles();}
function show(v){view=v;$("main").hidden=v!=="main";$("rules").hidden=v!=="rules";focusKey=null;
  document.querySelectorAll("[data-view]").forEach(b=>{if(b.dataset.view===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
  if(v==="main"){all();renderCheck();}else{mark(openSlot);renderRules();renderName();}}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>show(b.dataset.view));
/* 처음에는 흔히 틀리는 이름 하나를 넣어 둠 */
paste.value="image_fleamarkt_spring sale_1080*1080_"+fmtDate(null,"YYYYMM")+".png";
show("main");

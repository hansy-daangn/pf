/* Renamer 규칙 엔진 — 공개판(저장소 Renamer) 코드에서 그대로 옮김.
   서버(규칙·소재명·사용 기록)와 데스크톱 앱 부분만 뺐고, 값은 코드 안 기본 규칙을 씀 */

const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- 기본 규칙 (서버에 아무것도 없을 때) ---------- */
const DEFAULT_RULES={v:3,sep:"_",slots:[
  {key:"type",label:"유형",kind:"auto",auto:"type",on:true,values:[{id:"image",v:"image",l:"이미지"},{id:"video",v:"video",l:"영상"}]},
  {key:"division",label:"구분",kind:"choice",on:true,optional:true,def:"maugrowth",values:[{v:"maugrowth",l:"maugrowth"}]},
  {key:"service",label:"서비스",kind:"choice",on:true,optional:true,def:"fleamarket",values:[{v:"fleamarket",l:"중고거래",s:"Fl"},{v:"jobs",l:"알바",s:"Jo"},{v:"group",l:"모임",s:"Gr"},{v:"realty",l:"부동산",s:"Rt"},{v:"car",l:"중고차",s:"Ca"},{v:"LocalAds",l:"비즈니스",s:"Ad"}]},
  {key:"material",label:"소재명",kind:"text",on:true,series:["promo","keyword","event","pickupMonthly","shortForm"]},
  {key:"resolution",label:"해상도",kind:"auto",auto:"res",on:true},
  {key:"date",label:"날짜",kind:"auto",auto:"date",on:true,fmt:"YYMM"}
]};
const BUILTIN=["type","division","service","material","resolution","date"];

function normRules(r){
  if(!r||!Array.isArray(r.slots))return normRules(DEFAULT_RULES);
  const out={v:3,sep:(typeof r.sep==="string"&&r.sep.length<=2)?r.sep:"_",slots:[]};
  const seen={};
  r.slots.forEach(s=>{
    if(!s||!s.key||seen[s.key])return;seen[s.key]=1;
    const d=DEFAULT_RULES.slots.find(x=>x.key===s.key);
    const kind=d?d.kind:(s.kind==="text"?"text":"choice");
    const o={key:String(s.key),label:String(s.label||(d&&d.label)||s.key),kind,on:s.on!==false};
    if(kind==="auto"){o.auto=d.auto;if(o.auto==="type"){o.values=(Array.isArray(s.values)?s.values:d.values).map(x=>({id:x.id,v:String(x.v==null?x.id:x.v),l:x.l||x.id}));}
      if(o.auto==="date")o.fmt=["YYMM","YYYYMM","YYMMDD","YYYYMMDD"].includes(s.fmt)?s.fmt:"YYMM";}
    if(kind==="choice"){o.optional=s.optional!==false;o.values=(Array.isArray(s.values)?s.values:[]).filter(x=>x&&x.v!=null&&String(x.v).trim()!=="").map(x=>{const y={v:String(x.v).trim(),l:String(x.l||x.v).trim()};if(x.s)y.s=String(x.s).trim();return y;});
      if(s.def!=null&&o.values.some(x=>x.v===s.def))o.def=s.def;if(s.short)o.short=true;}
    if(kind==="text"&&s.key==="material"){o.series=(Array.isArray(s.series)?s.series:[]).map(String).filter(Boolean);}
    out.slots.push(o);
  });
  /* 기본 항목이 빠져 있으면 꺼진 상태로 보충 */
  DEFAULT_RULES.slots.forEach(d=>{if(!seen[d.key]){const c=clone(d);c.on=false;out.slots.push(c);}});
  return out;
}


/* ---------- 이름 만들기 ---------- */
const VIDEO=["mp4","mov","avi","wmv","mkv","flv","avchd","mxf","m4v","webm","mpg","mpeg","m2ts","ts"];
const IMAGE=["jpg","jpeg","png","gif","ai","svg","tif","tiff","raw","heif","heic","psd","pdf","eps","bmp","ico","tga","dng","webp","avif"];
function typeFor(n){const e=(n.split(".").pop()||"").toLowerCase();if(VIDEO.includes(e))return"video";if(IMAGE.includes(e))return"image";return"";}
function extOf(n){const i=n.lastIndexOf(".");return i>0?n.slice(i):"";}
function p2(n){return String(n).padStart(2,"0");}
function fmtDate(ms,fmt){const d=new Date(ms==null?Date.now():ms);const t=isNaN(d.getTime())?new Date():d;
  const Y=String(t.getFullYear()),M=p2(t.getMonth()+1),D=p2(t.getDate());
  return ({YYMM:Y.slice(2)+M,YYYYMM:Y+M,YYMMDD:Y.slice(2)+M+D,YYYYMMDD:Y+M+D})[fmt||"YYMM"]||Y.slice(2)+M;}
function camel(s){const p=s.trim().split(/[\s_]+/).filter(Boolean);if(p.length<=1)return s.trim();return p[0].charAt(0).toLowerCase()+p[0].slice(1)+p.slice(1).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join("");}
function tokenFor(s,ctx){
  if(!s.on)return"";
  if(s.kind==="auto"){
    if(s.auto==="type"){const v=(s.values||[]).find(x=>x.id===ctx.type);return v?v.v:"";}
    if(s.auto==="res")return ctx.res||"";
    if(s.auto==="date")return ctx.date!=null?ctx.date:fmtDate(ctx.mtime,s.fmt);
  }
  if(s.kind==="choice"){const cur=st.sel[s.key];if(cur==null)return"";const v=s.values.find(x=>x.v===cur);if(!v)return st.fresh[s.key]?cur:"";return ((s.short||st.short[s.key])&&v.s)?v.s:v.v;}
  if(s.kind==="text")return clean(st.text[s.key]||"");
  return"";
}
function buildName(ctx){return RULES.slots.map(s=>tokenFor(s,ctx)).filter(Boolean).join(RULES.sep);}


const SEED=[{n:"catalogBlack"},{n:"rent",series:"promo",service:"realty"},{n:"spring",series:"keyword",service:"fleamarket"},{n:"summer",series:"keyword",service:"fleamarket"},{n:"newYear"}];

/* 파일 이름에 쓸 수 있게 다듬기 */
function clean(s){return camel(String(s).replace(/[\\\/:*?"<>|]/g," "));}
function matName(m){return (m.series?m.series+"-":"")+m.n;}


/* ===== 해상도 추출 (브라우저 측, renamer.ps1 로직 포팅) ===== */
function BE32(b,o){return b[o]*16777216+b[o+1]*65536+b[o+2]*256+b[o+3];}
function BE16(b,o){return b[o]*256+b[o+1];}
function LE16(b,o){return b[o]+b[o+1]*256;}
function ASCb(b,o,l){let s="";for(let i=0;i<l;i++)s+=String.fromCharCode(b[o+i]);return s;}
async function readHead(file,m){const n=Math.min(file.size,m);const buf=await file.slice(0,n).arrayBuffer();return new Uint8Array(buf);}
async function webpDim(file){const b=await readHead(file,64);if(b.length<30)return"";const f=ASCb(b,12,4);
  if(f==="VP8X"){const w=1+(b[24]+b[25]*256+b[26]*65536);const h=1+(b[27]+b[28]*256+b[29]*65536);return w+"x"+h;}
  if(f==="VP8 "){return (LE16(b,26)&0x3FFF)+"x"+(LE16(b,28)&0x3FFF);}
  if(f==="VP8L"){const bits=b[21]+b[22]*256+b[23]*65536+b[24]*16777216;const w=(bits%16384)+1;const h=(Math.floor(bits/16384)%16384)+1;return w+"x"+h;}
  return"";}
async function heifDim(file){const b=await readHead(file,1048576);for(let i=0;i<b.length-16;i++){if(b[i]===0x69&&b[i+1]===0x73&&b[i+2]===0x70&&b[i+3]===0x65){const w=BE32(b,i+8),h=BE32(b,i+12);if(w>0&&h>0&&w<100000&&h<100000)return w+"x"+h;}}return"";}
function mp4Boxes(b,s,e){const out=[];let off=s;while(off+8<=e){let size=BE32(b,off);const t=ASCb(b,off+4,4);let hd=8;if(size===1){size=BE32(b,off+12);hd=16;}else if(size===0){size=e-off;}if(size<8)break;out.push({type:t,body:off+hd,ed:off+size});off+=size;}return out;}
function mp4Find(b,s,e,t){for(const x of mp4Boxes(b,s,e)){if(x.type===t)return x;}return null;}
function mp4Moov(b){let best=null;for(const tr of mp4Boxes(b,8,b.length)){if(tr.type!=="trak")continue;
  const md=mp4Find(b,tr.body,tr.ed,"mdia");if(!md)continue;
  const hd=mp4Find(b,md.body,md.ed,"hdlr");let hand="";if(hd)hand=ASCb(b,hd.body+8,4);
  const mi=mp4Find(b,md.body,md.ed,"minf");if(!mi)continue;
  const st=mp4Find(b,mi.body,mi.ed,"stbl");if(!st)continue;
  const sd=mp4Find(b,st.body,st.ed,"stsd");if(!sd)continue;
  const es=sd.body+8;if(es+36>b.length)continue;const w=BE16(b,es+32),h=BE16(b,es+34);
  if(hand==="vide"&&w>0&&h>0)return w+"x"+h;
  if(w>0&&h>0){const a=w*h;if(!best||a>best.a)best={d:w+"x"+h,a:a};}}
  return best?best.d:"";}
async function mp4Dim(file){const size=file.size;let off=0;
  while(off+8<=size){const hd=new Uint8Array(await file.slice(off,Math.min(off+16,size)).arrayBuffer());if(hd.length<8)break;
    let boxSize=BE32(hd,0);const t=ASCb(hd,4,4);if(boxSize===1){boxSize=BE32(hd,12);}else if(boxSize===0){boxSize=size-off;}
    if(t==="moov"){const len=Math.min(boxSize,size-off);const mb=new Uint8Array(await file.slice(off,off+len).arrayBuffer());return mp4Moov(mb);}
    if(boxSize<8)break;off+=boxSize;}
  return"";}
async function imgDim(file){return await new Promise(res=>{const url=URL.createObjectURL(file);const im=new Image();im.onload=()=>{const r=im.naturalWidth+"x"+im.naturalHeight;URL.revokeObjectURL(url);res(im.naturalWidth?r:"");};im.onerror=()=>{URL.revokeObjectURL(url);res("");};im.src=url;});}
async function getRes(file,name){const e=(name.split(".").pop()||"").toLowerCase();try{
  if(["mp4","mov","m4v","qt"].includes(e)){const r=await mp4Dim(file);if(r)return r;}
  if(["heic","heif","avif"].includes(e)){const r=await heifDim(file);if(r)return r;}
  if(e==="webp"){const r=await webpDim(file);if(r)return r;}
  if(typeof createImageBitmap==="function"){try{const bmp=await createImageBitmap(file);const r=bmp.width+"x"+bmp.height;if(bmp.close)bmp.close();if(bmp.width)return r;}catch(_){}}
  const r=await imgDim(file);if(r)return r;
}catch(_){}return"";}


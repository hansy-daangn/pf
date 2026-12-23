/* 이름 검사 — 붙여 넣은 이름을 지금 규칙(RULES)에 맞춰 보고 어느 조각이 왜 틀렸는지 돌려줌
   조각과 칸을 순서대로 짝짓되, 틀린 정도의 합이 가장 작은 짝을 고름 */
function near(a,b){                                  // 글자 몇 개가 다른가
  const m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i]);
  for(let j=1;j<=n;j++)d[0][j]=j;
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return d[m][n];
}
const DATE_LEN={YYMM:4,YYYYMM:6,YYMMDD:6,YYYYMMDD:8};
const RES=/^(\d{2,5})\s*[xX*×-]\s*(\d{2,5})\s*(?:px)?$/;
function readDate(t){                                // 숫자 → {y,m,d}
  if(!/^\d+$/.test(t))return null;let y,m,d="01";
  if(t.length===8){y=t.slice(0,4);m=t.slice(4,6);d=t.slice(6);}
  else if(t.length===6&&/^20/.test(t)&&+t.slice(4)>=1&&+t.slice(4)<=12){y=t.slice(0,4);m=t.slice(4);}
  else if(t.length===6){y="20"+t.slice(0,2);m=t.slice(2,4);d=t.slice(4);}
  else if(t.length===4){y="20"+t.slice(0,2);m=t.slice(2);}
  else return null;
  return +m>=1&&+m<=12&&+d>=1&&+d<=31?{y,m,d}:null;
}
function writeDate(o,fmt){return({YYMM:o.y.slice(2)+o.m,YYYYMM:o.y+o.m,YYMMDD:o.y.slice(2)+o.m+o.d,YYYYMMDD:o.y+o.m+o.d})[fmt];}
/* 받침에 맞는 조사 */
function josa(w,a,b){const c=w.charCodeAt(w.length-1);return w+(c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28?a:b);}

/* 조각 하나를 칸 하나에 맞춰 봄: c 틀린 정도 · why 이유 · fix 고친 값 */
function fit(s,t,ext){
  const q=t.trim().toLowerCase();
  if(s.auto==="type"){
    const want=typeFor("a"+ext),hit=s.values.find(v=>v.v===t);
    if(hit)return want&&want!==hit.id?{c:.5,why:ext+" 파일인데 "+t+"로 적혔어요",fix:s.values.find(v=>v.id===want).v}:{c:0};
    const alt={image:["img","pic","photo","이미지","사진"],video:["vid","movie","mov","영상","비디오"]};
    const v=s.values.find(v=>v.v.toLowerCase()===q||v.l===q||(alt[v.id]||[]).includes(q)||near(v.v.toLowerCase(),q)<=2);
    const all=s.values.map(v=>v.v).join(", ");
    return v?{c:1,why:josa(s.label,"은","는")+" "+all+" 중 하나로 써요",fix:v.v}:{c:3,why:josa(s.label,"은","는")+" "+all+" 중 하나로 써요",fix:want?s.values.find(v=>v.id===want).v:null};
  }
  if(s.auto==="res"){
    if(/^\d+x\d+$/.test(t))return{c:0};
    const m=RES.exec(t.trim());return m?{c:1,why:"가로와 세로 사이는 소문자 x로 써요",fix:m[1]+"x"+m[2]}:{c:3,why:"가로x세로 숫자로 써요",fix:null};
  }
  if(s.auto==="date"){
    const o=readDate(t);
    if(o&&t.length===DATE_LEN[s.fmt]&&writeDate(o,s.fmt)===t)return{c:0};
    const eg=fmtDate(null,s.fmt);
    if(o)return{c:1,why:eg+"처럼 "+eg.length+"자리로 써요",fix:writeDate(o,s.fmt)};
    return{c:/^\d{3,8}$/.test(t)?1.2:3,why:(/^\d+$/.test(t)?"없는 날짜예요. ":josa(s.label,"이","가")+" 올 자리예요. ")+eg+"처럼 써요",fix:null};
  }
  if(s.kind==="choice"){
    if(s.values.some(v=>v.v===t||v.s===t))return{c:0};
    const v=s.values.find(v=>[v.v,v.l,v.s].some(x=>x&&x.toLowerCase()===q))
      ||(q.length>3?s.values.map(v=>[v,near(v.v.toLowerCase(),q)]).filter(x=>x[1]<=2||x[0].v.toLowerCase().includes(q)).sort((a,b)=>a[1]-b[1]).map(x=>x[0])[0]:null);
    return v?{c:1,why:s.label+"에 이런 값이 없어요",fix:v.v}:{c:2.6,why:s.label+"에 이런 값이 없어요",fix:null};
  }
  if(RES.test(t)||/^\d{4,8}$/.test(t))return{c:1.6};
  const ok=clean(t);
  return ok===t?{c:.6}:{c:.9,why:/\s/.test(t)?"띄어쓰기 대신 대문자로 이어 써요":"파일명에 쓸 수 없는 글자가 있어요",fix:ok};
}

function checkName(raw){
  const name=raw.trim();if(!name)return null;
  const known=typeFor(name),ext=known?extOf(name):"";
  let base=ext?name.slice(0,-ext.length):name;
  const slots=RULES.slots.filter(s=>s.on),sep=RULES.sep||"_";
  let tail="";const ver=/_v\d+$/.exec(base);if(ver){tail=ver[0];base=base.slice(0,-tail.length);}   // 겹친 이름에 붙는 _v2
  const tok=base.split(sep),T=tok.length,N=slots.length;
  /* 짝짓기 */
  const best=Array.from({length:T+1},()=>Array(N+1).fill(null));best[T][N]={c:0};
  const F=tok.map(t=>slots.map(s=>t?fit(s,t,ext):{c:9}));
  for(let i=T;i>=0;i--)for(let j=N;j>=0;j--){
    const o=[];
    if(i<T&&j<N)o.push({c:F[i][j].c+best[i+1][j+1].c,go:"fit"});
    if(i<T)o.push({c:2+best[i+1][j].c,go:"extra"});
    if(j<N)o.push({c:(slots[j].kind==="choice"&&slots[j].optional?.1:2)+best[i][j+1].c,go:"skip"});
    if(o.length)best[i][j]=o.sort((a,b)=>a.c-b.c)[0];
  }
  const parts=[],missing=[];let i=0,j=0;
  while(i<T||j<N){const g=best[i][j].go;
    if(g==="fit"){parts.push({t:tok[i],s:slots[j],...F[i][j]});i++;j++;}
    else if(g==="extra"){parts.push({t:tok[i],s:null});i++;}
    else{if(!(slots[j].kind==="choice"&&slots[j].optional))missing.push({s:slots[j],at:parts.length});else missing.push({s:slots[j],at:parts.length,opt:true});j++;}
  }
  /* 짝이 없는 조각: 다른 자리 값 → 소재명에 _를 쓴 경우 → 모르는 조각 순으로 봄 */
  const val=new Map();parts.forEach(p=>{if(p.s)val.set(p.s.key,p.fix||(p.why?null:p.t));});
  parts.forEach((p,k)=>{
    if(p.s)return;
    if(!p.t){p.why="빈 조각이에요. "+sep+"가 겹쳤어요";return;}
    const m=missing.find(m=>!m.done&&m.s.kind!=="text"&&fit(m.s,p.t,ext).c<=1.2);
    if(m){const f=fit(m.s,p.t,ext);m.done=true;const b=slots[slots.indexOf(m.s)-1];
      p.why=josa(m.s.label,"은","는")+(b?" "+b.label+" 다음 자리예요":" 맨 앞 자리예요");p.moved=m.s;val.set(m.s.key,f.fix||p.t);return;}
    const near=[parts[k-1],parts[k+1]].find(x=>x&&((x.s&&x.s.key==="material")||x.join));
    if(near){p.join=true;
      const opt=missing.filter(m=>m.opt&&m.at<=k+1).pop(),before=!parts.slice(0,k).some(x=>x.s&&x.s.key==="material");
      p.why=(before&&opt?opt.s.label+"에 이런 값이 없어요. 소재명이라면 ":"소재명 안에 "+sep+"를 쓰면 칸이 나뉘어요. ")+sep+" 없이 이어 써요";return;}
    p.why="규칙에 없는 조각이에요";
  });
  if(parts.some(p=>p.join))val.set("material",clean(parts.filter(p=>p.join||(p.s&&p.s.key==="material")).map(p=>p.t).join(" ")));
  parts.forEach(p=>{if(p.join)p.fix=val.get("material");});
  const lost=missing.filter(m=>!m.opt&&!m.done);
  if(known)lost.forEach(m=>{if(m.s.auto==="type")val.set(m.s.key,m.s.values.find(v=>v.id===known).v);});
  const unknown=slots.filter(s=>val.has(s.key)?val.get(s.key)==null:lost.some(m=>m.s===s));
  const ok=!lost.length&&!parts.some(p=>p.why);
  return{ok,parts,lost,ext,tail,val,unknown,fixed:slots.map(s=>val.get(s.key)).filter(Boolean).join(sep)+tail+ext};
}

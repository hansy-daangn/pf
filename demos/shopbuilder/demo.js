/* 체험판 앞단 — 도구 본체(index.html)는 그대로 두고 서버와 저장소만 바꿔 끼움
   · 원래 서버로 가던 api/* 요청은 여기서 답함(서버 없음 → 도구가 스스로 '이 브라우저' 모드로 넘어감)
   · 저장은 메모리에만. 새로 열면 예시 가게로 돌아감 */
(()=>{
  const real=window.fetch.bind(window);
  window.fetch=(u,o)=>/^api\//.test(String((u&&u.url)||u))
    ?Promise.resolve(new Response(JSON.stringify({ok:false}),{status:200,headers:{'content-type':'application/json'}}))
    :real(u,o);
  Object.defineProperty(window,'indexedDB',{configurable:true,value:{open(){throw new Error('demo: memory only')}}});
})();
/* 예시: 빵집 8장면. 카메라·인물 값은 빵집 구도실의 장면 값을 이 매장 좌표로 옮긴 뒤 화면에 맞게 다듬은 것이고,
   프리비즈 그림은 이 도구의 [저장]과 같은 함수로 찍은 것(demo-scenes.js) */
const DEMO={async fill(){
  const S=SHOPS.find(s=>s.photos.length);if(!S)return;
  const D=window.DEMO_SCENES||[],byName=n=>(S.items.find(x=>x.n===n)||{}).id;
  for(let i=0;i<S.scenes.length&&i<D.length;i++){
    const s=S.scenes[i],d=D[i];
    s.cam={...d.cam};s.person={...d.person};
    s.props=(d.props||[]).map(p=>({...p,id:uid('p'),item:byName(p.n)}));
    if(d.pv){s.pv=await dataToImg(d.pv);s.vis=d.vis.map(byName).filter(Boolean)}
    s.st=d.pv?(d.st||null):null;
  }
  await Store.put(S);SHOPS=await Store.list();
  if(!location.hash)history.replaceState(null,'','#/s/'+S.id+'/previz');
}};

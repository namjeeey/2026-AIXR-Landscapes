'use strict';
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
const safe = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = n=>Number(n).toLocaleString('ko-KR');
const norm = v=>String(v??'').normalize('NFKC').toLocaleLowerCase().replace(/[\s·.,_()\-/]+/g,'');
const uniq = a=>[...new Set(a.filter(Boolean))];
const routes={map:'생태계맵',explore:'산업 탐색',search:'기업 검색',taxonomy:'산업 분류체계',about:'생태계맵 소개',archive:'자료실'};
const shapes={down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',external:'<path d="M13 4h7v7m0-7-10 10M9 5H4v15h15v-5"/>',fit:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M8 8h8v8H8z"/>'};
const icon=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+shapes[k]+'</svg>';
const main=$('#content'), dialog=$('#detail');
let db,cat,co,org,acts,rep,repIds,layers,trackList,searchIndex,route,params,mapCleanup,returnTo,renderedBase='';
const asURL=(p,o={})=>{const q=new URLSearchParams(Object.entries(o).filter(([,v])=>v!==undefined && v!==null && v!==''));return '#'+p+(q.size?'?'+q:'')};
const get=k=>params.get(k)||'';
const go=(p,o)=>{location.hash=asURL(p,o)};
function readRoute(){
  const [p,q='']=location.hash.slice(1).split('?');route=Object.hasOwn(routes,p)?p:'map';params=new URLSearchParams(q);
}
function replaceParams(updates){
  Object.entries(updates).forEach(([k,v])=>{if(v)params.set(k,v);else params.delete(k)});
  history.replaceState(null,'',asURL(route,Object.fromEntries(params)));
  renderedBase=baseKey();
}
function baseKey(){const copy=new URLSearchParams(params);copy.delete('detail');copy.delete('kind');return route+'?'+copy}
const localPath=u=>typeof u==='string'&&!/^(?:\/|[a-z]+:)/i.test(u)&&!u.includes('..')?u:'';
const ext=(u,label)=>/^https?:\/\//i.test(u)?'<a class="source" target="_blank" rel="noopener noreferrer" href="'+safe(u)+'">'+safe(label)+'</a>':'';
const download=(path,text,primary=false)=>'<a class="btn '+(primary?'primary':'')+'" href="'+safe(localPath(path))+'" download>'+icon('down')+safe(text)+'</a>';
function title(k,t,sub='',end=''){
  return '<div class="head"><div><div class="eyebrow">'+safe(k)+'</div><h1>'+safe(t)+'</h1>'+(sub?'<p class="lede">'+safe(sub)+'</p>':'')+'</div>'+end+'</div>';
}
const activeYear=document.documentElement.dataset.year||'2026';
const dataFiles=['metadata','taxonomy','companies','mappings','representatives','support','logos'];
async function load(){
  if(location.protocol==='file:'){
    await new Promise((ok,no)=>{const s=document.createElement('script');s.src='data/'+activeYear+'/offline.js';s.onload=ok;s.onerror=no;document.head.append(s)});
    return window.AIXR_DATA;
  }
  const paths=[...dataFiles.map(k=>'data/'+activeYear+'/'+k+'.json'),'data/archive.json'];
  const parts=await Promise.all(paths.map(async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()}));
  return Object.fromEntries([...dataFiles,'archive'].map((k,i)=>[k,parts[i]]));
}
function init(){
  cat=new Map(db.taxonomy.map(x=>[x.id,x]));co=new Map(db.companies.map(x=>[x.id,x]));org=new Map(db.support.map(x=>[x.id,x]));
  acts=new Map();for(const x of db.mappings){if(!acts.has(x.id))acts.set(x.id,[]);acts.get(x.id).push(x)}
  rep=new Set(db.representatives.map(x=>x.id+'|'+x.cell));repIds=new Set(db.representatives.map(x=>x.id));
  layers=[...new Map(db.taxonomy.map(t=>[t.layer,t])).values()];trackList=[...new Map(db.taxonomy.map(t=>[t.track,t])).values()];
  searchIndex=new Map(db.companies.map(c=>[c.id,norm([c.id,c.name,c.en,...c.aliases,...c.business,...c.products,...c.tags,c.member,c.tier,...acts.get(c.id).flatMap(a=>{const t=cat.get(a.cell);return [a.role,t.id,t.name,t.trackName,t.layerName]})].join(' '))]));
}
function sidebar(selected=''){
  return layers.map(l=>'<a class="sector '+(selected===l.layer?'selected':'')+'" href="'+asURL('explore',{layer:l.layer})+'"><i style="--accent:'+safe(l.color)+'"></i>'+safe(l.layerName)+'<span class="go">›</span></a>').join('');
}
function home(){
  const n=db.metadata.counts;
  const metrics=[['매핑 확정기업',n.companies,'개사','국내 '+number(n.domestic)+' · 해외 '+number(n.overseas)+' · 미확인 '+n.unknown],['기업별 분야 배치',n.placements,'건','기업과 세부분류의 고유 조합'],['정적맵 대표기업',n.representatives,'개사','분야별 대표 배치 '+number(n.repPlaces)+'건'],['지원생태계 기관',n.support,'곳','기관별 분야 배치 '+number(n.supportPlaces)+'건'],['세부 카테고리',n.categories,'개',n.layers+'개 계층 · '+n.tracks+'개 트랙'],['전체 등록기업',n.registered,'개사','조사 후보 전체 모집단']];
  const metricsHTML='<section class="metrics" aria-label="조사 현황">'+metrics.map(([label,v,unit,ex])=>'<div class="metric"><small>'+label+'</small><div><strong>'+number(v)+'</strong><span>'+unit+'</span></div><em>'+ex+'</em></div>').join('')+'</section>';
  main.innerHTML='<section class="viewer" id="viewer"><div class="viewerbar"><div><div class="eyebrow">Landscape overview</div><h1>전체 생태계맵</h1></div><div class="map-tools"><span class="map-date">검토본 · '+safe(db.metadata.date)+'</span><div class="actions">'+download('assets/maps/'+activeYear+'/map.png','고해상도 PNG')+download('downloads/'+activeYear+'/map.pdf','PDF')+'</div></div></div>'+
    '<div class="mapbody"><aside class="mapindex"><h3>산업 계층 탐색</h3>'+sidebar()+'</aside><div class="stage" tabindex="0" role="region" aria-label="정적 생태계맵. 방향키로 이동하고 더하기와 빼기로 확대·축소합니다."><img id="poster" draggable="false" src="assets/maps/'+activeYear+'/map.svg" alt="AI·XR 산업 계층별 기업과 지원기관 배치. 대표기업 '+number(n.representatives)+'개사와 지원기관 '+number(n.supportReps)+'곳 수록"></div></div>'+
    '<div class="toolbar"><span class="small">드래그하여 이동 · 더블클릭하여 확대</span><div class="toolgroup"><button data-map="out" aria-label="축소">−</button><output id="scale" aria-label="화면 맞춤 대비 배율">100%</output><button data-map="in" aria-label="확대">＋</button><button data-map="fit">화면 맞춤</button><button data-map="actual" title="A1 PNG 기준 1픽셀">원본 크기</button><button data-map="full" aria-label="전체화면">'+icon('expand')+'</button></div></div></section>'+
    '<div class="sectionHead survey"><h2>조사 현황</h2><span class="small">기준 '+safe(db.metadata.date)+'</span></div>'+metricsHTML+
    '<div class="below"><p class="small">기업 수는 고유 기업 기준으로 집계하며, 지원기관은 별도로 집계합니다.</p><div class="links"><a class="link" href="#explore">산업 탐색</a><a class="link" href="#search">기업 검색</a></div></div>';
  mapControls();
}
function mapControls(){
  const stage=$('.stage'),img=$('#poster'),viewer=$('#viewer');let z=1,x=0,y=0,base=1,drag=null,pristine=true;
  function draw(){
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
    base=Math.min((w-18)/9933,(h-18)/7016);const iw=9933*base*z,ih=7016*base*z;
    x=iw<=w?(w-iw)/2:Math.max(w-iw,Math.min(0,x));y=ih<=h?(h-ih)/2:Math.max(h-ih,Math.min(0,y));
    img.style.width=iw+'px';img.style.height=ih+'px';img.style.left=x+'px';img.style.top=y+'px';$('#scale').textContent=Math.round(z*100)+'%';
  }
  function zoom(next,px=stage.clientWidth/2,py=stage.clientHeight/2){const old=z;z=Math.max(.5,Math.min(Math.max(32,1/base),next));x=px-(px-x)*z/old;y=py-(py-y)*z/old;draw()}
  function fit(){z=1;x=0;y=0;draw()}
  async function full(){if(document.fullscreenElement){await document.exitFullscreen();return}if(viewer.classList.contains('full')){viewer.classList.remove('full');return}try{await viewer.requestFullscreen()}catch{viewer.classList.add('full')}}
  viewer.querySelector('.toolgroup').onclick=e=>{const k=e.target.closest('button')?.dataset.map;if(k==='in')zoom(z*1.4);if(k==='out')zoom(z/1.4);if(k==='fit')fit();if(k==='actual')zoom(1/base);if(k==='full')full()};
  stage.onwheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();const b=stage.getBoundingClientRect();zoom(z*(e.deltaY<0?1.15:1/1.15),e.clientX-b.left,e.clientY-b.top)}};
  stage.ondblclick=e=>{const b=stage.getBoundingClientRect();zoom(z*1.65,e.clientX-b.left,e.clientY-b.top)};
  stage.onpointerdown=e=>{if(!e.isPrimary)return;drag={sx:e.clientX,sy:e.clientY,x,y,id:e.pointerId};stage.setPointerCapture(e.pointerId);stage.classList.add('drag')};
  stage.onpointermove=e=>{if(drag&&e.pointerId===drag.id){x=drag.x+e.clientX-drag.sx;y=drag.y+e.clientY-drag.sy;draw()}};
  stage.onpointerup=stage.onpointercancel=()=>{drag=null;stage.classList.remove('drag')};
  stage.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0','Escape'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')x+=55;if(e.key==='ArrowRight')x-=55;if(e.key==='ArrowUp')y+=55;if(e.key==='ArrowDown')y-=55;if(['+','='].includes(e.key))zoom(z*1.4);if(e.key==='-')zoom(z/1.4);if(e.key==='0')fit();if(e.key==='Escape')viewer.classList.remove('full');draw()}};
  img.onerror=()=>{if(pristine){pristine=false;img.src='assets/maps/'+activeYear+'/map.png'}else{img.alt='지도를 불러올 수 없습니다. 위의 PDF를 이용하세요.'}};
  const ro=new ResizeObserver(draw);ro.observe(stage);mapCleanup=()=>ro.disconnect();draw();
}
const opt=(value,label,current)=>'<option value="'+safe(value)+'" '+(current===value?'selected':'')+'>'+safe(label)+'</option>';
function select(k,label,arr){
  return '<label>'+label+'<select data-field="'+k+'" aria-label="'+label+'">'+opt('','전체',get(k))+arr.map(e=>Array.isArray(e)?opt(e[0],e[1],get(k)):opt(e,e,get(k))).join('')+'</select></label>';
}
function filters(isOrg=false){
  const pool=isOrg?db.support:db.companies;
  const fields=[select('region','국내외',uniq(pool.map(x=>x.region))),select('country','국가·지역',uniq(pool.map(x=>x.country)).sort((a,b)=>a.localeCompare(b,'ko')))];
  if(route==='search'){
    fields.push(select('layer','산업 계층',layers.filter(t=>!t.support).map(t=>[t.layer,t.layerName])),select('track','트랙',trackList.filter(t=>!t.support&&(!get('layer')||t.layer===get('layer'))).map(t=>[t.track,t.trackName])),select('cell','세부 카테고리',db.taxonomy.filter(t=>!t.support&&(!get('layer')||t.layer===get('layer'))&&(!get('track')||t.track===get('track'))).map(t=>[t.id,t.name])));
  }
  if(!isOrg){fields.push(select('member','회원사',uniq(pool.map(x=>x.member))),select('tier','AI·XR 특화도',['★★★','★★','★','미확정']),select('role','매핑 유형',['Primary','Secondary']))}
  fields.push(select('rep',isOrg?'정적맵 기관':'대표기업',[['yes',isOrg?'정적맵 수록기관만':'대표기업만'],['no','미선정만']]));
  return '<form class="filters" id="filters" role="search"><div class="searchbox">'+icon('search')+'<input id="query" aria-label="검색어" type="search" autocomplete="off" placeholder="'+(isOrg?'기관명·약칭·지원 기능 검색':'기업명, 제품·서비스, 공급 역할 또는 산업 분류 검색')+'" value="'+safe(get('q'))+'"></div><div class="filtergrid">'+fields.join('')+'<button type="button" class="mini" id="reset">조건 초기화</button></div></form>';
}
function wireFilter(){
  const form=$('#filters');if(!form)return;
  form.onsubmit=e=>e.preventDefault();
  $('#query').oninput=e=>{replaceParams({q:e.target.value,page:''});showResults()};
  form.onchange=e=>{const k=e.target.dataset.field;if(!k)return;const changes={[k]:e.target.value,page:''};if(k==='layer')Object.assign(changes,{track:'',cell:''});if(k==='track')changes.cell='';replaceParams(changes);if(route==='search'&&['layer','track'].includes(k)){search();$('[data-field="'+k+'"]').focus()}else showResults()};
  $('#reset').onclick=()=>{const ctx=route==='explore'?Object.fromEntries(['layer','track','cell'].map(k=>[k,get(k)])):{};history.replaceState(null,'',asURL(route,ctx));readRoute();renderedBase='';render();$('#query')?.focus()};
}
function contextLayers(){const c=cat.get(get('cell')),tr=trackList.find(t=>t.track===get('track'));return {layer:c?.layer||tr?.layer||get('layer')||(route==='explore'?'D':''),track:c?.track||get('track'),cell:c?.id||get('cell')}}
function inArea(t){const p=contextLayers();return !!t&&(!p.layer||t.layer===p.layer)&&(!p.track||t.track===p.track)&&(!p.cell||t.id===p.cell)}
function companyMatches(c){
  if(get('region')&&get('region')!==c.region||get('country')&&get('country')!==c.country||get('tier')&&get('tier')!==c.tier||get('member')&&get('member')!==c.member)return false;
  if(!searchIndex.get(c.id).includes(norm(get('q'))))return false;
  const scoped=acts.get(c.id).filter(a=>inArea(cat.get(a.cell))&&(!get('role')||get('role')===a.role));
  if(!scoped.length)return false;
  const selected=scoped.some(a=>rep.has(c.id+'|'+a.cell));
  return !get('rep')||(get('rep')==='yes'?selected:!selected);
}
function orgMatches(s){
  if(get('region')&&get('region')!==s.region||get('country')&&get('country')!==s.country)return false;
  const ms=s.mappings.filter(a=>inArea(cat.get(a.cell)));if(!ms.length)return false;
  const selected=ms.some(m=>m.representative);if(get('rep')&&(get('rep')==='yes')!==selected)return false;
  return norm([s.id,s.name,s.en,...s.aliases,s.work,...ms.flatMap(m=>[m.work,cat.get(m.cell).name])].join(' ')).includes(norm(get('q')));
}
function logo(x,kind){
  const p=localPath(db.logos[kind+':'+x.id]?.file||'');if(!p)return '';
  const graphic='<span class="logo"><img loading="lazy" src="'+safe(p)+'" alt="'+safe(x.name)+' 공식 로고"></span>';
  return kind==='org'&&x.id==='EORG-0231'?'<a class="logolink" href="https://www.w3.org/" target="_blank" rel="noopener noreferrer" aria-label="W3C 홈페이지">'+graphic+'</a>':graphic;
}
const badge=(label,style='')=>'<span class="badge '+style+'">'+safe(label)+'</span>';
function item(x,kind){
  const isOrg=kind==='org';const flag=isOrg?x.mappings.some(m=>m.representative&&inArea(cat.get(m.cell))):acts.get(x.id).some(m=>rep.has(x.id+'|'+m.cell)&&inArea(cat.get(m.cell)));
  const g=logo(x,kind),linked=g.startsWith('<a');return '<article class="result">'+(linked?g:'')+'<button class="item" data-id="'+safe(x.id)+'" data-kind="'+kind+'">'+(linked?'':g)+'<div class="pills">'+badge(x.country||x.region,x.region==='국내'?'kr':'')+(flag?badge(isOrg?'정적맵 수록':'대표기업','rep'):'')+'</div><h3>'+safe(x.name)+'</h3><p class="desc">'+safe(isOrg?x.work:(x.products[0]||x.business[0]||x.en))+'</p></button></article>';
}
function showResults(){
  const output=$('#resultArea');if(!output)return;const o=route==='explore'&&contextLayers().layer==='E';
  const all=(o?db.support.filter(orgMatches):db.companies.filter(companyMatches));
  const size=24,pages=Math.max(1,Math.ceil(all.length/size)),page=Math.max(1,Math.min(pages,parseInt(get('page'),10)||1));
  const pager=pages>1?'<div class="pagebar"><button class="mini" data-page="'+(page-1)+'" '+(page===1?'disabled':'')+'>이전</button><span>'+page+' / '+pages+'</span><button class="mini" data-page="'+(page+1)+'" '+(page===pages?'disabled':'')+'>다음</button></div>':'';
  output.innerHTML='<div class="sectionHead"><h2>'+(o?'지원기관':'매핑 확정기업')+' <span class="num">'+number(all.length)+'</span>'+(o?'곳':'개사')+'</h2><span class="small">고유 '+(o?'기관':'기업')+' 기준</span></div>'+(all.length?'<div class="list">'+all.slice((page-1)*size,page*size).map(x=>item(x,o?'org':'company')).join('')+'</div>':'<p class="empty">'+(get('q')||['role','region','country','tier','member','rep'].some(get)?'현재 조건에 맞는 결과가 없습니다. 조건을 초기화하거나 다른 검색어를 입력하세요.':o?'조사 결과 수록된 지원기관이 없습니다.':'조사 결과 매핑 확정기업이 없습니다.')+'</p>')+pager;
  output.onclick=e=>{const b=e.target.closest('[data-id],[data-page]');if(!b)return;if(b.dataset.page){replaceParams({page:b.dataset.page});showResults();output.scrollIntoView({block:'start'})}else{openItem(b.dataset.id,b.dataset.kind,b)}};
}
function search(){main.innerHTML=title('Company directory','기업 검색','기업이 공급하는 제품·서비스와 산업 분류 위치를 조회합니다.')+filters()+'<section id="resultArea"></section>';wireFilter();showResults()}
function categoryState(t){
  if(t.support)return db.support.some(s=>s.mappings.some(m=>m.cell===t.id))?'지원기관 조사':'수록 지원기관 없음';
  if(['조사 제외','제외','분야 밖'].includes(t.scope))return '조사 제외';
  if(!db.mappings.some(m=>m.cell===t.id))return '조사 결과 매핑 확정기업 없음';
  if(!db.representatives.some(r=>r.cell===t.id))return '대표기업 미선정';
  return '';
}
function representativeTile(entry, kind){
  const entity=(kind==='org'?org:co).get(entry.id);
  const label=entry.label||entity.name;
  const file=localPath(db.logos[kind+':'+entity.id]?.file||'');
  const mark=file?'<img class="brand-image" src="'+safe(file)+'" alt="" loading="lazy">':'';
  return '<button class="brand-tile" data-id="'+safe(entity.id)+'" data-kind="'+kind+'" aria-label="'+safe(label)+' 상세정보">'+mark+'<span'+(mark?' class="brand-fallback"':'')+'>'+safe(label)+'</span></button>';
}
function categoryCard(t){
  const kind=t.support?'org':'company';
  const members=t.support?db.support.filter(x=>x.mappings.some(m=>m.cell===t.id)):db.mappings.filter(m=>m.cell===t.id);
  const entries=t.support?members.filter(x=>x.mappings.some(m=>m.cell===t.id&&m.representative)):db.representatives.filter(r=>r.cell===t.id);
  const count=new Set(members.map(x=>x.id)).size;
  const url=asURL('explore',{cell:t.id});
  const representatives=[...new Map(entries.map(r=>[r.id,r])).values()];
  const samples=representatives.slice(0,4);
  return '<article class="category-card"><div class="card-meta">'+safe(t.id)+'<span>'+safe(t.trackName)+'</span><small>'+(t.support?'정적맵 수록기관':'정적맵 대표기업')+' '+samples.length+' / '+representatives.length+'</small></div><h2><a href="'+url+'">'+safe(t.name)+'</a></h2>'+
    (samples.length?'<div class="brands">'+samples.map(entry=>representativeTile(entry,kind)).join('')+'</div>':'<p class="card-empty">'+safe(categoryState(t))+'</p>')+
    '<a class="card-total" href="'+url+'"><span>'+(t.support?'전체 지원기관':'전체 기업')+'</span><b>'+number(count)+(t.support?'곳':'개사')+'</b></a></article>';
}
function explore(){
  const ctx=contextLayers(), cell=cat.get(ctx.cell), track=trackList.find(t=>t.track===ctx.track);
  const layer=layers.find(t=>t.layer===ctx.layer);
  if(!layer){main.innerHTML=title('Industry explorer','산업 탐색')+'<div class="panel">'+sidebar()+'</div>';return}
  const layerIndex=String(layers.indexOf(layer)+1).padStart(2,'0');
  const picker='<label class="layer-picker"><span>산업 계층</span><select id="layerSelect">'+layers.map(t=>opt(t.layer,t.layerName,layer.layer)).join('')+'</select></label>';
  const tabs='<nav class="track-tabs" aria-label="트랙 선택">'+[[null,'전체 트랙'],...trackList.filter(t=>t.layer===layer.layer).map(t=>[t.track,t.trackName])].map(([id,label])=>'<a href="'+asURL('explore',id?{track:id}:{layer:layer.layer})+'"'+((id||'')===(track?.track||'')?' aria-current="true"':'')+'>'+safe(label)+'</a>').join('')+'</nav>';
  const header=title('Industry layer '+layerIndex,layer.layerName,'',picker);
  const shortcuts='<div class="browse-tools">'+tabs+'<button class="directory-jump" type="button">'+(layer.support?'기관':'기업')+' 목록 보기</button></div>';
  const crumbs='<div class="crumbs" aria-label="현재 위치"><a href="'+asURL('explore',{layer:layer.layer})+'">'+safe(layer.layerName)+'</a><span>›</span><a href="'+asURL('explore',{track:ctx.track})+'">'+safe(track?.trackName)+'</a><span>›</span>'+safe(cell?.name)+'</div>';
  const state=cell?categoryState(cell):'';
  const selected=cell?crumbs+'<section class="surface cell-detail"><div class="eyebrow">'+safe(cell.id)+'</div><h2>'+safe(cell.name)+'</h2><p>'+safe(cell.definition||'정의 검토 대상')+'</p><div class="pills">'+(state?badge(state):'')+(cell.definitionStatus==='정의 검토 대상'?badge('정의 검토 대상'):'')+'</div>'+(!cell.support?'<a class="link" href="'+asURL('search',{cell:cell.id})+'">기업 검색에서 보기</a>':'')+'</section>':
    '<div class="category-grid">'+db.taxonomy.filter(inArea).map(categoryCard).join('')+'</div>';
  main.innerHTML=header+shortcuts+selected+'<section class="directory-block" tabindex="-1"><div class="sectionHead"><h2>'+(cell?safe(cell.name):safe(track?.trackName||layer.layerName))+' '+(layer.support?'기관':'기업')+' 조회</h2></div>'+filters(layer.support)+'<section id="resultArea"></section></section>';
  $('.directory-jump').onclick=()=>{const directory=$('.directory-block');directory.focus({preventScroll:true});directory.scrollIntoView({block:'start'})};
  $('#layerSelect').onchange=e=>go('explore',{layer:e.target.value});
  const grid=$('.category-grid');if(grid)grid.onclick=e=>{const b=e.target.closest('[data-id]');if(b)openItem(b.dataset.id,b.dataset.kind,b)};
  wireFilter();showResults();
}
function taxonomy(){
  const rows=ts=>'<div class="scrolltbl"><table><thead><tr><th>분류 코드</th><th>트랙</th><th>세부 카테고리</th><th>정의 및 설명</th></tr></thead><tbody>'+ts.map(t=>'<tr><td class="code">'+safe(t.id)+'</td><td>'+safe(t.track)+' · '+safe(t.trackName)+'</td><td><b>'+safe(t.name)+'</b></td><td>'+safe(t.definition||'정의 미제공')+(t.definitionStatus==='정의 검토 대상'?' '+badge('정의 검토 대상'):'')+'</td></tr>').join('')+'</tbody></table></div>';
  main.innerHTML=title('Industry taxonomy','산업 분류체계',db.metadata.taxonomyVersion+' · 분류 등록일 '+db.metadata.taxonomyDate+' · '+db.metadata.counts.layers+'개 계층, '+db.metadata.counts.tracks+'개 트랙, '+db.metadata.counts.categories+'개 세부분류')+
  '<div class="actions"><button class="btn" id="openAll">전체 펼치기</button><button class="btn" id="closeAll">전체 접기</button>'+download('downloads/'+activeYear+'/taxonomy.xlsx','전체 분류표')+'</div><div class="taxonomy">'+layers.map((l,i)=>{const ts=db.taxonomy.filter(t=>t.layer===l.layer);return '<details '+(i===0?'open':'')+'><summary><i class="dot" style="--accent:'+safe(l.color)+'"></i>'+safe(l.layerName)+'<small>'+safe(l.layer)+' · '+ts.length+'개 분야</small></summary>'+rows(ts)+'</details>'}).join('')+'</div>';
  $('#openAll').onclick=()=>$$('.taxonomy details').forEach(x=>x.open=true);$('#closeAll').onclick=()=>$$('.taxonomy details').forEach(x=>x.open=false);
}
function about(){
  const b=(h,text)=>'<section class="aboutblock"><h2>'+h+'</h2>'+text+'</section>';
  main.innerHTML=title('About the research','생태계맵 소개','AI·XR 얼라이언스 차세대기술전략분과의 2026년 산업 조사')+'<div class="aboutgrid">'+
  b('제작 배경과 목적','<p>안경형 기기 한 대에는 광학 부품, 센서, 운영체제, 개발도구, 서비스가 함께 쓰입니다. 이 지도는 국내외 기업이 그중 어떤 기능을 공급하는지 보여줍니다. 국내 기업의 위치와 조사 범위를 살피고 정책·R&amp;D 기획의 기초자료로 활용하기 위한 연구입니다.</p>')+
  b('분류체계 수립 과정','<ul><li>7월 14일 제1차 분과회의에서 가치사슬 계층형 구조를 중심으로 의견을 수렴했습니다.</li><li>10월 27일 제2차 회의에서는 기업 배치와 세부분류를 검토했습니다.</li><li>12월에는 위원 의견과 ETRI 수정안을 반영한 VER3에 기업 활동을 재배치하고, 지원생태계 자료를 통합했습니다.</li></ul>')+
  b('기업 조사와 사업영역별 매핑','<p>공식 회사·제품 자료로 공급 주체와 실제 기능을 확인하고, 그 기능을 세부분류 정의에 대조합니다. 각 활동에는 주요 분류(Primary)를 부여합니다. 별도 근거가 있는 보조 분류(Secondary)와 독립 사업영역의 복수 위치를 함께 기록합니다.</p>')+
  b('정적맵의 대표기업','<p>각 분야에서 무엇을 공급하는지 설명할 수 있는 제품과 사업 사례를 선정했습니다. 정적맵은 438개 기업을 497개 위치에 표시합니다. 동일 기업이 별도 사업으로 여러 분야에 배치될 수 있으며, 전체 기업은 산업 탐색에서 조회할 수 있습니다.</p>')+
  b('태그와 AI·XR 특화도','<p>기업 상세에서 기존 공급 역할, 회원사 여부, 활동별 분류를 확인할 수 있습니다. 별 1~3개는 기업 전체 사업에서 AI·XR에 특화된 정도를 나타내며, 별이 많을수록 특화도가 높습니다. 자료가 부족한 기업은 ‘미확정’, 회원 명부와 연결되지 않은 기업은 ‘명부 연결 미확인’으로 표시합니다.</p>')+
  b('연구 추진체계와 제작진','<p>연구·제작은 AI·XR 얼라이언스 차세대기술전략분과, 운영은 한국가상융합디지털산업협회(MDIA)가 담당합니다. 분과장은 전진수 대표(볼드스텝), 사무국 연구담당자는 남지현 과장입니다. </p><p style="margin-top:8px">제2차 회의 속기록에 등재된 분야 검토위원은 전진수 대표 외 최형욱 대표(라이프스퀘어), 최치원 대표(피앤씨솔루션), 김재혁 대표(레티널), 곽기욱 대표(비햅틱스), 김현배 대표(딥파인), 권오찬 부장(에픽게임즈), 양성빈 팀장·박기주 PM(IITP)입니다. 전체 분과위원과 최종 제작진 표기는 공개 전 확인합니다.</p>')+
  b('조사 결과를 읽을 때','<p>기업 수는 조사 기준에 맞는 공급기업의 수입니다. 시장 규모·점유율·경쟁력을 이 수치로 직접 판단할 수 없습니다. 매핑 확정기업이 없는 분야에도 실제 공급자가 있을 수 있습니다. 국가 미확인 1곳과 공식 소재지 근거 추가 확인 대상 33곳이 있어 국가별 비교 시 주의가 필요합니다.</p>')+
  b('갱신과 향후 활용','<p>기업의 제품·서비스 변경과 분과위원의 정정 의견을 반영해 매핑과 분류 정의를 갱신합니다. 연도별 자료를 축적한 뒤 국내 기업의 강점과 추가 조사가 필요한 분야를 살펴보고 정책 과제를 검토할 예정입니다.</p>')+
  '</div><p class="small" style="margin-top:15px">연구자료　제2차 분과회의 계획·안건자료·속기록, 15-11 r1 통합검증본, 15-12 정적맵 제작기준 및 배치표.</p>';
}
function archive(){
  main.innerHTML=title('Research archive','자료실','연도별 연구 결과와 공개용 데이터 파일을 내려받을 수 있습니다.')+db.archive.map(a=>'<section class="surface"><div class="year"><h2>'+safe(a.year)+'년 연구 결과</h2><span class="status">'+safe(a.status||'검토용')+'</span></div><p class="small" style="margin-bottom:15px">'+safe(a.version)+' · 기준 '+safe(a.date)+'</p><div class="filegrid">'+a.files.map(f=>(f.pending?'<div class="filecard" aria-disabled="true">':'<a download class="filecard" href="'+safe(localPath(f.path))+'">')+'<span class="type">'+safe(f.type)+'</span><h3>'+safe(f.title)+'</h3><p class="small">'+safe(f.description)+'</p><span class="action">'+(f.pending?'공개 대기':'다운로드 ↓')+'</span>'+(f.pending?'</div>':'</a>')).join('')+'</div></section>').join('');
}
function openItem(id,kind,button){
  returnTo=button;const obj=Object.fromEntries(params);go(route,{...obj,detail:id,kind});
}
function closeItem(){
  if(!get('detail'))return;
  replaceParams({detail:'',kind:''});if(dialog.open)dialog.close();if(returnTo?.isConnected)returnTo.focus({preventScroll:true});
}
function profile(){
  const id=get('detail'),kind=get('kind')==='org'?'org':'company',isOrg=kind==='org';const x=(isOrg?org:co).get(id);
  if(!x){if(dialog.open)dialog.close();return}
  const ms=isOrg?x.mappings:acts.get(id);
  const list=a=>a.length?'<ul>'+a.map(v=>'<li>'+safe(v)+'</li>').join('')+'</ul>':'<p class="small">원장에 등록된 정보 없음</p>';
  const source=(u)=>{try{return ext(u,new URL(u).hostname+' ↗')}catch{return ''}};
  const loc=t=>[t.layerName,t.trackName,t.name].join(' › ');
  const cards=ms.map(m=>{const c=cat.get(m.cell);return '<div class="mapping"><a class="link" href="'+asURL('explore',{cell:c.id})+'">'+safe(loc(c))+' ↗</a><div class="pills">'+badge(c.id)+(isOrg?'':badge(m.role))+((isOrg?m.representative:rep.has(x.id+'|'+c.id))?badge('정적맵 수록','rep'):'')+'</div><p>'+safe(isOrg?m.work:m.product)+'</p>'+m.sources.map(source).join(' · ')+'</div>'});
  $('#dLabel').textContent=isOrg?'지원기관 상세정보':'기업 상세정보';
  $('#profile').innerHTML=logo(x,kind)+'<h2 id="detailTitle">'+safe(x.name)+'</h2><p class="small">'+safe(uniq([x.en,...(x.aliases||[])]).join(' · '))+'</p><div class="pills">'+badge(x.country||x.region,x.region==='국내'?'kr':'')+(isOrg?badge('지원기관'):badge(x.member)+badge('특화도 '+x.tier)+(repIds.has(x.id)?badge('정적맵 대표기업','rep'):badge('대표기업 미선정')))+'</div><p class="small">'+safe(x.id)+' · 정보 기준일 '+safe(db.metadata.date)+'</p>'+(x.countryReview?'<p class="small">국가 표기는 원장 기준이며, 공식 소재지 근거를 추가 확인 중입니다.</p>':'')+'<h3>'+(isOrg?'지원 기능':'주요 사업')+'</h3>'+(isOrg?'<p>'+safe(x.work)+'</p>':list(x.business)+'<h3>제품·서비스</h3>'+list(x.products)+(x.tags.length?'<h3>공급 역할 태그</h3><div class="pills">'+x.tags.map(t=>badge(t)).join('')+'</div>':''))+
   '<h3>홈페이지·공식 사업 페이지</h3>'+(x.home?ext(x.home,x.home):'<p class="small">원장에 등록된 주소 없음</p>')+'<h3>산업 분류 위치와 근거</h3>'+cards.join('')+(!isOrg&&x.sources.length?'<h3>기업 근거자료</h3><div class="profileLinks">'+x.sources.map(source).join('')+'</div>':'')+(db.logos[kind+':'+id]?.notice?'<p class="small" style="margin-top:16px">'+safe(db.logos[kind+':'+id].notice)+'</p>':'');
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function render(){
  readRoute();const key=baseKey();if(key!==renderedBase){
    if(dialog.open)dialog.close();if(mapCleanup){mapCleanup();mapCleanup=null}renderedBase=key;
    document.body.dataset.route=route;$('#globalQuery').value='';
    $$('.bar nav a').forEach(a=>{const active=a.getAttribute('href')==='#'+route;a.classList.toggle('current',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    ({map:home,search,explore,taxonomy,about,archive})[route]();document.title=routes[route]+' | '+activeYear+' AI·XR 글로벌 산업 생태계맵';window.scrollTo(0,0);
  }
  if(get('detail'))profile();else if(dialog.open)dialog.close();
}
document.addEventListener('error',e=>{if(e.target.matches?.('.logo img')){e.target.closest('.logo').hidden=true;e.target.remove()}},true);
window.addEventListener('hashchange',()=>{if(db)render()});
$('#globalSearch').onsubmit=e=>{
  e.preventDefault();const q=$('#globalQuery').value.trim();go('search',q?{q}:{});
};
document.addEventListener('error',e=>{
  if(e.target.matches?.('.brand-image')){const tile=e.target.parentElement;e.target.remove();tile.querySelector('span').classList.remove('brand-fallback')}
},true);
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'})};
$('#closeDetail').onclick=closeItem;dialog.addEventListener('cancel',e=>{e.preventDefault();closeItem()});dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeItem()}};
load().then(data=>{db=data;init();render()}).catch(()=>{main.innerHTML='<div class="loaderr"><h2>데이터를 열 수 없습니다</h2><p>ZIP 전체를 압축 해제한 뒤 index.html을 다시 열어 주세요.</p><button class="btn" onclick="location.reload()">다시 불러오기</button></div>'});

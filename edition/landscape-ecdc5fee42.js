'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)), bind=(s,f)=>$(s).onclick=f;
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const item=v=>'<span class="item">'+esc(v)+'</span>', fmt=x=>x.toLocaleString('ko-KR'),norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s·\-_.・,()\/]/g,'');
const unique=l=>Array.from(new Set(l)), count=(n,unit='개사')=>fmt(n)+unit, txt=(s,v)=>$(s).textContent=v;
const {people:P,fields:F,layers:L,places:R,date}=JSON.parse($('#data').textContent), B=JSON.parse($('#media').textContent);
const IDs=Object.keys(P).sort((a,b)=>P[a].name.localeCompare(P[b].name,'ko')), firms=IDs.filter(u=>!P[u].org);
const labels='CDPITVAE',D=document.body, sheet=$('#sheet'),board=$('.board'),poster=$('#poster'),rows=$('#rows'),se=$('#search');
const btn=(a,v,x,c='small',on=null)=>'<button class="'+c+'" data-'+a+'="'+esc(v)+'"'+(on===null?'':' aria-pressed="'+!!on+'"')+'>'+x+'</button>';
const active=(s,a,v)=>all(s).forEach(t=>t.setAttribute('aria-pressed',String(t.dataset[a]===String(v))));
const fieldNames=u=>unique(P[u].fields.map(f=>F[f].name)), style=u=>P[u].org?'sup':P[u].country==='대한민국'?'kor':'foreign';
const tag=f=>btn('field',f,'#'+esc(F[f].name),'tag');
const flag=n=>(B.flags[n]?'<img class="flag" src="'+B.flags[n]+'" alt="">':'')+esc(n);
// Enhance the existing public document. Keep the data, editorial content and
// contact destination in their original source, including for future editions.
function installReader(){
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='edition/reader-9aa1bc5d2f.css';document.head.appendChild(css);
 const finder=$('.finder');finder.id='quick';
 finder.insertAdjacentHTML('beforebegin','<button id="openSearch" aria-label="기업명 검색 열기" aria-controls="quick" aria-expanded="false">'+finder.querySelector('svg').outerHTML+'</button>');
 finder.insertAdjacentHTML('afterend','<button id="runSearch">검색</button><button id="hideSearch" aria-label="검색 닫기">×</button>');
 $('.intro h1').insertAdjacentHTML('afterend','<button id="statInfo" aria-label="집계 기준 보기" aria-expanded="false" aria-controls="statNote">i</button>');
 $('.intro').insertAdjacentHTML('beforeend','<div id="statNote" hidden>배치기업은 이미지맵에 실린 기업을 한 번씩 셉니다. 분야별 배치는 같은 기업이 여러 분야에 실리면 분야마다 한 건씩 셉니다. ◆는 지원기관으로 국내 16곳, 해외 16곳, 국제 7곳입니다. 파란 바탕은 국내, 흰 바탕은 해외·국제를 뜻합니다.</div>');
 board.insertAdjacentHTML('beforebegin','<div id="jumpRail" role="group" aria-label="계층 바로가기"></div>');
 rows.insertAdjacentHTML('beforebegin','<div id="mobileRows" style="display:none"></div>');
 const scopes=attr=>'<div class="scope">'+[0,1].map(i=>btn(attr,i,i?'주요 기업':'전체 기업','scopeButton',!i)).join('')+'</div>';
 const industries=$('#industries');
 industries.insertAdjacentHTML('beforebegin','<div class="worldOptions">'+scopes('scope')+'</div>');
 $('.worldOptions').prepend(industries);
 $('#earthbox').insertAdjacentHTML('beforebegin','<p class="geoNote">본 연구에 수록된 조사기업의 국가·지역별 분포로, 실제 시장 전체의 기업 수 또는 국가별 경쟁력·시장점유율을 뜻하지 않습니다.</p>');
 $('.earth').setAttribute('role','group');
 const note=$('.caveat span').firstChild;
 note.textContent=note.textContent.replace('본 연구의 매핑 확정기업 분포이며 실제 시장 전체의 기업 수와 다릅니다.','기업은 선택한 분야에서 중복을 제외해 집계합니다.');
 $('.cloud').tabIndex=-1;
 $('.cloud').insertAdjacentHTML('afterbegin','<div class="flex" id="worldTags"></div>');
 $('#cq').insertAdjacentHTML('afterend','<button class="small" id="worldSearch">기업 검색에서 보기 →</button>');
 txt('#p1 .pageTop p','계층과 트랙을 고른 뒤 세부분야를 선택해 기업을 확인하세요.');
 $('#s0').insertAdjacentHTML('beforebegin','<button class="small" id="openFilters" aria-expanded="false" aria-controls="s0 s1 s2 s3">필터</button>');
 $('#found').insertAdjacentHTML('afterend',scopes('main'));
 const enquiry=$('#p4 a[href^="mailto:"]').cloneNode(false);
 enquiry.className='enquiry';enquiry.textContent='기업정보 수정·신규 등록 문의 ↗';
 $('#results').before(enquiry);
 const sections={purpose:'제작 배경',framework:'분류체계',mapping:'조사·매핑',companies:'대표기업',direction:'발전 방향',governance:'추진체계'};
 $('.essay').insertAdjacentHTML('beforebegin','<div class="contents" role="group" aria-label="소개 목차">'+
  Object.entries(sections).map(([id,label])=>btn('about',id,label,'chapter')).join('')+'</div>');
 all('.archive article h2').forEach((h,i)=>h.insertAdjacentHTML('afterend','<strong>'+(['전시·회의용 포스터','보고서·백서 수록용','화면 공유·발표 슬라이드용'][i])+'</strong>'));
 css.onload=()=>{$('#mobileRows').style.removeProperty('display');markLayer()};
}
installReader();

// The public map only loads marks for visible cards or an active company profile.
const brandIndex=B.brandIndex, brandFiles=new Map(), markCache=Object.create(null);
function logo(u){
 if (B.logos[u])return '<span class="brandArt"><img class="mark" alt="" decoding="async" src="'+B.logos[u]+'"></span>';
 const info=brandIndex[u];
 return info?'<span class="brandArt" data-brand="'+u+'"></span>':'';
}
function loadMarks(file){
 if(!brandFiles.has(file)) brandFiles.set(file,new Promise(resolve=>{
  const node=document.createElement('script');node.src='edition/'+file;node.async=true;
  node.onload=()=>{node.remove();resolve(true)};
  node.onerror=()=>{node.remove();brandFiles.delete(file);resolve(false)};
  document.head.appendChild(node);
 }));
 return brandFiles.get(file)
}
async function paint(slot){
 if(!slot||!slot.isConnected||slot.childElementCount)return;
 const u=slot.dataset.brand, [file,dark,small]=brandIndex[u];
 if(!markCache[u]&&!await loadMarks(file))return;
 if(!slot.isConnected||!markCache[u]||slot.childElementCount)return;
 const img=new Image();img.alt='';img.decoding='async';img.className='mark'+(small?' siteIcon':'');
 img.title=P[u].name+(small?' 공식 사이트 아이콘':' 로고');
 img.onerror=()=>{slot.textContent='';slot.classList.remove('onDark')};
 img.src=markCache[u];slot.classList.toggle('onDark',!!dark);slot.append(img)
}
const sight='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const row of entries)if(row.isIntersecting){sight.unobserve(row.target);paint(row.target.querySelector('[data-brand]'))}
},{rootMargin:'80px'}):null;
function watchMarks(){
 if(sight)sight.disconnect();
 if($('#results').classList.contains('list'))return;
 all('#results [data-brand]:empty').forEach(s=>{if(sight)sight.observe(s.closest('button'));else paint(s)})
}
function profileMark(){paint($('#profile [data-brand]'))}

const chip=(u,n)=>'<button data-person="'+u+'" class="chip '+style(u)+(P[u].org&&P[u].country==='대한민국'?' domestic':'')+'" title="'+esc(P[u].country)+'" aria-label="'+esc(n||P[u].name)+' · '+esc(P[u].country)+'">'+esc(n||P[u].name)+'</button>';
const list=ids=>ids.map(u=>chip(u)).join(''),idsFor=fields=>unique(fields.flatMap(f=>F[f].members));
const searchBox=document.createElement('div');searchBox.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute';searchBox.innerHTML='<i></i><i></i>';D.appendChild(searchBox);if(searchBox.scrollHeight!==1)D.classList.add('nogap');searchBox.remove();
let view=0,world=false,fp=false,filter='all',zoom=1,idx=-1,hit=[],anchor,el=0,et=0,ef=-1,tl=0,loc='',principal=false,lim=24,cloudLim=48,region='',industries=new Set(),worldIds=[],geoScale=1;
const tracks=[],fieldItems=F.map(()=>[]),searchable={},short={},brief={};
L.forEach((l,a)=>l.tracks.forEach((tr,b)=>{tr.layer=a;tr.pos=b;tr.key=tracks.length;tracks.push(tr);tr.fields.forEach(f=>Object.assign(F[f],{layer:a,tr, members:[]}))}));
R.forEach(([u,f,n],i)=>{fieldItems[f].push(i);(P[u].labels||(P[u].labels=[])).push(n)});
IDs.forEach(u=>{
 let o=P[u];o.fields.forEach(f=>F[f].members.push(u));
 let base=[o.name,o.en,...(o.aliases||[]),...(o.labels||[])].filter(Boolean);
 short[u]=base.map(norm).join('|');
 let business=unique(o.fields.map(f=>F[f].tr.name)),tags=fieldNames(u);
 brief[u]=o.business||(o.org?o.products.join(' · '):business.map(t=>{let sub=unique(o.fields.filter(f=>F[f].tr.name===t).map(f=>F[f].name).filter(n=>n!==t));return t+(sub.length?' — '+sub.join(', '):'')}).join(' / '));
 searchable[u]=short[u]+'|'+[...o.products,...tags,...business,...o.fields.map(f=>L[F[f].layer].name),o.business].map(norm).join('|');
});
function grid(){

 let overlay=[], html='';
 L.forEach((l,a)=>{
  let body='', fields=l.tracks.flatMap(t=>t.fields);
  for(let n=0;n<fields.length;n+=3){
   let row=fields.slice(n,n+3);body+='<div class="trackrow" style="--cols:'+row.length+'">';
   unique(row.map(f=>F[f].tr)).forEach(t=>{
    let fs=row.filter(f=>F[f].tr===t);
    body+='<div class="track" style="--num:'+fs.length+'"><div class="trackTitle">'+btn('trackjump',t.key,esc(t.name),'link')+'</div><div class="fields">';
    fs.forEach(f=>{
     let c=F[f];body+='<div class="field">'+(c.direct?'':'<h4>'+btn('field',f,esc(c.name),'link')+'</h4>')+'<div class="chips">';
     fieldItems[f].forEach(i=>{
      let [u,_,n,x,y,w,h]=R[i];
      body+=chip(u,n).replace('<button ','<button data-pos="'+i+'" ');
      overlay[i]='<button class="point" data-person="'+u+'" data-pos="'+i+'" aria-label="'+esc(c.name+' · '+n)+'" title="'+esc(n)+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"></button>';
     });
     body+=(fieldItems[f].length?'':'<span class="empty">대표기업 미선정</span>')+'</div></div>';
    });body+='</div></div>';
   });body+='</div>';
  }
  html+='<div class="layer layer-'+labels[a]+'"><div class="layerHead" tabindex="-1">'+B.icons[a]+'<div><h3>'+esc(l.name).replace('엔진/','엔진/<wbr>')+'</h3><small>'+esc(l.en)+'</small></div></div><div class="bands">'+body+'</div></div>';
 });
 rows.innerHTML=html;poster.insertAdjacentHTML('beforeend',overlay.join(''));
}
grid();
// Both readers use the same public placements, field keys and labels.
const compact=matchMedia('(max-width:760px)'),mobile=$('#mobileRows'),rail=$('#jumpRail');
const groups=[['기술 기반',0,5],['활용 영역',5,7],['지원',7,8]];

const mapChip=i=>chip(R[i][0],R[i][2]).replace('<button ','<button data-pos="'+i+'" ');
function phoneField(f){
 const entries=fieldItems[f], unit=F[f].support?'기관':'기업';
 const extra=entries.length>6?'<details class="rest"><summary>나머지 '+(entries.length-6)+'곳 보기</summary><div class="chips">'+entries.slice(6).map(mapChip).join('')+'</div></details>':'';
 return '<details class="topic" data-topic="'+f+'"><summary>'+esc(F[f].name)+'</summary><div class="picks"><div class="chips">'+(entries.slice(0,6).map(mapChip).join('')||'대표'+unit+' 미선정')+'</div>'+extra+btn('field',f,'분야 전체 '+unit+' 보기 →','moreField')+'</div></details>';
}
function phoneLayer(l,a){
 const fields=l.tracks.flatMap(t=>t.fields);
 return '<details name="tier" class="tier layer-'+labels[a]+'"><summary>'+B.icons[a]+'<strong>'+esc(l.name)+'</strong><small>'+fields.length+'개 분야</small></summary>'+
 l.tracks.map(t=>'<details class="subtrack" name="track-'+a+'"><summary>'+esc(t.name)+'</summary>'+t.fields.map(phoneField).join('')+'</details>').join('')+'</details>';
}
groups.forEach(([group,start,end])=>{
 const layers=L.slice(start,end);
 rail.insertAdjacentHTML('beforeend','<div><span>'+group+'</span>'+layers.map((l,i)=>btn('seek',start+i,esc(l.name),'seek')).join('')+'</div>');
 mobile.insertAdjacentHTML('beforeend','<div class="family"><div class="familyName">'+group+'</div>'+layers.map((l,i)=>phoneLayer(l,start+i)).join('')+'</div>');
});
const pcLayers=all('#rows .layer'),tiers=all('.tier'),topics=all('.topic'),selectors=all('.seek');
function mobileFilter(state){
 const limited=filter!=='all'||norm(se.value);
 topics.forEach(t=>{
  const f=+t.dataset.topic,visible=fieldItems[f].filter(i=>state[i]);
  t.hidden=!!limited&&!visible.length;
  const more=t.querySelector('.rest');
  if(more){
   const rest=more.querySelectorAll('button:not(:disabled)').length;
   more.hidden=!rest;
   if(rest)more.querySelector('summary').textContent='나머지 '+rest+'곳 보기';
   if(rest&&visible.length<=6)more.open=true;
  }
 });
 all('.subtrack,.tier,.family').forEach(t=>{
  const num=t.querySelectorAll('.topic:not([hidden])').length;
  t.hidden=!num;if(t.matches('.tier'))t.querySelector('small').textContent=num+'개 분야';
 });
 if(filter==='sup'&&!norm(se.value))tiers.at(-1).open=true;
}
function markLayer(){
 if(compact.matches||view||fp||world)return;
 let edge=board.getBoundingClientRect().top+16, current=0;
 pcLayers.forEach((layer,i)=>{if(layer.getBoundingClientRect().top<=edge)current=i});
 if(board.scrollTop+board.clientHeight>=board.scrollHeight-2)current=pcLayers.length-1;
 selectors.forEach((b,i)=>b.setAttribute('aria-current',i===current?'location':'false'));
}
function seekLayer(n){
 const l=pcLayers[n];board.scrollLeft=0;
 board.scrollTop+=l.getBoundingClientRect().top-board.getBoundingClientRect().top;
 l.querySelector('.layerHead').focus({preventScroll:true});markLayer();
 if(rail.getBoundingClientRect().top<head.offsetHeight)rail.scrollIntoView({block:'start'});
}
board.addEventListener('scroll',markLayer,{passive:true});
compact.addEventListener('change',()=>{
 if(fp)fit();else if(!view&&!world){fit();dim();markLayer()}
 toggleQuick(false);
});
mobile.addEventListener('click',e=>{
 const s=e.target.closest('summary');if(!s||s.parentElement.open)return;
 requestAnimationFrame(()=>{if(s.getBoundingClientRect().top<head.offsetHeight)s.scrollIntoView({block:'start'})});
});

const nodes=all('[data-pos]');
function signs(){
 $('#findResults').hidden=!norm(se.value)||world||view!==0;
 $('#findResults').innerHTML=(hit.length?count(unique(hit.map(i=>R[i][0])).length,'개 기업·기관')+' · '+(idx<0?hit.length+'개 위치':(idx+1)+' / '+hit.length+' 위치')+btn('step',-1,'이전')+btn('step',1,'다음'):'일치하는 위치가 없습니다.')+btn('extend',1,'전체 기업 검색')+btn('clear',1,'지우기');
}
function dim(){
 let q=norm(se.value);idx=-1;hit=[];rows.classList.toggle('narrowed',!!q||filter!=='all');
 let state=R.map(([u],i)=>{let m=(filter==='all'||filter===style(u))&&(!q||searchable[u].includes(q));if(q&&m)hit.push(i);return m});
 nodes.forEach(b=>{let m=state[b.dataset.pos];b.classList.toggle('dim',!m);b.classList.toggle('hit',!!q&&m);b.classList.remove('current'); b.disabled=!m});
 if(compact.matches)mobileFilter(state);
 if(!compact.matches)markLayer();
 signs();
}
function move(d){
 if(!hit.length)return;
 idx=(idx<0?(d===1?0:hit.length-1):(idx+d+hit.length)%hit.length);
 all('.current').forEach(b=>b.classList.remove('current'));let b=$( (fp?'#poster':compact.matches?'#mobileRows':'#rows')+' [data-pos="'+hit[idx]+'"]');
 b.classList.add('current');
 if(!fp&&compact.matches){
  let target=b.parentElement;while(target!==board){if(target.matches('details'))target.open=true;target=target.parentElement}
  b.scrollIntoView({block:'center'});signs();return;
 }
 let p=b.getBoundingClientRect(),a=board.getBoundingClientRect();board.scrollLeft+=p.left+p.width/2-a.left-a.width/2;board.scrollTop+=p.top+p.height/2-a.top-a.height/2;signs();
}
function scale(v){
 zoom=Math.max(fp?.02:.75,Math.min(fp?1.8:2.5,v));
 let x=(board.scrollLeft+board.clientWidth/2)/(board.scrollWidth||1),y=(board.scrollTop+board.clientHeight/2)/(board.scrollHeight||1);
 rows.style.zoom=fp?'1':zoom;rows.style.width=zoom>1?board.clientWidth+'px':100/zoom+'%';
 poster.style.width=5960*zoom+'px';txt('#scale',Math.round(zoom*100)+'%');
 board.scrollLeft=x*board.scrollWidth-board.clientWidth/2;board.scrollTop=y*board.scrollHeight-board.clientHeight/2;
}
function fit(){scale(fp?Math.min((board.clientWidth-2)/5960,(board.clientHeight-2)/4210):1);board.scrollTop=board.scrollLeft=0}
function mode(){fp=!fp;D.classList.toggle('posterMode',fp);if(!fp&&compact.matches&&D.classList.contains('expandedMap'))full();rows.hidden=fp;poster.hidden=!fp;txt('#mode',fp?'분야별 보기':'포스터 보기');fit();if(hit.length){idx=-1;move(1)}else markLayer()}
bind('#mode',mode);bind('#minus',()=>scale(zoom/1.25));bind('#plus',()=>scale(zoom*1.25));bind('#scale',()=>scale(1));bind('#fit',fit);
function full(){D.classList.toggle('expandedMap');let yes=D.classList.contains('expandedMap');$('#full').setAttribute('aria-pressed',yes);$('#full').setAttribute('aria-label',yes?'전체화면 닫기':'전체화면');txt('#full',yes?'×':'⛶');if(fp)fit()}
bind('#full',full);
function drag(box,enabled){
 let start,dragging=false;
 box.addEventListener('pointerdown',e=>{if(e.button||e.pointerType==='touch'||!enabled())return;dragging=false;start=[e.clientX,e.clientY,box.scrollLeft,box.scrollTop]});
 box.addEventListener('pointermove',e=>{if(!start)return;let x=e.clientX-start[0],y=e.clientY-start[1];if(Math.abs(x)+Math.abs(y)>6){dragging=true;if(box.hasPointerCapture&&e.isTrusted)box.setPointerCapture(e.pointerId);box.scrollLeft=start[2]-x;box.scrollTop=start[3]-y}});
 ['pointerup','pointercancel','pointerleave'].forEach(k=>box.addEventListener(k,()=>{start=null;setTimeout(()=>dragging=false,80)}));
 box.addEventListener('click',e=>{if(dragging){e.preventDefault();e.stopPropagation()}},true);
}
drag(board,()=>fp||!compact.matches);drag($('#earthbox'),()=>geoScale>1);
function changeTab(on){
 world=on;D.dataset.view=on?'world':'map';active('.switch','page',D.dataset.view);signs();
 if(world){if(D.classList.contains('expandedMap'))full();renderWorld(false)}else if(fp)fit();else markLayer();
}
function navigation(n,top=true){
 view=Number(n);closeMenu();toggleQuick(false);if(D.classList.contains('expandedMap'))full();
 for(let i=0;i<6;i++)$('#p'+i).hidden=i!==view;
 all('nav button').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.viewto)===view?'page':'false'));
 if(view===1||view===3)explore();if(view===2)results();
 if(view===0){changeTab(false);dim();requestAnimationFrame(markLayer)}signs();
 if(top)pushView();
 if(top){window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
}
function explore(){
 let tax=view===3,root='#p'+view+' ',pane=$(root+'.pane'),n=tax?tl:el,l=L[n],org=n===7,unit=org?'곳':'개사';
 active(root+'.side button','jump',n);
 let title='<div class="group layer-'+labels[n]+'">'+B.icons[n]+'<h2>'+esc(l.name)+'</h2></div>';
 if(tax){
  pane.innerHTML=title+l.tracks.map((tr,i)=>'<details '+(i===0?'open':'')+'><summary>'+esc(tr.name)+'</summary>'+tr.fields.map(f=>'<div class="def">'+(F[f].direct?'':'<h3>'+esc(F[f].name)+'</h3>')+'<p>'+esc(F[f].description)+'</p>'+btn('field',f,org?'기관 보기 ›':'기업 보기 ›','link')+'</div>').join('')+'</details>').join('');return;
 }
 const tr=l.tracks[et],fs=tr.fields,ar=ef===-1?fs:[ef];
 const eligible=f=>principal?fieldItems[f].map(i=>R[i][0]):F[f].members;
 const options=unique(ar.flatMap(eligible).map(u=>P[u].country)).sort((a,b)=>a.localeCompare(b,'ko'));
 if(!options.includes(loc))loc='';
 const visible=f=>eligible(f).filter(u=>!loc||P[u].country===loc);
 const nShow=unique(ar.flatMap(visible)).length;
 const actions=(ef>=0?btn('drop-explore','field',esc(F[ef].name)+' ×','tag'):'')+
 (loc?btn('drop-explore','country',esc(loc)+' ×','tag'):'');
 pane.innerHTML=title.replace('<h2>','<h2 tabindex="-1">')+
 '<div class="tracktabs flex" role="group" aria-label="트랙">'+l.tracks.map((t,i)=>btn('track',i,esc(t.name),'small',i===et)).join('')+'</div>'+
 (fs.length>1?'<div class="flex fieldtabs" role="group" aria-label="세부분야">'+btn('cat',-1,'전체 분야','small',ef===-1)+fs.map(f=>btn('cat',f,esc(F[f].name)+' <b>'+eligible(f).length+'</b>','small',ef===f)).join('')+'</div>':'')+
 '<div class="flex sticky"><strong aria-live="polite">'+count(nShow,unit)+'</strong><select id="ec" aria-label="국가 선택"><option value="">모든 국가·지역</option>'+options.map(o=>'<option '+(loc===o?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>'+[0,1].map(i=>btn('major',i,(i?'주요 ':'전체 ')+(org?'기관':'기업'),'small',!!i===principal)).join('')+'</div>'+
 (actions||principal?'<div class="flex exploreChips">'+actions+btn('drop-explore','all','조건 초기화','link')+'</div>':'')+
 ar.map(f=>'<article class="strip"><h3>'+esc(F[f].name)+' <small>'+count(visible(f).length,unit)+'</small></h3><div class="chips">'+(list(visible(f))||(principal&&!fieldItems[f].length?'대표기업 미선정':'선택한 조건에 해당하는 결과가 없습니다.'))+'</div></article>').join('');
 $('#ec').onchange=e=>{loc=e.target.value;explore();$('#ec').focus({preventScroll:true})};
}

function jump(a,t=0,f=-1){el=a;et=t;ef=f;loc='';principal=false;navigation(1)}
function goField(f){let c=F[f];jump(c.layer,c.tr.pos,f)}
function options(i,arr){
 let s=$('#s'+i),v=s.value;s.options.length=1;arr.forEach(([x,y])=>s.add(new Option(y,String(x))));if(arr.some(([x])=>String(x)===v))s.value=v;
}
let searchMain=false,worldMain=false,searchLayers=new Set();
const searchFields=all('.bar select');
function matches(u,layers,t,c,major){
 return P[u].fields.some(f=>(!layers.size||layers.has(F[f].layer))&&
  (t===''||F[f].tr.key===+t)&&(c===''||f===+c)&&(!major||fieldItems[f].some(i=>R[i][0]===u)));
}
const sortedCountries=unique(firms.map(u=>P[u].country)).sort((a,b)=>a.localeCompare(b,'ko'));
function dependency(){
 const [country,a,t,c]=searchFields;
 const layers=a.value!==''?new Set([+a.value]):searchLayers;
 const ts=tracks.filter(tr=>tr.layer!==7&&(!layers.size||layers.has(tr.layer)));
 options(2,ts.map(tr=>[tr.key,tr.name]));
 options(3,ts.filter(tr=>!t.value||tr.key===+t.value).flatMap(tr=>tr.fields).map(f=>[f,F[f].name]));
 const valid=new Set(firms.filter(u=>matches(u,layers,t.value,c.value,searchMain)).map(u=>P[u].country));
 options(0,sortedCountries.filter(n=>valid.has(n)).map(n=>[n,n]));
}
options(1,L.slice(0,-1).map((l,a)=>[a,l.name]));dependency();
searchFields.forEach((s,i)=>s.onchange=()=>{
 if(i===1){searchLayers.clear();$('#s2').value=''}
 if(i===1||i===2)$('#s3').value='';
 dependency();results();
});
function results(more=false){
 const q=norm($('#sq').value),[country,a,t,c]=searchFields.map(s=>s.value);
 const layers=a!==''?new Set([+a]):searchLayers;
 const arr=firms.filter(u=>(!q||searchable[u].includes(q))&&(!country||P[u].country===country)&&matches(u,layers,t,c,searchMain));
 if(!more)lim=24;
 active('#p2 .scope [data-main]','main',+searchMain);
 txt('#found',count(arr.length));
 $('#conditions').innerHTML=all('.bar input,.bar select').filter(s=>s.value).map(s=>btn('remove',s.id,esc(s.tagName==='INPUT'?s.value:s.selectedOptions[0].text)+' ×','tag')).join('')+
 [...searchLayers].map(i=>btn('drop',i,esc(L[i].name)+' ×','tag')).join('')+(searchMain?btn('main',0,'주요 기업 ×','tag'):'');
 const cards=arr.slice(more?$('#results').children.length:0,lim).map(u=>{
  let o=P[u],tags=o.fields.slice(0,3),left=o.fields.length-tags.length;
  const alt=o.en||profileAlternates.get(u);
  return '<article><button data-person="'+u+'" class="card">'+logo(u)+'<strong>'+esc(o.name)+(alt&&norm(alt)!==norm(o.name)?'<small>'+esc(alt)+'</small>':'')+'</strong><span class="country">'+flag(o.country)+'</span><span class="brief">'+esc(o.business||o.products.slice(0,2).join(' · ')||brief[u])+'</span></button><div class="tags">'+tags.map(tag).join('')+(left?btn('person',u,'+'+left,'tag'):'')+'</div></article>';
 }).join('');
 if(more)$('#results').insertAdjacentHTML('beforeend',cards);
 else $('#results').innerHTML=cards||'<p class="none">일치하는 기업이 없습니다. 검색어를 바꾸거나 조건을 해제하세요.</p>';
 $('#more').hidden=lim>=arr.length;watchMarks();
}
function searchState(q='',country='',layers=[],major=false,track='',field=''){
 $('#sq').value=q;searchMain=major;
 searchLayers=new Set(layers.length>1?layers:[]);
 $('#s1').value=layers.length===1?String(layers[0]):'';
 $('#s2').value='';$('#s3').value='';dependency();
 if(track!==''){$('#s2').value=track;dependency()}
 if(field!==''){$('#s3').value=field;dependency()}
 $('#s0').value=country;
}
function clearSearch(v=''){searchState(v);results()}
bind('#openFilters',()=>$('#openFilters').setAttribute('aria-expanded',$('.bar').classList.toggle('showFilters')));
bind('#reset',()=>{se.value='';clearSearch()});
bind('#more',()=>{lim+=24;results(true)});
$('#sq').oninput=()=>{se.value='';results()};
function extend(){
 searchState(se.value);navigation(2);$('#sq').focus({preventScroll:true});
}
bind('#worldSearch',()=>{
 searchState($('#cq').value,region,[...industries],worldMain);
 navigation(2);
});
se.oninput=()=>{if(view===0&&!world)dim();else if(view===2){$('#sq').value=se.value;results()}};
function runFind(back=false){if(!view&&!world&&hit.length){move(back?-1:1);se.blur()}else extend()}
se.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)runFind(e.shiftKey)};

const lands=all('[data-land]').filter(x=>x.dataset.land),notes=all('[data-place]'),box=$('#earthbox'),earth=$('.earth'),tt=$('#tooltip');
const geoNames=new Set(lands.map(x=>x.dataset.land));
function gzoom(s,country=''){
 geoScale=Math.max(1,Math.min(7,s));
 let x=.5,y=.5,shape=lands.find(x=>x.dataset.land===country),mark=notes.find(x=>x.dataset.place===country);
 if(shape){
  let b=shape.getBBox();x=(mark?+mark.dataset.x:b.x+b.width/2)/980;y=(mark?+mark.dataset.y:b.y+b.height/2)/430;
 }else if(!country&&s>1){x=(box.scrollLeft+box.clientWidth/2)/(box.scrollWidth||1);y=(box.scrollTop+box.clientHeight/2)/(box.scrollHeight||1)}
 earth.style.width=(geoScale*100)+'%';earth.style.height=geoScale*100+'%';
 box.classList.toggle('magnified',geoScale>1);box.scrollLeft=box.scrollWidth*x-box.clientWidth/2;box.scrollTop=box.scrollHeight*y-box.clientHeight/2;
}
function pick(country,reset=true){
 region=country;if(reset){cloudLim=48;$('#cq').value=''}tt.hidden=true;
 if(!compact.matches&&country&&geoNames.has(region))gzoom(2.25,region);else gzoom(1);
 all('#ranks [data-region]').forEach(t=>t.setAttribute('aria-pressed',t.dataset.region===region));
 for(const p of [...lands,...notes]){
  const chosen=region===(p.dataset.land||p.dataset.place);
  p.classList.toggle('chosen',chosen);if(p.hasAttribute('role'))p.setAttribute('aria-pressed',chosen);
 }
 $('#worldTags').innerHTML=(region?btn('region','',esc(region)+' ×','tag'):'<span>전체 국가·지역</span>')+
  (industries.size?[...industries].map(i=>btn('ind',i,esc(L[i].name)+' ×','tag')).join(''):'<span>전체 산업</span>')+
  (worldMain?btn('scope',0,'주요 기업 ×','tag'):'<span>전체 기업</span>');
 cloud();if(region){$('#names').classList.remove('reveal');void $('#names').offsetWidth;$('#names').classList.add('reveal')}
}
function cloud(){
 let q=norm($('#cq').value),m=worldIds.filter(u=>(!region||P[u].country===region)&&(!q||searchable[u].includes(q)));
 txt('#cloudTitle',(region||'전체 기업')+' · '+count(m.length));
 $('#names').innerHTML=list(m.slice(0,cloudLim))||'검색 결과가 없습니다.';$('#cmore').hidden=m.length<=cloudLim;
}
function renderWorld(reset=true){
 active('.worldOptions [data-scope]','scope',+worldMain);
 $('#industries').innerHTML=btn('ind','all','전체 산업','small',industries.size===0)+L.slice(0,-1).map((l,a)=>btn('ind',a,esc(l.name),'small',industries.has(a))).join('');
 worldIds=firms.filter(u=>matches(u,industries,'','',worldMain));
 let cc={};worldIds.forEach(u=>{let n=P[u].country;cc[n]=(cc[n]||0)+1});
 let sorted=Object.entries(cc).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko'));
 txt('#extras',worldIds.filter(u=>!geoNames.has(P[u].country)).length);
 txt('#byN span','국내 '+count(cc['대한민국']||0)+'  ·  해외 '+count(worldIds.length-(cc['대한민국']||0)));
 lands.forEach(p=>{let n=p.dataset.land,v=cc[n]||0;
  p.setAttribute('fill',B.colors[v>=100?4:v>=50?3:v>=10?2:v?1:0]);p.dataset.tip=n+' · '+count(v);p.style.cursor=v?'pointer':'default';let t=p.querySelector('title');if(t)t.remove();
 });
 notes.forEach(g=>{let n=g.dataset.place;g.style.visibility=cc[n]?'visible':'hidden';g.querySelector('tspan').textContent=cc[n]||0;g.dataset.tip=n+' · '+count(cc[n]||0)});
 $('#ranks').innerHTML=btn('region','','전체 보기 · '+count(worldIds.length),'link')+sorted.map(([n,v],i)=>btn('region',n,'<span>'+String(i+1).padStart(2,'0')+'</span><b>'+esc(n)+'</b><em><i style="width:'+100*v/sorted[0][1]+'%"></i></em><strong>'+fmt(v)+'</strong>','ranking')).join('');
 const seen=new Set();
 for(const p of lands){
  let n=p.dataset.land;
  let access=cc[n]&&!seen.has(n);
  p.setAttribute('tabindex',access?'0':'-1');
  if(access){seen.add(n);p.setAttribute('role','button');p.setAttribute('aria-label',p.dataset.tip)}
  else {p.removeAttribute('role');p.removeAttribute('aria-pressed');p.removeAttribute('aria-label')}
 }
 pick(cc[region]?region:'',reset);
 if(region)revealRank();
 
}
earth.addEventListener('pointermove',e=>{
 let t=e.target.closest('[data-tip]');tt.hidden=!t||e.pointerType==='touch';
 if(!tt.hidden){tt.textContent=t.dataset.tip;tt.style.left=Math.min(window.innerWidth-164,e.clientX+10)+'px';tt.style.top=e.clientY-48+'px'}
});
function revealRank(){
 const row=$('#ranks [aria-pressed=true]'),ranks=$('#ranks');
 if(row)ranks.scrollTop+=row.getBoundingClientRect().top-ranks.getBoundingClientRect().top-6;
}
function selectCountry(n){
 pick(n&&region===n?'':n);revealRank();
 if(region){const panel=$('.cloud');panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'})}
}
earth.onpointerleave=()=>tt.hidden=true;
earth.onclick=e=>{
 const t=e.target.closest('[data-tip]');if(!t)return;
 const n=t.dataset.place||t.dataset.land;if(worldIds.some(u=>P[u].country===n))selectCountry(n);
};
earth.onkeydown=e=>{
 if(['Enter',' '].includes(e.key)&&e.target.matches('[data-land][role=button]')){
  e.preventDefault();selectCountry(e.target.dataset.land);
 }
};
$('#cq').oninput=()=>{cloudLim=48;cloud()};bind('#cmore',()=>{cloudLim+=48;cloud()});
bind('#gplus',()=>gzoom(geoScale*1.4,region));bind('#gminus',()=>gzoom(geoScale/1.4,region));bind('#gfit',()=>gzoom(1));bind('#resetWorld',()=>{industries.clear();region='';worldMain=false;renderWorld();$('#ranks').scrollTop=0});
const outbound=(url,label,c)=>/^https?:\/\//i.test(url)?'<a class="'+c+'" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+label+B.link+'</a>':'';
// Only checked company names from public aliases and map labels are eligible.
// Product names, search keywords and annotations must never become headings.
const profileAlternates=new Map([["273cfe12e2d3a","Naotech Co., Ltd."],
 ["1e2af3819b5dd","MCNEX CO., LTD."],
 ["a887b75d7986b","카네비모빌리티"],
 ["3ac00c4b0cf4c","피지컬 인텔리전스"],
 ["0f1632540f926","스태빌리티 AI"],
 ["dc13921943b2d","로보콘"],
 ["a39502a2ac072","네이버"],
 ["c622f7eec26df","디토닉"],
 ["66ccd3bbc6d42","넥스터"],
 ["19de49e259b55","카이"],
 ["9a456711fe4d1","포텐랩"],
 ["2d0d89c0333bd","엑스레이트"],
 ["67cb94183f65d","VISOL Inc."],
 ["7854fc4477c4c","제로모션"],
 ["7d99f2ac8475e","이즈소프트"],
 ["ecc6f0179617e","넥스페이스"],
 ["9ecfe29937793","피씨엔"],
 ["91cdcf81a2707","케이엘큐브"],
 ["4b6eee1104602","루미플로"],
 ["2f107953f1cc2","메타버즈"],
 ["f9ff30a109a52","팝스라인"],
 ["ff7aab1f94afb","팀브이브이"],
 ["2df8bfe6efb44","비빔블"],
 ["f8d461766d1d3","스콘"],
 ["ec91a70b68d05","스튜디오이온"],
 ["5e4fba60b92b9","뷰런테크놀로지"],
 ["6cf605ac5a6d0","펀잇"],
 ["d5c45a95af31b","서울로보틱스"],
 ["dfeecb1910db9","Everybot mobility Co., Ltd."],
 ["cc8def05a82dd","화이트폭스"],
 ["dbf685aedf6fd","Gaon Platform Co., Ltd."],
 ["3cbc8870b7ec7","Aetherion Co., Ltd."],
 ["ee437a27c3f49","딥핑소스"],
 ["dfc551f445b69","딥노이드"],
 ["ae5f784ff4e4e","엑스모"],
 ["f37edc5a43bc7","뷰노"],
 ["47b1d07f8f42f","와이매틱스"],
 ["6ef5586547e70","부룸스"],
 ["0e2fb06034dcc","큐픽스"],
 ["ab2c183fc6b19","메타모션"],
 ["1ed47079ff00b","AR Technology Co., Ltd."],
 ["04438c5a536fd","커니버스"],
 ["c3ce8ac771ea3","인실리코"],
 ["9a0210050eb74","쓰리디뱅크"],
 ["7bf7db424d6f3","Everybot Inc."],
 ["9daa674d78098","피오유엘"],
 ["75f6fa72d5548","Near Solution Co., Ltd."],
 ["a1bf2854491a4","큐레아"],
 ["444c6e31ada04","오토노머스에이투지"],
 ["0128aa28bb9be","에이아이매틱스"],
 ["fe993a62f229f","부강테크"],
 ["a68356fbdb96a","브이알 에이포인트"],
 ["af6fba55df0d2","MORAI"]]);
// Keep the verified alternate-name list shared by the profile and both searches.
for(const [u,alias] of profileAlternates)if(P[u])searchable[u]+='|'+norm(alias);
function businessAreas(o){
 const covered=unique(o.fields.map(f=>F[f].tr));
 const groups=covered.map(t=>{
  const fs=o.fields.filter(f=>F[f].tr===t);
  return '<div class="business"><strong>'+esc(L[t.layer].name)+'</strong><span> › '+esc(t.name)+'</span><div class="tags">'+fs.map(tag).join('')+'</div></div>';
 });
 return groups.slice(0,2).join('')+(groups.length>2?'<details class="allBusiness"><summary>나머지 사업 분야 '+(groups.length-2)+'개</summary>'+groups.slice(2).join('')+'</details>':'');
}
function peers(u){
 const set=new Set(P[u].fields.flatMap(f=>F[f].members));set.delete(u);
 const ids=Array.from(set).filter(k=>!P[k].org).sort((a,b)=>P[a].name.localeCompare(P[b].name,'ko'));
 if(!ids.length)return '<p>같은 세부분야에 수록된 다른 기업이 없습니다.</p>';
 return '<p>세부분야가 하나 이상 같은 '+count(ids.length)+' · 가나다순</p><div class="chips">'+list(ids.slice(0,5))+'</div>'+
 (ids.length>5?'<details class="morePeers"><summary>나머지 '+count(ids.length-5)+' 보기</summary><div class="chips">'+list(ids.slice(5))+'</div></details>':'');
}
function newsItem(n){
 const info=[n.date,n.source].filter(Boolean).map(esc).join(' · ');
 const title='<div>'+esc(n.headline||n.source||'원문 보기')+(info?'<small>'+info+'</small>':'')+'</div>';
 return outbound(n.url,title,'news')||'<div class="news">'+title+'</div>';
}
let depth=0;

function profileTitle(u,o){
 const name=o.name.trim(),other=(o.en||profileAlternates.get(u)||'').trim();
 const distinct=other&&norm(other)!==norm(name);
 if(o.org)return '<h2 id="co">'+esc(name+(distinct?' · '+other:''))+'</h2>';
 const lang=t=>/[가-힣]/.test(t)?'ko':'en';
 const lines=[name];
 if(distinct&&!name.endsWith('('+other+')'))lines.push(other);
 const firstLanguage=o.country==='대한민국'?'ko':'en';
 if(lines.length===2&&lang(name)!==firstLanguage&&lang(other)===firstLanguage)lines.reverse();
 return '<h2 id="co" class="companyTitle">'+lines.map(t=>'<span lang="'+lang(t)+'">'+esc(t)+'</span>').join(' ')+'</h2>';
}
function show(u,b){
 let o=P[u];if(!sheet.open)anchor=b;
 if(u==='719e525ddaf52')o=Object.assign({},o,{home:'https://www.naverlabs.com/contact'});
 txt('.sheetTop span',o.org?'기관 정보':'기업 정보');
 const news=(o.news||[]).map(newsItem).join('');
 const home=outbound(o.home,u==='719e525ddaf52'?'네이버랩스 유럽 공식 안내':o.home?.includes('apps.apple.com')?'공식 앱 페이지':/^https:\/\/(startups\.koraia\.org|www\.sw\.or\.kr|www\.kmcc\.go\.kr)\//.test(o.home)?'공식 기업 소개':o.home?.includes('aihunmin-edu.t3q.ai')?'공식 서비스':o.home?.includes('committee.tta.or.kr')?'기관 소개':'공식 홈페이지','site');
 if(!restoring){
  if(sheet.open){history.replaceState({...history.state,top:sheet.scrollTop},'');depth++}
  else {depth=1;remember()}
  history.pushState({aixr:true,person:u,depth,top:0},'');
 }

 $('#previousCompany').hidden=depth<=1;
 $('#profile').innerHTML=logo(u)+profileTitle(u,o)+'<div class="country">'+flag(o.country)+'</div>'+
 (home||'<p class="nohome">확인된 공식 홈페이지가 없습니다.</p>')+
 '<h3>'+(o.org?'주요 활동':'주요 사업')+'</h3>'+
 (o.business||o.org?'<p>'+esc(brief[u])+'</p>':'')+businessAreas(o)+
 (!o.org&&o.products.length?'<h3>제품·서비스</h3><div class="chips">'+o.products.map(item).join('')+'</div>':'')+
 (!o.org?'<h3>동일 분야 기업</h3>'+peers(u):'')+
 '<h3>최신 기업동향</h3>'+(news||'<p>최신 기업동향은 순차적으로 업데이트됩니다.</p>')+
 '<p class="asof">'+date+' 기준'+(o.trademark?'<br>'+esc(o.trademark):'')+'</p>';
 if(!sheet.open)sheet.showModal();
 profileMark();sheet.scrollTop=0;D.classList.add('locked');$('#close').focus({preventScroll:true});
}

function dismiss(back=true){
 if(!sheet.open)return;
 if(back&&history.state?.aixr){history.go(-depth);return}
 sheet.close();D.classList.remove('locked');
 if(anchor?.isConnected)anchor.focus({preventScroll:true});

}
bind('#close',()=>dismiss());sheet.oncancel=e=>{e.preventDefault();dismiss()};
sheet.onclick=e=>{if(e.target!==sheet)return;let b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()};
const head=$('header'),mega=$('#mega'),menu=$('#menu');
$('#close').insertAdjacentHTML('beforebegin','<button id="previousCompany" hidden>‹ 이전 기업</button>');
bind('#previousCompany',()=>history.back());
function toggleQuick(on){
 head.classList.toggle('quick',on);
 $('#openSearch').setAttribute('aria-expanded',on);
 if(on){closeMenu();se.focus()}
}
bind('#openSearch',()=>toggleQuick(true));
bind('#runSearch',()=>runFind());
bind('#hideSearch',()=>{se.value='';dim();toggleQuick(false);$('#openSearch').focus()});
function explain(on){
 $('#statInfo').setAttribute('aria-expanded',on);$('#statNote').hidden=!on;
}
bind('#statInfo',()=>explain($('#statNote').hidden));
document.addEventListener('click',e=>{if(!e.target.closest('#statNote,#statInfo'))explain(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')explain(false)});

function closeMenu(){menu.setAttribute('aria-label','메뉴');head.classList.remove('expanded');menu.setAttribute('aria-expanded','false');mega.hidden=true}
menu.onclick=()=>{const on=head.classList.toggle('expanded');menu.setAttribute('aria-expanded',String(on));menu.setAttribute('aria-label',on?'메뉴 닫기':'메뉴')};
$('nav [data-viewto="1"]').onmouseenter=()=>{if(innerWidth>995)mega.hidden=false};
head.onmouseleave=()=>mega.hidden=true;
head.onfocusout=e=>{if(e.relatedTarget&&!head.contains(e.relatedTarget))closeMenu()};
all('nav [data-viewto]:not([data-viewto="1"])').forEach(b=>b.onmouseenter=()=>mega.hidden=true);
$('.finder').onmouseenter=()=>mega.hidden=true;
document.addEventListener('click',e=>{
 if(!head.contains(e.target))closeMenu();let b=e.target.closest('button');if(!b)return;let a=b.dataset;
 if(a.person)return show(a.person,b);
 if(a.field!==undefined){
  const f=+a.field;
  if(sheet.open){window.addEventListener('popstate',()=>setTimeout(()=>goField(f),0),{once:true});dismiss()}
  else goField(f);
  return;
 }
 if(a.trackjump!==undefined){const tr=tracks[+a.trackjump];jump(tr.layer,tr.pos);return}
 if(a.seek!==undefined)return seekLayer(+a.seek);
 if(a.about){
  const h=$('#ab-'+a.about);h.focus({preventScroll:true});h.scrollIntoView({block:'start'});return;
 }
 if(a.main!==undefined){searchMain=!!+a.main;dependency();results();return}
 if(a.scope!==undefined){worldMain=!!+a.scope;renderWorld(false);return}
 if(a.drop!==undefined){searchLayers.delete(+a.drop);dependency();results();return}
 if(a.dropExplore){
  if(a.dropExplore==='field')ef=-1;
  if(a.dropExplore==='country')loc='';
  if(a.dropExplore==='all'){ef=-1;principal=false;loc=''}
  explore();$('#p1 .pane h2').focus();return;
 }
 if(a.viewto!==undefined){if(b.classList.contains('logo')){se.value='';filter='all';active('#filters button','f',filter);dim();if(fp)mode();all('#mobileRows details[open]').forEach(d=>d.open=false);fit()}navigation(a.viewto);if(b.classList.contains('logo'))fit();return}
 if(a.jump!==undefined){
  all('.side').forEach(x=>x.classList.remove('open'));all('.sideOpen').forEach(x=>x.setAttribute('aria-expanded','false'));
  if(b.closest('#p3')){tl=+a.jump;navigation(3)}else jump(+a.jump);return;
 }
 if(b.matches('.sideOpen'))b.setAttribute('aria-expanded',b.nextElementSibling.classList.toggle('open'));
 if(a.f){filter=a.f;active('#filters button','f',filter);dim();if(filter==='sup'&&!fp&&!compact.matches)seekLayer(7);else if(!fp&&!compact.matches&&filter!=='all'&&selectors[7].getAttribute('aria-current')==='location')seekLayer(0)}
 if(a.page){if(world===(a.page==='world'))return;changeTab(a.page==='world');pushView()}
 if(a.step)move(+a.step);if(a.extend)extend();if(a.clear){se.value='';dim();se.focus({preventScroll:true})}
 if(a.track||a.cat||a.major){if(a.track){et=+a.track;ef=-1;loc=''}if(a.cat)ef=+a.cat;if(a.major)principal=!!+a.major;explore();let k=a.track?'track':a.cat?'cat':'major';let b2=$('[data-'+k+'="'+a[k]+'"]');if(b2)b2.focus({preventScroll:true})}
 if(a.list){$('#results').classList.toggle('list',!!+a.list);active('[data-list]','list',a.list);watchMarks()}
 if(a.remove){
  const c=$('#'+a.remove);c.value='';dependency();results();$('#sq').focus({preventScroll:true});
 }
 if(a.ind){
  if(a.ind==='all')industries.clear();else if(industries.has(+a.ind))industries.delete(+a.ind);else industries.add(+a.ind);
  renderWorld(false);$('#industries [data-ind="'+a.ind+'"]').focus({preventScroll:true})
 }
 if(a.region!==undefined)selectCountry(a.region);
});
document.addEventListener('keydown',e=>{
 if(sheet.open)return;
 if(e.key==='Escape'){if(head.classList.contains('quick')){toggleQuick(false);$('#openSearch').focus();return}if(head.classList.contains('expanded'))menu.focus();if(D.classList.contains('expandedMap'))full();closeMenu()}
 if(e.key==='/'&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();toggleQuick(true);se.focus()}
});
bind('#up',()=>window.scrollTo(0,0));
window.addEventListener('scroll',()=>head.classList.toggle('raised',scrollY>22),{passive:true});
if('IntersectionObserver' in window){let watch=new IntersectionObserver(entries=>entries.forEach(en=>{if(en.isIntersecting){en.target.classList.add('reveal');watch.unobserve(en.target)}}));all('.essay article').forEach(el=>watch.observe(el))}
const routes=['map','explore','search','taxonomy','about','archive'];
function route(){
 const [part,q]=location.hash.slice(1).split('?'),page=routes.indexOf(part),args=new URLSearchParams(q||'');
 if(page===1){el=Math.max(0,labels.indexOf(args.get('layer')||''));et=0;ef=-1}
 if(page===2&&args.has('q'))clearSearch(args.get('q'));
 navigation(Math.max(0,page),false)
}
// Restore the reader and its filters when returning from another page.
// Opening a profile leaves the list DOM in place, including loaded pages and focus.
let restoring=false,skipHash=false;
if('scrollRestoration' in history)history.scrollRestoration='manual';
function snapshot(){
 const [country,a,t,c]=searchFields.map(s=>s.value);
 return {page:view,world,filter,fp,zoom,term:se.value,query:$('#sq').value,
  country,layers:a===''?[...searchLayers]:[+a],t,c,searchMain,lim,list:$('#results').classList.contains('list'),
  el,et,ef,tl,loc,principal,region,worldMain,industries:[...industries],cloudLim,within:$('#cq').value,
  boardY:board.scrollTop,boardX:board.scrollLeft,y:scrollY,rank:$('#ranks').scrollTop,
  phone:all('#mobileRows details').flatMap((d,i)=>d.open?[i]:[]),
  filterOpen:$('.bar').classList.contains('showFilters'),tax:all('#p3 details').flatMap((d,i)=>d.open?[i]:[])};
}
function remember(){
 if(!restoring&&!history.state?.aixr)history.replaceState(snapshot(),'');
}
function pushView(){
 if(restoring)return;
 const dest='#'+routes[view],state=snapshot();state.y=0;
 if(history.state?.aixr||location.hash===dest&&history.state?.world===world&&view!==1)history.replaceState(state,'',dest);
 else history.pushState(state,'',dest);
}
function restore(s){
 se.value=s.term;filter=s.filter;active('#filters button','f',filter);
 ({el,et,ef,tl,loc,principal,region,worldMain}=s);industries=new Set(s.industries);
 searchState(s.query,s.country,s.layers,s.searchMain,s.t,s.c);
 $('#results').classList.toggle('list',s.list);active('[data-list]','list',+s.list);
 $('.bar').classList.toggle('showFilters',s.filterOpen);$('#openFilters').setAttribute('aria-expanded',s.filterOpen);
 navigation(s.page,false);
 if(view===0){
  if(fp!==s.fp)mode();
  if(s.world){
   changeTab(true);$('#cq').value=s.within;cloudLim=s.cloudLim;cloud();$('#ranks').scrollTop=s.rank;
  }else {
   all('#mobileRows details').forEach((d,i)=>d.open=s.phone.includes(i));
   scale(s.zoom);board.scrollTop=s.boardY;board.scrollLeft=s.boardX;
  }
 }
 if(view===2&&s.lim>lim){lim=s.lim;results(true)}
 if(view===3)all('#p3 details').forEach((d,i)=>d.open=s.tax.includes(i));
 window.scrollTo(0,s.y);
}
document.addEventListener('click',e=>{
 if(!sheet.open&&e.target.closest('[data-viewto],[data-field],[data-page],[data-jump],[data-trackjump],[data-about-dest],#worldSearch,#runSearch,[data-extend]'))remember();
},true);
se.addEventListener('keydown',e=>{if(e.key==='Enter')remember()},{capture:true});
window.onpopstate=e=>{
 const s=e.state;
 restoring=true;
 if(s?.aixr&&P[s.person]){
  depth=s.depth;show(s.person,anchor);sheet.scrollTop=s.top||0;
 }else if(sheet.open){dismiss(false)}
 else if(s?.page!==undefined)restore(s);
 else route();
 restoring=false;
 skipHash=true;setTimeout(()=>skipHash=false,0);
};
active('[data-list]','list',0);route();remember();
window.addEventListener('hashchange',()=>{if(!skipHash&&!history.state){route();remember()}});

board.addEventListener('keydown',e=>{if(compact.matches&&!fp)return;if(e.key==='+'||e.key==='=')scale(zoom*1.25);if(e.key==='-')scale(zoom/1.25)});
window.addEventListener('resize',()=>{if(!view&&!world){if(fp&&zoom<.3)fit();else if(!fp&&zoom>1)scale(zoom)}});

// 소개문에서 검토본의 해당 화면을 열고, 새 탭에는 공식 주소를 유지한다.
document.querySelectorAll('#p4 a[data-about-dest]').forEach(a=>a.addEventListener('click',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
 e.preventDefault();
 const dst=a.dataset.aboutDest;
 if(dst==='map'){
  se.value='';filter='all';active('#filters button','f',filter);navigation(0);
  if(!fp)mode();else fit();
 }else if(dst==='search'){
  se.value='';clearSearch();navigation(2);
 }else if(dst==='taxonomy'){navigation(3)}
}));
// Retain native one-finger scrolling. With two fingers, zoom the local view.
function enablePinch(area,value,apply){
 let initial=null,frame=0,ratio=1;
 function distance(ts){return Math.hypot(ts[1].clientX-ts[0].clientX,ts[1].clientY-ts[0].clientY)}
 function start(e){
  if((area===board&&!fp&&compact.matches)||e.touches.length!==2)return;
  const pair=e.touches,rect=area.getBoundingClientRect(),x=(pair[0].clientX+pair[1].clientX)/2-rect.left,y=(pair[0].clientY+pair[1].clientY)/2-rect.top;
  initial={distance:Math.max(1,distance(pair)),amount:value(),x,y,ax:(area.scrollLeft+x)/area.scrollWidth,ay:(area.scrollTop+y)/area.scrollHeight};
 }
 function change(){
  frame=0;const a=initial;if(!a)return;
  apply(ratio*a.amount);
  area.scrollLeft=a.ax*area.scrollWidth-a.x;
  area.scrollTop=a.ay*area.scrollHeight-a.y;
 }
 function end(e){
  if(e.touches.length<2){if(frame){cancelAnimationFrame(frame);change()}initial=null}
 }
 area.addEventListener('touchstart',start,{passive:true});
 area.addEventListener('touchmove',e=>{
  if(!initial||e.touches.length!==2)return;
  if(e.cancelable)e.preventDefault();
  ratio=distance(e.touches)/initial.distance;if(!frame)frame=requestAnimationFrame(change)
 },{passive:false});
 area.addEventListener('touchend',end,{passive:true});
 area.addEventListener('touchcancel',end,{passive:true})
}
enablePinch(board,()=>zoom,scale);
enablePinch(box,()=>geoScale,s=>gzoom(s));
menu.setAttribute('aria-controls','primaryMenu');
document.addEventListener('pointerdown',e=>{if(!head.contains(e.target))closeMenu()});
window.matchMedia('(max-width: 995px)').addEventListener('change',closeMenu);

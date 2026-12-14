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

const chip=(u,n)=>'<button data-person="'+u+'" class="chip '+style(u)+'" title="'+esc(P[u].country)+'" aria-label="'+esc(n||P[u].name)+' · '+esc(P[u].country)+'">'+esc(n||P[u].name)+'</button>';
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
 let selector='<select aria-label="계층 바로가기" class="layerselect"><option value="">계층 이동 ⌄</option>'+L.map((l,i)=>'<option value="'+i+'">'+esc(l.name)+'</option>').join('')+'</select>';
 let overlay=[], html='';
 L.forEach((l,a)=>{
  let body='', fields=l.tracks.flatMap(t=>t.fields);
  for(let n=0;n<fields.length;n+=3){
   let row=fields.slice(n,n+3);body+='<div class="trackrow" style="--cols:'+row.length+'">';
   unique(row.map(f=>F[f].tr)).forEach(t=>{
    let fs=row.filter(f=>F[f].tr===t);
    body+='<div class="track" style="--num:'+fs.length+'"><div class="trackTitle">'+btn('field',fs[0],esc(t.name),'link')+'</div><div class="fields">';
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
  html+='<div class="layer layer-'+labels[a]+'"><div class="layerHead">'+B.icons[a]+'<div><h3>'+esc(l.name).replace('엔진/','엔진/<wbr>')+'</h3><small>'+esc(l.en)+'</small></div>'+selector+'</div><div class="bands">'+body+'</div></div>';
 });
 rows.innerHTML=html;poster.insertAdjacentHTML('beforeend',overlay.join(''));
}
grid();
all('.layerselect').forEach(s=>s.onchange=()=>{if(s.value!==''){const layer=all('#rows .layer')[+s.value];board.scrollTop+=layer.getBoundingClientRect().top-board.getBoundingClientRect().top;layer.querySelector('select').focus({preventScroll:true});s.value=''}});
const nodes=all('[data-pos]');
function signs(){
 $('#findResults').hidden=!norm(se.value)||world||view!==0;
 $('#findResults').innerHTML=(hit.length?count(unique(hit.map(i=>R[i][0])).length,'개 기업·기관')+' · '+(idx<0?hit.length+'개 위치':(idx+1)+' / '+hit.length+' 위치')+btn('step',-1,'이전')+btn('step',1,'다음'):'일치하는 위치가 없습니다.')+btn('extend',1,'전체 기업 검색')+btn('clear',1,'지우기');
}
function dim(){
 let q=norm(se.value);idx=-1;hit=[];
 let state=R.map(([u],i)=>{let m=(filter==='all'||filter===style(u))&&(!q||short[u].includes(q));if(q&&m)hit.push(i);return m});
 nodes.forEach(b=>{let m=state[b.dataset.pos];b.classList.toggle('dim',!m);b.classList.toggle('hit',!!q&&m);b.classList.remove('current')});
 signs();
}
function move(d){
 if(!hit.length)return;
 idx=(idx<0?(d===1?0:hit.length-1):(idx+d+hit.length)%hit.length);
 all('.current').forEach(b=>b.classList.remove('current'));let b=$( (fp?'#poster':'#rows')+' [data-pos="'+hit[idx]+'"]');
 b.classList.add('current');let p=b.getBoundingClientRect(),a=board.getBoundingClientRect();board.scrollLeft+=p.left+p.width/2-a.left-a.width/2;board.scrollTop+=p.top+p.height/2-a.top-a.height/2;signs();
}
function scale(v){
 zoom=Math.max(fp?.02:.75,Math.min(fp?1.8:2.5,v));
 let x=(board.scrollLeft+board.clientWidth/2)/(board.scrollWidth||1),y=(board.scrollTop+board.clientHeight/2)/(board.scrollHeight||1);
 rows.style.zoom=fp?'1':zoom;rows.style.width=zoom>1?board.clientWidth+'px':100/zoom+'%';
 poster.style.width=5960*zoom+'px';txt('#scale',Math.round(zoom*100)+'%');
 board.scrollLeft=x*board.scrollWidth-board.clientWidth/2;board.scrollTop=y*board.scrollHeight-board.clientHeight/2;
}
function fit(){scale(fp?Math.min((board.clientWidth-2)/5960,(board.clientHeight-2)/4210):1);board.scrollTop=board.scrollLeft=0}
function mode(){fp=!fp;rows.hidden=fp;poster.hidden=!fp;txt('#mode',fp?'분야별 보기':'포스터 보기');fit();if(hit.length){idx=-1;move(1)}}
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
drag(board,()=>true);drag($('#earthbox'),()=>geoScale>1);
function changeTab(on){
 world=on;D.dataset.view=on?'world':'map';active('.switch','page',D.dataset.view);signs();
 if(world){if(D.classList.contains('expandedMap'))full();renderWorld()}else if(fp)fit();
}
function navigation(n,top=true){
 view=Number(n);closeMenu();if(D.classList.contains('expandedMap'))full();
 for(let i=0;i<6;i++)$('#p'+i).hidden=i!==view;
 all('nav button').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.viewto)===view?'page':'false'));
 if(view===1||view===3)explore();if(view===2)results();
 if(view===0){changeTab(false);dim()}signs();
 if(top&&location.protocol!=='file:'){try{history.replaceState(null,'','#'+routes[view])}catch(e){}}
 if(top){window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
}
function explore(){
 let tax=view===3,root='#p'+view+' ',pane=$(root+'.pane'),n=tax?tl:el,l=L[n],org=n===7,unit=org?'곳':'개사';
 active(root+'.side button','jump',n);
 let title='<div class="group layer-'+labels[n]+'">'+B.icons[n]+'<h2>'+esc(l.name)+'</h2></div>';
 if(tax){
  pane.innerHTML=title+l.tracks.map((tr,i)=>'<details '+(i===0?'open':'')+'><summary>'+esc(tr.name)+'</summary>'+tr.fields.map(f=>'<div class="def">'+(F[f].direct?'':'<h3>'+esc(F[f].name)+'</h3>')+'<p>'+esc(F[f].description)+'</p>'+btn('field',f,org?'기관 보기 ›':'기업 보기 ›','link')+'</div>').join('')+'</details>').join('');return;
 }
 let tr=l.tracks[et],fs=tr.fields,ids=idsFor(fs),ar=ef===-1?fs:[ef],options=unique(ids.map(u=>P[u].country)).sort((a,b)=>a.localeCompare(b,'ko'));
 if(!options.includes(loc))loc='';
 let eligible=f=>principal?fieldItems[f].map(i=>R[i][0]):F[f].members,visible=f=>eligible(f).filter(u=>!loc||P[u].country===loc);
 const nShow=unique(ar.flatMap(visible)).length;
 pane.innerHTML=title+'<div class="flex tracktabs">'+l.tracks.map((t,i)=>btn('track',i,esc(t.name),'small',i===et)).join('')+'</div><div class="crumb">'+esc(l.name+' › '+tr.name+(ef===-1||F[ef].direct?'':' › '+F[ef].name))+'</div>'+
 (fs.length>1?'<div class="flex fieldtabs">'+btn('cat',-1,'전체','small',ef===-1)+fs.map(f=>btn('cat',f,esc(F[f].name)+' <b>'+eligible(f).length+'</b>','small',ef===f)).join('')+'</div>':'')+
 '<div class="flex sticky"><strong>'+count(nShow,unit)+'</strong><select id="ec" aria-label="국가 선택"><option value="">모든 국가·지역</option>'+options.map(o=>'<option '+(loc===o?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>'+[0,1].map(i=>btn('major',i,(i?'주요 ':'전체 ')+(org?'기관':'기업'),'small',!!i===principal)).join('')+'</div>'+
 ar.map(f=>'<article class="strip"><h3>'+esc(F[f].name)+' <small>'+count(visible(f).length,unit)+'</small></h3><div class="chips">'+(list(visible(f))||(principal&&!fieldItems[f].length?'대표기업 미선정':'선택한 조건에 해당하는 결과가 없습니다.'))+'</div></article>').join('');
 $('#ec').onchange=e=>{loc=e.target.value;explore();$('#ec').focus({preventScroll:true})};
}
function jump(a,t=0,f=-1){el=a;et=t;ef=f;loc='';principal=false;navigation(1)}
function goField(f){let c=F[f];jump(c.layer,c.tr.pos,f)}
function options(i,arr){
 let s=$('#s'+i),v=s.value;s.options.length=1;arr.forEach(([x,y])=>s.add(new Option(y,String(x))));if(arr.some(([x])=>String(x)===v))s.value=v;
}
function dependency(){
 let a=$('#s1').value,t=$('#s2'),ts=tracks.filter(tr=>tr.layer!==7&&(!a||tr.layer===+a));options(2,ts.map(tr=>[tr.key,tr.name]));
 options(3,ts.filter(tr=>!t.value||tr.key===+t.value).flatMap(tr=>tr.fields).map(f=>[f,F[f].name]));
}
options(0,unique(firms.map(u=>P[u].country)).sort((a,b)=>a.localeCompare(b,'ko')).map(x=>[x,x]));options(1,L.slice(0,-1).map((l,a)=>[a,l.name]));dependency();
all('.bar select').forEach((s,i)=>s.onchange=()=>{if(i===1||i===2){$('#s3').value='';if(i===1)$('#s2').value=''}dependency();results()});
function results(more=false){
 const q=norm($('#sq').value),[country,a,t,c]=all('.bar select').map(s=>s.value);
 const arr=firms.filter(u=>(!q||searchable[u].includes(q))&&(!country||P[u].country===country)&&P[u].fields.some(f=>(!a||F[f].layer===+a)&&(!t||F[f].tr.key===+t)&&(!c||f===+c)));
 if(!more)lim=24;
 txt('#found',count(arr.length));$('#conditions').innerHTML=all('.bar input,.bar select').filter(s=>s.value).map(s=>btn('remove',s.id,esc(s.tagName==='INPUT'?s.value:s.selectedOptions[0].text)+' ×','tag')).join('');
 $('#results').innerHTML=arr.slice(0,lim).map(u=>{
  let o=P[u],tags=o.fields.slice(0,3),left=o.fields.length-tags.length;
  return '<article><button data-person="'+u+'" class="card">'+logo(u)+'<strong>'+esc(o.name)+'</strong><span class="country">'+flag(o.country)+'</span><span class="brief">'+esc(o.business||o.products.slice(0,2).join(' · ')||brief[u])+'</span></button><div class="tags">'+tags.map(tag).join('')+(left?btn('person',u,'+'+left,'tag'):'')+'</div></article>';
 }).join('')||'<p class="none">일치하는 기업이 없습니다. 다른 키워드를 입력하거나 검색 조건을 초기화해 주세요.</p>';$('#more').hidden=lim>=arr.length;watchMarks();
}
function clearSearch(v=''){$('#sq').value=v;all('.bar select').forEach(s=>s.value='');dependency();results()}
bind('#reset',()=>clearSearch());bind('#more',()=>{lim+=24;results(true)});$('#sq').oninput=()=>{se.value='';results()};
function extend(){clearSearch(se.value);navigation(2);$('#sq').focus()}
se.oninput=()=>{if(view===0&&!world)dim();else if(view===2)clearSearch(se.value)};
se.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){if(!view&&!world&&hit.length)move(e.shiftKey?-1:1);else extend()}};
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
function pick(country){
 region=country;cloudLim=48;$('#cq').value='';tt.hidden=true;
 if(country&&geoNames.has(region))gzoom(2.25,region);else gzoom(1);
 all('[data-region]').forEach(t=>t.setAttribute('aria-pressed',t.dataset.region===region));lands.forEach(p=>p.classList.toggle('chosen',region===p.dataset.land));
 cloud();if(region){$('#names').classList.remove('reveal');void $('#names').offsetWidth;$('#names').classList.add('reveal')}
}
function cloud(){
 let q=norm($('#cq').value),m=worldIds.filter(u=>(!region||P[u].country===region)&&(!q||searchable[u].includes(q)));
 txt('#cloudTitle',(region||'전체 기업')+' · '+count(m.length));
 $('#names').innerHTML=list(m.slice(0,cloudLim))||'검색 결과가 없습니다.';$('#cmore').hidden=m.length<=cloudLim;
}
function renderWorld(){
 $('#industries').innerHTML=btn('ind','all','전체 산업','small',industries.size===0)+L.slice(0,-1).map((l,a)=>btn('ind',a,esc(l.name),'small',industries.has(a))).join('');
 worldIds=firms.filter(u=>!industries.size||P[u].fields.some(f=>industries.has(F[f].layer)));
 let cc={};worldIds.forEach(u=>{let n=P[u].country;cc[n]=(cc[n]||0)+1});
 let sorted=Object.entries(cc).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko'));
 txt('#extras',worldIds.filter(u=>!geoNames.has(P[u].country)).length);
 txt('#byN span','국내 '+count(cc['대한민국']||0)+'  ·  해외 '+count(worldIds.length-(cc['대한민국']||0)));
 lands.forEach(p=>{let n=p.dataset.land,v=cc[n]||0;
  p.setAttribute('fill',B.colors[v>=100?4:v>=50?3:v>=10?2:v?1:0]);p.dataset.tip=n+' · '+count(v);p.style.cursor=v?'pointer':'default';let t=p.querySelector('title');if(t)t.remove();
 });
 notes.forEach(g=>{let n=g.dataset.place;g.style.visibility=cc[n]?'visible':'hidden';g.querySelector('tspan').textContent=cc[n]||0;g.dataset.tip=n+' · '+count(cc[n]||0)});
 $('#ranks').innerHTML=btn('region','','전체 보기 · '+count(worldIds.length),'link')+sorted.map(([n,v],i)=>btn('region',n,'<span>'+String(i+1).padStart(2,'0')+'</span><b>'+esc(n)+'</b><em><i style="width:'+100*v/sorted[0][1]+'%"></i></em><strong>'+fmt(v)+'</strong>','ranking')).join('');
 pick(cc[region]?region:'');
}
earth.addEventListener('pointermove',e=>{
 let t=e.target.closest('[data-tip]');tt.hidden=!t||e.pointerType==='touch';
 if(!tt.hidden){tt.textContent=t.dataset.tip;tt.style.left=Math.min(window.innerWidth-164,e.clientX+10)+'px';tt.style.top=e.clientY-48+'px'}
});
earth.onpointerleave=()=>tt.hidden=true;earth.onclick=e=>{
 let t=e.target.closest('[data-tip]');if(!t)return;let n=t.dataset.place||t.dataset.land;
 if(worldIds.some(u=>P[u].country===n)){pick(region===n?'':n);if(innerWidth<=995&&region)$('.cloud').scrollIntoView({block:'center'})}
};
$('#cq').oninput=()=>{cloudLim=48;cloud()};bind('#cmore',()=>{cloudLim+=48;cloud()});
bind('#gplus',()=>gzoom(geoScale*1.4,region));bind('#gminus',()=>gzoom(geoScale/1.4,region));bind('#gfit',()=>gzoom(1));bind('#resetWorld',()=>{industries.clear();region='';renderWorld()});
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
 let o=P[u];anchor=b;
 if(u==='719e525ddaf52')o=Object.assign({},o,{home:'https://www.naverlabs.com/contact'});
 txt('.sheetTop span',o.org?'기관 정보':'기업 정보');
 const news=(o.news||[]).map(n=>outbound(n.url,'<div>'+esc(n.headline)+'<small>'+esc(n.source+' · '+n.date)+'</small></div>','news')).join('');
 $('#profile').innerHTML=logo(u)+profileTitle(u,o)+'<div class="country">'+flag(o.country)+'</div><div class="tags">'+o.fields.map(tag).join('')+'</div><h3>'+(o.org?'주요 활동':'주요 사업')+'</h3><p>'+esc(brief[u])+'</p>'+(!o.org&&o.products.length?'<h3>주요 제품·서비스</h3><div class="chips">'+o.products.map(item).join('')+'</div>':'')+(o.home?outbound(o.home,u==='719e525ddaf52'?'네이버랩스 유럽 공식 안내':o.home.includes('apps.apple.com')?'공식 앱 페이지':o.home.includes('committee.tta.or.kr')?'기관 소개':'공식 홈페이지','site'):'<p class="nohome">확인된 공식 홈페이지가 없습니다.</p>')+'<h3>최신 소식</h3>'+(news||'<p>확인된 최신 소식이 없습니다.</p>')+'<p class="asof">'+date+' 기준'+(o.trademark?'<br>'+esc(o.trademark):'')+'</p>';
 sheet.showModal();profileMark();sheet.scrollTop=0;D.classList.add('locked');$('#close').focus({preventScroll:true});try{history.pushState({aixr:true},'')}catch(e){}
}
function dismiss(back=true){
 if(!sheet.open)return;
 sheet.close();D.classList.remove('locked');if(back&&history.state&&history.state.aixr)history.back();if(anchor)anchor.focus({preventScroll:true});
}
window.onpopstate=()=>dismiss(false);bind('#close',()=>dismiss());sheet.oncancel=e=>{e.preventDefault();dismiss()};
sheet.onclick=e=>{if(e.target!==sheet)return;let b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()};
const head=$('header'),mega=$('#mega'),menu=$('#menu');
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
 if(a.field!==undefined){if(sheet.open&&history.state?.aixr){window.addEventListener('popstate',()=>setTimeout(()=>goField(+a.field),0),{once:true});dismiss()}else{dismiss(false);goField(+a.field)}return}
 if(a.viewto!==undefined){if(b.classList.contains('logo')){se.value='';filter='all';active('#filters button','f',filter);dim();if(fp)mode();fit()}navigation(a.viewto);return}
 if(a.jump!==undefined){
  all('.side').forEach(x=>x.classList.remove('open'));all('.sideOpen').forEach(x=>x.setAttribute('aria-expanded','false'));
  if(b.closest('#p3')){tl=+a.jump;navigation(3)}else jump(+a.jump);return;
 }
 if(b.matches('.sideOpen'))b.setAttribute('aria-expanded',b.nextElementSibling.classList.toggle('open'));
 if(a.f){filter=a.f;active('#filters button','f',filter);dim()}
 if(a.page)changeTab(a.page==='world');
 if(a.step)move(+a.step);if(a.extend)extend();if(a.clear){se.value='';dim()}
 if(a.track||a.cat||a.major){if(a.track){et=+a.track;ef=-1;loc=''}if(a.cat)ef=+a.cat;if(a.major)principal=!!+a.major;explore();let k=a.track?'track':a.cat?'cat':'major';let b2=$('[data-'+k+'="'+a[k]+'"]');if(b2)b2.focus({preventScroll:true})}
 if(a.list){$('#results').classList.toggle('list',!!+a.list);active('[data-list]','list',a.list);watchMarks()}
 if(a.remove){$('#'+a.remove).value='';if(a.remove==='s1')$('#s2').value='';if(['s1','s2'].includes(a.remove))$('#s3').value='';dependency();results()}
 if(a.ind){if(a.ind==='all')industries.clear();else if(industries.has(+a.ind))industries.delete(+a.ind);else industries.add(+a.ind);renderWorld();$('[data-ind="'+a.ind+'"]').focus({preventScroll:true})}
 if(a.region!==undefined){pick(a.region);if(innerWidth<=995&&a.region)$('.cloud').scrollIntoView({block:'center'})}
});
document.addEventListener('keydown',e=>{
 if(sheet.open)return;
 if(e.key==='Escape'){if(D.classList.contains('expandedMap'))full();closeMenu()}
 if(e.key==='/'&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();se.focus()}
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
active('[data-list]','list',0);route();window.addEventListener('hashchange',route);closeMenu();
board.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')scale(zoom*1.25);if(e.key==='-')scale(zoom/1.25)});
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
  if(e.touches.length!==2)return;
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

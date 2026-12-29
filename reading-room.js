'use strict';
(()=>{
const oldDetail=detail, oldGeneric=generic, oldList=projectList, oldClient=clientPage;
const norm=s=>String(s||'').toLocaleLowerCase('ru').replaceAll('ё','е').replace(/инки[ -]*фокс|инки(?=\s|$)|inky[ -]*fox/g,'inky fox').replace(/лид[\s-]*магнит/g,'лидмагнит').replace(/аня|аней|ани(?=\s|$)/g,'анна').replace(/пла[кс]{2}ин/g,'плаксин').replace(/по[хл]{2}овск/g,'похловск').replace(/[–—·-]/g,' ');
const matches=(s,q)=>norm(q).trim().split(/\s+/).every(w=>norm(s).includes(w));
const current=id=>records.find(r=>r.id===id&&!r.archived);
const list=()=>records.filter(r=>r.type==='projects'&&!r.archived&&!r.resourceOnly);
const wrap=(cls,...items)=>{const el=node('div','rd-'+cls);el.append(...items);return el};
const btn=(label,fn)=>{const b=button(label,fn);if(!label)b.replaceChildren();b.className='rd-btn';return b};
const entry=(r,ch='')=>go(r.type,r.client||null,r.id,ch);
const memory=new Map();
const query=(hint,run)=>{const q=node('input','rd-search');q.type='search';q.placeholder=hint;q.setAttribute('aria-label',hint);q.value=state.query||'';q.oninput=()=>{state.query=q.value;run(q.value)};return q};

const enabled=r=>r?.id?.startsWith('sk-')&&!r.archived;
const small=t=>node('small','rd-meta',t);
function link(title,url){
 if(!/^https:\/\//i.test(url))return small(title);
 const a=node('a','rd-btn',title);a.href=url;a.rel='noopener noreferrer';a.target='_blank';return a
}
const resolve=b=>b.ref?current(b.ref[0])?.blocks?.find(v=>v.id===b.ref[1])||b:b;
const labelOf=r=>clients.find(c=>c.id===r.client)?.title||labels[r.type];

const metaFor=r=>current('sk-design')?.desks?.[r.id]||{};
const word=(n,a,b,c)=>n+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>1&&n%10<5?b:c);
const named=n=>word(n,'проект','проекта','проектов');
const targetBlock=(r,id)=>r.blocks?.find(b=>b.id===id);
const gotoBlock=(r,b)=>entry(r,'read-'+b.id);
const optionsOf=r=>{const all=[...new Set((r.blocks||[]).map(b=>b.group||'Заметки'))];return r.groupSlots?[...r.groupSlots.map(g=>all.includes(g)?g:null),...all.filter(g=>!r.groupSlots.includes(g))]:all};
const dated=s=>s?.split('-').reverse().join('.');
const boxTitle=t=>node('h2','',t);
const desc=t=>node('p','',t);
const statusOf=r=>r.status&&r.status!=='Не задан'?r.status:'';
const ico=(b,i=0)=>{b.dataset.art=String(i%9)};
function tile(title,caption,action,kind='topic',label=''){
 const b=btn('',action);b.classList.add('bk-'+kind);
 if(label)b.append(small(label));
 b.append(node('strong','',title));if(caption)b.append(node('span','bk-desc',caption));
 b.append(node('span','bk-arrow','↗'));return b
}
function directory(c){
 document.body.classList.remove('project-open');
 const el=wrap('page'),grid=wrap('covers'),total=small(''),mode=state.chapter||'owners',flat=!!c||mode!=='owners';
 head(c?.title||'Проекты',c?.notes||({active:'В работе',unset:'Без статуса',pending:'Открытые вопросы'}[mode]||''),[btn('Создать проект',()=>recordForm(null,'projects',c?.id||null)),c?btn('Изменить заказчика',()=>clientForm(c)):btn('Добавить заказчика',()=>clientForm(null))],c?[['Проекты',()=>go('projects')],[c.title]]:[]);
 const tabs=wrap('switch');
 for(const [k,t] of [['owners','Заказчики'],['all','Все проекты'],['solo','Без заказчика'],['active','В работе'],['pending','Вопросы'],['history','Архивные проекты']]){
  const b=btn(t,()=>go('projects',null,null,k));b.setAttribute('aria-pressed',String(!c&&k===mode));tabs.append(b)
 }
 if(c)tabs.replaceChildren(btn('← Все заказчики',()=>go('projects')),small(c.title));
 const common=wrap('shared'),files=current('sk-files'),linked=(files?.blocks||[]).filter(b=>c&&b.sharedClients?.includes(c.id));
 const run=q=>{
  common.replaceChildren();common.hidden=true;
  const docs=linked.filter(b=>!q||matches([b.title,b.notes,b.sections?.flat().join(' ')].join(' '),q));
  if(docs.length){const area=wrap('topiclist');for(const b of docs)area.append(resultCard(files,b));common.append(boxTitle('Общие материалы'),area);common.hidden=false}
  grid.replaceChildren();let count=0,index=0;
  const owners=c?[c]:[...clients.filter(o=>!o.archived),null];
  const eligible=mode==='history'?records.filter(r=>r.archived&&r.type==='projects'):list().filter(r=>mode==='solo'?!r.client:mode==='unset'?!statusOf(r):mode==='active'?r.status==='В работе':mode==='pending'?r.space?.questions?.some(x=>!x.archived&&x.status==='Открыт'):true);
  for(const owner of owners){
   const found=eligible.filter(r=>owner?r.client===owner.id:!r.client||!clients.some(x=>x.id===r.client&&!x.archived)).filter(r=>!q||matches([owner?.title,owner?.notes,r.title,r.notes,metaFor(r).goal,...(r.blocks||[]).flatMap(x=>[x.title,x.notes,x.group,x.sections?.flat().join(' '),x.pages?.map(p=>p.text).join(' ')])].join(' '),q));
   count+=found.length;
   if(owner&&!flat){
    const also=files?.blocks?.some(b=>b.sharedClients?.includes(owner.id)&&matches([b.title,b.notes,b.sections?.flat().join(' ')].join(' '),q));
    if(!found.length&&(!also||!q))continue;
    const card=tile(owner.title,!found.length?'Общие материалы заказчика':found.slice(0,3).map(x=>x.title).join('  ·  ')+(found.length>3?'  +'+(found.length-3):''),()=>go('projects',owner.id),'cover',named(found.length));ico(card,index++);grid.append(card);continue
   }
   if(!owner&&!flat&&found.length){const title=boxTitle('Самостоятельные проекты');title.classList.add('bk-section');grid.append(title)}
   for(const r of found){
    const d=metaFor(r),caption=d.goal||r.notes||r.blocks?.[0]?.title;
    const card=tile(r.title,caption,()=>entry(r),'cover',[owner?.title||'Самостоятельный проект',statusOf(r)].filter(Boolean).join('  ·  '));
    ico(card,index++);grid.append(card)
   }
  }
  total.textContent=named(count);
  if(!grid.children.length&&!docs.length)grid.append(desc(q?'Совпадений нет. Попробуйте имя или слова из документа.':'Здесь пока нет проектов.'),btn(q?'Очистить поиск':'Все проекты',()=>{if(q){input.value=state.query='';run('')}else go('projects')}))
 };
 const input=query('Проект, заказчик или тема',run);
 el.append(wrap('tools',tabs,input,total),grid,common);root.append(el);run(state.query||'')
}
function tabsFor(r,k){
 const t=wrap('switch');t.classList.add('bk-tabs');
 const tabs=[['','Рабочий стол'],['tasks','Задачи'],['questions','Вопросы и решения'],['path','Доска'],['library','Материалы']];
 if(r.space?.tasks?.some(x=>x.due&&!x.archived))tabs.push(['dates','Сроки']);
 tabs.push(['classic','Управление']);
 for(const [v,label] of tabs){
  const b=btn(label,()=>entry(r,v));b.setAttribute('aria-pressed',String(v===k));t.append(b)
 }return t
}
function groupList(host,r,groups){
 const grid=wrap('topiclist');
 for(const g of groups){
  const a=r.blocks.filter(b=>!r.skillFamilies?.[b.id]&&(b.group||'Заметки')===g);
  if(!a.length)continue;
  const preview=a.slice(0,3).map(x=>x.title).join(' · ').slice(0,138);
  grid.append(tile(g,preview,()=>openGroup(r,g),'topic',word(a.length,'материал','материала','материалов')))
 }
 host.append(grid)
}
function tabHome(r){
 const owner=clients.find(c=>c.id===r.client);
 head(r.title,metaFor(r).goal||r.notes,[btn('Изменить',()=>recordForm(r,r.type)),btn('Добавить запись',()=>blockForm(r))],[['Проекты',()=>go('projects')],...(owner?[[owner.title,()=>go('projects',owner.id)]]:[]),[r.title]])
}
function resultCard(r,b,label){
 const bt=tile(b.title,b.caption||b.badge||b.group,()=>gotoBlock(r,b),'topic',label||'');return bt
}
function stages(host,r){
 const info=metaFor(r),a=r.space?.tasks?.filter(x=>!x.archived&&!/отмен/i.test(x.status))||[],waiting=r.space?.questions?.filter(x=>!x.archived&&x.status==='Открыт')||[];
 if(!a.length&&!waiting.length&&!r.desk?.waitText)return;
 const area=wrap('stages');
 const col=(title,items,fallback,goTo)=>{
  const b=wrap('stage');b.append(node('h3','',title));
  for(const item of items.slice(0,4))b.append(tile(item.title,[r.space?.team?.find(x=>x.id===item.owner)?.title||item.owner?.name||item.responsible||'',item.due?dated(item.due):'',item.status].filter(Boolean).join(' · '),goTo,'line'));
  if(items.length>4)b.append(btn('Ещё '+(items.length-4),goTo));
  if(!items.length&&!fallback)return;if(!items.length&&fallback)b.append(fallback);
  area.append(b)
 };
 const task=()=>entry(r,'tasks'),ask=()=>entry(r,'questions');
 const ready=(info.keys||[]).map(id=>targetBlock(r,id)).filter(Boolean);
 const result=targetBlock(r,r.id+'-x-'+r.desk?.done)||ready.find(b=>!b.badge&&!b.draft&&b.group!=='Обзор')||r.blocks?.[0];
 const chosen=r.desk?.waitText;
 const opened=a.filter(x=>['В работе','На проверке'].includes(x.status));
 col('Готово',a.filter(x=>x.status==='Готово'),null,task);
 col('Сейчас в работе',opened,null,task);
 const waitItem=targetBlock(r,r.id+'-x-'+r.desk?.wait);
 col('Жду',waiting,chosen&&waitItem?tile(chosen,'Открыть вопросы',()=>gotoBlock(r,waitItem),'line'):null,ask);
 host.append(area);
 const later=a.filter(x=>!opened.includes(x)&&x.status!=='Готово');
 if(later.length)host.append(fold('Дальше · '+later.length,x=>later.forEach(v=>x.append(tile(v.title,v.status,task,'line')))))
}
function playCost(host,r){
 const options=wrap('switch'),sum=wrap('sum');let active=0;
 const render=()=>{
  options.replaceChildren();sum.replaceChildren();
  
  const n=v=>Number(v.replace(/\s/g,'')),money=v=>v.toLocaleString('ru')+' ₽';
  const nums=r.blocks[1].notes.match(/\d[\d ]{3,}\d/g)?.map(n);
  if(!nums||nums.length!==4){rich(sum,r.blocks[1].notes);return}
  for(const [i,name]of ['Зритель','Участник','VIP'].entries()){
   const b=btn(name,()=>{active=i;render()});b.setAttribute('aria-pressed',String(i===active));options.append(b)
  }
  const price=nums[active-1]||0;
  sum.append(node('strong','',active?money(price+nums[2])+' – '+money(price+nums[3]):'Бесплатно'),desc(active?'Билет '+money(price)+' и одна обязательная покупка у другого игрока за '+money(nums[2])+' – '+money(nums[3])+'.':'Покупки по желанию.'),small('Условия сборки v02 · сумма за билет и один продукт'))
 };
 host.append(boxTitle('Сколько заплатит игрок'),options,sum);render()
}
function pickBoard(host,r){
 const d=metaFor(r),choices=r.routes?.length?r.routes:[{title:'Материалы',steps:(d.keys||r.blocks.map(b=>b.id)).map(id=>targetBlock(r,id)).filter(Boolean).map(b=>[b.group,b.title,b.id])}];
 const flow=wrap('board'),ctrl=wrap('switch'),path=wrap('rail'),sheet=wrap('sheet'),bar=wrap('tools');
 flow.append(boxTitle(r.desk?.boardTitle||'Что открыть на каждом шаге'),bar,ctrl,path,sheet);host.append(flow);
 const mk='map/'+r.id;let [branch,index]=memory.get(mk)||[0,0];
 const draw=()=>{
  const track=choices[branch]||choices[0];ctrl.replaceChildren();path.replaceChildren();sheet.replaceChildren();
  if(choices.length>1)choices.forEach((v,i)=>{const b=btn(v.title,()=>{branch=i;index=0;draw()});b.setAttribute('aria-pressed',String(i===branch));ctrl.append(b)});
  track.steps.forEach(([stage,name,id],i)=>{
   const b=tile(name,'',()=>{index=i;draw();path.children[i]?.focus?.({preventScroll:true})},'step',(i+1)+' · '+stage);b.setAttribute('aria-pressed',String(i===index));path.append(b)
  });
  if(track.steps.length>1){const nav=wrap('tools',picker('К этапу',track.steps.map(([stage,name],i)=>[String(i),(i+1)+' · '+name]),String(index),v=>{index=+v;draw()}));if(index)nav.append(btn('← Назад',()=>{index--;draw()}));if(index+1<track.steps.length)nav.append(btn('Дальше →',()=>{index++;draw()}));sheet.append(nav)}
  const select=track.steps[index],b=select&&targetBlock(r,select[2]);memory.set(mk,[branch,index]);
  if(b){
   sheet.append(small(b.badge||b.group),node('h3','',b.title),btn('Открыть целиком',()=>gotoBlock(r,b)));
   content(sheet,b,r)
  }else sheet.append(small('В этой схеме нет привязанной записи.'));
 };
 if(flow.requestFullscreen)bar.append(btn('Во весь экран',()=>document.fullscreenElement?document.exitFullscreen():flow.requestFullscreen()));
 bar.append(btn('Редактируемая доска',()=>entry(r,'board')));draw()
}

// A light, private catalogue. Large originals and transcripts load only on demand.
const index8=()=>current('sk-design')?.collection8;
const list8=r=>index8()?.counts?.[r.id]||0;
const family8=(r,b)=>r.skillFamilies?.[b.id]||b.id;
const variants8=(r,b)=>r.blocks.filter(y=>r.skillFamilies?.[y.id]===family8(r,b));

function linkedSkills8(host,term='',heading=true){
 const bank=current('sk-solution'),all=bank?.skillLinks||[];
 const items=all.filter(v=>!term||matches(v.title+' '+v.notes,term));
 if(!items.length)return 0;
 const grid=wrap('gpt31');
 if(heading)host.append(boxTitle('Мои скиллы в ChatGPT'));
 host.append(grid);
 for(const [i,x] of items.entries()){
  const card=wrap('skill31'),a=link('',x.url);ico(card,[3,1,4,0,5,2][i%6]);
  a.classList.add('rd-open31');
  a.setAttribute('aria-label','Открыть в ChatGPT · '+x.title);
  const title=node('strong','',x.title);
  a.append(title,node('span','rd-summary31',x.notes.split('. ')[0].replace(/\.$/,'')+'.'),node('span','rd-cta31','Открыть в ChatGPT ↗'));
  card.append(a);
  const row=wrap('tools'),note=small('');
  row.append(btn('Копировать название',()=>copyWork(x.title,note)));
  const local=x.main&&targetBlock(bank,bank.id+'-'+x.main);
  if(local)row.append(btn('Читать файл',()=>gotoBlock(bank,local)));
  row.append(note);card.append(row);grid.append(card)
 }
 return items.length
}
function searchExtras8(host,r,s,global=false){
 if(!s.trim()||!index8())return;
 const area=wrap('found');host.append(area);
 readEdition(index8().path).then(data=>{
  if(!area.isConnected)return;
  const list=[];
  for(const [id,values] of Object.entries(data)){
   if(global?(!current(id)||id==='sk-mari'||id==='sk-me'):id!==r.id)continue;
   for(const v of values)if(matches([v.t,v.k,v.name,v.sample,v.subject,v.url,current(id)?.title].join(' '),s))list.push({...v,owner:id})
  }
  if(!list.length)return;
  area.append(node('h3','','В подборках · '+list.length));shelves8(area,r,list)
 }).catch(()=>area.append(btn('Открыть подборки',()=>entry(r,'depot'))))
}

function libraryButton(host,r){
 if(!list8(r))return;
 const row=wrap('vault-link'),a=btn('Открыть подборку',()=>entry(r,'depot'));
 row.append(wrap('caption',node('strong','',r.type==='projects'?'Внутри проекта':'Материалы и исходники'),small(index8().labels[r.id])),a);host.append(row);
 if(r.type==='projects')readEdition('materials/project-guides23.json').then(v=>{const x=row.querySelector('small');if(x&&v[r.id])x.textContent='Тексты и исходники · '+v[r.id].count}).catch(()=>{})
}
async function bytes8(ref,raw=false){
 const chunks=await Promise.all(ref[0].map(async ([p,id])=>(await readEdition(p))[id]));
 const data=Uint8Array.from(atob(chunks.join('')),x=>x.charCodeAt(0));
 const bytes=raw?data:window.fflate.gunzipSync(data);
 if(bytes.length!==ref[1])throw Error('size');
 if(globalThis.crypto?.subtle){
  const sum=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  if(Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join('')!==ref[2])throw Error('integrity')
 }
 return bytes
}
function down8(ref,raw,name,label){
 const b=btn(label,async()=>{
  if(b.disabled)return;
  b.disabled=true;b.textContent='Готовлю файл…';
  try{const v=await bytes8(ref,raw);saveBlob(new Blob([v],{type:'application/octet-stream'}),name);b.textContent=label}
  catch{b.textContent='Повторить скачивание'}finally{b.disabled=false}
 });return b
}
function picture8(host,v){
 const image=node('img',''),open=btn('',()=>{view.hidden=!view.hidden;open.setAttribute('aria-expanded',String(!view.hidden));if(!view.hidden)view.scrollIntoView?.({block:'nearest'})});
 const view=wrap('full-image'),large=node('img',''),title=node('strong','',v.t),row=wrap('tools');
 const f=wrap('plate',open,row);open.classList.add('rd-thumbnail');image.alt=v.t;large.alt=v.t;open.append(image,title);
 view.hidden=true;view.append(btn('Свернуть изображение',()=>{view.hidden=true;open.setAttribute('aria-expanded','false');open.focus?.()}),large);
 host.append(f,view);const name=v.t.replace(/[\\/:*?"<>|]/g,'-');
 row.append(down8(v.orig||v.ref,true,name+(v.orig?'.png':'.webp'),v.orig?'Скачать PNG':'Скачать WebP'));
 async function load(){
  try{
   const data=await bytes8(v.ref,true);
   if(!f.isConnected)return;
   const url=URL.createObjectURL(new Blob([data],{type:'image/webp'}));image.src=url;large.src=url;
   const watch=new MutationObserver(()=>{if(!f.isConnected){URL.revokeObjectURL(url);watch.disconnect()}});watch.observe(document.body,{childList:true,subtree:true})
  }catch{const retry=btn('Загрузить изображение',()=>{retry.remove();load()});row.append(retry)}
 }
 if(typeof IntersectionObserver==='function'){
  const observer=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){observer.disconnect();load()}},{rootMargin:'240px'});observer.observe(f)
 }else load()
}
function parts8(text){
 const clean=cleanLine(text).replace(/<\/?(?:box|row|col|grid|stack|card|columns|column|spacer|divider|button|badge|section|text|heading|icon|image|table|cell|item|layout|progress|canvas|container|bold|line|group|link|metric|list|bullet|panel|columns_block)\b[^>]*>/gi,'\n').replace(/\n{3,}/g,'\n\n').trim();
 const rows=[];let t='',lines=[],size=0;
 const flush=()=>{const body=lines.join('\n').trim();if(body||t)rows.push([t||'Начало',body]);lines=[];size=0;t=''};
 for(const s of clean.split('\n')){
  const m=s.match(/^#{1,4}\s+(.{2,115})$/);
  if(m){flush();t=m[1].replaceAll('**','');continue}
  if(size>3400&&s.trim()){flush();t=s.trim().replaceAll('**','').slice(0,56)+(s.length>56?'…':'')}
  lines.push(s);size+=s.length
 }
 flush();return rows
}
function loadAsset8(h,r,v){
 const bar=wrap('tools'),out=wrap('source-body');h.append(bar,out);
 if(v.name)bar.append(down8(v.ref,false,v.name,'Скачать '+(v.ext||'VTT').toUpperCase()),small(v.name));
 if(!v.doc&&v.ext){out.append(small('В этом файле сохранился исходный код. Скачай его, чтобы открыть в редакторе.'));return}
 async function load(){
  out.replaceChildren(small('Открываю материал…'));
  try{
   const s=new TextDecoder().decode(await bytes8(v.doc||v.ref));
   if(!out.isConnected)return;
   const sections=v.sub?captionParts(s):parts8(s);
   const body=v.sub&&sections.length?sections.map(a=>a[1]).join('\n\n'):s;
   const cp=btn(v.sub?'Копировать расшифровку':'Копировать текст',async()=>{try{await navigator.clipboard.writeText(body);cp.textContent='Скопировано'}catch{const f=node('textarea');f.value=body;out.prepend(f);f.select()}});
   bar.prepend(cp);out.replaceChildren();
   if(v.by==='u')out.append(small('Из моих материалов'));else if(v.by==='a')out.append(small('Версия из архива'));
   if(v.code||v.ext==='css'){out.append(wrap('recipe',node('pre','',s)));return}
   if(!sections.length||sections.length===1&&sections[0][0]==='Начало')rich(out,sections[0]?.[1]||body);
   else landing(out,{id:'source-'+(v.doc||v.ref)[2],sections},r)
  }catch{out.replaceChildren(btn('Открыть материал ещё раз',load))}
 }
 load()
}
function shelves8(host,r,all,opt={}){
 if(!all.length)return;
 const unique=rows=>[...new Set(rows)];
 const kinds=unique(all.map(v=>v.k)),projects=unique(all.map(v=>v.owner));
 const filters=wrap('tools'),bar=wrap('life-tabs'),area=wrap('vault'),out=wrap('vault-list');
 const search=node('input','rd-search');search.type='search';search.placeholder='Название, проект, файл или фраза в описании';search.setAttribute('aria-label',search.placeholder);
 let kind=opt.kind||'',project='',limit=12;
 if(kinds.length>1||all.length>6){
  if(!opt.externalSearch)filters.append(search);
  if(projects.length>1)filters.append(picker('Проект',[['','Все проекты'],...projects.map(id=>[id,current(id)?.title||r.title]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))],'',id=>{project=id;limit=12;show()}));
  area.append(filters,bar)
 }
 area.append(out);host.append(area);
 function show(){
  const items=all.filter(x=>(!project||x.owner===project)&&(!search.value||matches([x.t,x.k,x.name,x.sample,x.url,x.subject,current(x.owner)?.title].join(' '),search.value)));
  bar.replaceChildren();out.replaceChildren();
  if(kinds.length>1)for(const k of ['',...kinds]){
   const count=items.filter(x=>!k||x.k===k).length;
   const b=btn((k||'Все')+' · '+count,()=>{kind=k;limit=12;show()});b.setAttribute('aria-pressed',String(k===kind));bar.append(b)
  }
  const visible=items.filter(v=>!kind||v.k===kind);
  if(!visible.length)out.append(desc('Совпадений нет. Измени запрос или выбери «Все».'));
  const more=visible.length>limit;
  let album=null;
  for(const v of visible.slice(0,limit)){
   if(v.pic){if(!album){album=wrap('plates');out.append(album)}picture8(album,v);continue}
   album=null;
   if(v.url){const line=wrap('vault-row',link(v.t+' ↗',v.url));line.append(small(v.url));out.append(line);continue}
   const d=fold(v.t,h=>loadAsset8(h,r,v),visible.length===1||opt.first&&v===visible[0]);
   const caption=[projects.length>1?current(v.owner)?.title:null,v.sub?'Расшифровка':v.ext?.toUpperCase()||v.k,v.duration||null,v.chars?Number(v.chars).toLocaleString('ru')+' зн.':null].filter(Boolean);
   d.children[0].append(small(caption.join('  ·  ')));
   if(v.sample)d.children[0].append(node('span','bk-desc',v.sample));out.append(d)
  }
  if(more){const next=btn('Показать ещё · осталось '+(visible.length-limit),()=>{limit+=12;show()});out.append(next)}
 }
 search.oninput=()=>{limit=12;show()};show()
}
function assets8(host,r,opt={}){
 const ix=index8();if(!ix||!list8(r)&&!opt.global)return;
 const h=wrap('vault-host');host.append(h);
 async function draw(){
  h.replaceChildren(small('Открываю подборку…'));
  try{
   const data=await readEdition(ix.path);
   if(!h.isConnected)return;
   const all=Object.entries(data).filter(([id])=>opt.global?current(id)&&id!=='sk-me'&&id!=='sk-mari':id===r.id).flatMap(([id,values])=>values.map(v=>({...v,owner:id}))).filter(v=>!opt.where||opt.where(v));
   h.replaceChildren();if(!all.length){h.hidden=true;return}
   if(opt.label)h.append(boxTitle(opt.label));
   shelves8(h,r,all,opt)
  }catch{h.replaceChildren(btn('Повторить загрузку подборки',draw))}
 }
 draw()
}
function depot8(r){
 const page=surface(r,r.id==='sk-me'?'Мои иллюстрации':r.id==='sk-files'?'Файлы по проектам':r.title,r.id==='sk-me'?'Картинки для представления MiniApp':'Тексты, изображения, встречи и ссылки',[btn('← '+r.title,()=>entry(r))]);
 if(r.type==='projects')page.prepend(tabsFor(r,'library'));
 assets8(page,r,{global:r.id==='sk-files',where:r.id==='sk-me'?v=>!v.personal&&v.k==='Фото и макеты':null})
}
function planner21(host,r,b,travel,notes,checked){
 const view=wrap('plan21'),files=wrap('tools');host.append(node('h3','',b.title),view,files);
 if(b.file)media(files,b.file,travel?'Путеводитель с картой · PDF':'Праздничный планер · PDF');
 if(notes?.sources?.length)files.append(fold('Вложения · '+notes.sources.length,h=>originals(h,{sources:notes.sources,quotes:[]},'')));
 host.append(fold('Полный исходный текст',h=>content(h,b,r)));
 const load=()=>{view.replaceChildren(small('Загружаю план…'));readEdition('materials/family21.json').then(d=>{if(view.isConnected)renderPlan(d)}).catch(()=>view.replaceChildren(btn('Повторить загрузку плана',load)))};
 function renderPlan(d){
  const t=d.trip,bar=wrap('work-tabs'),out=wrap('pages21'),heading=wrap('facts21');
  const labels=travel?['Маршрут','Электрички','Адреса','Пешком']:['Меню','Покупки','Подготовка','Рецепты'];
  for(const text of travel?[t.date,t.who]:d.info.slice(0,3))heading.append(node('strong','',text));
  view.replaceChildren(heading,small(travel?'Расписание на дату поездки. Карта и QR-коды есть в PDF.':'Бюджет по ценам из планера.'),bar,out);
  const title=x=>node('h4','',x),para=x=>node('p','',x);
  function list(items,ordered=false){const ul=node(ordered?'ol':'ul');items.forEach(x=>ul.append(node('li','',x)));return ul}
  function line(time,name,text){out.append(wrap('line21',node('strong','',time),wrap('step21',node('strong','',name),para(text))))}
  function tileList(rows){const grid=wrap('grid21');out.append(grid);for(const [label,...items] of rows)grid.append(wrap('card21',title(label),...items.map(para)))}
  function read(i,choice){
   if(i===3&&choice!=null)recipe=choice;
   Array.from(bar.children).forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));out.replaceChildren();
   if(travel){
    if(i===0){
     out.append(title('До первой экскурсии'));
     t.trains.forEach(([train,arrival,how],n)=>out.append(btn(train+' → '+arrival.split(' ')[0],()=>read(1,n))));
     out.append(title('Общий маршрут'));t.times.forEach(v=>line(...v));out.append(para(t.extra),title('Обратно'),para(t.back.join(' · ')),fold('Что проверить перед выходом',h=>h.append(list(t.check))))
    }else if(i===1){out.append(title('Туда'));tileList(choice===1?t.trains.slice().reverse():t.trains);out.append(title('Обратно'));line(...t.back);out.append(para(t.check[3]))}
    else if(i===2){tileList(t.places);out.append(title('Что проверить перед выходом'),list(t.check))}
    else{out.append(title('Время в пути'),list(t.walk),title('Как пройти'));tileList(t.nav.flatMap((x,k)=>k%2?[]:[[x,t.nav[k+1]]]));out.append(...t.foot.map(para))}
   }else if(i===0){
    out.append(para(d.info[3]));const grid=wrap('grid21');out.append(grid);
    const ids=[[6,5,3,4,7],[0,1,2],[9,10,11,12],[8,8,8,8]];
    d.menu.forEach(([name,...items],g)=>{const card=wrap('card21',title(name));grid.append(card);
     items.forEach((v,k)=>card.append(btn(v+' ↗',()=>read(3,ids[g][k]))))})
   }else if(i===1){
    const count=small(''),items=d.shop.flatMap(x=>x[2]),update=()=>count.textContent='Отмечено '+checked.size+' из '+items.length;
    out.append(count);update();let index=0;
    for(const [group,sum,rows]of d.shop){
     out.append(wrap('cost21',node('strong','',group),node('strong','',sum)));
     for(const [name,q,unit,total]of rows){
      const id=index++,check=node('input'),row=node('label','rd-item21');check.type='checkbox';check.checked=checked.has(id);
      check.onchange=()=>{if(check.checked)checked.add(id);else checked.delete(id);update()};
      row.append(check,wrap('product21',node('span','',name),small(q+' · цена за ед. '+unit.replace('/кг','')+' ₽'+(unit.includes('/')?'/кг':''))),node('strong','',total+' ₽'));out.append(row)
     }
    }
    out.append(para(d.info[4]),para(d.info[5]));workPart(out,r,out,items.map(([name,q,,total])=>name+' · '+q+' · '+total+' ₽').join('\n'),{title:labels[i]})
   }else if(i===2){
    line(...d.prep[0]);out.append(title('31 декабря'));d.prep.slice(1).forEach(v=>line(...v))
   }else{
    const result=wrap('dish21'),select=picker('Выбрать рецепт',d.recipes.map((x,j)=>[String(j),(j+1)+'. '+x.title]),String(recipe),v=>dish(+v));
    out.append(select,result);
    function dish(j){
     recipe=j;select.value=String(j);
     const x=d.recipes[j];result.replaceChildren(title(x.title),small(x.meta),wrap('grid21',wrap('card21',title('Ингредиенты'),list(x.list)),wrap('card21',title('Приготовление'),list(x.steps,true))));
     if(x.tip)result.append(para(x.tip));
     workPart(result,r,result,[x.title,x.meta,...x.list,...x.steps.map((v,k)=>(k+1)+'. '+v),x.tip].join('\n'),{title:x.title})
    }dish(recipe)
   }
  }
  let recipe=0;
  labels.forEach((v,i)=>bar.append(btn(v,()=>read(i))));read(0)
 }
 load()
}
function familyShelf8(host,r,chosen,blocks){
 const notes=r.notebooks?.[chosen]||[];
 const docs=(h,i,seen=[])=>{
  const set=notes[i];if(!set)return;
  const sources=set.sources?.filter(f=>!seen.some(v=>v?.sha&&v.sha===f.sha));
  if(set.transcript||set.materials)originals(h,{...set,sources,quotes:[]},'');
  else if(sources?.length)h.append(fold('Другие файлы · '+sources.length,out=>originals(out,{sources,quotes:[]},'')))
 };
 if(chosen==='Семья'){
  const shelf=current('sk-mari'),main=targetBlock(r,'sk-me-29'),sheet=targetBlock(r,'sk-me-mari-sheet');
  const tabs=wrap('family20'),panel=wrap('family-pane20'),checked=new Set();
  const name=main?.title.split(' · ')[0].replace(/^Библиотека /,'')||'Детское';
  const groups=[[name,'Библиотека и творчество',3],['Поездки','Маршруты и фотографии',8],['Новый год','Меню, покупки и рецепты',1]];
  host.append(tabs,panel);
  function show(n){
   Array.from(tabs.children).forEach((card,k)=>card.setAttribute('aria-pressed',String(k===n)));
   panel.replaceChildren();
   const add=(t,draw)=>panel.append(fold(t,draw));
   if(n===0){
    if(main?.link){
     const shelfCard=wrap('library20'),open=link('Открыть библиотеку '+name+' ↗',main.link);
     open.classList.add('rd-open20');
     shelfCard.append(small('Библиотека '+name),node('h3','',main.linkLabel?.replace(/^Открыть /,'')||main.title),
      node('p','','Здесь собраны книги, авторы и история чтения. В каталоге видно, что уже прочитано и что ещё ждёт своей очереди.'),open);
     const steps=node('ol');
     for(const line of ['Введи несколько букв из названия книги или имени автора в поиске.','В каталоге выбери «Прочитано». Чтобы найти книги на будущее, открой «Другие фильтры» и выбери «Не прочитано».'])steps.append(node('li','',line));
     shelfCard.append(steps);panel.append(shelfCard)
    }else if(main)content(panel,main,r);
    const diary=sheet&&resolve(sheet);
    if(diary?.link)add('Дневник чтения',h=>h.append(link(diary.title,diary.link)));
    if(shelf?.authorNote)add('Мини-рассказы '+name+' и страницы с правками',h=>{quoted(h,shelf.authorNote);assets8(h,shelf)});
    for(const k of [2])if(notes[k])add(notes[k].title,h=>docs(h,k));
    for(const b of blocks.filter(x=>!['sk-me-53','sk-me-57',main?.id,sheet?.id].includes(x.id)))add(b.title,h=>content(h,b,r));
   }else{
    const b=targetBlock(r,n===1?'sk-me-53':'sk-me-57');
    if(b)planner21(panel,r,b,n===1,notes[n-1],checked)
   }
  }
  groups.forEach(([title,caption,art],n)=>{
   const card=tile(title,caption,()=>show(n),'portal');ico(card,art);tabs.append(card)
  });show(0)
 }else{
  const order=['sk-me-28','sk-me-broadcast','sk-me-audio327','sk-me-61'];
  const rank=b=>order.includes(b.id)?order.indexOf(b.id):order.length;
  const items=blocks.slice().sort((a,b)=>rank(a)-rank(b));
  const tabs=wrap('world19'),out=wrap('reading19'),positions=new Map();
  host.append(tabs,out);
  function show(b){
   const kind=rank(b),parts=b.sections||[],tools=wrap('tools');
   Array.from(tabs.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(items[i]===b)));
   out.replaceChildren();
   if(!parts.length||kind>1){
    out.append(node('h3','',b.title));content(out,b,r);
    if(kind===3)assets8(out,r,{where:v=>v.i===318});
    return
   }
   if(b.link)tools.append(link(b.linkLabel||b.title,b.link));
   const topic=(p,n)=>kind===0?p[0]:(n+1)+' · '+(p[1].split('\n')[2]?.trim()||p[0]);
   const nav=wrap('jump19'),page=wrap('sheet19'),files=wrap('tools');
   const select=picker(kind?'Выбрать тему':'Выбрать день',parts.map((p,i)=>[String(i),topic(p,i)]),'0',v=>read(+v));
   const prev=btn('←',()=>read(+select.value-1)),next=btn('→',()=>read(+select.value+1));
   prev.setAttribute('aria-label','Назад');next.setAttribute('aria-label','Дальше');
   nav.append(prev,select,next);
   out.append(tools);
   if(b.transcriptFile)subtitleFile(out,r,b);
   out.append(nav,page);
   function read(n){
    if(!parts[n])return;
    positions.set(b.id,n);select.value=String(n);prev.disabled=!n;next.disabled=n===parts.length-1;
    const [title,raw]=parts[n],body=wrap('pack-body');
    let lines=raw.trim().split('\n').map(x=>x.trim());
    if(!kind){
     if(lines[0]==='ЗАДАНИЕ')lines.shift();
     if(lines[0]==='День '+(n+1)+'.')lines.shift();
     if(lines[0]===title.split(' · ')[1])lines.shift()
    }else if(lines[0]===parts[0][1].split('\n')[0]&&lines[2])lines=lines.slice(3);
    const rows=[];
    for(const line of lines){
     const last=rows.length-1;
     if(rows[last]&&/^[а-яёa-z]/.test(line)&&!/[.!?:;]$/.test(rows[last]))rows[last]+=' '+line;
     else rows.push(line)
    }
    page.replaceChildren(small((kind?'Тема ':'День ')+(n+1)+' из '+parts.length),node('h3','',topic(parts[n],n).split(' · ').slice(1).join(' · ')||title),body);
    rich(body,rows.join('\n'));workPart(page,r,body,raw,{title});
    if(n+1<parts.length)page.append(btn('Дальше · '+topic(parts[n+1],n+1),()=>{read(n+1);nav.scrollIntoView?.({block:'start'})}))
   }
   read(positions.get(b.id)||0);

   if(!kind&&notes[0]?.quotes?.length)out.append(fold('Мои заметки о марафоне',h=>voiceList(h,notes[0].quotes,'')));
   const formats=[b.file,...(b.formats||[])].filter(Boolean);
   if(formats.length){
    out.append(node('h3','','Файлы'),files);
    formats.forEach((f,i)=>media(files,f,i?f.name.replaceAll('_',' '):'Скачать PDF'));
   }
   if(!kind)docs(out,1,formats);
   out.append(fold('Читать целиком',h=>{
    const notice=small('');
    h.append(btn('Скопировать всё',()=>copyWork(parts.map(p=>p.join('\n')).join('\n\n'),notice)),notice);
    for(const [n,[t,v]]of parts.entries()){h.append(node('h3','',topic(parts[n],n)));text11(h,r,t,v)}
   }))
  }
  for(const b of items){
   const i=rank(b),label=[(b.sections?.length||0)+' дней','Конспект и расшифровка','Аудиоурок','Идеи и референсы'][i]||'Материал';
   const card=tile(b.title.split(' · ')[0],label,()=>show(b),'portal');ico(card,[8,1,3,2][i]||0);tabs.append(card)
  }
  if(items.length)show(items[0])
 }

}

function guideData23(host,paint){
 const h=wrap('guide23');host.append(h);
 function load(){readEdition('materials/project-guides23.json').then(data=>{if(h.isConnected){h.replaceChildren();paint(h,data)}}).catch(()=>h.replaceChildren(btn('Повторить загрузку раздела',load)))}
 load()
}
function brief23(host,r,k){
 guideData23(host,(h,data)=>{
  const g=data[r.id];if(!g)return;
  const rows=g.ids.map(id=>targetBlock(r,id)).filter(Boolean),buttons=wrap('tools'),bank=current('sk-solution'),t=bank?.routesForTools?.[g.task];
  h.append(small(r.archived?'Архивный проект':k==='questions'?'Что проверить':k==='tasks'?'Предложение · не назначено':'Главное в проекте'),node('h3','',g.title),desc(g.lead),buttons);
  for(const b of rows){
   buttons.append(btn(b.title,()=>gotoBlock(r,b)));
   if(/^https?:\/\//i.test(b.link))buttons.append(link(b.linkLabel||'Открыть источник',b.link))
  }
  if(g.count)buttons.append(btn('Тексты и исходники · '+g.count,()=>entry(r,'depot')));
  if(!r.archived){
   const note=small(''),line=wrap('tools');
   if(k==='tasks')line.append(btn('Скопировать формулировку',()=>copyWork(g.action,note)),note);
   if(t)line.append(btn('Банк решений · '+t[0],()=>entry(bank,'bank-task-'+g.task)));
   h.append(wrap('check23',node('strong','',k==='questions'?'Для сверки':'Предлагаемый шаг'),desc(g.action),line));
  }
  if(k==='questions')for(const b of rows)h.append(fold(b.title,x=>content(x,b,r)))
 })
}
function topics23(host,r,groups){
 const tabs=wrap('life-tabs'),out=wrap('nested'),mem='topic23/'+r.id;
 const topics=groups.filter(Boolean).map(g=>[g,r.blocks.filter(b=>(b.group||'Заметки')===g&&!r.skillFamilies?.[b.id])]).filter(x=>x[1].length);
 if(list8(r))topics.push(['Файлы и ссылки',null]);
 host.append(tabs,out);
 function draw(i,j=0){
  const [name,rows]=topics[i];memory.set(mem,[i,j]);out.replaceChildren();
  Array.from(tabs.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  if(!rows)return assets8(out,r);
  const b=rows[j]||rows[0],bar=wrap('tools');
  if(rows.length>1){
   bar.append(picker('Выбрать материал',rows.map((v,k)=>[String(k),(k+1)+' · '+v.title]),String(j),v=>draw(i,+v)));
   if(j)bar.append(btn('← Назад',()=>draw(i,j-1)));
   if(j<rows.length-1)bar.append(btn('Дальше →',()=>draw(i,j+1)))
  }
  bar.append(btn('Открыть отдельно',()=>gotoBlock(r,b)));out.append(bar,node('h3','',b.title));content(out,b,r)
 }
 topics.forEach(([g,rows],i)=>tabs.append(btn(g+(rows?' · '+rows.length:''),()=>draw(i))));
 const [i,j]=memory.get(mem)||[Math.max(0,topics.findIndex(([g,a])=>a&&!/^(Обзор|Главное)$/.test(g))),0];
 if(topics.length)draw(topics[i]?i:0,topics[i]?.[1]?.[j]?j:0)
}
function index23(host,groups,all,go,r){
 const files=r?.id==='sk-files';
 const cols=wrap('shelves23');host.append(cols);
 const buckets=(files?['Отправить заказчику','Мой стиль','Скиллы и разработка','Шаблоны и воронки']:['Отправить заказчику','Проекты и заказчики','Скиллы и разработка','Дизайн и шаблоны']).map(t=>wrap('shelf23',node('h3','',t)));
 for(const g of groups){
  const i=files?(/прайс|резюме|сертификат|портфолио/i.test(g)?0:g==='Фирменный стиль'?1:/навыки|сборк|zip/i.test(g)?2:3):/прайс|резюме|сертификат|портфолио|воронки/i.test(g)?0:/проект|общие материалы|аналитика|совместная/i.test(g)?1:/навыки|сборк|инструкции|zip|исходники|инструмент/i.test(g)?2:3;
  const b=btn(files&&g==='Сборка и код'?nbTitle29:r?.catalogLabels?.[g]||taskGroup(g),()=>go(g));b.append(small(g==='Навыки'?'ChatGPT':String(all.filter(x=>x.group===g).length)));buckets[i].append(b)
 }
 for(const b of buckets)if(b.children.length>1)cols.append(b)
}
function projectFiles23(host,r,all,cards){
 const box=wrap('nested');host.append(box);
 function load(){
  box.replaceChildren(small('Загружаю список проектов…'));
  readEdition(index8().path).then(data=>{
   if(!box.isConnected)return;
   const rows=records.filter(x=>x.type==='projects'&&x.blocks).map(x=>[x,all.filter(b=>(b.ref?.[0]||resolve(b).target)===x.id),data[x.id]||[]]).filter(([,a,b])=>a.length+b.length).sort(([a],[b])=>Number(!!a.archived)-Number(!!b.archived)||a.title.localeCompare(b.title,'ru'));
   const pane=wrap('nested'),mk='file23';
   function show(id){
    const [p,docs,files]=rows.find(([x])=>x.id===id)||rows[0];memory.set(mk,p.id);
    pane.replaceChildren(wrap('tools',boxTitle(p.title),btn('К проекту',()=>entry(p)),btn('Открыть материалы',()=>entry(p,'library'))));
    if(docs.length)cards(pane,docs);
    if(files.length)shelves8(pane,p,files.map(v=>({...v,owner:p.id})))
   }
   if(!rows.length)return box.replaceChildren(small('Нет файлов проектов'));
   const id=memory.get(mk)||rows[0][0].id;
   box.replaceChildren(picker('Проект',rows.map(([p,a,b])=>[p.id,(p.archived?'Архив · ':'')+p.title+' · '+(a.length+b.length)]),id,show),pane);show(id)
  }).catch(()=>box.replaceChildren(btn('Повторить загрузку списка',load)))
 }
 load()
}

function workspaceView(r,key){
 document.body.classList.remove('project-open');tabHome(r);
 const el=wrap('page'),info=metaFor(r),article=wrap('paper'),groups=optionsOf(r);
 const rows=(info.keys||[]).map(k=>targetBlock(r,k)).filter(Boolean);
 const next=rows[0]||r.blocks[0],status=wrap('tools');
 el.append(tabsFor(r,key));root.append(el);
 if(r.id==='sk-combo'&&r.partnership){const action=tile(r.partnership.groups[2],'Роли, цены, два продукта и файлы',()=>entry(r,'partnership'),'cover');ico(action,3);el.append(action)}
 if(key==='path'){el.append(article);pickBoard(article,r);libraryButton(article,r);return}
 if(key==='library'){
  el.append(article);article.append(boxTitle('Материалы проекта'));
  const out=wrap('nested'),q=query('Найти по темам и тексту',s=>run(s));
  function run(s){
   out.replaceChildren();
   if(!s.trim()){topics23(out,r,groups);return}
   const hits=r.blocks.filter(x=>!r.skillFamilies?.[x.id]&&matches([x.title,x.group,x.notes,x.sections?.flat().join(' ')].join(' '),s));out.append(small('Найдено · '+hits.length));for(const b of hits)out.append(resultCard(r,b));searchExtras8(out,r,s)
  }
  article.append(q,out);article.append(wrap('tools',btn('Архивные вложения',()=>entry(r,'zip')),btn('История переписок',()=>entry(r,'dialogs')),btn('Загруженные вручную',()=>entry(r,'materials'))));run(q.value);return
 }
 if(typeof recordStatus==='function')status.append(small('Статус'),recordStatus(r));
 if(info.asOf)status.append(small('Последний чат · '+dated(info.asOf)));
 if(info.count)status.append(btn(word(info.count,'чат','чата','чатов'),()=>entry(r,'dialogs')));
 el.append(status);
 const active=r.space?.tasks?.find(t=>!t.archived&&t.status==='В работе')||r.space?.tasks?.find(t=>!t.archived&&t.status==='Не начали');
 const feature=r.defaultFeature,caseFile=current('sk-cases'),example=caseFile?.blocks.find(b=>b.target===r.id);
 const main=feature&&targetBlock(r,feature.first)||next;
 if(main){
  const first=tile(main.title,feature?feature.context||main.caption||main.group:main.caption||main.badge||r.desk?.boardTitle||(main.group==='Обзор'?r.notes:main.group),()=>gotoBlock(r,main),'next',feature?.labels[0]||'Открыть материал');
  ico(first,Math.max(0,list().indexOf(r)));el.append(first)
 }
 brief23(el,r,'');
 if(feature?.stats){const stats=wrap('stats');for(const [label,value] of feature.stats)stats.append(wrap('number',node('strong','',String(value)),small(label)));el.append(stats)}
 const links=wrap('tools');
 for(const [i,k] of ['second','third'].entries()){const b=feature&&targetBlock(r,feature[k]);if(b)links.append(btn(feature.labels[i+1]||b.title,()=>gotoBlock(r,b)))}
 if(example)links.append(btn('Результаты в кейсах',()=>gotoBlock(caseFile,example)));
 if(active)links.append(btn(active.title,()=>entry(r,'tasks')));
 if(links.children.length)el.append(links);
 stages(el,r);
 el.append(article);
 if(r.id==='sk-is-3')playCost(article,r);
 const calc=r.blocks.find(b=>b.calculation?.kind==='pilot');if(calc)article.append(fold(calc.title,h=>content(h,calc,r)));
 if(r.id==='sk-jg-1'&&current('sk-me')){
   const me=current('sk-me');article.append(boxTitle('Мои прайсы'));
   priceView(article,me.blocks.filter(v=>v.group==='Прайсы'));article.append(wrap('tools',btn('Услуги и опыт',()=>entry(me)),btn('Как собрать',()=>entry(current('sk-vibe')||r))))
  }
 if(r.desk?.primary){
  article.append(boxTitle(r.blocks[0].title),desc(r.blocks[0].notes));
  const ideas=r.blocks.filter(b=>b.chain&&b.group===next.group);
  article.append(boxTitle('Что предложить после видео'),small('Гипотезы · выберите тему для просмотра пути клиента'));
  const rail=wrap('topiclist');for(const b of ideas)rail.append(resultCard(r,b));article.append(rail);
 }
 const lead=feature?null:rows.find(b=>b.map||b.swatches||b.id.endsWith('-x-rights')||b.id.endsWith('-x-protocol')||b.id.endsWith('-x-targets'))||(!r.desk&&next);
 if(lead&&r.id!=='sk-is-3'){
  article.append(boxTitle(lead.title));
  if(lead.map||lead.swatches||lead.gallery||lead.notes?.length<=1800&&!lead.sections&&!lead.file&&!lead.quiz)content(article,lead,r);
  else if(lead.sections?.length)landing(article,lead,r);
  else if(lead.quiz)quizView(article,lead);
  else article.append(fold('Читать материал',x=>content(x,lead,r),true))
 }
 const featured=rows.filter(b=>b!==main&&b!==lead&&(!r.desk||b!==next));
 if(featured.length){article.append(boxTitle('Под рукой'));const grid=wrap('topiclist');for(const b of featured)grid.append(resultCard(r,b));article.append(grid)}
 if(r.routes?.length)article.append(tile(r.desk?.boardTitle||'Путь по этапам',r.routes.map(x=>x.title).join(' · '),()=>entry(r,'path'),'topic'));
 const areas=groups.filter(g=>!['Главное','Обзор'].includes(g));
 if(areas.length){article.append(boxTitle('Все темы'));groupList(article,r,areas)}
 const linked=example;
 if(linked?.funnels)showFunnel(article,linked);
 if(linked?.gallery?.length){const screens=fold('Экраны проекта · '+linked.gallery.length,h=>gallery(h,linked));article.append(screens)}
 article.append(wrap('tools',btn('Все материалы',()=>entry(r,'library')),btn('Вложения',()=>entry(r,'zip')),btn('Переписки',()=>entry(r,'dialogs'))));

}

const packs=new Map();
const personalThread=i=>[4,18,23,24,36,38,55,70,80,89,91,92,142,152,153,154,168,178,187,193,286,307,311,314,315,316,318,351].includes(i);
function sourcesFor(host,r,personal=false){
 const map=current('sk-design')?.chapters;
 if(!map||Array.isArray(r.dialogIds)&&!r.dialogIds.length)return;
 const out=wrap('nested');
 async function show(){
  try{
   const data=(await catalog()).filter(x=>(x.r===r.id||r.dialogIds?.includes(x.i))&&map[x.i]&&(r.id!=='sk-me'||personalThread(x.i)===personal)).sort((a,b)=>b.d.localeCompare(a.d));
   if(!out.isConnected||!data.length)return;
   out.replaceChildren(boxTitle('Тексты и варианты по темам'),small('Фрагменты обсуждений · сначала новые. Ответы GPT требуют сверки.'));
   for(const x of data)out.append(fold(x.title+' · '+dated(x.d),async h=>{
    const [part]=map[x.i];h.append(small('Загружаю текст…'));
    try{
     if(!packs.has(part))packs.set(part,sync.read('index/chapters-3-'+part+'.json').catch(e=>{packs.delete(part);throw e}));
     const items=(await packs.get(part))[x.i];h.replaceChildren();
     for(const a of items)h.append(fold((a.u?'Юлианна':'GPT')+' · '+a.title,v=>{
      v.append(small(dated(a.d)+' · сообщение '+a.n));
      if(a.parts.length===1)longText(v,a.parts[0][1]);else landing(v,{sections:a.parts},r);
      v.append(btn('Перейти к сообщению из ZIP',()=>{const ref=wrap('nested');v.append(ref);transcript(ref,x,a.id)}));const copy=btn('Копировать',async()=>{try{await navigator.clipboard.writeText(a.parts.map(([n,t])=>n+'\n'+t).join('\n\n'));copy.textContent='Скопировано'}catch{copy.textContent='Выделите текст вручную'}});v.append(copy)
     },items.length===1));
     const extra=wrap('nested');h.append(wrap('tools',btn('Вложения',()=>fileRoom(extra,null,x)),btn('Читать всю ветку из ZIP',()=>transcript(extra,x))),extra)
    }catch{h.replaceChildren(small('Не удалось загрузить раздел.'),btn('Повторить',show))}
   }))
  }catch{out.replaceChildren(small('Не удалось получить список источников.'),btn('Повторить',show))}
 }
 host.append(out);show()
}
const innerPersonal=['Чтение','Мой мир','Семья','Личное'];
const privateGroup=g=>innerPersonal.includes(g);
const partnerGroup=r=>r.blocks.find(b=>b.id.endsWith("-x-split"))?.group;
// Work with a private copy in this tab. Never persist a reply to a source block.
const workCopies=new WeakMap();
function workspaceCopy(r){
 if(!workCopies.has(r))workCopies.set(r,{text:new Map(),active:'intro',selection:{},answer:'',audience:0});
 return workCopies.get(r)
}
const asPlain=s=>cleanLine(s).replace(/^#{1,6}\s+/gm,'').replace(/\*\*|__/g,'').replace(/\[([^\]\n]+)\]\((https:\/\/[^)]+)\)/g,'$1 ($2)');
const saveText=(value,title)=>saveBlob(new Blob([value],{type:'text/plain;charset=utf-8'}),title.replace(/[\\/:*?"<>|]/g,'-')+'.txt');
function sayWork(el,t){el.textContent=t;el.setAttribute('role','status')}
async function copyWork(value,notice){
 if(!value.trim()){sayWork(notice,'Сначала добавь текст.');return}
 try{await navigator.clipboard.writeText(value);sayWork(notice,'Скопировано')}
 catch{
  sayWork(notice,'Выделенный текст можно скопировать вручную.');
  const manual=node('textarea','rd-work-manual');manual.readOnly=true;manual.value=value;
  manual.setAttribute('aria-label','Текст для копирования');notice.append(manual);manual.select()
 }
}
function addWork(r,value,notice){
 if(!value.trim()){sayWork(notice,'Сначала добавь текст.');return}
 const w=workspaceCopy(r);
 w.answer=w.answer?w.answer+'\n\n'+value:value;
 sayWork(notice,'Добавлено в «Мой ответ»')
}
function workPart(host,r,body,text,options={}){
 const form=wrap('work-part'),notice=small(''),get=typeof text==='function'?text:()=>asPlain(text);
 let remembered='';
 function take(){
  const sel=window.getSelection?.();
  return sel&&!sel.isCollapsed&&body.contains?.(sel.anchorNode)&&body.contains?.(sel.focusNode)?sel.toString():''
 }
 function use(){const s=remembered||take()||get();remembered='';return s}
 const copy=btn('Копировать',()=>copyWork(use(),notice)),add=btn('В ответ',()=>{
  addWork(r,use(),notice);
  if(!options.local)notice.append(btn('Открыть ответ',()=>openAnswer(r)))
 });
 for(const b of [copy,add]){
  b.onpointerdown=()=>{remembered=take()};
  b.title='Выдели фрагмент или используй весь текст'
 }
 form.append(copy,add);
 if(options.title)form.append(btn('Скачать TXT',()=>saveText(get(),options.title)));
 if(options.edit)form.append(btn('Изменить исходник',()=>blockForm(r,options.edit)));
 form.append(notice);host.append(form)
}
function personalPrices(r){
 const result=[];
 for(const [shortId,longId] of [[13,14],[15,16],[17,18]]){
  const brief=targetBlock(r,'sk-me-'+shortId),full=targetBlock(r,'sk-me-'+longId);
  if(!brief?.pages?.length||brief.access==='owner')continue;
  const lines=brief.pages[0].text.split('\n').map(s=>s.match(/^\d\d\s+(.+?)\s+(от\s+[\d\s\u00a0]+₽|по запросу)\s*$/i)).filter(Boolean);
  if(lines.length)result.push({brief,full,label:brief.title.split(' · ')[0],text:lines.map(m=>m[1]+' — '+m[2].replace(/\s+/g,' ')).join('\n')})
 }
 return result
}
function workPDF(host,title,doc){
 if(!doc?.file||doc.file.mime!=='application/pdf')return;
 const f=doc.file,action=btn('',async()=>{
  action.disabled=true;label.textContent='Загружаю…';
  try{const blob=await privateBlob(f);if(action.isConnected){saveBlob(blob,f.name);label.textContent='Скачать ещё раз · PDF'}}
  catch{label.textContent='Повторить загрузку'}finally{action.disabled=false}
 });
 const label=small('PDF · '+bytesLabel(f));
 action.classList.add('rd-work-download');
 action.setAttribute('aria-label','Скачать PDF · '+title);action.title=f.name;
 action.append(node('strong','',title),label,node('span','','↓'));host.append(action)
}
function workReply(page,r){
 const model=workspaceCopy(r),book=current('sk-cases'),prices=personalPrices(r),part=n=>targetBlock(r,'sk-me-'+n);
 const outer=wrap('work-center'),studio=wrap('work-studio'),files=wrap('work-files');
 const cases=(book?.blocks||[]).filter(b=>b.group!=='Главное'&&b.id!=='sk-cases-0'&&b.notes&&!b.draft&&b.access!=='owner');
 const tabs=wrap('work-tabs'),line=wrap('work-controls'),buttons=wrap('work-actions'),note=small(''),draft=node('textarea','rd-work-text');
 const src=(id,label,ids)=>[id,label,ids.map(part).filter(x=>x?.notes&&!x.draft&&x.access!=='owner').map(x=>[x.id,x.title,asPlain(x.notes)])];
 const choices=[src('intro','Обо мне',[0,1,20,21]),src('work','Как работаю',[2,4,5,7,8]),['ability','Компетенции',part(32).notes.split(/^### /m).filter(t=>t.trim()).map((t,i)=>['skill-'+i,t.split('\n')[0],asPlain(t.slice(t.indexOf('\n')))])],['prices','Цены',prices.map(v=>[v.brief.id,v.label,v.text])],
  ['cases','Кейсы',cases.map(b=>[b.id,b.title,asPlain(b.notes).replace(/^\|[-|:\s]+\|$/gm,'').replace(/^\|(.+)\|$/gm,(_,s)=>s.split('|').map(v=>v.trim()).join(' · ')).replace(/\n{3,}/g,'\n\n')])],
  ['answer','Мой ответ',[['answer','Ответ заказчику','']]]
 ].filter(t=>t[2].length);
 const intro=choices[0][2];
 if(part(0)?.notes&&part(21)?.notes){
  const closing=part(13)?.pages?.[0]?.text.split('С какого вопроса начинается ваша переписка?')[1]?.trim().replace(/\n/g,' ');
  intro.unshift(['intro-complete','Обо мне и с чего начнём',[part(0).notes,part(21).notes,closing?'С какого вопроса начинается ваша переписка? '+closing:''].filter(Boolean).join('\n\n')])
 }
 const cv=part(54)?.sections;
 if(cv)choices[0][2].push(['about-cv','Профессиональный опыт · из резюме',asPlain(cv[10][1].replace(/^Дополнительная информация\s*Обо мне /,'').replace(/\n(?=[а-яё])/g,' '))]);
 const top=wrap('work-heading',node('h2','','Ответ заказчику'));ico(top,0);
 const rail=wrap('work-file-list'),pricing=wrap('work-files-prices');
 function fileList(){
  pricing.replaceChildren();
  if(!prices[model.audience])model.audience=0;
  if(prices.length){
   const v=prices[model.audience];
   const kind=picker('Прайс для отправки',prices.map((p,i)=>[String(i),p.label]),String(model.audience),value=>{
    model.audience=Number(value);
    fileList();if(model.active==='prices')paint()
   });
   pricing.append(wrap('work-file-pick',node('strong','','Прайс'),kind));if(model.audience===2)pricing.append(small('Партнёрский прайс · '+v.label));
   workPDF(pricing,'Краткий · '+v.label.toLowerCase(),v.brief);
   workPDF(pricing,'Полный · '+v.label.toLowerCase(),v.full)
  }
 }
 studio.append(top,tabs,line,draft,buttons,note);
 files.append(node('h2','','Файлы для отправки'),rail,pricing);
 if(book?.portfolio)workPDF(rail,'Портфолио и кейсы',{file:book.portfolio});
 workPDF(rail,'Резюме',part(54));
 fileList();outer.append(studio,files);page.append(outer);
 draft.rows=6;draft.spellcheck=true;draft.placeholder='Добавь фрагменты из вкладок или напиши ответ здесь.';
 const copy=btn('Скопировать',()=>copyWork(chosen(),note)),add=btn('В ответ',()=>{
  addWork(r,chosen(),note);tabNames()
 }),download=btn('Скачать TXT',()=>{if(draft.value.trim())saveText(draft.value,title);else sayWork(note,'Сначала добавь текст.')});
 copy.classList.add('bk-primary');
 const reset=btn('Вернуть оригинал',()=>{model.text.delete(currentKey);paint()});
 let currentKey='',title='';const pricePart=[0,0,0];
 function chosen(){return draft.selectionEnd>draft.selectionStart?draft.value.slice(draft.selectionStart,draft.selectionEnd):draft.value}
 function flags(){
  const sel=draft.selectionEnd>draft.selectionStart;
  copy.textContent=sel?'Скопировать фрагмент':'Скопировать';
  add.textContent=sel?'Фрагмент в ответ':'+ В ответ';
  reset.hidden=!model.text.has(currentKey);
  for(const b of [copy,add,download])b.disabled=!draft.value.trim()
 }
 const links=new Map();
 function tabNames(){
  for(const [id,label]of choices){const t=links.get(id);t.textContent=label+(id==='answer'&&model.answer?' •':'');t.setAttribute('aria-pressed',String(model.active===id))}
 }
 function paint(){
  const [id,label,items]=choices.find(c=>c[0]===model.active)||choices[0];model.active=id;
  const pos=(id==='prices'?model.audience:model.selection[id])||0;
  let item=items[pos]||items[0];
  const tariff=id==='prices'?prices[pos]:null;
  const pp=tariff?.full?.pages||[];
  if(tariff&&pricePart[pos]){
   const page=pp[pricePart[pos]-1];
   if(page)item=[tariff.full.id+'-'+pricePart[pos],tariff.label+' · '+page.label,asPlain(page.text).replace(/([а-яё,])\n(?=[а-яё])/g,'$1 ')]
  }
  currentKey=item[0];title=item[1];
  tabNames();line.replaceChildren();buttons.replaceChildren(copy);
  if(items.length>1){
   const sel=picker(label,items.map((x,i)=>[String(i),x[1]]),String(pos),v=>{
    if(id==='prices'){model.audience=Number(v);fileList()}else model.selection[id]=Number(v);
    paint()
   });
   line.append(sel)
  }else line.append(small(title));
  if(tariff&&pp.length)line.append(picker('Что входит в стоимость',[['0','Все услуги и цены'],...pp.map((p,i)=>[String(i+1),p.label])],String(pricePart[pos]),v=>{pricePart[pos]=Number(v);paint()}));
  if(id==='answer'){
   draft.value=model.answer;
   const clear=btn('Очистить',()=>{
    if(!model.answer)return;
    const before=model.answer;model.answer='';paint();
    note.replaceChildren(btn('Отменить очистку',()=>{model.answer=before;paint()}))
   });
   buttons.append(download,clear);
   sayWork(note,'Черновик хранится до обновления страницы. Чтобы сохранить его, скачай TXT.')
  }else{
   draft.value=model.text.get(currentKey)??item[2];buttons.append(add,download,reset);
   sayWork(note,'Текст можно менять. Выдели часть для копирования или добавь её в «Мой ответ».')
  }
  draft.setAttribute('aria-label',title);draft.scrollTop=0;draft.setSelectionRange?.(0,0);flags()
 }
 for(const [id,label] of choices){
  const tab=btn(label,()=>{if(id!==model.active){model.active=id;paint()}});links.set(id,tab);tabs.append(tab)
 }
 draft.onselect=draft.onkeyup=draft.onclick=flags;
 draft.oninput=()=>{
  if(model.active==='answer')model.answer=draft.value;else model.text.set(currentKey,draft.value);
  tabNames();flags();sayWork(note,'Оригинал сохранён без изменений. Правки доступны до обновления страницы.')
 };
 paint();
 loadWork11(studio,(host,data)=>{
  const add=(arr,pairs,prefix)=>pairs.forEach(([label,body],i)=>arr.push([prefix+i,label,body]));
  if(data.intro)add(choices[0][2],[['Что я умею · для знакомства',asPlain(data.intro)]],'hello13-');
  if(data.pitch)add(choices[0][2],data.pitch.map(([t,s])=>['Самопрезентация · '+t,s]),'pitch-');
  add(choices[0][2],data.replies.slice(0,2),'intro11-');
  add(choices[0][2],data.position.slice(1),'position11-');
  add(choices[1][2],data.replies.slice(2),'reply11-');
  add(choices[1][2],data.flows.map(([t,path,body])=>[t,path+'\n\n'+body]),'route11-');
  if(['intro','work'].includes(model.active)){
   const pos=choices.find(c=>c[0]===model.active)[2];
   for(const [i,v]of pos.entries())if(i>=line.children[0].children.length){const opt=node('option','',v[1]);opt.value=String(i);line.children[0].append(opt)}
  }
  host.hidden=true
 })
}
const packGroup=g=>['Знакомство','Распаковка','Распаковка · 14 глав'].includes(g);
const combinedWork=(r,g)=>packGroup(g)||r.partnership?.groups.includes(g);
function loadWork11(host,render){
 const spot=wrap('edition11');host.append(spot);
 function load(){
  spot.replaceChildren(small('Загружаю тексты…'));
  readEdition('materials/work11.json').then(data=>{if(spot.isConnected){spot.replaceChildren();render(spot,data)}}).catch(()=>spot.replaceChildren(btn('Загрузить тексты ещё раз',load)))
 }
 load()
}
function text11(host,r,title,value){
 const body=wrap('pack-body');rich(body,value);host.append(body);
 workPart(host,r,body,value,{title})
}
function chapters11(host,r,title,items,opened=false){
 if(!items.length)return;
 const list=wrap('chapters11'),tools=wrap('tools');
 const view=(open)=>{for(const d of list.children)d.open=open};
 const text=items.map(([t,v])=>t+'\n\n'+asPlain(v)).join('\n\n\n');
 tools.append(btn('Читать подряд',()=>view(true)),btn('Свернуть',()=>view(false)),btn('Скачать · TXT',()=>saveText(text,title)));
 host.append(node('h3','',title),tools,list);
 items.forEach(([t,v],i)=>list.append(fold(t,h=>text11(h,r,t,v),opened&&i===0)))
}
function pitch12(area,r){
 loadWork11(area,(h,d)=>{
  if(!d.pitch)return;
  const row=wrap('tools'),out=wrap('pitch12');
  const pitches=d.intro?[['Для первого знакомства',d.intro],...d.pitch]:d.pitch;
  h.append(row,out);
  function paint(i){
   const [title,text]=pitches[i];out.replaceChildren();
   Array.from(row.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   formatted13(out,r,title,text);
  }
  pitches.forEach(([label],i)=>row.append(btn(label,()=>paint(i))));paint(0);
  h.append(btn('Посты и самопрезентации',()=>entry(r,'profile-posts')))
 })
}
function formatted13(host,r,title,text){
 const body=wrap('copy13'),note=small(''),tools=wrap('tools');let list=null;
 function inline(t){
  const escaped=t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return escaped.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>')
 }
 let html='';
 for(const part of text.trim().split(/\n\s*\n/)){
  const bullet=/^— /.test(part);
  if(bullet&&!list){list=node('ul');body.append(list);html+='<ul>'}
  if(!bullet&&list){html+='</ul>';list=null}
  const tag=bullet?'li':'p',v=part.replace(/^— /,''),row=node(tag);
  html+='<'+tag+'>'+inline(v)+'</'+tag+'>';
  v.split('**').forEach((t,i)=>{if(t)row.append(node(i%2?'strong':'span','',t))});
  (list||body).append(row)
 }
 if(list)html+='</ul>';
 const plain=asPlain(text);
 const copy=btn('Копировать с оформлением',async()=>{
  try{
   await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([plain],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);sayWork(note,'Скопировано с оформлением')
  }catch{
   try{
    const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(body);selection.removeAllRanges();selection.addRange(range);
    if(document.execCommand('copy')){sayWork(note,'Скопировано');selection.removeAllRanges()}else sayWork(note,'Текст выделен. Скопируй вручную.')
   }catch{sayWork(note,'Разреши доступ к буферу или выдели текст вручную.')}
  }
 });
 copy.classList.add('bk-primary');tools.append(copy,btn('Обычный текст',()=>copyWork(plain,note)),btn('В ответ',()=>{addWork(r,plain,note);note.append(btn('Открыть ответ',()=>openAnswer(r)))}),btn('Скачать MD',()=>saveBlob(new Blob([text],{type:'text/markdown;charset=utf-8'}),title+'.md')));
 host.append(tools,note,body)
}
function posts13(r){
 const p=surface(r,'Посты и самопрезентации','',[btn('Я в работе',()=>entry(r)),btn('Мой ответ',()=>openAnswer(r))]);
 loadWork11(p,(h,d)=>{
  const posts=[['Пост о работе с психологами',d.post],['Первое знакомство',d.intro],...d.pitch,...d.position.slice(1)];
  const list=wrap('work-tabs'),display=wrap('post13');h.append(list,display);
  function show(i){
   const [t,v]=posts[i];Array.from(list.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   display.replaceChildren(boxTitle(t),small(i===0?'Из переписки · 9 октября 2026':i<4?'Вариант для знакомства':'Из распаковки NotiBot'));
   formatted13(display,r,t,v)
  }
  posts.forEach(([t],i)=>list.append(btn(t,()=>show(i))));show(0)
 })
}
async function projectPDF13(source,meta){
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const parts=[],cache=new Map(),size=555000;
 for(const item of meta.parts){
  if(typeof item==='string'){parts.push(decode(item));continue}
  let [at,len]=item;
  if(!Number.isInteger(at)||!Number.isInteger(len)||at<0||len<0||at+len>source.size)throw Error('range');
  while(len){
   const i=Math.floor(at/size),start=at%size,take=Math.min(len,size-start),path=source.paths[i];
   if(!/^materials\/sk-media\/f\d+-\d+\.txt$/.test(path))throw Error('path');
   if(!cache.has(i))cache.set(i,decode(await sync.readText(path)));
   parts.push(cache.get(i).subarray(start,start+take));at+=take;len-=take
  }
 }
 const pdf=new Blob(parts,{type:'application/pdf'});
 if(pdf.size!==meta.size||Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await pdf.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('')!==meta.sha)throw Error('pdf');
 return pdf
}
function clientExamples13(out,r,d){
 const book=current('sk-cases'),cases=book.blocks.filter(b=>d.pdf?.[b.id]),tabs=wrap('work-tabs'),show=wrap('client13');
 out.append(boxTitle('Что отправить заказчику'),tabs,show);
 function view(i){
  Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const b=cases[i],meta=d.pdf[b.id],msg=d.messages[Number(b.id.split('-').pop())-1],notice=small('');
  const download=btn('Скачать кейс · PDF',async()=>{
   download.disabled=true;sayWork(notice,'Готовлю PDF…');
   try{const pdf=await projectPDF13(book.portfolio,meta);if(download.isConnected){saveBlob(pdf,b.title+'.pdf');sayWork(notice,'PDF готов')}}
   catch{sayWork(notice,'Не удалось собрать PDF. Повтори загрузку или скачай экраны ниже.')}finally{download.disabled=false}
  });download.classList.add('bk-primary');
  show.replaceChildren(node('h3','',b.title),small('Сообщение к файлу'),node('p','',msg),wrap('tools',download,btn('Скопировать сообщение',()=>copyWork(msg,notice)),btn('В ответ',()=>addWork(r,msg,notice)),btn('Открыть кейс',()=>gotoBlock(book,b))),notice);
  gallery(show,b);sales14(show,r,d.offer?.cases[Number(b.id.split('-').pop())-1])
 }
 const labels=['Игра с картами','Карта цен','Воркшоп','Telegram и MAX','Распродажа','Премия'];
 cases.forEach((b,i)=>tabs.append(btn(labels[Number(b.id.split('-').pop())-1],()=>view(i))));
 if(cases.length)view(0);
 const all=wrap('tools');media(all,book.portfolio,'Скачать все кейсы · PDF');out.append(all)
}

function flow12(area,r,entries,fromCase){
 loadWork11(area,(h,d)=>{
  const bar=wrap('work-tabs'),out=wrap('flow12');
  h.append(bar,out);
  const titles=['Моя воронка','Примеры для клиентов','Сценарии по задачам'];
  function paint(i){
   out.replaceChildren();Array.from(bar.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   if(i===0)return demo12(out,r,d.spec,d.offer);
   if(i===1)return clientExamples13(out,r,d);
   const select=wrap('tools'),body=wrap('scenario12');
   out.append(boxTitle('Что должен сделать клиент?'),select,body);
   function show(j){
    Array.from(select.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===j)));
    const [title,path,copy,a,b,repeat,measure,example]=d.flows[j],map=wrap('map12');
    path.split(' → ').forEach((label,n)=>map.append(wrap('point12',small('0'+(n+1)),node('strong','',label))));
    body.replaceChildren(node('h3','',title),map,node('p','',copy));
    const guide=wrap('bio12');body.append(guide);
    const rows=[['Тексты кнопок',a+'  →  '+b],['Если человек вернулся',repeat],['Что измерять',measure]];
    rows.forEach(([k,v])=>guide.append(wrap('bio-line',node('strong','',k),node('div','',v))));
    if(example)fromCase(body,example);
    workPart(body,r,body,[title,path,copy,...rows.map(x=>x.join('\n'))].join('\n\n'),{title});sales14(body,r,d.offer?.flows[j])
   }
   ['Записаться','Прийти на эфир','Пройти игру','Добавить цену','Купить продукт'].forEach((t,j)=>select.append(btn(t,()=>show(j))));show(0)
  }
  titles.forEach((t,i)=>bar.append(btn(t,()=>paint(i))));paint(0)
  h.append(fold('Для сборки моей воронки · исходники',v=>{
   const bank=current('sk-solution');
   v.append(node('p','','Документ для разработчика. Внутри оформление, тексты десяти экранов, переходы по ответам, поля формы и адаптация под телефон.'));
   const spec=bank&&targetBlock(bank,'sk-solution-kit5565');
   if(spec?.file)media(v,spec.file,'Скачать задание для NotiBot · MD');
   v.append(fold('Читать задание по разделам',x=>chapters11(x,r,'Сборка MiniApp',d.spec)));
   const vk=bank&&targetBlock(bank,'sk-solution-vk-diagram');
   if(vk)v.append(node('p','','Для работы во ВКонтакте есть отдельная схема переходов между сообщениями.'),btn('Схема воронок ВК',()=>gotoBlock(bank,vk)));
   v.append(fold('Мои заметки по выбору механики',x=>entries.forEach(b=>x.append(fold(b.title,y=>content(y,b,r))))))
  }))
 })
}
function demo12(host,r,sections,offer){
 const section=n=>sections[n+2][1];
 const part=(s,t)=>s.split('## '+t+'\n')[1]?.split('\n## ')[0].trim()||'';
 const types=section(2).split(/^### Карточка \d+\s*$/m).slice(1).map(t=>t.split('## Реализация')[0].trim().replace(/^\d+\s*/,'').split(/\n\n/));
 const hints=section(3).split(/^## Вариант .+$/m).slice(1);
 const goals=section(4).split('\n').filter(t=>/^\d\. /.test(t)).map(t=>t.slice(3).trim());
 const results=section(5).split(/^### Если main_goal = .+$/m).slice(1).map(t=>t.split('## Нижний')[0].trim());
 const steps=['Знакомство','Проект','Задача','Решение','Заявка','Итог'];
 const nav=wrap('map12'),box=wrap('walk12'),back=wrap('tools');
 let project=-1,goal=-1;
 host.append(boxTitle('Как клиент выбирает MiniApp'),node('p','','Пройди путь клиента от знакомства до заявки. Это демонстрация, данные никуда не отправляются.'),nav,box,back);
 const sales=wrap('offer14');host.append(sales);
 function step(i){
  nav.replaceChildren();box.replaceChildren();back.replaceChildren();
  steps.forEach((t,j)=>{
   const item=btn((j+1<10?'0':'')+(j+1)+'  '+t,()=>step(j));item.disabled=j>i;item.setAttribute('aria-pressed',String(i===j));nav.append(item)
  });
  if(i)back.append(btn('← Назад',()=>step(i-1)),btn('Сначала',()=>{project=goal=-1;step(0)}));
  const heading=t=>box.append(node('h3','',t)),goNext=(t,n)=>{const a=btn(t,()=>step(n));a.classList.add('bk-primary');box.append(a)};
  if(!i){
   heading(part(section(1),'Заголовок'));box.append(node('p','',part(section(1),'Подзаголовок')));
   goNext(part(section(1),'Главная кнопка'),1);
   box.append(fold('Как я работаю',v=>text11(v,r,'Как я работаю',part(section(1),'Текст'))))
  }else if(i===1){
   heading(part(section(2),'Заголовок'));
   const grid=wrap('choice12');box.append(grid);
   types.forEach(([title,subtitle],j)=>grid.append(tile(title,subtitle,()=>{project=j;goal=-1;step(2)},'topic')))
  }else if(i===2){
   box.append(small(types[project][0]));heading(part(section(4),'Заголовок'));
   const grid=wrap('choice12');box.append(grid);
   goals.forEach((t,j)=>grid.append(btn(t,()=>{goal=j;step(3)})));
   box.append(fold('Что можно собрать для такого проекта',v=>text11(v,r,types[project][0],hints[project].trim().replace(/---$/,''))))
  }else if(i===3){
   const [body,recommend]=results[goal].split('Рекомендованный тип: ');
   box.append(small(types[project][0]+'   /   '+goals[goal]));heading(recommend||part(section(5),'Заголовок'));
   rich(box,body);goNext(part(section(5),'Основная кнопка'),4);
   workPart(box,r,box,results[goal],{title:goals[goal]})
  }else if(i===4){
   heading(part(section(9),'Заголовок'));rich(box,part(section(9),'Текст'));
   box.append(node('strong','','Что заполняет клиент'));
   const fields=node('ul');part(section(9),'Поля формы').split('\n').forEach(t=>fields.append(node('li','',t)));box.append(fields);
   box.append(wrap('aside',small('Что придёт вместе с заявкой'),node('p','',[types[project][0],goals[goal],results[goal].split('Рекомендованный тип: ')[1]].join(' · '))));
   goNext('Посмотреть экран после отправки',5)
  }else{
   box.append(small('Пример подтверждения'));heading(part(section(10),'Заголовок'));rich(box,part(section(10),'Текст'));
   const text=[types[project][0],goals[goal],results[goal],part(section(9),'Поля формы'),part(section(10),'Текст')].join('\n\n');
   workPart(box,r,box,text,{title:'Путь клиента'})
  }
  sales.replaceChildren();
  if(offer)sales14(sales,r,(i>=3&&offer.goals[goal]?offer.goals[goal]+'\n\n':'')+offer.base)
 }
 step(0)
}
function catalog14(host,r,parts,index){
 loadWork11(host,(h,d)=>{
  const items=parts.map(([name,body],i)=>({name,i,lead:d.inventory?.[i],lines:body.split('\n').map(x=>x.trim()).filter(Boolean)})).filter(v=>index<0||v.i===index);
  const title=index<0?'Мои компетенции':items[0].name;
  const intro=index<0&&d.intro?d.intro.split('**Что я умею**')[0].trim():'';
  const text=(intro?intro+'\n\n':'')+items.map(({name,lead,lines})=>['**'+name+'**',lead,...lines.map(t=>t.replace(/^- /,'— '))].filter(Boolean).join('\n\n')).join('\n\n');
  formatted13(h,r,title,text);
  const body=h.children[h.children.length-1];const opening=intro?Array.from(body.children).slice(0,intro.split(/\n\s*\n/).length):[];body.replaceChildren(...opening);body.classList.add('rd-inventory14');
  for(const {name,i,lead,lines}of items){
   const card=wrap('skill14'),head=wrap('heading14',small('0'+(i+1)),node('h3','',name));
   body.append(card);card.append(head);
   if(lead)card.append(node('p','rd-lead14',lead));
   let list;
   for(const line of lines){
    if(/^[-—] /.test(line)){
     if(!list){list=node('ul','rd-services14');card.append(list)}
     list.append(node('li','',line.slice(2)))
    }else{list=null;card.append(node('p','',line))}
   }
  }
 })
}
function sales14(host,r,text){
 if(!text)return;
 const box=wrap('sales14',boxTitle('Что вы получите'));host.append(box);formatted13(box,r,'Что вы получите',text)
}
function expertise11(r,g){
 const area=surface(r,g,'',[btn('Я в работе',()=>entry(r)),btn('Мой ответ',()=>openAnswer(r))]);
 const mine=n=>targetBlock(r,'sk-me-'+n);
 const cases=current('sk-cases'),cv=mine(54);
 const fromCase=(h,id)=>{
  const b=cases&&targetBlock(cases,'sk-cases-'+id);
  if(b)h.append(btn('Кейс · '+b.title,()=>gotoBlock(cases,b)))
 };
 const entries=r.blocks.filter(b=>b.group===g);
 if(g==='Компетенции'){
  area.append(boxTitle('Что я умею'));
  const parts=mine(32).notes.split(/^### /m).filter(x=>x.trim()).map(s=>[s.split('\n')[0],s.slice(s.indexOf('\n')).trim()]);
  const jump=wrap('work-tabs'),show=wrap('chapter11');area.append(jump,show);
  const examples=[[1,5],[2,4],[3,6],[5],[1,2],[],[3,6]];
  function choose(i){
   for(const [k,b]of Array.from(jump.children).entries())b.setAttribute('aria-pressed',String(k===i+1));
   show.replaceChildren();
   if(i===parts.length)return pitch12(show,r);
   catalog14(show,r,parts,i);
   if(i<0)return;
   const row=wrap('tools');show.append(row);for(const id of examples[i]||[])fromCase(row,id);
   if(i===6)row.append(btn('Палитра и исходники',()=>entry(r,'appearance')));
   if(i===1)row.append(btn('Сценарии воронок',()=>openGroup(r,'Воронки')))
  }
  jump.append(btn('Полная опись',()=>choose(-1)));
  parts.forEach(([title],i)=>jump.append(btn(title,()=>choose(i))));
  jump.append(btn('Тексты для знакомства',()=>choose(parts.length)));choose(-1);
  area.append(btn('Скачать все компетенции · TXT',()=>saveText(parts.map(x=>x.join('\n\n')).join('\n\n\n'),'Компетенции')));
  chapters11(area,r,'Как я веду проект',entries.map(x=>[x.title,x.notes]));
  if(cv?.sections)chapters11(area,r,'Опыт из резюме',[1,2,3,9].map(i=>cv.sections[i]));
  const study=current('sk-study');if(study)area.append(btn('Курсы и сертификаты',()=>entry(study)))
 }else{return flow12(area,r,entries,fromCase)}
 area.append(fold('Редактировать мои записи',h=>entries.forEach(b=>h.append(btn(b.title,()=>blockForm(r,b))))))
}
function prose15(host,notes){
 let list;
 const lines=cleanLine(notes).split('\n');
 for(let j=0;j<lines.length;j++){
  const str=lines[j];
  if(str.trim().startsWith('|')){
   let end=j+1;while(end<lines.length&&lines[end].trim().startsWith('|'))end++;
   rich(host,lines.slice(j,end).join('\n'));list=null;j=end-1;continue
  }
  const line=str.trim();if(!line)continue;
  const bullet=/^[-*] /.test(line),quote=/^> /.test(line),heading=/^#+ /.test(line);
  if(!bullet)list=null;
  if(bullet&&!list){list=node('ul');host.append(list)}
  const el=node(bullet?'li':quote?'blockquote':heading?'h3':'p');
  line.replace(/^(?:[-*>]|#+) /,'').split('**').forEach((part,i)=>{if(part)el.append(node(i%2?'strong':'span','',part))});
  (list||host).append(el)
 }
}
function complete11(page,r,chapters){
 const body=wrap('chapters11'),tools=wrap('tools');
 body.classList.add('rd-book15');
 const title=b=>b.title.replace(/^\d+\.\s*/,'');
 function jump(i){
  const d=body.children[i];d.open=true;d.ontoggle?.();
  d.children[0].focus?.({preventScroll:true});d.scrollIntoView?.({block:'start'})
 }
 const index=fold('Оглавление',host=>{
  const grid=wrap('index15');host.append(grid);
  chapters.forEach((b,i)=>grid.append(btn(b.title,()=>{index.open=false;jump(i)})))
 });
 index.classList.add('rd-indexfold15');
 const quick=picker('Перейти к разделу',[['','Выбрать раздел · '+chapters.length],...chapters.map((b,i)=>[String(i),b.title])],'',v=>{
  if(v==='')return;
  index.open=false;quick.value='';jump(Number(v))
 });
 const switcher=node('label','rd-switch16');switcher.append(node('span','','Перейти к разделу'),quick);
 const doc=chapters.map(x=>x.title+'\n\n'+asPlain(x.notes)).join('\n\n\n');
 tools.append(btn('Читать подряд',()=>{for(const d of body.children)d.open=true}),btn('Свернуть главы',()=>{for(const d of body.children)d.open=false;index.open=false}),btn('Скачать все главы · TXT',()=>saveText(doc,'Моя распаковка')));
 page.append(index,tools,small('Рабочая версия. Цифры и планы стоит сверить перед отправкой.'),switcher,body);
 for(const [i,b]of chapters.entries()){
  const d=fold(title(b),h=>{
   const prose=wrap('pack-body');h.append(prose);prose15(prose,b.notes);
   workPart(h,r,prose,b.notes,{title:b.title,edit:b});
   const row=wrap('turn15');
   if(i)row.append(btn('← Предыдущая',()=>jump(i-1)));
   row.append(btn('К оглавлению',()=>{index.open=true;index.children[0].focus?.({preventScroll:true});index.scrollIntoView?.({block:'start'})}));
   if(i+1<chapters.length)row.append(btn('Следующая →',()=>jump(i+1)));
   h.append(row)
  },i===0);
  d.children[0].replaceChildren(node('span','rd-number15',String(i+1).padStart(2,'0')),node('span','',title(b)));
  ico(d,1+Math.floor(i/4));body.append(d)
 }
 loadWork11(page,(h,v)=>{
  h.append(btn('Скачать оригинал · MD',()=>saveBlob(new Blob([v.source],{type:'text/markdown;charset=utf-8'}),'Распаковка.md')));
  h.append(fold('Идеи по позиционированию после распаковки',x=>text11(x,r,'Позиционирование',v.conclusion)))
 })
}
function architect11(page,r){
 loadWork11(page,(h,d)=>{
  chapters11(h,r,'Архитектор NotiBot',d.position,true);
  chapters11(h,r,'Готовая структура приложения и тексты экранов',d.spec);
  const bank=current('sk-solution');for(const id of ['kit5565','13','14']){
   const b=bank&&targetBlock(bank,'sk-solution-'+id);if(b&&resolve(b).file)media(h,resolve(b).file,'Скачать · '+b.title)
  }
 });
 const source=current('sk-loons-2');if(source)assets8(page,source,{where:x=>x.i===66,label:'Продажи · встреча с расшифровкой'})
}

function profileSwitch(r,key){
 const two=wrap('duo');
 for(const [v,t,caption] of [['','Я в работе','Опыт, услуги и портфолио'],['life','Личное','Чтение, семья и дневник']]){
  const b=tile(t,caption,()=>entry(r,v),'portal',key===v?'Открыто':'Перейти');b.setAttribute('aria-pressed',String(key===v));ico(b,v?7:0);two.append(b)
 }
 
 return two
}
function workHome(r){
 head(r.title,r.notes,[btn('Добавить запись',()=>blockForm(r))],[[labels[r.type],()=>go(r.type)],['Я в работе']]);
 const page=wrap('page'),out=wrap('work-index');page.classList.add('rd-working');root.append(page);
 page.append(profileSwitch(r,''));
 workReply(page,r);
 const library=wrap('work-sources'),search=query('Поиск по рабочим материалам',find);
 library.append(wrap('work-row',boxTitle('Мои материалы'),search),out);page.append(library);
 const order=['Распаковка','Портфолио','Прайсы','Компетенции','Воронки','Резюме и работа','Моё оформление'];
 const groups=optionsOf(r).filter(g=>g&&!privateGroup(g));
 function find(term){
  out.replaceChildren();
  if(term.trim()){
   const items=r.blocks.filter(x=>{
    if(!groups.includes(x.group)||x.access==='owner')return false;
    const b=resolve(x);
    return b.access!=='owner'&&matches([x.group,x.title,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(p=>p.text).join(' '),b.file?.name].join(' '),term)
   });
   const list=wrap('topiclist');out.append(small(items.length?'Найдено · '+items.length:'Нет совпадений в рабочих материалах'),list);
   for(const b of items)list.append(resultCard(r,b,combinedWork(r,b.group)?'Распаковка':b.group));
   return
  }
  const grid=wrap('covers'),more=wrap('work-more');
  const info={
   'Распаковка':'14 глав, подход к работе и тексты о себе',
   'Портфолио':'Работы, экраны, цифры и полный PDF',
   'Прайсы':'Все версии, состав услуг и сравнение цен',
   'Компетенции':'MiniApp, сайты, боты, GetCourse и ещё три направления',
   'Воронки':'Моя воронка, шесть кейсов и сценарии',
   'Резюме и работа':'Опыт работы, условия и сертификаты',
   'Моё оформление':'Иллюстрации, палитра и файлы стиля'
  };
  for(const [i,g]of [...new Set([...order,...groups])].entries()){
   if((combinedWork(r,g)&&g!=='Распаковка')||!groups.includes(g)&&g!=='Распаковка')continue;
   if(g==='Распаковка'&&!groups.some(packGroup))continue;
   const name=g==='Портфолио'?'Портфолио и кейсы':g;
   const item=tile(name,info[g]||r.blocks.find(x=>x.group===g)?.title,()=>g==='Распаковка'?openGroup(r,'Распаковка'):openGroup(r,g),i<3?'cover':'topic');
   if(i<3){ico(item,[3,1,5][i]);grid.append(item)}else more.append(item)
  }
  more.prepend(tile('Посты и самопрезентации','Для знакомства, психологов и соцсетей',()=>entry(r,'profile-posts')));
  if(list8(r))more.append(tile('Мои иллюстрации','Картинки для представления MiniApp',()=>entry(r,'depot')));
  out.append(grid,more)
 }
 find(search.value);
 page.append(wrap('tools',btn('Редактировать профиль',()=>recordForm(r,r.type)),btn('Переписки',()=>entry(r,'dialogs')),btn('Вложения',()=>entry(r,'zip')),btn('Все записи',()=>go(r.type,null,null,'classic'))))
}
function openAnswer(r){
 workspaceCopy(r).active='answer';entry(r)
}
function packView(r,key,group,raw){
 const lead=r.blocks.filter(x=>packGroup(x.group)&&x.group!=='Распаковка · 14 глав'&&x.access!=='owner');
 const chapters=r.blocks.filter(b=>b.group==='Распаковка · 14 глав'&&b.access!=='owner');
 const collaboration=key==='partnership'||r.partnership?.groups.includes(group)||r.partnership?.groups.includes(raw?.group);
 const arch=key==='profile-architect',full=!arch&&!collaboration&&(group==='Распаковка'||group==='Распаковка · 14 глав'||key==='profile-chapters'||chapters.includes(raw));
 const page=surface(r,'Распаковка','',[btn('Я в работе',()=>entry(r)),btn('Мой ответ',()=>openAnswer(r))]);
 page.classList.add('rd-my-pack');
 const bar=wrap('work-tabs');
 function menu(label,dest,on){const b=btn(label,()=>entry(r,dest));ico(b,[8,1,3][bar.children.length]);b.setAttribute('aria-pressed',String(on));bar.append(b)}
 if(chapters.length)menu('Полная распаковка · '+chapters.length,'profile-chapters',full);
 menu('Архитектор NotiBot','profile-architect',arch);
 menu('Тексты о себе','profile-texts',!collaboration&&!full&&!arch);
 
 page.append(bar);
 if(arch){architect11(page,r);return}
 if(full&&!raw){complete11(page,r,chapters);return}
 if(collaboration){partner(r,page,raw);return}
 const rows=full?chapters:lead;if(!rows.length)return;
 
 const header=wrap('work-row'),output=wrap('pack-text'),footer=wrap('work-row');
 const pos=Math.max(0,rows.indexOf(raw));
 const select=picker('Выбрать текст',rows.map((b,i)=>[String(i),b.title]),String(pos),v=>gotoBlock(r,rows[Number(v)]));
 header.append(select);page.append(header);
 if(full){
  const doc=rows.map(x=>x.title+'\n\n'+asPlain(x.notes)).join('\n\n\n');
  header.append(btn('Скачать все главы · TXT',()=>saveText(doc,'Моя распаковка')));
  page.append(small('Рабочая версия · перед отправкой проверь цифры и формулировки.'))
 }
 const item=rows[pos],chapter=wrap('pack-body');
 page.append(output);
 if(full)prose15(chapter,item.notes);else rich(chapter,item.notes);
 workPart(output,r,chapter,item.notes,{title:item.title,edit:item});output.append(chapter);
 const steps=wrap('tools');
 if(pos)steps.append(btn('← Назад',()=>gotoBlock(r,rows[pos-1])));
 steps.append(small((pos+1)+' из '+rows.length));
 if(pos+1<rows.length)steps.append(btn('Дальше →',()=>gotoBlock(r,rows[pos+1])));
 footer.append(steps,small('Выдели фрагмент или используй весь текст.'));
 page.append(footer);if(!full)loadWork11(page,(h,d)=>{chapters11(h,r,'Ответы заказчикам · варианты',d.replies);chapters11(h,r,'Профиль и публикации в Threads · варианты',d.threads)});
 if(item.source)page.append(small('Источник · '+cleanLine(item.source).replace(/ · версия GPT.*/,'').replaceAll('**','')))
}
function profileHome(r,key){
 document.body.classList.remove('project-open');
 if(key!=='life')return workHome(r);
 const all=optionsOf(r),main=wrap('page'),two=profileSwitch(r,key),out=wrap('shelves');
 head(r.title,'Личные записи',[btn('Редактировать',()=>recordForm(r,r.type)),btn('Добавить запись',()=>blockForm(r))],[[labels[r.type],()=>go(r.type)]]);
 const groups=innerPersonal.filter(g=>all.includes(g)),buttons=wrap('tools');
 const find=q=>{
  out.replaceChildren();
  if(q.trim()){
   const results=r.blocks.filter(b=>groups.includes(b.group)&&matches([b.group,b.title,resolve(b).notes,resolve(b).sections?.flat().join(' ')].join(' '),q));
   out.append(small('Найдено · '+results.length));
   const list=wrap('topiclist');for(const b of results)list.append(resultCard(r,b,b.group));out.append(list);findLife(out,r,q);return
  }
  const covers=wrap('covers');out.append(covers);
  for(const [i,g] of groups.entries()){
   const rows=r.blocks.filter(b=>b.group===g);
   const line=g==='Личное'?'Мои ответы и записи по темам':g==='Чтение'?'Моя полка, заметки и оценки':rows.slice(0,2).map(b=>b.title).join(' · ');
   const card=tile(g==='Личное'?'Мои слова и планы':g,line,()=>openGroup(r,g),'cover','Личное');ico(card,4+i);covers.append(card)
  }
  if(r.journalIndex){
   const shortcuts=wrap('picks');
   for(const [i,t] of r.journalIndex.entries()){
    const b=tile(t.title,t.subtitle,()=>entry(r,'journal-'+t.key),'cover','Дневник · 0'+(i+1));ico(b,i+3);shortcuts.append(b)
   }
   out.append(boxTitle('Личный дневник'),shortcuts)
  }else if(r.privateDiary){covers.append(tile('Личный дневник','Мои записи по датам',()=>entry(r,'diary'),'cover','Личное'))}
 };
 const input=query('Поиск в личных записях',find);
 main.append(two,input,out,buttons);root.append(main);find(input.value);
 buttons.append(btn('Переписки',()=>entry(r,'life-dialogs')),btn('Вложения',()=>entry(r,'life-zip')));
 if(r.privateArchive)buttons.append(btn('Отдельные записи',()=>entry(r,'personal')));
}
const appearanceGroup=g=>g==='Моё оформление'||g==='Фирменный стиль';
const imageFile=f=>/^image\/(?:png|webp|gif|jpeg)$/.test(f.mime);
async function privateBlob(file,progress){
 if(!file.paths?.length||!file.paths.every(p=>/^materials\/sk-media\/f\d+(-\d+)?\.txt$/.test(p)))throw Error('path');
 let done=0;
 const pieces=new Array(file.paths.length);let index=0;
 await Promise.all(Array.from({length:Math.min(file.paths.length,4)},async()=>{
  while(index<file.paths.length){const i=index++,p=file.paths[i];
  const chunk=Uint8Array.from(atob(await sync.readText(p)),c=>c.charCodeAt(0));
  pieces[i]=chunk;progress?.(++done,file.paths.length)}
 }));
 const blob=new Blob(pieces,{type:file.mime});
 if(blob.size!==file.size)throw Error('size');
 if(/^[a-f0-9]{64}$/.test(file.sha)&&globalThis.crypto?.subtle){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));
  if(Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('')!==file.sha)throw Error('file')
 }
 return blob
}
function originalPicture(host,art,items){
 const bar=wrap('switch'),stage=wrap('exhibit'),caption=wrap('caption');
 let version=0,url='';
 const release=()=>{if(url)URL.revokeObjectURL(url);url=''};
 const watcher=new MutationObserver(()=>{if(!stage.isConnected){release();version++;watcher.disconnect()}});
 host.append(bar,stage,caption);watcher.observe(root,{childList:true,subtree:true});
 async function show(b,i){
  const id=++version;release();
  Array.from(bar.children).forEach((v,n)=>v.setAttribute('aria-pressed',String(n===i)));
  const status=small('Загружаю изображение…');status.setAttribute('role','status');stage.replaceChildren(status);
  const file=b.file;caption.replaceChildren(node('strong','',b.title),desc(b.notes));
  try{
   const blob=await privateBlob(file,(n,m)=>status.textContent='Загрузка · '+n+' / '+m);
   if(version!==id||!stage.isConnected)return;
   url=URL.createObjectURL(blob);
   const view=node('img');view.alt=b.title;view.src=url;
   const original=node('a','rd-btn','Скачать оригинал · '+file.name.split('.').pop().toUpperCase());original.href=url;original.download=file.name;
   const zoom=btn('Увеличить',()=>{zoom.textContent=stage.classList.toggle('large')?'Уменьшить':'Увеличить'});
   stage.classList.remove('large');stage.replaceChildren(view);caption.append(wrap('tools',zoom,original))
  }catch{
   if(id===version)stage.replaceChildren(small('Изображение пока недоступно'),btn('Загрузить ещё раз',()=>show(b,i)))
  }
 }
 items.forEach((b,i)=>bar.append(btn(b.title.split(' · ')[0],()=>show(b,i))));
 if(items.length)show(items[0],0)
}
function visualRoom(host,art){
 document.body.classList.remove('project-open');
 const spec=art.visual,find=id=>targetBlock(art,id),bank=!!host.visualMethod,lead=bank?targetBlock(host,host.visualMethod):find(spec.guide);
 const main=wrap('page'),paper=wrap('paper'),top=wrap('tools'),deck=wrap('studio'),side=wrap('caption'),view=wrap('viewer');
 const title=bank?'Фирменный стиль':'Моё оформление';
 head(art.title,title,[btn('← '+labels[host.type],()=>entry(host))],[[labels[host.type],()=>entry(host)],[title]]);
 root.append(main);main.append(top,paper);paper.append(deck);deck.append(view,side);
 const images=spec.media.map(find).filter(b=>b?.file&&imageFile(b.file));
 if(spec.bundle?.length){
  const bar=wrap('folio-file',wrap('caption',small('Стиль · '+spec.bundle.length+' файлов'),node('strong','','Русский текст, оригиналы и графика')),bundle('Скачать весь стиль · ZIP',spec.bundle,'style.zip'));
  if(spec.ru)media(bar,spec.ru,'Русская версия · MD');main.prepend(bar)
 }
 for(const f of spec.extras||[])if(imageFile(f))images.push({file:f,title:f.name.endsWith('.gif')?'Все состояния':'16 поз',notes:f.name});
 if(images.length)originalPicture(view,art,images);
 if(lead)side.append(small(bank?'Решение':'Визуальный стиль'),boxTitle(lead.title),desc(lead.notes));
 if(!bank&&lead)workPart(side,host,side,lead.notes,{title:lead.title});
 if(!bank)for(const b of host.blocks.filter(b=>b.access==='owner'&&appearanceGroup(b.group)))side.append(fold(b.title,h=>content(h,b,host)));
 const opposite=current(bank?'sk-me':'sk-solution');
 if(opposite?.visualLibrary===art.id)side.append(btn(bank?'К моему оформлению':'Как применить стиль',()=>entry(opposite,'appearance')));
 const sections=[];
 function add(t){
  const section=wrap('atelier');section.append(boxTitle(t));paper.append(section);sections.push([t,section]);return section
 }
 if(bank&&lead?.sections?.length)landing(add('Как применить'),lead,host);
 const colors=find(spec.colors);
 if(colors){const section=add('Палитры');section.append(desc(colors.notes),small('Нажмите на цвет, чтобы скопировать HEX'));swatchPicker(section,colors)}
 const instructions=add('Скиллы и исходники');
 for(const b of spec.instructions.map(find).filter(Boolean))instructions.append(fold(b.title,h=>content(h,b,art),b===find(spec.instructions[0])));
 for(const [t,section] of [['Иллюстрации',deck],...sections])top.append(btn(t,()=>section.scrollIntoView({block:'start'})));
 paper.append(wrap('tools',...(!bank?[btn('Открыть переписки о стиле',()=>entry(art,'dialogs'))]:[]),btn('К началу',()=>main.scrollIntoView({block:'start'}))))
}
function accordion(host,r,blocks,first){
 const a=wrap('tools'),list=wrap('nested');
 if(blocks.length>1)for(const [title,flag]of [['Развернуть всё',true],['Свернуть всё',false]])a.append(btn(title,()=>{for(const el of list.children)el.open=flag}));
 for(const [i,b] of blocks.entries()){
  const item=resolve(b),s=fold(item.title,h=>content(h,b,r),first&&i===0);
  if(item.badge||item.caption||item.file||b.ref)s.children[0].append(small([item.caption,item.badge,item.file?.name?.split('.').pop()?.toUpperCase(),b.ref?current(b.ref[0])?.title:''].filter(Boolean).join(' · ')));
  list.append(s)
 }
 host.append(a,list)
}
function swatchPicker(host,b){
 for(const [label,colors] of b.swatches){
  const grid=wrap('colors');host.append(node('h3','',label),grid);
  for(const [hex,title] of colors)if(/^#[0-9a-f]{6}$/i.test(hex)){
   const square=node('span','bk-color');square.style.backgroundColor=hex;
   const item=btn('',async()=>{try{await navigator.clipboard.writeText(hex);note.textContent='Скопировано'}catch{note.textContent='Код цвета указан выше'}});
   const note=small(title);item.append(square,node('strong','',hex),note);grid.append(item)
  }
 }
}
async function slideData(slide){
 const data=await Promise.all(slide.paths.map(async path=>{
  if(!/^materials\/gallery3\/s\d+-\d+\.txt$/.test(path))throw Error();
  return sync.readText(path)
 }));
 const bytes=Uint8Array.from(atob(data.join('')),c=>c.charCodeAt(0));
 if(bytes.length!==slide.size)throw Error();
 if(globalThis.crypto?.subtle){
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(digest!==slide.sha)throw Error()
 }
 return new Blob([bytes],{type:slide.mime==='image/webp'?'image/webp':'image/png'})
}
function gallery(host,b){
 const panel=wrap('gallery'),bar=wrap('tools'),holder=wrap('asset'),note=small(''),slides=b.gallery;
 let serial=0,url='',pos=0;
 function release(){if(url)URL.revokeObjectURL(url);url=''}
 async function show(i){
  pos=i;const mark=++serial,s=slides[i];
  release();bar.replaceChildren();holder.replaceChildren();note.textContent='Загружаю слайд…';
  for(const [j,a] of slides.entries()){const opt=btn(slides.length===1?'Афиша':'Слайд '+(j+1),()=>show(j));opt.setAttribute('aria-pressed',String(j===pos));bar.append(opt)}
  try{
   const blob=await slideData(s);if(mark!==serial||!panel.isConnected)return;
   url=URL.createObjectURL(blob);
   const ext=blob.type==='image/webp'?'webp':'png';const img=node('img'),download=node('a','rd-btn','Скачать '+ext.toUpperCase()+' · '+Math.round(s.size/1024)+' КБ');
   img.alt=b.title+' · слайд '+(i+1);img.src=url;img.width=s.width;img.height=s.height;download.href=url;download.download=b.title.replace(/[\\/:*?"<>|]/g,'-')+' — '+(i+1)+'.'+ext;
   img.onerror=()=>{note.textContent='Файл найден, но изображение не удалось показать.'};
   const zoom=btn('Увеличить',()=>{const large=holder.classList.toggle('bk-zoom');zoom.textContent=large?'Целиком':'Увеличить'});
   holder.classList.remove('bk-zoom');holder.append(img);bar.append(zoom,download);
   if(panel.requestFullscreen)bar.append(btn('На весь экран',()=>document.fullscreenElement?document.exitFullscreen():panel.requestFullscreen()));
   note.textContent=slides.length===1?'Изображение из макета · '+s.width+' × '+s.height:'Материал из портфолио · разрешение на показ третьим лицам не подтверждено'
  }catch{if(mark===serial){note.textContent='Не удалось загрузить слайд или проверить его целостность.';holder.append(btn('Загрузить ещё раз',()=>show(i)))}}
 }
 panel.append(bar,holder,note);host.append(panel);
 if(typeof MutationObserver!=='undefined'){
  const watch=new MutationObserver(()=>{if(!panel.isConnected){release();watch.disconnect()}});watch.observe(root,{subtree:true,childList:true})
 }
 show(0)
}
function oneBlock(r,b){
 document.body.classList.remove('project-open');
 const back=r.id==='sk-me'&&privateGroup(b.group)?'life':'',el=wrap('page'),paper=wrap('paper');
 head(resolve(b).title,b.group||'Материал', [btn('К разделу',()=>openGroup(r,b.group||'Заметки'))],[[labels[r.type],()=>go(r.type)],[r.title,()=>entry(r,back)],[b.group||'Материал']]);
 if(r.type==='projects')el.append(tabsFor(r,'library'));
 root.append(el);el.append(paper);
 if(r.type==='projects'||r.deskIndex){
  const items=r.blocks.filter(x=>x.group===b.group&&(!r.catalogOmit?.includes(x.id)||x===b)&&(!r.skillFamilies?.[x.id]||b===x));
  if(items.length>2)paper.append(picker('В этом разделе',items.map(x=>[x.id,x.title]),b.id,id=>gotoBlock(r,targetBlock(r,id))))
 }
 if(b.badge)paper.append(small(b.badge));
 if(r.deskIndex){
  const bar=wrap('tools',btn('← '+r.title,()=>entry(r)),btn('Ко всем материалам',()=>entry(r,'bank-all')));
  for(const [i,t]of (r.routesForTools||[]).entries())if(t[2].includes(b.id))bar.append(btn(t[0],()=>entry(r,'bank-task-'+i)));
  paper.append(bar)
 }
 if(b.chain){
  const stages=wrap('rail');b.chain.forEach((t,i)=>stages.append(wrap('stage',small(String(i+1)),node('strong','',t))));paper.append(stages)
 }
 if(r.id==='sk-is-3'&&b===r.blocks[1])playCost(paper,r);
 content(paper,b,r);
 if(b.exampleRef){
  const [key,id]=b.exampleRef,owner=current(key),sample=owner&&targetBlock(owner,id);
  if(sample)paper.append(btn('Пример из проекта · '+owner.title+' · '+sample.title,()=>gotoBlock(owner,sample)))
 }
 if(r.type==='projects'&&!b.direct8)libraryButton(paper,r);
 const children=variants8(r,b);
 if(children.length){
  const top=targetBlock(r,family8(r,b));
  if(top!==b&&top)paper.prepend(btn('Основная инструкция · '+top.title,()=>gotoBlock(r,top)));
  const related=children.filter(x=>x!==b);
  if(related.length)paper.append(fold('Другие версии и исходники · '+related.length,h=>{
   for(const x of related){const item=resolve(x),row=wrap('leaf',node('strong','',item.title),small([item.collection,item.file?.name].filter(Boolean).join(' · ')),btn('Открыть версию',()=>gotoBlock(r,x)));if(item.file)media(row,item.file,'Скачать файл');h.append(row)}
  }))
 }
 const same=r.blocks.filter(x=>x.group===b.group&&!r.skillFamilies?.[x.id]&&!r.catalogOmit?.includes(x.id)),i=same.indexOf(b),nav=wrap('tools');
 if(i>0)nav.append(btn('← '+same[i-1].title,()=>gotoBlock(r,same[i-1])));
 if(i>=0&&i+1<same.length)nav.append(btn(same[i+1].title+' →',()=>gotoBlock(r,same[i+1])));
 paper.append(nav);
 if(b.sharedClients)for(const id of b.sharedClients){const c=clients.find(x=>x.id===id);if(c)paper.append(btn('К заказчику · '+c.title,()=>go('projects',id)))}
 if(b.origin?.chat)paper.append(fold('Источник и переписка',async h=>{
  const a=(await catalog()).find(x=>x.id===b.origin.chat);if(!a)return;
  h.append(small(a.title+' · '+(b.origin.date?dated(b.origin.date):'запись встречи')));
  const v=wrap('nested');h.append(wrap('tools',btn('Исходное сообщение из ZIP',()=>transcript(v,a,b.origin.message)),btn('Вложения',()=>fileRoom(v,null,a))),v)
 }))
}

const editions=new Map();
function readEdition(path){
 if(!editions.has(path))editions.set(path,sync.read(path).catch(e=>{editions.delete(path);throw e}));
 return editions.get(path)
}
const cleanLine=s=>String(s??'').replace(/\ue200[^\ue201]*\ue201/g,'').replace(/&(?:amp;)?#(?:x20|32|xa0|160);|&nbsp;|\u200b/gi,' ').replace(/^\s*\**Источник · [^\n]*версия GPT[^\n]*$/gmi,'').replace(/^\s*[-_=]{12,}\s*$/gm,'').trim();
function quoted(host,s){
 host.append(node('blockquote','rd-quoted',cleanLine(s).replaceAll('**','')))
}
function saveBlob(blob,name){
 const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function bundle(label,items,filename){
 const b=btn(label,async()=>{
  b.disabled=true;
  try{
   const data=Object.create(null);
   for(const [i,v] of items.entries()){
    const f=v.file||v;
    b.textContent='Собираю · '+(i+1)+' / '+items.length;
    let name=f.name.replace(/[\\/:*?"<>|]/g,'-').replace(/^\.+/,'');
    const folder=v.file?String(i+1).padStart(2,'0')+' '+v.title.replace(/[\\/:*?"<>|]/g,'-').slice(0,66)+'/':'';
    if(data[folder+name])name=(i+1)+'-'+name;
    data[folder+name]=new Uint8Array(await (await privateBlob(f)).arrayBuffer())
   }
   saveBlob(new Blob([window.fflate.zipSync(data,{level:0})],{type:'application/zip'}),filename);b.textContent=label
  }catch{b.textContent='Повторить загрузку · '+label}finally{b.disabled=false}
 });b.classList.add('bk-primary');return b
}
function surface(r,name,caption,actions=[]){
 document.body.classList.remove('project-open');
 head(name,caption,actions,[[labels[r.type],()=>go(r.type)],[name]]);
 const el=wrap('page'),panel=wrap('paper');el.append(panel);root.append(el);return panel
}
function picker(label,items,active,run){
 const sel=node('select','rd-section-picker');sel.setAttribute('aria-label',label);
 for(const [key,title]of items){const opt=node('option','',title);opt.value=key;opt.selected=key===active;sel.append(opt)}
 sel.onchange=()=>run(sel.value);return sel
}
function voiceList(host,entries,initial=''){
 if(!entries?.length)return;
 const search=node('input','rd-search'),dest=wrap('voice-list'),count=small('');
 search.type='search';search.placeholder='Найти мои слова или дату';search.value=initial;search.setAttribute('aria-label',search.placeholder);
 function draw(){
  const q=search.value.trim(),rows=entries.filter(e=>!q||matches(e.date+' '+dated(e.date)+' '+e.body,q));
  dest.replaceChildren();count.textContent='Записей · '+rows.length;
  const periods=new Map();
  for(const e of rows){const month=(e.date||'').slice(0,7);if(!periods.has(month))periods.set(month,[]);periods.get(month).push(e)}
  function lines(h,group){
   for(const x of group){const item=wrap('note',small(dated(x.date)||'Мои слова'));quoted(item,x.body);h.append(item)}
  }
  if(rows.length<=10)lines(dest,rows);
  else for(const [idx,[month,group]] of [...periods].sort((a,b)=>b[0].localeCompare(a[0])).entries()){
   const caption=month?new Date(month+'-01T12:00:00').toLocaleDateString('ru',{month:'long',year:'numeric'}):'Без даты';
   dest.append(fold(caption+' · '+group.length,h=>lines(h,group),idx===0||!!q))
  }
 }
 host.append(wrap('tools',search,count),dest);search.oninput=draw;draw()
}
function notebooks(host,r,group,q=''){
 const sets=(r.notebooks?.[group]||[]).filter(x=>group!=='Семья'||x.title!=='Словарь сказок');
 if(!sets.length)return;
 const all=sets.filter(x=>!q||matches([x.title,x.transcript?.flat().join(' '),x.materials?.flat().join(' '),x.sources?.map(f=>f.name).join(' ')].join(' '),q)||x.quotes.some(e=>matches(e.date+' '+e.body,q)));
 if(!all.length)return;
 const area=wrap('notebooks',node('h3','','Мои сообщения · '+group.toLocaleLowerCase('ru')));
 for(const s of all)area.append(fold(s.title+' · '+s.quotes.length+(s.sources?.length?'  /  файлов · '+s.sources.length:''),h=>originals(h,s,q),!!q));
 host.append(area)
}
function journal(r,part){
 const items=r.journalIndex,topic=items.find(x=>x.key===part)||items[0],change=key=>entry(r,'journal-'+key);
 const page=surface(r,'Личный дневник',topic.subtitle,[btn('← Личное',()=>entry(r,'life'))]);
 const tabs=wrap('life-tabs'),body=wrap('journal');
 for(const t of items){
  const b=btn(t.title,()=>change(t.key));b.setAttribute('aria-pressed',String(t===topic));tabs.append(b)
 }
 const msg=small('Загружаю записи…');page.append(tabs,body);body.append(msg);
 function loadChapter(){
  readEdition(r.journalPath).then(all=>{
   if(!body.isConnected)return;
   const x=all.find(v=>v.key===topic.key);body.replaceChildren(boxTitle(x.title));
   if(x.warning)body.append(wrap('warning',desc(x.warning)));
   if(x.notice&&x.mode!=='times')body.append(wrap('aside',desc(x.notice)));
   const grid=wrap(x.mode==='times'?'times':'leaves');body.append(grid);
   x.sections.forEach(([title,s],i)=>{
    const h=wrap('leaf',node('h3','',title));grid.append(h);
    if(x.mode==='times'&&i>=4)h.classList.add('bk-wide');
    if(x.mode==='times'&&i<4)h.prepend(small(String(i+1).padStart(2,'0')));
    if(x.mode==='voice')quoted(h,s);else rich(h,s)
   });
   if(x.notice&&x.mode==='times')body.append(wrap('aside',desc(x.notice)));
   if(x.files.length){
    const dest=wrap('source-grid');body.append(node('h3','','Фото и документы'),dest);
    for(const f of x.files){const leaf=wrap('source-file');dest.append(leaf);media(leaf,f,(imageFile(f)?'Открыть · ':'Скачать · ')+f.name)}
   }
   if(x.key==='words'&&x.entries.length)voiceList(body,x.entries)
  }).catch(()=>body.replaceChildren(btn('Загрузить дневник ещё раз',loadChapter)))
 }
 loadChapter()
}
function findLife(host,r,q){
 if(!r.journalPath||!q.trim())return;
 const hits=wrap('nested');host.append(hits);
 readEdition(r.journalPath).then(all=>{
  if(!hits.isConnected)return;
  for(const x of all){
   const n=x.key==='words'?x.entries.filter(e=>matches(e.body+' '+e.date,q)).length:0;
   if(n||matches([x.title,x.subtitle,...x.sections.flat()].join(' '),q))hits.append(btn('Дневник · '+x.title+(n?'  ·  '+n:''),()=>entry(r,'journal-'+x.key)))
  }
 }).catch(()=>hits.append(btn('К дневнику',()=>entry(r,'diary'))));
 for(const g of innerPersonal)notebooks(host,r,g,q)
}

function portrait12(dest,key,b){
 const me=current('sk-me'),v=b.sections[key][1],study=current('sk-study'),title=b.sections[key][0],holder=wrap('bio12');
 const plain=[];dest.append(holder);
 function row(label,body){
  if(!body)return;
  const block=wrap('bio-line',node('strong','',label),node('div','',body));
  holder.append(block);plain.push(label+'\n'+body)
 }
 if(key===8){
  const degree=study?.blocks.find(x=>x.degree)?.degree,awards=certificatesOf(study);
  if(!degree||!awards.length){rich(holder,v);return}
  for(const x of awards){
   const a=x.certificate;
   const item=wrap('bio-cert',small(dated(a.signed)+'   ·   № '+a.number),node('h4','',x.title),node('p','',a.issuer+' · '+a.result));
   const open=btn('Показать сертификат',()=>gotoBlock(study,x));item.append(open);holder.append(item);
   plain.push([x.title,a.issuer,dated(a.signed)+' · № '+a.number,a.result].join('\n'))
  }
  row(degree.year+' · '+degree.status,degree.school+'\n'+degree.track+' · '+degree.speciality);
  const actions=wrap('tools',btn('Открыть сертификаты',()=>entry(study)));
  if(b.file)actions.append(bundle('Резюме и сертификаты · ZIP',[b,...awards],'Резюме и сертификаты.zip'));
  dest.append(actions)
 }else if(key===9){
  const groups=[
   ['Платформы',/GetCourse|Notibot|amoCRM/gi],
   ['Сайты и вёрстка',/HTML|CSS|Создание лендингов|Адаптивная верстка/gi],
   ['Продажи и коммуникации',/Воронки продаж|Email-рассылки|Чат-боты|Telegram Mini Apps/gi],
   ['Процессы и поддержка',/Автоматизация процессов|Техническая поддержка/gi]
  ];
  let rest=v.replace(/^Навыки\s*/gm,'').replace(/Знание языков .*/,'');
  for(const [label,pattern]of groups){
   const terms=rest.match(pattern)||[];rest=rest.replace(pattern,'');
   if(terms.length)row(label,terms.join(' · ').replace('Notibot','NotiBot'))
  }
  if(rest.trim())row('Дополнительно',rest.trim());
  row('Языки',v.match(/Знание языков (.+)/)?.[1])
 }else if(key===10){
  const text=v.replace(/^Дополнительная информация\s*Обо мне /,'').replace(/(—|Mini|сертификат)\s*\n/g,'$1 ').trim();
  const paragraphs=text.split('\n');
  const labels=['Опыт','Страницы и запуски','Боты и Mini Apps','Что мне интересно','Что я ищу','Обучение'];
  paragraphs.forEach((p,i)=>{if(p.trim())row(labels[i]||'Подробнее',p.trim())});
  plain.splice(0,plain.length,text)
 }else{
  for(const line of v.split('\n')){
   if(line===b.title||line==='Желаемая должность и зарплата'||line==='Специализации:')continue;
   if(line.startsWith('— '))continue;
   const i=line.indexOf(': ');
   if(i>0)row(line.slice(0,i),line.slice(i+2));
   else if(!line.includes('₽'))row('Условия',line)
  }
  row('Специализации',v.split('\n').filter(x=>x.startsWith('— ')).map(x=>x.slice(2)).join(' · '));plain.splice(0,plain.length,v)
 }
 if(me)workPart(dest,me,holder,plain.join('\n\n'),{title})
}
function cv(host,b){
 const p=wrap('cv'),top=wrap('row',boxTitle(b.title)),metrics=wrap('stats');host.append(p);p.append(top,metrics);
 if(b.file)media(top,b.file,'Скачать резюме · PDF');
 for(const [key,value]of b.highlights)metrics.append(wrap('number',small(key),node('strong','',value)));
 const menu=wrap('tools'),body=wrap('cv-body');p.append(menu,body);
 const parts=b.sections;
 function add(label){
  const v=wrap('cv-section',node('h3','',label));body.append(v);menu.append(btn(label,()=>v.scrollIntoView({block:'start'})));return v
 }
 for(const [key,t] of [[0,'Условия'],[1,'Опыт'],[8,'Образование'],[9,'Навыки'],[10,'Обо мне']]){
  const dest=add(t);if(key!==1){portrait12(dest,key,b);continue}
  if(key===1){
   for(const [title,s] of parts.slice(1,8)){
    const lines=s.replaceAll('\u00a0',' ').split('\n'),a=wrap('career'),details=wrap('job');
    const dates=lines[0].endsWith('—')?lines.splice(0,2).join(' '):lines.shift();
    const duration=/^\d+\s+(месяц|год|лет)/.test(lines[0])?lines.shift():'';
    a.append(wrap('stamp',small(dates),node('strong','',duration)),details);
    details.append(node('h4','',title.split(' · ')[0]));rich(details,lines.join('\n'));dest.append(a)
   }
  }
  if(current('sk-me'))workPart(dest,current('sk-me'),dest,parts.slice(1,8).map(x=>x[1]).join('\n\n'),{title:t})
 }
}

function caseTabs34(p,r,work){
 const bar=wrap('life-tabs');
 for(const [title,k]of [['Готовые для отправки',''],['В работе','case-work']]){
 const b=btn(title,()=>entry(r,k));b.setAttribute('aria-pressed',String(!!k===work));bar.append(b)
 }
 p.append(bar)
}
function prepare34(r){
 const p=surface(r,'Кейсы','Подготовка портфолио · эти работы не входят в общий PDF',[btn('Я в работе',()=>entry(current('sk-me')))]);
 caseTabs34(p,r,true);
 const body=wrap('prep34');p.append(body);
 async function draw(){
 body.replaceChildren(small('Открываю список…'));
 try{
 const rows=await readEdition('materials/cases34.json');if(!body.isConnected)return;
 const notice=small('Отметки сохраняются в этом браузере. В готовые кейсы работы переносим после проверки.'),total=small(''),items=[];
 body.replaceChildren(wrap('tools',total,notice));
 function refresh(){
 const done=items.filter(x=>x.checked).length;
 total.textContent='Работ · '+rows.length+'   /   Осталось пунктов · '+(items.length-done)+' из '+items.length
 }
 for(const [key,label]of [[false,'Есть материалы проекта'],[true,'Нужно найти исходники']]){
 body.append(node('h3','',label));
 const grid=wrap('prepgrid34');body.append(grid);
 for(const [id,title,topic,have,n,steps]of rows){
 if((id==='me')!==key)continue;
 const project=current('sk-'+id),b=project&&targetBlock(project,project.id+'-'+n);
 const status=small(''),bar=wrap('tools'),card=wrap('prepcard34',wrap('tools',small(topic),status),node('h3','',title),desc(have),bar);
 grid.append(card);
 if(b)bar.append(btn(key?'Упоминание в профиле':b.title,()=>gotoBlock(project,b)));
 if(!key&&project){bar.append(btn('К проекту',()=>entry(project)));if(list8(project))bar.append(btn('Вложения',()=>entry(project,'depot')))}
 const checks=wrap('prepchecks34'),set=[],storage='sk-prepare34-'+Array.from(title).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0)|0,0);
 let saved=[];
 try{saved=JSON.parse(localStorage.getItem(storage)||'[]')}catch{}
 function update(){
 const done=set.filter(x=>x.checked).length;
 status.textContent=done===steps.length?'К проверке':done+' из '+steps.length
 }
 steps.forEach((text,i)=>{
 const row=node('label'),c=node('input');c.type='checkbox';c.checked=Array.isArray(saved)&&saved.includes(i);
 c.onchange=()=>{update();refresh();try{localStorage.setItem(storage,JSON.stringify(set.flatMap((el,j)=>el.checked?[j]:[])))}catch{notice.textContent='Браузер не сохранил отметки. Можно скопировать список.'}};
 row.append(c,node('span','',text));checks.append(row);set.push(c);items.push(c)
 });
 const note=small('');
 card.append(node('strong','','Что подготовить'),checks,wrap('tools',btn('Копировать список',()=>copyWork([title,...steps.map((x,i)=>(set[i].checked?'☑ ':'☐ ')+x)].join('\n'),note)),note));update()
 }
 }
 refresh()
 }catch{body.replaceChildren(btn('Повторить загрузку списка',draw))}
 }
 draw()
}
function portfolio(r,book){
 const own=book!==r,back=()=>entry(current('sk-me')||r);
 const p=surface(r,own?'Портфолио':'Кейсы',book.blocks[0].notes,[btn('Я в работе',back)]);
 if(!own)caseTabs34(p,r,false);
 const file=wrap('folio-file',wrap('caption',small('PDF · 16 страниц'),boxTitle('Все работы одним файлом'),desc('Собрано из сохранённых страниц портфолио. Внутри есть сводная таблица и экраны аналитики.')));
 media(file,book.portfolio,'Скачать все кейсы · PDF');p.append(file);
 const metrics=wrap('stats');for(const [t,v] of book.metrics||[])metrics.append(wrap('number',node('strong','',v),small(t)));p.append(metrics);
 const grid=wrap('covers');p.append(grid);
 for(const [i,b] of book.blocks.slice(1).entries()){
  const mine=own&&r.blocks.find(x=>x.ref?.[1]===b.id);
  const caption=b.funnels?.map(([t,n,,v])=>(b.funnels.length>1?t+' · ':'')+v+' из '+n+' · '+(100*v/n).toFixed(1).replace('.',',')+'%').join('\n')||b.notes.split('\n')[0].slice(0,128);
  const card=tile(b.title,caption,()=>mine?gotoBlock(r,mine):gotoBlock(book,b),'cover','0'+(i+1)+'   /   '+(b.gallery?.length||0)+' экр.');ico(card,i+1);grid.append(card)
 }
 if(!own)loadWork11(p,(h,d)=>clientExamples13(h,current('sk-me')||r,d));
 if(own)chapters11(p,r,'Тексты кейсов для отправки',book.blocks.slice(1).map(b=>[b.title,b.notes]));
 if(own)for(const b of r.blocks.filter(x=>x.group==='Портфолио'&&!x.ref&&!x.target))p.append(fold(b.title,h=>content(h,b,r)))
}
function joint26(host,r,s,part,draw,mode,copy,demoFiles){
 const stage=wrap('detail26');host.append(stage);
 function load(){
  stage.replaceChildren(small('Открываю материалы…'));
  readEdition('materials/pair26.json').then(d=>{
   if(!stage.isConnected)return;
   stage.replaceChildren();
   const line=(label,body)=>wrap('note26',node('strong','',label),desc(body));
   function terms(items){
    const row=wrap('terms26');for(const t of items)row.append(node('strong','',t));return row
   }
   function timing(h,items){
    const rail=wrap('time26');h.append(rail);
    for(const [a,b]of items)rail.append(wrap('time-row26',node('strong','',a),desc(b)))
   }
   function doc(h){
    const panes=[d.first,d.second,d.demo],names=d.sourceTitle,box=wrap('nested');
    const originals=[s.files[2],s.files[3],s.files[0]];
    function read(i){
     const arr=panes[i],ranges=[
      [[0,18,'Знакомство'],[18,34,'Предложение клиенту'],[34,52,'Состав работ и условия'],[52,68,'Обсуждение условий'],[68,79,'Варианты названия'],[79,90,'Вопросы']],
      [[0,29,'Пример практики'],[29,39,'Результат и заявка'],[39,52,'Сроки и стоимость'],[52,67,'Оплата и передача']],
      [[4,24,'Первый экран и выбор ситуации'],[24,33,'Интерактивные примеры'],[33,51,'Кейсы и выступления'],[51,69,'Об авторе и составе работ'],[69,78,'Условия оплаты'],[78,86,'План по дням'],[86,105,'Вопросы клиентов'],[105,113,'Запись']]
     ][i],row=wrap('tools'),data=ranges.map(([from,to,t])=>[t,arr.slice(from,to).join('\n\n')]);
     box.replaceChildren(row,small('Текст из HTML. Интерактивные элементы доступны в исходном файле.'));
     media(row,originals[i],'Скачать HTML');landing(box,{id:'joint26-'+i,sections:data},r)
    }
    h.append(picker('Версия предложения',names.map((t,i)=>[String(i),t]),'2',v=>read(+v)),box);read(2)
   }
   if(mode===0){
    const grid=wrap('duo26');stage.append(grid);
    d.titles.forEach((t,i)=>{
     const cover=tile(t,d.leads[i],()=>draw(i+1),'cover',i?'02   /   Предложение для пилота':'01   /   Условия демо');ico(cover,i?0:3);
     grid.append(wrap('side26',cover,terms(i?d.netTerms:d.terms),line('Кто что берёт на себя',d.role[i]),line('Что согласовать',d.open[i]),btn(i?'Игры и программа →':'Состав работ и демо →',()=>draw(i+1))))
    });
    const finance=wrap('check23',node('strong','','Как обсуждали деньги'),desc(d.flagNote),desc(d.netMoney),btn('Сравнить условия',()=>draw(3)));stage.append(finance);
    const all=d.titles.map((t,i)=>[t,d.leads[i],i?'Предложение для пилота':'Условия демо v6',(i?d.netTerms:d.terms).join(' · '),d.role[i],d.open[i]].join('\n\n')).join('\n\n')+'\n\n'+d.flagNote+'\n\n'+d.netMoney+'\n\n'+d.upsell+'\n\n'+d.pilot.map(a=>a.join('   ')).join('\n')+'\n\n'+s.link;
    const note=small('');stage.append(wrap('tools',btn('Копировать общий итог',()=>copyWork(all,note)),btn('Скачать итог · TXT',()=>saveText(all,s.groups[2])),note));
    stage.append(fold('Как я разделила два продукта',h=>copy(h,part('split').title,part('split').notes)));return
   }
   if(mode===1){
    stage.append(terms(d.terms),boxTitle('Что получает эксперт'));
    timing(stage,[61,63,65,67].map(i=>[d.demo[i],d.demo[i+1]]));
    stage.append(boxTitle('План работы'),desc(d.demo[85]));
    timing(stage,d.demo.slice(80,85).map(t=>{const n=t.indexOf('. ');return[t.slice(0,n),t.slice(n+2)]}));
    stage.append(fold('Что входит в поддержку и что оплачивается отдельно',h=>copy(h,'Условия',d.demo.slice(86,105).join('\n\n'))),fold('Читать тексты всех трёх версий',doc));return
   }
   if(mode===2){
    stage.append(terms(d.netTerms),wrap('check23',small('Критерий встречи · из предложения'),desc('«'+d.quote+'»')),boxTitle('Программа пилота'));
    timing(stage,d.pilot);stage.append(link('Открыть рабочий план в Google Документах ↗',s.link),boxTitle('Четыре игры'));
    const source=s.voices[1].body.split('Как я вижу нашу линейку')[0].split(/^\d+\. «[^»]+»\s*/gm).slice(1);
    d.games.forEach(([title,aim,who],i)=>stage.append(fold(title+' · '+aim,h=>{h.append(small('Предложенные соведущие · '+who));copy(h,title,source[i])},i===0)));
    stage.append(boxTitle('Моя роль на встречах'));
    const wishes=s.voices[2].body.split('\n').slice(1).map(v=>v.split(': '));
    for(const tag of [...new Set(wishes.map(v=>v[1]))])stage.append(line(tag,wishes.filter(v=>v[1]===tag).map(v=>v[0]).join(' · ')));
    stage.append(line('Дополнительные услуги',d.upsell),line('Распределение денег',d.netMoney),fold('Как подготовить следующую встречу',h=>timing(h,d.steps)),fold('Структура рабочего плана · 28 вкладок',h=>rich(h,d.plan)));return
   }
   if(mode===3){
    stage.append(boxTitle('Два платежа за разработку'),desc(d.demo[73]+' '+d.demo[74]),desc(d.demo[75]+' '+d.demo[76]),line('В более ранней версии',d.second[55]),line('Отдельно · флагман',d.flagNote),link('Открыть страницу флагмана ↗',d.flag),line('Отдельно · встречи',d.netMoney),boxTitle('Сравнение с прайсами'));return
   }
   if(mode===4){
    stage.append(fold('Семь вопросов из исходного предложения',h=>{d.first.slice(82,89).forEach(t=>h.append(desc(t)))},true));return
   }
   doc(stage);
   stage.append(boxTitle('Два изображения из последних правок'));
   const grid=wrap('photos26');stage.append(grid);
   d.images.forEach((img,i)=>{
    const image=node('img');image.src='data:image/webp;base64,'+img;image.alt='Вложение '+(i+1);image.loading='lazy';
    const a=node('a','rd-btn','Скачать WEBP');a.href=image.src;a.download='image-'+(i+1)+'.webp';grid.append(wrap('caption',image,a))
   });
   stage.append(link('План встреч · Google Документ ↗',s.link),link('Флагман · страница предложения ↗',d.flag))
  }).catch(()=>stage.replaceChildren(btn('Загрузить материалы ещё раз',load)))
 }
 load()
}

function partner(r,p,raw){
 const s=r.partnership,me=current('sk-me')||r,part=id=>targetBlock(r,'sk-me-x-'+id);
 const split=part('split'),demo=part('demo'),meet=part('meeting'),roles=part('roles'),money=part('money');
 const clean=t=>cleanLine(t).replace(/([^\n])#{2,5} /g,'$1\n\n').replace(/^#{1,6}\s+/gm,'').replace(/^\s*(?:[-_*]\s*){3,}$/gm,'').trim();
 const tabs=wrap('life-tabs'),page=wrap('joint25');p.append(tabs,page);
 const names=['Итог','Упаковка эксперта','Нетворкинги','Роли и цены','Проект ответа','Файлы и переписка'];
 function copy(h,title,t){
  const x=wrap('pack-body');h.append(x);rich(x,clean(t));workPart(h,me,x,clean(t),{title})
 }
 function demoFiles(h){
  const row=wrap('tools');h.append(row);media(row,s.files[0],'Скачать демо · HTML · версия 6');
  row.append(btn('Читать версии и открыть файлы',()=>draw(5)))
 }
 function original(h,i,title){
  const slot=wrap('joint-letter');h.append(slot);
  async function load(){
   slot.replaceChildren(small('Открываю текст…'));
   try{
    const item=(await readEdition(index8().path))[r.id][i],t=clean(new TextDecoder().decode(await bytes8(item.ref)));
    if(!slot.isConnected)return;
    slot.replaceChildren();formatted13(slot,me,title,t)
   }catch{slot.replaceChildren(btn('Загрузить текст ещё раз',load))}
  }
  load()
 }
 function draw(i){
  Array.from(tabs.children).forEach((x,k)=>x.setAttribute('aria-pressed',String(i===k)));
  page.replaceChildren();
  const insert=()=>joint26(page,r,s,part,draw,i,copy,demoFiles);
  if(i===0){insert();return}
  if(i===1){
   page.append(boxTitle(demo.title));demoFiles(page);insert();page.append(fold('Как устроена демонстрация',h=>copy(h,demo.title,demo.notes)));
   for(const [t,v]of demo.sections||[])page.append(fold(clean(t),h=>copy(h,t,v)));
   const source=targetBlock(r,'sk-combo-desk5');if(source)page.append(btn('Разбор демонстрации · '+source.sections.length+' пунктов',()=>gotoBlock(r,source)));return
  }
  if(i===2){
   page.append(boxTitle(meet.title));insert();page.append(boxTitle('Исходные формулировки'));
   const bar=wrap('life-tabs'),body=wrap('nested');page.append(bar,body);
   const items=['Предложение Ани','Вопрос Ани','Мой ответ'];
   function switchText(j){
    Array.from(bar.children).forEach((x,k)=>x.setAttribute('aria-pressed',String(j===k)));body.replaceChildren();
    if(j===1)copy(body,items[j],meet.sections[0][1]);else original(body,j===0?0:1,items[j])
   }
   items.forEach((name,j)=>bar.append(btn(name,()=>switchText(j))));switchText(0);
   return
  }
  if(i===3){
   page.append(boxTitle(money.title),wrap('check23',node('strong','','Варианты для обсуждения'),desc('Разделение дохода пока не подтверждено.')));
   insert();const chunks=money.notes.split('\n\n');rich(page,chunks[1]);rich(page,chunks.slice(2).join('\n\n'));
   page.append(fold('Первоначальный расчёт',h=>rich(h,chunks[0])));
   workPart(page,me,page,money.notes,{title:money.title});
   page.append(boxTitle(roles.title));copy(page,roles.title,roles.notes);
   for(const [t,v]of roles.sections||[])page.append(fold(clean(t),h=>copy(h,t,v)));return
  }
  if(i===4){
   page.append(boxTitle('Ответ Ане'),small('Черновик для редактирования · отправка не подтверждена'));
   insert();loadWork11(page,(h,d)=>{
    const answer=clean(d.partner[3][1]).replace(/^Можно копировать и отправлять\.\s*/,'');
    const pieces=answer.split(/(?=^\*\*\d+\.\s)/gm);
    const bar=wrap('tools'),body=wrap('nested');h.append(bar,body);
    function view(k){
     body.replaceChildren();formatted13(body,me,'Ответ Ане',k<0?answer:pieces[k])
    }
    bar.append(picker('Часть ответа',[['-1','Весь ответ'],...pieces.map((v,j)=>[String(j),j?asPlain(v.split('\n')[0]):'Вступление'])],'-1',v=>view(+v)));view(-1);
    chapters11(h,me,'Разбор предложения · рабочие заметки',d.partner.filter((_,j)=>j!==3))
   });return
  }
  page.append(boxTitle('Файлы и переписка'));insert();
  const docs=wrap('nested');page.append(docs);
  for(const x of r.blocks.filter(b=>b.group===s.groups[0]))docs.append(fold(x.title,h=>content(h,x,r)));
  media(docs,s.files[1],'Скачать разговор · MD');
  docs.append(fold('Прочитать разговор целиком',h=>{
   const pieces=s.source.split(/(?=^\[\d\d\.\d\d\.\d{4} \d\d:\d\d\])/gm).filter(Boolean);
   for(const piece of pieces){const [line,...rest]=piece.split('\n');h.append(node('strong','',clean(line)));quoted(h,clean(rest.join('\n')))}
  }),fold('Мои последние правки к демонстрации',h=>quoted(h,clean(s.last))),fold('Все мои сообщения · '+s.voices.length,h=>voiceList(h,s.voices)),fold('Ранние файлы',h=>s.files.slice(2).forEach(f=>media(h,f,'Скачать · '+f.name))),fold('Предложения GPT для обсуждения',h=>{
   for(const b of r.blocks.filter(x=>x.group===s.groups[1]))h.append(fold(clean(b.title),v=>content(v,b,r)))
  }));
  docs.append(fold('Исходные тексты нетворкинга',h=>{copy(h,meet.title,s.net);assets8(h,r)}));
  docs.append(btn('Открыть материалы тест-драйва',()=>entry(r,'library')))
 }
 names.forEach((t,i)=>tabs.append(btn(t,()=>draw(i))));
 draw(raw===demo?1:raw===meet?2:raw===roles||raw===money?3:raw&&raw.group===s.groups[1]?5:0);
 if(raw&&raw.group===s.groups[1]){const match=wrap('pack-text',node('h3','',clean(raw.title)));page.prepend(match);copy(match,raw.title,raw.notes)}
}
function loadTool(host,b,owner){
 const out=wrap('nested');host.append(out);
 async function run(){
  out.replaceChildren(small('Загрузка инструкции…'));
  try{
   const sections=(await readEdition(b.sectionPath))[b.id];if(!sections?.length)throw Error();
   if(!out.isConnected)return;
   const copy=btn('Копировать полностью',async()=>{
    const text=sections.map(([t,s])=>t+'\n'+s).join('\n\n');
    try{await navigator.clipboard.writeText(text);copy.textContent='Скопировано'}catch{const a=node('textarea');a.value=text;out.prepend(a);a.select()}
   });
   out.replaceChildren(copy);landing(out,{...b,sections},owner)
  }catch{out.replaceChildren(btn('Повторить загрузку инструкции',run))}
 }
 run()
}

const extName=f=>f?.name?.split('.').pop().toUpperCase()||'Текст';
const bytesLabel=f=>f.size>1048576?(f.size/1048576).toFixed(1).replace('.',',')+' МБ':Math.ceil(f.size/1024)+' КБ';
const taskGroup=g=>g==='Навыки'?'Скиллы':g;
const nbTitle29='Вайбкодинг + NotiBot';
const nbGuide29=()=>readEdition('materials/notibot29.json');
const nbBlock29=id=>targetBlock(current('sk-solution'),'sk-solution-'+id);
async function nbExtras29(d){
 const decks=await readEdition(index8().path);
 return d.extras.map(([owner,hash,title])=>{
  const v=decks[owner].find(x=>x.ref?.[2]===hash);
  if(!v)throw Error('Материал не найден');
  return {...v,title,owner}
 })
}
async function nbZip29(d,i,notify){
 const files=Object.create(null),enc=new TextEncoder(),all=i===3,dirs=['01-page','02-referral','03-handbook'];
 const get=async f=>new Uint8Array(await (await privateBlob(f)).arrayBuffer());
 const kit=async id=>get(targetBlock(current('sk-files'),'sk-files-pack'+id).file);
 const put=(name,t)=>{files[name]=enc.encode(t)};
 if(all)put('START.txt',d.title+'\n\n'+d.about);
 for(const [j,p]of d.parts.entries()){
  if(!all&&j!==i)continue;
  const path=all?dirs[j]+'/':'';
  notify(p.title);
  put(path+'START.txt',[p.title2,p.lead,p.need,p.tip,...p.steps.map(([a,b],n)=>(n+1)+'. '+a+'\n'+b),'Проверка',...p.checks.map(v=>'[ ] '+v)].join('\n\n'));
  put(path+'PROMPT.txt',p.prompt);
  if(j<2){
   const original=window.fflate.unzipSync(j?await kit(4111):await bytes32(8));
   for(const [file,data]of Object.entries(original)){
    const name=file.replace(/^03-notibot-standalone\//,'');
    if(!name||name.endsWith('/'))continue;
    if(!/^(?:js\/|docs\/)?[A-Za-z0-9_.-]+\.(?:js|md)$/.test(name))throw Error('Неизвестный файл');
    files[path+name]=data
   }
   if(!files[path+'js/notibot-bridge.js']||!files[path+'NOTIBOT-SKILL.md']||j&&!files[path+'js/notibot-referral.js'])throw Error('Проверьте комплект');
  }else{
   for(const [id,title]of p.files){
    notify(title);const b=resolve(nbBlock29(id));
    if(b.file)files[path+id+'/'+b.file.name.replace(/[\\/:*?"<>|]/g,'-')]=await get(b.file);
    else put(path+id+'.txt',[title,b.notes,...(b.sections||[]).map(([t,v])=>t+'\n'+v)].join('\n\n'))
   }
   files[path+'payments/05-products-payments.zip']=await kit(5245);
   const landing=targetBlock(current('sk-jg-1'),'sk-jg-1-12');
   files[path+'landing/landing.md']=await get(landing.file);
   for(const x of await nbExtras29(d)){
    notify(x.title);
    files[path+'landing/'+(x.name||'ideas.txt').replace(/[\\/:*?"<>|]/g,'-')]=await bytes8(x.ref)
   }
  }
 }
 if(all){
  put('04-history/README.txt',d.history);
  files['04-history/notibot-integration.js']=await get(nbBlock29('kit5702').file)
 }
 return new Blob([window.fflate.zipSync(files,{level:0})],{type:'application/zip'})
}
function nbDownload29(i,label){
 const b=btn(label,async()=>{
  b.disabled=true;
  try{
   const zip=await nbZip29(await nbGuide29(),i,t=>{b.textContent='Собираю · '+t});
   saveBlob(zip,'NotiBot-'+['page','referral','handbook','all'][i]+'.zip');b.textContent=label
  }catch{b.textContent='Повторить загрузку · '+label}finally{b.disabled=false}
 });return b
}
function nbRoom29(r,k){
 const page=surface(r,nbTitle29,'Инструкции, промпты и исходники',[btn('Важные файлы',()=>entry(r)),nbDownload29(3,'Скачать весь комплект · ZIP')]);
 const box=wrap('nb29');page.append(wrap('tools',btn('Актуальные комплекты NotiBot',()=>entry(r,'bank-current-g1'))),box);
 async function load(){
  box.replaceChildren(small('Открываю инструкции…'));
  try{
   const d=await nbGuide29();if(!box.isConnected)return;
   const i=['bank-notibot','bank-referral','bank-handbook'].indexOf(k),p=d.parts[i];
   const tabs=wrap('life-tabs');
   d.parts.forEach((x,n)=>{
    const b=btn(x.title,()=>entry(r,['bank-notibot','bank-referral','bank-handbook'][n]));
    b.setAttribute('aria-pressed',String(i===n));tabs.append(b)
   });
   const top=wrap('intro29',small('0'+(i+1)+'  /  03'),node('h2','',p.title2),desc(p.lead));ico(top,[0,1,3][i]);
   const prompt=wrap('nested'),note=small(''),tools=wrap('tools'),copy=btn('Копировать промпт',()=>copyWork(p.prompt,note));
   copy.classList.add('bk-primary');tools.append(copy,nbDownload29(i,['Скачать подключение · ZIP','Скачать приглашения · ZIP','Скачать справочник · ZIP'][i]),note);
   box.replaceChildren(tabs,top,tools,desc(i===2?'В справочнике есть примеры из твоих материалов. Перед отправкой другому человеку проверь состав архива.':'Для нового чата приложи ZIP этой вкладки и папку своего проекта. Затем вставь промпт.'),line('Что подготовить',p.need),fold('Прочитать промпт для нового чата',h=>{rich(h,p.prompt);h.append(btn('Скачать промпт · TXT',()=>saveText(p.prompt,p.title)))}),wrap('check23',desc(p.tip)));
   function line(title,t){return wrap('note26',node('strong','',title),desc(t))}
   box.append(boxTitle(i===2?'Возможности и ограничения':'Порядок действий'));
   p.steps.forEach(([t,v],j)=>box.append(line((j+1)+'. '+t,v)));
   const progress=small(''),checks=wrap('checks29'),key='notibot29/'+i;
   let checked=memory.get(key)||[];
   function update(){memory.set(key,checked);progress.textContent='Проверено · '+checked.length+' из '+p.checks.length}
   p.checks.forEach((t,n)=>{
    const row=node('label'),c=node('input');c.type='checkbox';c.checked=checked.includes(n);
    c.onchange=()=>{checked=checked.filter(v=>v!==n);if(c.checked)checked.push(n);update()};
    row.append(c,node('span','',t));checks.append(row)
   });update();
   box.append(wrap('tools',boxTitle('Проверка'),progress),checks,boxTitle('Файлы и материалы'));
   const bank=current('sk-solution');
   for(const [id,title]of p.files){
    const b=nbBlock29(id);if(!b)continue;
    const f=resolve(b).file,row=wrap('tools',btn(title,()=>gotoBlock(bank,b)));
    if(f)media(row,f,'Скачать '+extName(f));box.append(row)
   }
   if(i===2){
    const h=wrap('nested');box.append(h);
    const owner=current('sk-jg-1'),landing=targetBlock(owner,'sk-jg-1-12');
    h.append(btn(landing.title,()=>gotoBlock(owner,landing)));
    const pay=targetBlock(r,'sk-files-pack5245');media(h,pay.file,'Продукты и платежи · ZIP');
    box.append(fold('Руководства по посадочным и лид-магнитам',async host=>{
     try{shelves8(host,r,await nbExtras29(d))}catch{host.append(desc('Не удалось открыть архив. Повтори загрузку.'))}
    }),fold('История версий · 1.0.0 и 1.1.0',host=>{
     host.append(desc(d.history));for(const key of ['kit1072','kit5702']){const f=nbBlock29(key).file;media(host,f,'Скачать '+f.name)}
    }))
   }else{
    const src=targetBlock(r,i?'sk-files-pack4111':'sk-files-pack1422');
    if(i)media(box,src.file,'Скачать исходный ZIP без дополнений');else box.append(down32(8,'Скачать исходный ZIP без дополнений'))
   }
   box.append(fold('Что находится в общем ZIP',h=>h.append(desc(d.about),nbDownload29(3,'Скачать весь комплект · ZIP'))))
  }catch{box.replaceChildren(btn('Открыть инструкции ещё раз',load))}
 }
 load()
}

function skills30(out,r,rows,skills,skillFiles,packages){
 const groups=[
 ['Посадочная страница','Собрать страницу, которая ведёт к заявке','Описание продукта, аудиторию, цену, примеры и целевое действие.','Собери структуру посадочной и напиши текст каждого экрана. Покажи, куда ведёт каждая кнопка. Сначала согласуй со мной логику страницы.',[22,26]],
 ['Интерактивный подарок','Придумать тест, игру или полезную диагностику','Тему, пример запроса клиента и услугу, которую хочешь предложить после результата.','Предложи три механики лид-магнита. Для каждой покажи действия человека, полезный результат и естественный переход к моей услуге.',[28]],
 ['Фирменный стиль','Оформить страницу и иллюстрации в своём стиле','Референсы, исходные изображения и текст для оформления.','Изучи правила стиля и образцы. Предложи композицию, палитру и оформление одного экрана. Сохрани характер персонажа и используй мои материалы.',[25,'asset-sk-brand-mascot',30]],
 ['Сайт или мини-приложение','Спроектировать с нуля, доработать или опубликовать','Идею, действия пользователя и желаемый результат. Для доработки приложи текущие файлы проекта.','Сначала опиши путь пользователя, экраны и переходы. Отдельно перечисли, что нужно для сборки и проверки. Если проект уже есть, сохрани его рабочие функции.',[80008,80017,80026,80020,80027,80033,80006,31,80018]],
 ['Подключение к NotiBot','Связать готовую страницу с ботом, формой или товаром','Папку сайта, реальные ссылки и схему формы, если она нужна. Для подключения кода открой комплект NotiBot.','Проверь, как страница уже связана с NotiBot. Сохрани дизайн и действующие переходы. Покажи, каких данных не хватает. Не подключай второй мост.',[80005,24,23,80007,80000,80001]],
 ['Функция с ИИ','Например, выдать разбор по ответам анкеты','Пример обезличенных ответов, желаемый результат и описание текущего проекта. Ключи доступа не прикладывай.','Спроектируй обработку данных через ИИ. Покажи, какие поля нужны, где выполняется запрос и что увидит человек при ошибке. Предусмотри лимит расходов и хранение ключей на сервере.',[80031,80016,80002,80004,80029,80030,80032]]
 ];
 const tips={26:'Усилить акценты на странице',30:'Подобрать декоративные элементы','asset-sk-brand-mascot':'Нарисовать персонажа',80017:'Перейти от идеи к HTML',80026:'Внести правки в готовый сайт',80020:'Добавить панель снизу экрана',80027:'Оформить списки с иконками',80033:'Добавить экран или функцию',80006:'Проверить проект перед сдачей',31:'Передать проект в GitHub',80018:'Выбрать способ публикации',24:'Выдать результат по ответам',23:'Оформить тёмную тему',80007:'Подключить бота в составе конструктора',80000:'Настроить приглашения друзей',80001:'Связать товары и оплату',80016:'Обработать ответы квиза',80002:'Ограничить расходы',80004:'Выбрать и подключить провайдера',80029:'Подключить Hydra AI',80030:'Защитить серверную интеграцию',80032:'Обновить серверную часть'};
 const ids=['22','23','24','25','26','28','30','31','asset-sk-brand-mascot'],bankIds=['12','13','14','15','16','18','20','21','mascot'];
 function find(v){const key=String(v),suffix=Number(v)>8000?'kit'+key:r.routesForTools?bankIds[ids.indexOf(key)]:key;return rows.find(x=>x.id===r.id+'-'+suffix)}
 const pane=wrap('skills30'),switcher=wrap('life-tabs');
 const chat=btn('Мои скиллы в ChatGPT',showChat),local=btn('Файлы по задачам',home);
 switcher.append(chat,local);out.append(switcher,pane);
 function select(active){for(const b of [chat,local])b.setAttribute('aria-pressed',String(active===b))}
 function showChat(){
  select(chat);pane.replaceChildren();
  if(!linkedSkills8(pane,'',false))pane.append(desc('В этой библиотеке нет ссылок на скиллы ChatGPT.'))
 }
 const choices=groups.map(g=>g[4].map(find).filter(Boolean));
 function file(h,b){
  const f=resolve(b).file,row=wrap('tools',btn('Читать инструкцию',()=>gotoBlock(r,b)));
  if(f)media(row,f,'Скачать '+extName(f));
  h.append(node('h3','',b.title),row);
  const other=variants8(r,b);
  if(other.length)h.append(fold('Другие версии и модули · '+other.length,v=>{for(const x of other){const line=wrap('tools',btn(x.title,()=>gotoBlock(r,x))),a=resolve(x);if(a.file)media(line,a.file,'Скачать '+extName(a.file));v.append(line)}}))
 }
 function open(i){
  const [title,caption,need,cmd,keys]=groups[i],items=choices[i],main=items[0],note=small('');
  const nav=wrap('tools',btn('← Все задачи',home),picker('Сменить задачу',groups.map((g,n)=>[String(n),g[0]]),String(i),x=>open(+x)));
  const hero=wrap('intro29',small('С чего начать'),boxTitle(title),desc(caption));ico(hero,i);
  const first=wrap('first30');pane.replaceChildren(nav,hero,first);
  if(!main)return;
  file(first,main);
  first.append(node('strong','','Что приложить к инструкции'),desc(need),node('strong','','Сообщение для нового чата'),desc(cmd),wrap('tools',btn('Копировать сообщение',()=>copyWork(cmd,note)),note));
  if(i===4)first.append(btn('Открыть комплект с кодом NotiBot',()=>entry(current('sk-files'),'bank-notibot')));
  if(i===2&&current('sk-me'))first.append(btn('Открыть весь стиль',()=>entry(current('sk-me'),'appearance')));
  if(items.length>1){
   const extra=wrap('nested');pane.append(extra);
   extra.append(fold('Если нужна отдельная функция · '+(items.length-1),h=>{
    for(const key of keys.slice(1)){const x=find(key);if(x&&x!==main)h.append(fold(tips[key]||x.title,v=>file(v,x)))}
   }))
  }
 }
 function home(){
  select(local);const grid=wrap('covers');pane.replaceChildren(boxTitle('Что хочешь сделать?'),desc('Выбери задачу. Внутри — первая инструкция, список материалов и готовое сообщение для нового чата.'),grid);
  groups.forEach(([title,caption],i)=>{if(!choices[i].length)return;const card=tile(title,caption,()=>open(i),'cover');ico(card,[0,1,8,3,4,5][i]);grid.append(card)});
  const others=rows.filter(x=>!choices.flat().includes(x));
  if(others.length)pane.append(fold('Другие инструкции',h=>others.forEach(x=>file(h,x))));
  pane.append(fold('Скачать все скиллы · ZIP',h=>{
   h.append(desc('Для одной задачи достаточно выбранной инструкции. Здесь можно забрать всю библиотеку или открыть готовые комплекты с кодом.'),wrap('tools',bundle('Основные файлы · '+skills.length,skills,'skills.zip'),bundle('С версиями и модулями · '+skillFiles.length,skillFiles,'skills-versions.zip'),btn('Комплекты с кодом',packages)))
  }))
 }
 showChat()
}

const shelf32=()=>readEdition('materials/current32.json');
const decode32=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function bytes32(i,progress){
 const {m}=await shelf32(),f=m[i];let data;
 if(f.media){
  data=new Uint8Array(await (await privateBlob(f.media,progress)).arrayBuffer());
  if(i===2)data=window.fflate.gunzipSync(data)
 }else if(i===6){
  data=Object.entries(window.fflate.unzipSync(await bytes32(3,progress))).find(([k])=>k.endsWith('прототипа.html'))?.[1]
 }else{
  const raw=await readEdition('materials/originals32.json');
  if(i===4){
   const a=await bytes32(3,progress);data=new Uint8Array(f.size);let pos=0;
   for(const item of raw.patch){const part=typeof item==='string'?decode32(item):a.subarray(item[0],item[0]+item[1]);data.set(part,pos);pos+=part.length}
  }else data=decode32(raw[i])
 }
 if(data?.length!==f.size)throw Error('size');
 if(globalThis.crypto?.subtle){
 const digest=await crypto.subtle.digest('SHA-256',data);
 if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==f.sha)throw Error('checksum')
 }
 return data
}
function down32(i,label){
 const b=btn(label,async()=>{
 b.disabled=true;b.textContent='Загрузка…';
 try{const f=(await shelf32()).m[i],data=await bytes32(i,(n,total)=>b.textContent=n+' / '+total);saveBlob(new Blob([data]),f.name);b.textContent=label}
 catch{b.textContent='Ошибка загрузки · повторить'}finally{b.disabled=false}
 });return b
}
function currentRoom32(r,k){
 const page=surface(r,'Актуальные файлы','Выбери комплект или найди файл по его названию',[btn('Важные файлы',()=>entry(current('sk-files'))),btn('Скиллы ChatGPT',()=>entry(r,'bank-skills'))]);
 const box=wrap('cur32');page.append(box);
 async function load(){
 box.replaceChildren(small('Открываю подборку…'));
 try{
 const {m,gr}=await shelf32();if(!box.isConnected)return;
 const sel=k.split('-')[2],id=sel===undefined?-1:Number(sel),f=m[id];
 const tabs=wrap('life-tabs'),list=wrap('curgrid'),go=n=>entry(r,'bank-current'+(n<0?'':'-'+n));
 let group=gr.findIndex(([,ids])=>ids.includes(id===4?3:id));
 const q=query('Название файла, скилла или урока',draw);q.value='';
 function draw(){
 const val=q.value.trim().toLowerCase();tabs.replaceChildren();list.replaceChildren();
 ['Все комплекты',...gr.map(x=>x[0])].forEach((s,n)=>{
 const b=btn(s,()=>{if(f){entry(r,'bank-current'+(n?'-g'+(n-1):''));return}group=n-1;q.value='';draw()});
 b.setAttribute('aria-pressed',String(group===n-1));tabs.append(b)});
 let count=0;
 gr.forEach(([label,ids],n)=>{
 if(!val&&group>=0&&group!==n)return;
 for(const i of ids){
 const x=m[i],hits=x.items.filter(([p,h,t])=>val&&(p+' '+t).toLowerCase().includes(val));
 if(val&&!hits.length&&!(x.name+' '+x.title+' '+x.about+(i===3?' '+m[4].name:'')).toLowerCase().includes(val))continue;
 const card=tile(x.title,x.about,()=>go(i),'topic',label+' · '+x.name);
 if(hits.length)card.append(small([...new Set(hits.map(([p,h,t])=>t||p.split('/').pop()))].slice(0,3).join(' · ')));
 list.append(card);count++
 }});
 if(!count)list.append(desc('Совпадений нет. Попробуй часть названия.'));
 }
 if(/^g[0-3]$/.test(sel))group=Number(sel[1]);
 box.replaceChildren(tabs);draw();
 if(!f){
 const names=new Map();
 m.forEach((file,i)=>file.items.forEach(([path,h,t])=>{if(!t)return;if(!names.has(t))names.set(t,new Map());const versions=names.get(t);if(!versions.has(h))versions.set(h,[]);versions.get(h).push(i)}));
 box.append(q,fold('Скиллы из файлов · '+names.size+' названий',host=>{
 for(const [t,versions]of names){
 const row=wrap('tools',node('strong','',t));
 for(const ids of versions.values()){
 const label=ids.map(i=>m[i].name.match(/^\d+/)?.[0]||m[i].name).join(' / ');
 row.append(btn('Открыть · '+label,()=>entry(r,'bank-current-'+ids[0]+'-'+m[ids[0]].items.findIndex(x=>x[2]===t))))}
 host.append(row)}
 }),list);return}
 const head=wrap('curhead',small(f.name),node('h2','',f.title),desc(f.about),wrap('tools',down32(id,'Скачать '+f.name.split('.').pop().toUpperCase())));
 box.append(head);
 const tools=wrap('tools');box.append(tools);
 if(id===3)tools.append(btn('Сравнить с версией 4.0',()=>go(4)),down32(6,'Скачать цветовой прототип'));
 if(id===4)tools.append(btn('К версии 4.1',()=>go(3)));
 if(id>=13)for(const n of [16,13,14,15])if(n!==id)tools.append(btn(m[n].title,()=>go(n)));
 if(id===8||id===7)tools.append(btn('Порядок подключения',()=>entry(current('sk-files'),id===8?'bank-notibot':'bank-referral')));
 if(!f.items.length)return;
 const doc=wrap('curdoc');box.append(doc);
 const render=async()=>{
 doc.replaceChildren(small('Загружаю материалы…'));
 try{
 const texts=JSON.parse(new TextDecoder().decode(window.fflate.gunzipSync(decode32((await readEdition('materials/texts32.json')).data))));
 const files=f.items.filter(x=>texts[x[1]]!==undefined),pics=f.items.filter(x=>/\.(jpg|webp)$/i.test(x[0]));
 const nav=wrap('tools'),body=wrap('curbody');
 function show(j){
 const [path,h,title]=files[j],v=texts[h],note=small('');
 body.replaceChildren(small(path),wrap('tools',btn('Копировать',()=>copyWork(v,note)),btn('Скачать файл',async e=>{
 const b=e?.currentTarget;try{const data=await bytes32(id);const part=id===5?data:window.fflate.unzipSync(data)[path];if(!part)throw Error();saveBlob(new Blob([part]),path.split('/').pop())}catch{if(b)b.textContent='Ошибка · повторить'}
 }),note));
 if(/\.(js|html|py|json|csv)$/.test(path))body.append(node('pre','',v));else longText(body,v)
 }
 doc.replaceChildren();
 if(files.length){
 const label=([p,h,t])=>t||p.split('/').pop().replace(/\.(txt|md)$/i,'').replaceAll('_',' ');
 const start=files[+k.split('-')[3]]?+k.split('-')[3]:0;if(files.length>1)nav.append(picker('Открыть документ',files.map((x,i)=>[String(i),label(x)]),String(start),v=>show(+v)));
 doc.append(nav,body);show(start)}
 if(pics.length){
 const gallery=wrap('curgrid'),b=btn('Показать визуальные примеры · '+pics.length,async()=>{
 b.disabled=true;try{const zip=window.fflate.unzipSync(await bytes32(id,(n,t)=>b.textContent=n+' / '+t));
 for(const [p] of pics){const im=node('img');im.loading='lazy';im.alt=p.split('/').pop();const url=URL.createObjectURL(new Blob([zip[p]],{type:p.endsWith('.jpg')?'image/jpeg':'image/webp'}));im.onload=im.onerror=()=>URL.revokeObjectURL(url);im.src=url;gallery.append(wrap('curpic',im,small(im.alt)))}
 b.remove()}catch{b.disabled=false;b.textContent='Загрузить ещё раз'}});
 doc.prepend(wrap('tools',b),gallery)}
 }catch{doc.replaceChildren(btn('Загрузить текст ещё раз',render))}
 };await render()
 }catch{box.replaceChildren(btn('Открыть подборку ещё раз',load))}
 };load()
}

function desk(r,k,group){
 if(k.startsWith('bank-current'))return currentRoom32(r,k);
 if(r.id==='sk-files'&&['bank-notibot','bank-referral','bank-handbook'].includes(k))return nbRoom29(r,k);
 const bank=!!r.routesForTools,source=r.blocks.filter(b=>b.group!=='Главное');
 const order=[...new Set(source.filter(b=>!r.skillFamilies?.[b.id]).map(b=>b.group))];
 const nb=r.id==='sk-files',nbRow=x=>nb&&x.id==='sk-files-kit1072';
 const omitted=new Set(r.catalogOmit||[]),label28=g=>nb&&g==='Сборка и код'?nbTitle29:r.catalogLabels?.[g]||taskGroup(g);
 if(nb)for(const n of [5702,4028,2168,80024])omitted.add('sk-files-kit'+n);
 const full=source.filter(b=>!omitted.has(b.id)),all=full.filter(b=>!r.skillFamilies?.[b.id]),home=bank?'tasks':'pick';
 const goTo=key=>entry(r,key===home?'':'bank-'+(nb&&key===tag('Сборка и код')?'notibot':key));
 const buttons=[btn('Добавить запись',()=>blockForm(r)),btn('Все вложения',()=>entry(r,'zip'))];
 const other=current(bank?'sk-files':'sk-solution');
 if(other)buttons.unshift(btn(other.title,()=>entry(other)));
 const panel=surface(r,r.title,bank?'Выбери задачу или найди готовую инструкцию':'Поиск по проекту, названию и формату',buttons);
 const tabbar=wrap('life-tabs'),out=wrap('catalog'),controls=wrap('tools'),q=query(bank?'Что нужно сделать?':'Название, формат или проект',run);
 const groups=[...new Set(all.map(b=>b.group))];
 const tag=g=>'g'+order.indexOf(g);
 if(order.some(g=>!groups.includes(g)&&k==='bank-'+tag(g)))k='';
 const active=group&&groups.includes(group)?tag(group):k==='bank-skills'?tag('Навыки'):k.startsWith('bank-')?k.slice(5):home;
 const skillFiles=full.filter(b=>b.group==='Навыки'&&resolve(b).file).map(resolve);
 const skills=all.filter(b=>b.group==='Навыки'&&resolve(b).file).map(resolve);
 const bucket=(t,label)=>[t,label];
 const tabs=[bucket(home,bank?'По задаче':'Часто нужно'),['current','Актуальные файлы'],...(!bank&&index8()?[['projects','По проектам']]:[]),['all',bank?'Все материалы':'Все файлы'],...(
 bank?['Решения','Навыки','Шаблоны','Воронки','Сборка и код']:['Навыки','Прайсы','Сертификаты','Рабочие шаблоны','Комплекты ZIP']
 ).filter(g=>groups.includes(g)).map(g=>[tag(g),g==='Навыки'?'Скиллы':label28(g)+' · '+all.filter(x=>x.group===g).length]),...(bank?[['packages','Комплекты ZIP'],['chats','По переписке']]:[])];
 for(const [key,name]of tabs){const b=btn(name,()=>goTo(key));b.setAttribute('aria-pressed',String(active===key||active.startsWith('task-')&&key==='tasks'));tabbar.append(b)}
 const filters=wrap('tools'),fmt=b=>nbRow(b)?'ZIP':extName(resolve(b).file);
 const src=b=>resolve(b).collection||current(b.ref?.[0])?.title||current(resolve(b).target)?.title||'Без привязки';
 const vals=fn=>[...new Set(all.map(fn))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ru')).map(v=>[v,v]);
 let format='',origin='',category='',toolCorpus=null;
 filters.append(picker('Категория',[['','Все категории'],...groups.map(g=>[g,label28(g)])],'',x=>{category=x;run()}),picker('Формат',[['','Все форматы'],...vals(fmt)],'',x=>{format=x;run()}),picker('Проект или комплект',[['','Все проекты и комплекты'],...vals(src)],'',x=>{origin=x;run()}));
 if(index8()&&(!bank||list8(r)))tabbar.append(btn(bank?'Приёмы и документы':'Поиск по всем вложениям',()=>entry(r,'depot')));
 const inSkills=active===tag('Навыки');if(inSkills){q.placeholder='Найти скилл или версию по названию';q.setAttribute('aria-label',q.placeholder)}
 panel.append(tabbar,wrap('tools',q));if(!inSkills)panel.append(filters);panel.append(controls,out);
 function cards(host,items){
  const list=wrap('tool-list');host.append(list);
  for(const [idx,x]of items.entries()){
   if(nbRow(x)){const card=tile(nbTitle29,'Подключение страницы, приглашения друзей и справочник',()=>goTo('notibot'),'cover','3 направления · промпты и ZIP');ico(card,4);list.append(card);continue}
   const b=resolve(x),f=b.file,open=()=>gotoBlock(r,x);
   const item=wrap('tool-line'),left=btn('',open),line=wrap('tools');
   const kind=b.kind||label28(x.group);
   const first=cleanLine(b.application?.[0]||b.notes||x.notes||'').split('\n').find(v=>v&&v!==b.title&&!v.startsWith('|'))||'';
   left.classList.add('bk-record');left.append(small([...new Set([kind,src(x)==='Без привязки'?'':src(x),f?fmt(x)+' · '+bytesLabel(f):''])].filter(Boolean).join('   /   ')),node('strong','',cleanLine(x.title||b.title)));
   if(first&&first!==b.collection)left.append(node('span','bk-desc',first.slice(0,185)+(first.length>185?'…':'')));
   const versions=variants8(r,x);if(r.skillFamilies?.[x.id])left.append(small('Дополнительная версия · '+(f?.name||b.title)));else if(versions.length)left.append(small('Основной файл + '+versions.length+' в разделе версий'));else if(f)left.append(small(f.name));
   item.append(left,line);list.append(item);
   line.append(btn(b.application?'Применить':b.skill||x.group==='Навыки'?'Читать скилл':'Открыть',open));
   if(f)media(line,f,imageFile(f)?'Показать':'Скачать '+fmt(x));
   const owner=current(x.ref?.[0]||b.target);if(owner?.type==='projects')line.append(btn('К проекту · '+owner.title,()=>entry(owner)))
  }
 }
 function run(){
  const term=q.value.trim(),filter=term||format||category||origin;
  controls.replaceChildren();out.replaceChildren();
  if(term&&!toolCorpus&&all.some(b=>resolve(b).sectionPath)&&!pending){
   pending=true;readEdition(resolve(all.find(b=>resolve(b).sectionPath)).sectionPath).then(v=>{toolCorpus=v;if(out.isConnected)run()}).catch(()=>{pending=false;controls.append(small('Поиск по названиям. Полный текст временно недоступен.'))})
  }
  if(filter){
   const hits23=full.filter(x=>{
    if(inSkills&&x.group!=='Навыки')return false;
    const b=resolve(x);
    return (!category||category===x.group)&&(!format||fmt(x)===format)&&(!origin||src(x)===origin)&&(!term||matches([x.title,label28(x.group),nbRow(x)?'SDK рефералы приглашения друзья промпт формы платежи справочник notibot-bridge.js notibot-integration.js notibot-referral.js REFERRAL-GUIDE.md SDK-reference.md':'',b.title,b.notes,b.kind,b.source,src(x),b.file?.name,b.application?.join(' '),b.recipe,b.sections?.flat().join(' '),b.pages?.map(p=>p.text).join(' '),toolCorpus?.[b.id]?.flat().join(' ')].join(' '),term))
   });
   const found=[...new Set(hits23.map(x=>targetBlock(r,family8(r,x))))].filter(Boolean);
   const versions23=hits23.filter(x=>r.skillFamilies?.[x.id]);
   if(versions23.length)out.append(fold('Совпадения в других версиях · '+versions23.length,h=>cards(h,versions23)));
   controls.append(small((inSkills?'Найдено скиллов · ':'Во всём разделе · ')+found.length),btn('Сбросить поиск и фильтры',()=>{q.value=state.query=format=origin=category='';for(const s of filters.children)s.value='';run()}));
   const fromGPT=term&&!format&&!origin&&(!category||category==='Навыки')?linkedSkills8(out,term):0;
   if(term&&!format&&!origin&&!category){
 const extra=wrap('tools');out.append(extra);
 shelf32().then(({m})=>{
 if(!extra.isConnected)return;
 const hits=m.map((x,i)=>[x,i]).filter(([x,i])=>matches([x.name,x.title,x.about,...x.items.flatMap(([p,h,t])=>[p,t])].join(' '),term));
 if(hits.length){
 extra.append(small('Актуальные файлы · '+hits.length));
 for(const [x,i]of hits)extra.append(btn(x.title,()=>goTo('current-'+i)))
 }else if(!found.length&&!fromGPT)extra.append(desc('По этим фильтрам материалов нет.'))
 }).catch(()=>extra.append(btn('Актуальные файлы',()=>goTo('current'))))
 }else if(!found.length&&!fromGPT)out.append(desc('По этим фильтрам материалов нет.'))
   if(fromGPT&&inSkills){controls.children[0].textContent='В ChatGPT · '+fromGPT+'  /  Файлов · '+found.length;if(found.length)out.append(boxTitle('Файлы по задачам'))}
   if(!inSkills&&!bank&&term&&index8())out.append(fold('Искать также во всех вложениях',h=>searchExtras8(h,r,term,true)));
   cards(out,found);if(term&&!format&&!origin){if(!inSkills&&bank&&!category)searchExtras8(out,r,term)}return
  }
  if(active==='projects'&&!bank)return projectFiles23(out,r,all,cards);
  if(active==='tasks'&&bank){
   out.append(boxTitle('Что нужно сделать?'));
   const grid=wrap('covers');out.append(grid);
   r.routesForTools.forEach(([name,body,ids],i)=>{
    const t=tile(name,body,()=>goTo('task-'+i),'cover',word(ids.length,'материал','материала','материалов'));ico(t,i);grid.append(t)
   });
   out.append(node('h3','','Приёмы из проектов'));const applied=all.filter(b=>b.application);
   for(const g of groups){const items=applied.filter(x=>x.group===g);if(items.length)out.append(fold(label28(g)+' · '+items.length,h=>cards(h,items)))}
   index23(out,groups,all,g=>goTo(tag(g)),r);return
  }
  if(active.startsWith('task-')&&bank){
   const t=r.routesForTools[Number(active.slice(5))];
   if(t){const [title,hint,ids]=t;out.append(boxTitle(title),desc(hint));if(ids.includes('sk-solution-kit1072'))out.append(btn(nbTitle29,()=>entry(current('sk-files'),'bank-notibot')));if(ids.includes(r.visualMethod))out.append(btn('Открыть весь стиль',()=>entry(r,'appearance')));
    guideData23(out,(host,data)=>{
     const links=wrap('tools');
     for(const [key,g]of Object.entries(data)){const p=current(key);if(p&&!p.archived&&g.task===Number(active.slice(5)))links.append(btn(p.title,()=>entry(p,'library')))}
     if(links.children.length)host.append(small('Проекты по этой теме'),links)
    });
    cards(out,ids.map(id=>targetBlock(r,id)).filter(Boolean));return}
  }
  if(active==='chats'&&bank){assets8(out,r,{label:'Материалы из обсуждений'});
   out.append(boxTitle('Найти исходный разговор'),desc('Открой тему, чтобы сверить формулировки и вложения. Готовые приёмы и файлы собраны в разделе «По задаче».'),btn('Все переписки раздела',()=>entry(r,'dialogs')));
   if(r.conversationTopics)topicShelf(out,r);else materialIndex(out,r);return
  }
  if(active==='packages'&&bank){
   const fileRec=current('sk-files');
   for(const f of r.kits){
    const x=fileRec?.blocks.find(b=>b.file?.sha===f.sha),line=wrap('tool-line',wrap('caption',node('strong','',x?.title||f.name),small(f.name+' · '+bytesLabel(f))));
    media(line,f,'Скачать ZIP');out.append(line)
   }return
  }
  if(active==='pick'&&!bank){
   const me=current('sk-me'),book=current('sk-cases');
   const home24=wrap('files24'),hero=wrap('picks');out.append(home24);home24.append(boxTitle('Быстрый доступ'),hero);
   function call(name,caption,fn,file){
    const open=btn('',fn),t=wrap('pick',open),row=wrap('tools');
    const i=hero.children.length;
    ico(t,[1,3,2,8,0,4,5][i]??i);
    const arrow=node('span','rd-go24','↗');arrow.setAttribute('aria-hidden','true');
    open.append(node('strong','',name),small(caption),arrow);
    open.setAttribute('aria-label','Открыть · '+name);
    if(file)media(row,file,'Скачать '+extName(file));t.append(row);hero.append(t);return row
   }
   if(book?.portfolio)call('Портфолио и кейсы','6 работ · 16 страниц',()=>entry(book),book.portfolio);
   if(me){
    const cvb=targetBlock(me,'sk-me-54');if(cvb)call('Резюме','Опыт, образование и навыки',()=>entry(me,'resume'),cvb.file);
    const study=current('sk-study'),awards=certificatesOf(study);
    if(awards.length)call('Сертификаты',awards.map(x=>x.certificate.issuer).join(' · '),()=>entry(study)).append(certificateSet(awards));
    const art=current(me.visualLibrary);
    if(art?.visual?.bundle)call(art.title,'Мой стиль · рисунки и правила',()=>entry(me,'appearance')).append(bundle('Весь стиль · ZIP',art.visual.bundle,'style.zip'));
    const joint=current('sk-combo');if(joint?.partnership)call(joint.partnership.groups[2],'Роли, расчёты и демо',()=>entry(joint,'partnership'),joint.partnership.files[0])
   }
   if(skills.length)call('Скиллы','Мои скиллы в ChatGPT и файлы по задачам',()=>goTo(tag('Навыки')));
   if(groups.includes('Прайсы'))call('Прайсы','Три предложения · полные и краткие',()=>goTo(tag('Прайсы')));
   call(nbTitle29,'Подключение, приглашения и справочник',()=>goTo('notibot')).append(nbDownload29(3,'Скачать весь комплект · ZIP'));
   home24.append(boxTitle('Все разделы'));index23(home24,groups,all,g=>goTo(tag(g)),r);return
  }
  const g=groups.find(v=>tag(v)===active),rows=g?all.filter(x=>x.group===g):all;
  controls.append(boxTitle(g?label28(g):'Весь каталог'),small('Материалов · '+rows.length));
  if(nb&&g==='Сборка и код'){cards(out,rows);return}
  if(g==='Сертификаты'&&rows.length&&rows.every(x=>resolve(x).certificate)){
   const certs=rows.map(resolve),grid=wrap('award-grid');controls.append(certificateSet(certs));out.append(grid);
   for(const cert of certs)awardTile(grid,cert);return
  }
  if(g==='Прайсы'&&priceView(out,rows))return;
  if(g==='Навыки'&&skills.length){
   controls.replaceChildren(btn('Скиллы из актуальных файлов',()=>goTo('current')));skills30(out,r,rows,skills,skillFiles,()=>goTo(bank?'packages':tag('Комплекты ZIP')));return
  }
  if(!g&&rows.length>15){
   index23(out,groups,all,name=>goTo(tag(name)),r);
   let n=0;const more=btn('Показать ещё',next);
   function next(){cards(out,rows.slice(n,n+15));n+=15;if(n<rows.length){more.textContent='Показать ещё · осталось '+(rows.length-n);out.append(more)}else more.hidden=true}next()
  }else cards(out,rows)
 }
 let pending=false;run()
}


function originals(host,set,queryText){
 if(set.note)host.append(wrap('aside',desc(set.note)));
 if(set.transcript)for(const [t,s]of set.transcript){host.append(node('h4','',t));quoted(host,s)}
 if(set.materials)landing(host,{sections:set.materials});
 if(set.sources?.length){
  const files=wrap('source-grid');host.append(files);
  for(const f of set.sources){
   const v=wrap(set.turn?'turn-page':'source-file');files.append(v);media(v,f,(imageFile(f)?'Открыть · ':'Скачать · ')+f.name)
  }
 }
 voiceList(host,set.quotes,queryText)
}
function subtitleFile(host,owner,b){
 const f=b.transcriptFile;
 media(host,f,'Скачать исходные субтитры · VTT');
 host.append(fold('Читать расшифровку с таймкодами',h=>{
  async function run(){
   h.replaceChildren(small('Загружаю расшифровку…'));
   try{
    const data=await (await privateBlob(f)).text(),sections=captionParts(data);
    if(!sections.length)throw Error('no captions');
    const copy=btn('Скопировать расшифровку',async()=>{
     const body=sections.map(x=>x[1]).join('\n\n');
     try{await navigator.clipboard.writeText(body);copy.textContent='Скопировано'}catch{const t=node('textarea');t.value=body;h.prepend(t);t.select()}
    });
    h.replaceChildren(copy);landing(h,{id:b.id+'-subtitles',sections},owner)
   }catch{h.replaceChildren(btn('Загрузить заново',run))}
  }
  run()
 }))
}
function topicShelf(host,r){
 const query=node('input','rd-search'),list=wrap('catalog');query.type='search';query.placeholder='Тема переписки или название решения';query.setAttribute('aria-label',query.placeholder);host.append(query,list);
 async function start(){
  list.replaceChildren(small('Загружаю темы…'));
  try{
   const byNumber=new Map((await catalog()).map(t=>[t.i,t]));
   function show(){
    list.replaceChildren();
    for(const [title,ids] of r.conversationTopics){
     const topics=ids.map(i=>byNumber.get(i)).filter(x=>x&&x.r===r.id),items=r.blocks.filter(v=>v.recipe&&v.sourceDialogs.some(i=>ids.includes(i)));
     if(query.value&&!matches([title,...topics.map(v=>v.title),...items.map(v=>v.title)].join(' '),query.value))continue;
     const h=wrap('leaf',node('h3','',title)),answers=wrap('tools');
     for(const item of items)answers.append(btn(item.title,()=>gotoBlock(r,item)));
     if(answers.children.length)h.append(small('Готовые файлы'),answers);
     for(const x of topics)h.append(fold(x.title+' · '+dated(x.d),v=>{
      insideChat(v,x);
      const extra=wrap('nested');v.append(wrap('tools',link('К разговору ↗','https://chatgpt.com/c/'+x.id),btn('Вложения',()=>fileRoom(extra,null,x)),btn('Открыть все реплики из ZIP',()=>transcript(extra,x))),extra)
     }));
     list.append(h)
    }
    if(!list.children.length)list.append(desc('Тем с таким названием нет.'))
   }
   query.oninput=show;show()
  }catch{list.replaceChildren(btn('Повторить загрузку тем',start))}
 }
 start()
}
function actionable(host,b){
 if(!b.recipe)return;
 const box=wrap('recipe'),copy=btn('Копировать '+(['html','json','css'].includes(b.format)?'код':'полный текст'),async()=>{
  try{await navigator.clipboard.writeText(b.recipe);copy.textContent='Скопировано'}
  catch{const t=node('textarea');t.value=b.recipe;box.prepend(t);t.select()}
 });
 box.append(copy);
 if(['html','css','json'].includes(b.format))box.append(node('pre','',b.recipe));
 else if(b.recipe.length<1300)rich(box,b.recipe);
 else longText(box,b.recipe);
 host.append(box)
}

function certificatesOf(r){
 return (r?.blocks||[]).filter(x=>x.certificate&&x.file&&imageFile(x.file))
}
function certificateSet(items){
 return bundle(items.length===2?'Скачать оба · ZIP':'Скачать сертификаты · ZIP',items,'Сертификаты.zip')
}
function awardText(items){
 const value=items.map(b=>{
  const c=b.certificate;
  return '«'+b.title+'» · '+c.issuer+' · '+dated(c.signed)+' · сертификат № '+c.number+'\n'+c.result
 }).join('\n\n');
 const box=wrap('tools'),copy=btn('Скопировать для резюме',async()=>{
  try{await navigator.clipboard.writeText(value);copy.textContent='Скопировано'}
  catch{
   let field=box.querySelector('textarea');
   if(!field){field=node('textarea','rd-search');field.value=value;field.readOnly=true;field.rows=6;field.setAttribute('aria-label','Сведения об обучении');box.append(field)}
   field.select()
  }
 });
 box.append(copy);if(items.length>1)box.append(certificateSet(items));return box
}
function awardTile(host,b){
 const c=b.certificate,f=b.file,fmt=extName(f);
 const card=node('article','rd-award'),frame=btn('',open),caption=wrap('award-caption');
 const picture=node('img','rd-award-print'),hint=node('span','rd-lens','Загружаю оригинал…');
 const name=b.title+' · № '+c.number, save=btn('Скачать '+fmt,download);
 const date=node('time','',dated(c.signed));date.dateTime=c.signed;
 const label=wrap('award-label',node('strong','',c.issuer),date);
 card.append(frame,caption);host.append(card);
 frame.classList.add('rd-award-frame');ico(frame,c.size[0]>c.size[1]?2:4);
 frame.setAttribute('aria-label','Рассмотреть сертификат · '+name);
 frame.setAttribute('aria-haspopup','dialog');
 picture.alt='Сертификат · '+c.holder+' · '+name;
 picture.width=c.size[0];picture.height=c.size[1];picture.hidden=true;frame.append(picture,hint);
 const actions=wrap('tools',save);
 caption.append(label,node('h3','',b.title),node('p','',c.result),wrap('award-id',node('strong','','№ '+c.number),actions));
 const owner=current(c.sample?.[0]),sample=owner&&targetBlock(owner,c.sample[1]);
 const work=fold('В работе · '+c.practice,h=>{
  h.append(node('p','',c.example));
  if(sample)h.append(btn(c.artifact,()=>gotoBlock(owner,sample)));
  h.append(small('Из моего резюме'),node('blockquote','',c.quote))
 });
 caption.append(work);
 let url='',pending=false,viewer=null;
 function download(){
  if(!url)return;
  const a=node('a');a.href=url;a.download=f.name;a.click()
 }
 function open(){
  if(!url){loadImage();return}
  if(viewer?.open)return;
  const dialog=node('dialog','rd-award-view'),img=node('img'),area=wrap('award-pan',img);
  const closeView=btn('Закрыть',()=>dialog.close()),down=btn('Скачать '+fmt,download);
  const zoom=btn('Увеличить',()=>{
   const large=area.classList.toggle('rd-magnify');
   zoom.textContent=large?'Вписать в окно':'Увеличить';zoom.setAttribute('aria-pressed',String(large));
   if(large)area.scrollLeft=(area.scrollWidth-area.clientWidth)/2;area.scrollTop=0
  });
  img.src=url;img.alt=picture.alt;img.onclick=()=>zoom.click();area.tabIndex=0;
  dialog.setAttribute('aria-label',name);dialog.append(wrap('award-head',node('strong','',name),wrap('tools',zoom,down,closeView)),area,small([c.holder,dated(c.signed),c.byline].join('  ·  ')));
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.onclose=()=>{dialog.remove();if(viewer===dialog)viewer=null};
  card.append(dialog);viewer=dialog;dialog.showModal();closeView.focus?.()
 }
 function problem(){
  picture.hidden=true;save.disabled=true;frame.disabled=false;pending=false;
  if(url)URL.revokeObjectURL(url);url='';
  hint.textContent='Не удалось загрузить · Повторить';frame.setAttribute('aria-label','Повторить загрузку · '+name)
 }
 async function loadImage(){
  if(pending||url)return;
  pending=true;frame.disabled=true;save.disabled=true;hint.textContent='Загружаю оригинал…';
  try{
   const blob=await privateBlob(f);
   if(!card.isConnected)return;
   url=URL.createObjectURL(blob);
   picture.onerror=problem;picture.src=url;picture.hidden=false;hint.textContent='Рассмотреть';
   frame.setAttribute('aria-label','Рассмотреть сертификат · '+name);
   pending=false;frame.disabled=false;save.disabled=false
  }catch{problem()}
 }
 const watch=new MutationObserver(()=>{
  if(card.isConnected)return;
  watch.disconnect();if(viewer?.open)viewer.close();if(url)URL.revokeObjectURL(url);url=''
 });
 watch.observe(root,{childList:true,subtree:true});loadImage()
}
function learningRoom(r,raw,group,via){
 const all=certificatesOf(r),me=current('sk-me'),focus=raw&&raw.id!==r.blocks[0].id?raw:null;
 const only=group&&group!=='Главное'?group:'',show=b=>focus?focus===b:(!only||b.group===only);
 const awards=all.filter(show),tools=[];
 if(via)tools.push(btn('К важным файлам',()=>openGroup(via,'Сертификаты')));
 if(focus||only)tools.push(btn('Все обучения',()=>entry(r)));
 if(me&&targetBlock(me,'sk-me-54')?.resume)tools.push(btn('Резюме',()=>entry(me,'resume')));
 if(!focus&&!only)tools.push(btn('Добавить запись',()=>blockForm(r)));
 document.body.classList.remove('project-open');
 head(r.title,'',tools);
 const page=wrap('page');page.classList.add('rd-school');root.append(page);
 const shortcuts=wrap('life-tabs');page.append(shortcuts);
 function mount(title,cls,action){
  const section=node('section','rd-school-'+cls),top=wrap('school-head',node('h2','',title));
  if(action)top.append(action);section.append(top);page.append(section);shortcuts.append(btn(title,()=>section.scrollIntoView({block:'start'})));shortcuts.hidden=shortcuts.children.length<2;return section
 }
 if(awards.length){
  const wall=mount(awards.length===1?'Сертификат':'Мои сертификаты','gallery',awardText(awards));
  const grid=wrap('award-grid');wall.append(grid);
  for(const b of awards)awardTile(grid,b)
 }
 const extra=[];
 for(const b of r.blocks.filter(show)){
  if(all.includes(b)||b.id===r.blocks[0].id)continue;
  if(b.exercise){
   const e=b.exercise,area=mount(b.title,'practice',link(b.linkLabel,b.link)),info=wrap('lesson');
   const [brand,title,subtitle,copy,cta]=e.preview;
   const preview=wrap('widget',node('small','',brand),node('strong','',title),node('span','',subtitle),node('p','',copy),node('b','',cta));
   preview.setAttribute('aria-label','Макет сообщения');
   const flow=wrap('lesson-path');e.steps.forEach(t=>flow.append(node('span','',t)));
   info.append(small('Учебная практика  ·  '+dated(e.date)),node('h3','',e.title),flow,node('p','',e.guide));
   const code=fold('Посмотреть и скопировать HTML',h=>actionable(h,b),focus===b);
   info.append(btn('Скачать виджет · HTML',()=>saveBlob(new Blob([b.recipe],{type:'text/html;charset=utf-8'}),e.name)));
   area.append(wrap('lesson-grid',info,wrap('widget-shell',preview,small('Макет сообщения в боте'))),code)
  }else if(b.mentoring){
   const area=mount(b.title,'mentoring'),list=wrap('mentor-list');
   for(const [i,[title,role]]of b.mentoring.entries())list.append(wrap('mentor',node('span','',String(i+1).padStart(2,'0')),wrap('role',node('h3','',title),node('p','',role))));
   area.append(list)
  }else if(b.degree){
   const c=b.degree,area=mount(b.title,'base',small(c.year+' · '+c.status));
   area.append(node('h3','',c.school),node('p','',c.track+' · Специальность «'+c.speciality+'»'))
  }else extra.push(b)
 }
 if(extra.length){
  const area=mount('Мои записи','extra');
  for(const b of extra)area.append(fold(b.title,h=>content(h,b,r),focus===b))
 }
 if(!only&&!focus){
  const actions=wrap('tools',btn('Редактировать раздел',()=>recordForm(r,r.type)),btn('Все записи',()=>go(r.type,null,null,'classic')));
  if(list8(r))actions.append(btn('Исходные материалы',()=>entry(r,'depot')));
  page.append(actions)
 }
}
function special(r){
 const k=state.chapter||'',self=r.collectionKind==='identity',art=self?r:current(r.visualLibrary),group=k.startsWith('rd-')?optionsOf(r)[Number(k.slice(3))]:'';
 const me=r.id==='sk-me',book=current('sk-cases'),raw=k.startsWith('read-')?targetBlock(r,k.slice(5)):null;
 const project=current('sk-combo'),profile=current('sk-me'),owner=project?.partnership?project:profile,part=owner?.partnership;
 const legacy=me&&((k.startsWith('rd-')&&r.groupSlots?.[Number(k.slice(3))]===null)||(k.startsWith('read-')&&part?.groups.includes(targetBlock(owner,k.slice(5))?.group))||k==='partnership');
 if(project&&part&&(legacy||r===project&&(k==='partnership'||part.groups.includes(group)))){
  const page=surface(project,part.groups[2],project.title,[btn('К проекту',()=>entry(project)),btn('К заказчику',()=>go('projects',project.client))]);
  partner(owner,page,raw||targetBlock(owner,k.slice(5)));
  return true
 }
 if(k==='depot'){depot8(r);return true}
 if(r.id==='sk-study'&&certificatesOf(r).length&&(!k||k==='overview'||k==='library'||raw||group)){learningRoom(r,raw,group);return true}
 if(raw?.ref&&resolve(raw).certificate&&current(raw.ref[0])){learningRoom(current(raw.ref[0]),resolve(raw),'',r);return true}
 if(me&&r.journalPath&&(k==='diary'||k.startsWith('journal-'))){journal(r,k.slice(8));return true}
 if(r.deskIndex&&(!k||group||k.startsWith('bank-'))){desk(r,k,group);return true}
 if(r===book&&k==="case-work"){prepare34(r);return true}
 if(book?.portfolio&&((r===book&&(!k||k==="overview"||group))||(me&&(group==='Портфолио'||k==='portfolio'||raw?.target===book.id)))){
  portfolio(r,book);return true
 }
 if(me&&['Компетенции','Воронки'].includes(group)){expertise11(r,group);return true}
 if(me&&k==='profile-posts'){posts13(r);return true}
 if(me&&(k==='profile-architect'||k==='profile-texts'||k==='profile-chapters'||k==='partnership'&&r.partnership||combinedWork(r,group)||combinedWork(r,raw?.group))){
  packView(r,k,group,raw);return true
 }
 if(me&&(group==='Резюме и работа'||k==='resume')&&targetBlock(r,'sk-me-54')?.resume){
  const page=surface(r,'Резюме и работа',r.title,[btn('Я в работе',()=>entry(r))]);
  cv(page,targetBlock(r,'sk-me-54'));for(const b of r.blocks.filter(x=>x.group==='Резюме и работа'&&!x.resume))page.append(fold(b.title,h=>content(h,b,r)));return true
 }
 if(art?.visual&&(k==='appearance'||self&&(!k||k==='overview'||k==='library')||appearanceGroup(group))){
  visualRoom(self?current('sk-me')||r:r,art);return true
 }
 if(k.startsWith('read-')&&Object.hasOwn(r.relocated||{},k.slice(5))){
  const [target,id]=r.relocated[k.slice(5)],owner=current(target),b=owner&&targetBlock(owner,id);
  if(b){oneBlock(owner,b);return true}
 }
 if(k.startsWith('read-')){
  const b=targetBlock(r,k.slice(5));if(b){oneBlock(r,b);return true}
 }
 if(r.id==='sk-me'&&k==='books-log'){document.body.classList.remove('project-open');head('Беседы о книгах','',[btn('К книгам',()=>openGroup(r,'Чтение'))]);const view=wrap('paper');root.append(wrap('page',view));catalog().then(rows=>{if(!view.isConnected)return;for(const x of rows.filter(x=>[24,178].includes(x.i)))view.append(conversation(x))}).catch(()=>view.append(btn('Повторить',()=>entry(r,k))));return true}
 if(r.id==='sk-me'&&(!k||k==='overview'||k==='life')){profileHome(r,k);return true}
 if(r.type==='projects'&&['','overview','path','library'].includes(k)){
  workspaceView(r,k==='overview'?'':k);return true
 }
 return false
}
function rich(host,txt){
 txt=cleanLine(txt);
 const lines=txt.split('\n');let code=null;
 for(let j=0;j<lines.length;j++){
  const line=lines[j].trim();
  if(line.startsWith('```')){if(code)code=null;else{code=node('pre','');host.append(code)}continue}
  if(code){code.textContent+=lines[j]+'\n';continue}
  if(!line)continue;
  if(line.startsWith('|')&&lines[j+1]?.match(/^\|[ :-]+\|/)){
   const table=node('table');let first=true;
   while(j<lines.length&&lines[j].trim().startsWith('|')){
    const row=lines[j++].trim();if(/^\|[ :|-]+$/.test(row))continue;
    const tr=node('tr');for(const cell of row.replace(/^\||\|$/g,'').split('|'))tr.append(node(first?'th':'td','',cell.trim().replaceAll('`','')));
    first=false;table.append(tr)
   }j--;host.append(wrap('scroll',table));continue
  }
  if(!line.includes('.')&&line.includes(' → ')&&!line.includes('http')&&line.length<225&&line.split(' → ').length>=3){
   const steps=wrap('steps');for(const word of line.split(' → '))steps.append(node('span','',word));host.append(steps);continue
  }
  if(/^Собрать стратегию → https:\/\/t\.me\//.test(line)){
   const a=node('a','rd-btn',line.split(' → ')[0]);a.href=line.split(' → ')[1];a.target='_blank';a.rel='noopener noreferrer';host.append(a);continue
  }
  const p=node(/^#+ /.test(line)?'h3':'p','',line.replace(/^#+ /,'').replaceAll('**','').replaceAll('`',''));host.append(p)
 }
}
function media(host,file,label){
 const status=node('small','rd-meta'),result=wrap('asset');
 const get=btn(label||(file.mime==='application/pdf'?'Скачать PDF':imageFile(file)?'Показать изображение':'Скачать оригинал'),async()=>{
  get.disabled=true;
  try{
   const blob=await privateBlob(file,(n,m)=>status.textContent='Загрузка · '+n+' / '+m);
   if(!host.isConnected)return;
   const url=URL.createObjectURL(blob),link=node('a','rd-btn','Скачать оригинал');link.href=url;link.download=file.name;
   result.append(link);if(!imageFile(file))link.click();get.hidden=true;status.textContent=file.name;
   if(imageFile(file)){
    const view=node('img');view.title=file.name;view.alt=file.name;view.src=url;
    const zoom=btn('Увеличить',()=>{zoom.textContent=result.classList.toggle('full-image')?'Уменьшить':'Увеличить'});
    result.append(zoom,view)
   }
   const watch=new MutationObserver(()=>{if(!host.isConnected){URL.revokeObjectURL(url);watch.disconnect()}});watch.observe(root,{childList:true,subtree:true})
  }catch{get.disabled=false;status.textContent='Не удалось открыть файл. Проверьте доступ и повторите.'}
 });
 host.append(wrap('tools',get,status),result);
 if(imageFile(file)&&file.size<=300000&&state.chapter?.startsWith('read-'))queueMicrotask(()=>{if(get.isConnected&&!get.disabled)get.click()})
}
let sourceFile=null,cache=null,archivePromise;
function catalog(){
 if(!archivePromise)archivePromise=Promise.all([0,1].map(i=>sync.read('index/dialogs-v1-'+i+'.json'))).then(a=>a.flat()).catch(err=>{archivePromise=null;throw err});
 return archivePromise
}
async function original(c){
 const part=Math.floor(((await catalog()).find(v=>v.id===c.id)?.i??c.i)/100);
 if(cache?.part===part)return cache.rows.find(x=>x.conversation_id===c.id);
 const spec=(await sync.read('index/workspace.json')).exportParts[part],file=sourceFile;
 const header=new DataView(await file.slice(spec.offset,spec.offset+30).arrayBuffer());
 if(header.getUint32(0,true)!==0x04034b50||header.getUint16(8,true)!==8)throw Error();
 const start=spec.offset+30+header.getUint16(26,true)+header.getUint16(28,true);
 const compressed=new Uint8Array(await file.slice(start,start+spec.length).arrayBuffer());
 const bytes=window.fflate.inflateSync(compressed,{out:new Uint8Array(spec.size)});
 const rows=JSON.parse(new TextDecoder().decode(bytes));
 if(file!==sourceFile)throw Error();
 cache={part,rows};return rows.find(x=>x.conversation_id===c.id)
}

let zipCatalog;
async function extractLocal(f,pos,expected,justHeader=false){
 const [off,packed,size]=pos;
 if(!f||off<0||size>200000000||packed>200000000||off+packed>f.size)throw Error();
 const view=new DataView(await f.slice(off,off+30).arrayBuffer());
 if(view.getUint32(0,true)!==0x04034b50||view.getUint16(8,true)!==8)throw Error();
 const end=off+30+view.getUint16(26,true),start=end+view.getUint16(28,true);
 const key=new TextDecoder().decode(await f.slice(off+30,end).arrayBuffer());
 if(!expected(key))throw Error();
 if(justHeader)return key;
 const bytes=new Uint8Array(await f.slice(start,start+packed).arrayBuffer());
 if(f!==sourceFile)throw Error();
 const out=window.fflate.inflateSync(bytes,{out:new Uint8Array(size)});
 if(out.length!==size)throw Error();
 return out
}
async function attachments(){
 const f=sourceFile;
 if(zipCatalog?.f===f)return zipCatalog.items;
 const data=await sync.read('index/archive-assets-v1.json');
 if(f.size!==data.length)throw Error();
 const read=async(pos,name)=>JSON.parse(new TextDecoder().decode(await extractLocal(f,pos,k=>k===name)));
 const lib=await read(data.lib,'library_files.json'),names=Object.entries(await read(data.names,'conversation_asset_file_names.json'));
 const items=data.slots.map((pos,i)=>{
  const file=lib[pos[3]],alt=names[pos[4]];
  const name=file?.file_name||alt?.[1]||('Вложение '+(i+1));
  const key=file?.file_id?file.file_id+'.dat':alt?.[0];
  return {pos,name,key,date:(file?.created_at||'').slice(0,10),ext:name.toLowerCase().split('.').pop(),i}
 });
 if(f!==sourceFile)throw Error();
 zipCatalog={f,items:{items,byChat:data.byChat}};return zipCatalog.items
}
function attachment(host,a,file){
 const result=wrap('asset');
 host.append(result);result.textContent='Открываю файл…';
 (async()=>{
  const buf=await extractLocal(file,a.pos,k=>k===a.key&&k.endsWith('.dat'));
  if(!result.isConnected||file!==sourceFile)return;
  const mime=buf[0]===137&&buf[1]===80?'image/png':buf[0]===255&&buf[1]===216?'image/jpeg':new TextDecoder().decode(buf.slice(8,12))==='WEBP'?'image/webp':null;
  const url=URL.createObjectURL(new Blob([buf],{type:mime||'application/octet-stream'})),save=node('a','rd-btn','Скачать оригинал');
  save.href=url;save.download=a.name.replace(/[\\/:*?"<>|]/g,'-');result.replaceChildren(save);
  if(a.ext==='docx'&&window.fflate.unzipSync){
   try{
    const parts=window.fflate.unzipSync(buf,{filter:item=>item.name==='word/document.xml'&&item.originalSize<20000000});
    const xml=new DOMParser().parseFromString(new TextDecoder().decode(parts['word/document.xml']),'application/xml');
    const lines=Array.from(xml.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).filter(Boolean);
    if(lines.length)longText(result,lines.join('\n'));else result.append(small('Текст не найден. Откройте оригинал.'))
   }catch{result.append(small('Для чтения этого документа скачайте оригинал.'))}
  }else if(mime){const img=node('img');img.alt=a.name;img.src=url;result.append(img)}
  else if(['vtt','srt'].includes(a.ext)){
   const str=new TextDecoder().decode(buf),sections=captionParts(str);
   if(sections.length)landing(result,{sections});else longText(result,str)
  }
  else if(['txt','md','csv','json','css','js','html'].includes(a.ext)){
   let str=new TextDecoder().decode(buf);if(a.ext==='html')str=str.replace(/<!--[\s\S]*?-->|<(script|style|head|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<\/?(?:p|br|li|div|section|article|h[1-6]|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim()||'Текст создаётся программой. Доступен исходный HTML.';const page=wrap('nested'),tools=wrap('tools');let n=0;
   const draw=()=>{const limit=Math.max(1,Math.ceil(str.length/16000));n=Math.min(limit-1,Math.max(0,n));page.replaceChildren();tools.replaceChildren(btn('←',()=>{n--;draw()}),small((n+1)+' / '+limit),btn('→',()=>{n++;draw()}));const part=str.slice(n*16000,n*16000+16000);if(['md','txt','html'].includes(a.ext))longText(page,part);else page.append(node('pre','',part))};draw();result.append(tools,page)
  }else result.append(small('Оригинал доступен для скачивания.'));
  const observer=new MutationObserver(()=>{if(!result.isConnected){URL.revokeObjectURL(url);observer.disconnect()}});observer.observe(root,{childList:true,subtree:true})
 })().catch(()=>{result.textContent='Не удалось прочитать вложение из этого ZIP.'})
}
async function fileRoom(host,r,chat){
 const f=sourceFile;
 host.replaceChildren(node('h2','','Вложения из ZIP'));
 if(!f){sourceChooser(host,()=>fileRoom(host,r,chat));return}
 sourceChooser(host);
 const status=small('Проверяю вложения…');host.append(status);
 try{
  const all=await catalog(),{items,byChat}=await attachments();
  if(!host.isConnected||sourceFile!==f)return;
  const eligible=chat?[chat]:all.filter(x=>x.r&&(r.id!=='sk-me'||personalThread(x.i)===(state.chapter==='life-zip'))&&!current('sk-me')?.privateDiary?.some(a=>a.id===x.id)&&(r.id==='sk-files'||r.id==='sk-design'||x.r===r.id||r.dialogIds?.includes(x.i)));
  const seen=new Set(),rows=[];
  for(const x of eligible)for(const j of byChat[x.i]||[]){
   if(seen.has(j))continue;seen.add(j);rows.push({...items[j],chat:x.title})
  }
  rows.sort((a,b)=>b.date.localeCompare(a.date)||b.i-a.i);
  if(!rows.length){status.textContent='Для этой темы в экспорте нет связанных вложений.';return}
  const q=node('input','rd-search'),type=node('select','rd-search'),list=wrap('nested'),tools=wrap('tools');
  q.placeholder='Название файла или беседы';q.type='search';type.setAttribute('aria-label','Тип файла');
  const kinds=['Все файлы','Изображения','Документы','Тексты и навыки','Сайты и код','Архивы','Остальное'];
  for(const [i,t] of kinds.entries()){const opt=node('option','',t);opt.value=i;type.append(opt)}
  const kind=a=>['png','jpg','jpeg','webp','gif','dng'].includes(a.ext)?1:['docx','doc','pptx','xlsx','pdf','csv'].includes(a.ext)?2:['txt','md','vtt'].includes(a.ext)?3:['html','js','json','css'].includes(a.ext)?4:['zip','rar'].includes(a.ext)?5:6;
  let page=0;function draw(){
   const hits=rows.filter(a=>(!+type.value||kind(a)===+type.value)&&matches(a.name+' '+a.chat,q.value)),last=Math.max(0,Math.ceil(hits.length/16)-1);
   page=Math.min(last,Math.max(0,page));status.textContent='Файлов · '+hits.length;tools.replaceChildren();list.replaceChildren();
   if(last)tools.append(btn('←',()=>{page--;draw()}),small((page+1)+' / '+(last+1)),btn('→',()=>{page++;draw()}));
   for(const a of hits.slice(page*16,page*16+16))list.append(fold(a.name+' · '+a.date,h=>{h.append(small(a.chat+' · '+Math.ceil(a.pos[2]/1024)+' КБ'));attachment(h,a,f)}))
  }
  type.onchange=q.oninput=()=>{page=0;draw()};host.append(wrap('tools',q,type),tools,list);draw()
 }catch{status.textContent='Выбери исходный ZIP от 28 декабря. Другие версии экспорта могут отличаться.'}
}

function sourceChooser(host,after){
 const input=node('input');input.type='file';input.accept='.zip';input.hidden=true;
 const label=small(sourceFile?'Архив подключён до обновления страницы':'Выбери исходный ZIP один раз до перезагрузки страницы. Сообщения и вложения читаются на этом устройстве.');
 const b=btn(sourceFile?'Отключить ZIP':'Выбрать ZIP',()=>{if(sourceFile){sourceFile=cache=zipCatalog=null;render()}else input.click()});
 input.onchange=()=>{const f=input.files[0];if(!f)return;sourceFile=f;cache=zipCatalog=null;b.textContent='Отключить ZIP';label.textContent='Архив подключён для этой страницы';after?.()};
 host.append(wrap('tools',input,b,label))
}
async function transcript(host,c,origin=''){
 if(!sourceFile){host.replaceChildren();sourceChooser(host,()=>transcript(host,c,origin));return}
 host.textContent='Читаю сообщения…';
 try{
  const raw=await original(c);if(!raw)throw Error();
  const map=raw.mapping,main=new Set();let key=raw.current_node;
  while(key&&map[key]&&!main.has(key)){main.add(key);key=map[key].parent}
  const rows=[];
  for(const [id,n] of Object.entries(map)){
   const m=n.message;if(!m||!['user','assistant'].includes(m.author?.role)||m.metadata?.is_visually_hidden_from_conversation||m.recipient&&m.recipient!=='all'||!['text','multimodal_text'].includes(m.content?.content_type))continue;
   const s=(m.content.parts||[m.content.text]).map(p=>typeof p==='string'?p:p?.text||'').join('\n').trim();
   if(s)rows.push([m.create_time||0,m.author.role==='user'?'Я':'GPT',s,main.has(id),id])
  }
  rows.sort((a,b)=>a[0]-b[0]);let page=0,branch=!!origin&&rows.some(a=>a[4]===origin&&!a[3]),newest=true,locate=!!origin;
  const filter=node('select','rd-search');filter.setAttribute('aria-label','Что показать в переписке');
  const tests=[['Все сообщения',()=>true],['Мои сообщения',a=>a[1]==='Я'],['Ответы GPT',a=>a[1]==='GPT'],['Итоги и версии',a=>/итог|финальн|согласован|готов[ао]|актуальн|зафиксир|утвержд|верси[яию]/i.test(a[2])],['Правки и требования',a=>a[1]==='Я'&&/хочу|нужно|важно|убери|не надо|измен|исправ|оставь|замен|сдела|давай/i.test(a[2])],['Файлы и ссылки',a=>/https?:|sandbox:|\.(pdf|docx|xlsx|md|zip|html|jpg|png|webp)\b/i.test(a[2])]];
  for(const [i,v] of tests.entries()){const opt=node('option','',v[0]);opt.value=i;filter.append(opt)}
  const list=wrap('messages'),q=node('input','rd-search'),bar=wrap('tools');q.placeholder='Искать в сообщениях';q.type='search';
  function draw(){
   const hits=rows.filter(a=>a[3]!==branch&&tests[+filter.value||0][1](a)&&matches(a[2],q.value));if(newest)hits.reverse();if(locate){const at=hits.findIndex(a=>a[4]===origin);if(at>=0)page=Math.floor(at/8);locate=false}page=Math.max(0,Math.min(page,Math.ceil(hits.length/8)-1));
   bar.replaceChildren(btn('←',()=>{page--;draw()}),small(hits.length?(page*8+1)+'–'+Math.min(hits.length,page*8+8)+' из '+hits.length:'Нет сообщений'),btn('→',()=>{page++;draw()}),btn(newest?'Сначала ранние':'Сначала новые',()=>{newest=!newest;page=0;draw()}),btn(branch?'Основная ветка':'Другие ветки',()=>{branch=!branch;page=0;draw()}));list.replaceChildren();
   for(const a of hits.slice(page*8,page*8+8)){const pinned=a[4]===origin;const row=fold((pinned?'ИСТОЧНИК · ':'')+a[1]+' · '+(a[0]?new Date(a[0]*1000).toLocaleDateString('ru-RU')+' · ':'')+a[2].slice(0,70),el=>longText(el,a[2]),pinned);list.append(row);if(pinned)requestAnimationFrame(()=>row.scrollIntoView({block:'start'}))}
  }
  filter.onchange=q.oninput=()=>{page=0;draw()};host.replaceChildren(q,filter,bar,list);draw()
 }catch{host.textContent='Не удалось прочитать этот диалог. Нужен исходный ZIP экспорта от 28 декабря.';sourceChooser(host)}
}
function fold(label,fill,opened=false){
 const d=node('details','rd-sub'),title=node('summary','',label),body=wrap('inside');let ready=false;
 const draw=()=>{if(d.open&&!ready){ready=true;fill(body)}};
 d.append(title,body);d.ontoggle=draw;d.open=opened;draw();return d
}
function longText(host,str){
 str=cleanLine(str);
 let parts=str.split(/\n(?=#{1,4} |\d{1,2}\. [А-ЯЁ][^\n]{2,76}\n)/g);
 if(str.length<1450){rich(host,str);return}
 if(parts.length<2)parts=[str];
 const chapter=[];
 for(let s of parts){
  while(s.length>2600){let i=s.lastIndexOf('\n',2400);if(i<800)i=s.lastIndexOf(' ',2400);if(i<800)i=2400;chapter.push(s.slice(0,i));s=s.slice(i).trim()}
  if(s.trim())chapter.push(s)
 }
 const tools=wrap('tools'),box=wrap('nested');for(const [t,v] of [['Раскрыть главы',true],['Свернуть главы',false]])tools.append(btn(t,()=>box.querySelectorAll('details').forEach(d=>d.open=v)));
 chapter.forEach((t,i)=>box.append(fold(t.split('\n')[0].replace(/^#+\s*/,'').replaceAll('**','').slice(0,90)||'Часть '+(i+1),h=>rich(h,t),i===0)));
 host.append(tools,box)
}
function conversation(x){
 return fold(x.title+' · '+x.d,h=>{
  h.append(small(x.v+' сообщений с текстом · '+x.b+' вне основной ветки · '+x.f+' имён файлов'));
  if(current('sk-design')?.reader?.[x.i]!=null)insideChat(h,x);else for(const [k,t] of [['first','Запрос'],['rule','Уточнение'],['last','Последняя реплика по теме'],['end','Фрагмент ответа GPT']])if(x[k])h.append(node('h3','',t),node('p','',x[k]));
  if(x.files?.length)h.append(small('Упомянуты в чате · '+x.files.join(' · ')));
  const target=wrap('nested'),owner=current(x.r);if(owner&&state.record!==x.r)h.append(btn('Перейти · '+owner.title,()=>entry(owner)));h.append(wrap('tools',btn('Вложения',()=>fileRoom(target,null,x)),link('Чат в GPT','https://chatgpt.com/c/'+x.id),btn('Все сообщения из ZIP',()=>transcript(target,x))),target)
 })
}
async function showChats(host,r){
 host.textContent='Открываю указатель…';
 try{
  const all=await catalog();if(!host.isConnected)return;
  const rows=all.filter(x=>x.r&&(r.id!=='sk-me'||personalThread(x.i)===(state.chapter==='life-dialogs'))&&(r.id==='sk-design'&&state.chapter!=='dialogs'?true:x.r===r.id||r.dialogIds?.includes(x.i))&&!current('sk-me')?.privateDiary?.some(a=>a.id===x.id));
  const q=node('input','rd-search'),list=wrap('nested');q.type='search';q.placeholder='Найти по названию или фрагменту';
  host.replaceChildren(node('h2','',r.id==='sk-design'&&state.chapter!=='dialogs'?'Указатель экспорта':'Переписки'),node('p','',r.id==='sk-design'&&!state.chapter?'Диалогов в экспорте · '+all.length+'. В общем поиске '+rows.length+'. В профиле отдельно · '+((current('sk-me')?.privateDiary?.length||0)+(current('sk-me')?.privateArchive?.length||0))+'. Вне отбора · '+all.filter(x=>!x.r&&!current('sk-me')?.privateArchive?.some(a=>a.i===x.i)).length:'Фрагменты для поиска. Последний ответ может быть черновиком.'),q,list);
  sourceChooser(host);
  const draw=()=>{const hits=rows.filter(x=>matches([x.title,x.first,x.end,x.rule,x.last,x.files?.join(' ')].join(' '),q.value));list.replaceChildren(small('Диалогов · '+hits.length));for(const x of hits.slice().reverse())list.append(conversation(x))};q.oninput=draw;draw()
 }catch{host.textContent='Не удалось загрузить указатель. Обнови страницу или проверь доступ.'}
}

function pilotCalculator(host,b){
 const form=wrap('colors'),out=wrap('sum');
 const values=b.calculation.values;
 const fields=['Участников','Билет, ₽','Партнёров','Расходы, ₽'].map((label,i)=>{
  const el=node('label'),input=node('input','rd-search');input.type='number';input.min=i===2?'1':'0';input.step=i===0||i===2?'1':'0.01';input.value=String(values[i]);input.oninput=update;
  el.append(small(label),input);form.append(el);return input
 });
 out.setAttribute('aria-live','polite');
 function update(){
  out.replaceChildren();
  const [count,price,people,cost]=fields.map(v=>Number(v.value));
  if(fields.some(x=>x.value===''||!Number.isFinite(Number(x.value))||Number(x.value)<0)||people<1||!Number.isInteger(count)||!Number.isInteger(people)||!Number.isSafeInteger(Math.round(count*price*100))){out.append(desc('Введите неотрицательные суммы и целое число участников. Партнёров должно быть не меньше одного.'));return}
  const income=price*count,balance=income-cost;
  for(const [label,value]of [['Выручка',income],['После расходов',balance],['На одного при равном делении',balance/people]])out.append(wrap('money',small(label),node('b','',value.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽')))
 }
 host.append(form,out,btn('Вернуть пример',()=>{fields.forEach((v,i)=>v.value=String(values[i]));update()}));update()
}
function locationPrices(host,r,titled=true){
 const city=r.blocks.filter(x=>x.group==='Цены по городам');
 if(!city.length)return;
 const q=node('input','rd-search'),size=node('select','rd-btn'),total=small(''),rows=wrap('nested');
 q.type='search';q.placeholder='Город, область или комментарий';q.value='';size.setAttribute('aria-label','Объём баллона');
 const data=city.flatMap(b=>b.notes.split('\n\n').slice(1).map(line=>{
  const amount=line.match(/^([\d \u00a0]+₽)/)?.[1]||'Уточнить';
  const volume=line.split(' · ')[1];
  return {b,line,amount,volume:/^\d+([,.]\d+)?\s*л$/.test(volume)?volume:'Без объёма'}
 }));
 for(const v of ['Все объёмы',...new Set(data.map(x=>x.volume))]){const o=node('option','',v);o.value=v;size.append(o)}
 size.value='Все объёмы';
 function draw(){
  const found=data.filter(x=>(size.value==='Все объёмы'||size.value===x.volume)&&matches(x.b.title+' '+x.b.notes,q.value));
  rows.replaceChildren();total.textContent='Точек · '+new Set(found.map(x=>x.b.id)).size+'   /   Цен · '+found.length;
  for(const {b,line,amount,volume}of found) {
   const row=btn('',()=>gotoBlock(r,b));row.classList.add('bk-price');
   row.append(node('strong','',b.title.split(' · ')[0]),small([volume,line.match(/\d{4}-\d{2}-\d{2}/)?.[0]].filter(Boolean).join(' · ')),node('b','',amount));rows.append(row)
  }
  if(!found.length)rows.append(desc('Нет записей с такими условиями.'))
 }
 q.oninput=size.onchange=draw;if(titled)host.append(boxTitle('Цены по городам'));host.append(small('Ответы участников на дату сбора. Нажмите на строку, чтобы прочитать комментарий.'),wrap('tools',q,size,total),rows);draw()
}

function captionParts(str,plan=[]){
 const sections=[];let part=-1;
 for(const chunk of str.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/)){
  const lines=chunk.trim().split('\n'),at=lines.findIndex(s=>/^(?:\d+:)?\d\d:\d\d[.,]\d+\s+-->/.test(s));
  if(at===-1)continue;
  const mark=lines[at].split(/[.,]/)[0].replace(/^00:(?=\d\d:\d\d)/,'')||'00:00',value=lines.slice(at+1).join(' ').replace(/<[^>]*>/g,'').trim();
  if(!value)continue;
  const title=plan.find(x=>x[0]===mark)?.[1];
  const t=mark.split(':').reduce((a,b)=>a*60+(+b),0);
  if(title||!sections.length||(!plan.length&&t>=part+180)){
   sections.push([mark+' · '+(title||value.slice(0,48)+(value.length>48?'…':'')),'']);part=t
  }
  const row=sections.at(-1);row[1]+=(row[1]?'\n\n':'')+mark+'  '+value
 }
 return sections
}
function localMeeting(host,b){
 const draw=async h=>{
  h.replaceChildren();
  if(!sourceFile){sourceChooser(h,()=>draw(h));return}
  const f=sourceFile;
  try{
   h.append(small('Открываю расшифровку…'));
   const {items}=await attachments(),a=items.find(x=>x.pos[0]===b.captions.start);
   if(!a||!a.key||a.pos[2]>1e7)throw Error();
   const buf=await extractLocal(f,a.pos,k=>k===a.key&&k.endsWith('.dat'));
   const sections=captionParts(new TextDecoder().decode(buf),b.captions.chapters);
   if(!sections.length||sourceFile!==f)throw Error();
   h.replaceChildren(small('Оригинал с личными подробностями · только на этом устройстве. Распознавание речи может содержать ошибки.'));
   landing(h,{sections})
  }catch{h.replaceChildren(small('Расшифровка не найдена в этом файле. Выберите исходный ZIP экспорта.'));sourceChooser(h,()=>draw(h))}
 };
 host.append(fold('Весь разговор по темам и минутам · из ZIP',draw))
}
function showFunnel(host,b){
 if(!b?.funnels?.length)return;
 const box=wrap('funnel'),bar=wrap('switch'),view=wrap('nested');
 const pct=(n,d)=>(n/d*100).toFixed(1).replace('.',',')+'%';
 let selected=0;
 function draw(){
  bar.replaceChildren();view.replaceChildren();
  if(b.funnels.length>1)b.funnels.forEach(([label],i)=>{const a=btn(label,()=>{selected=i;draw()});a.setAttribute('aria-pressed',String(i===selected));bar.append(a)});
  const [label,start,form,done,note]=b.funnels[selected];
  view.append(node('h3','',pct(done,start)+' регистраций от открытий · '+label));
  for(const [t,n,prev] of [['Открыли страницу',start],['Перешли к форме',form,start],['Зарегистрировались',done,form]]){
   const meter=node('meter');meter.min=0;meter.max=start;meter.value=n;meter.setAttribute('aria-label',t);
   view.append(wrap('funnelstep',node('span','',t),node('strong','',String(n)),meter));
   if(prev)view.append(small(pct(n,prev)+' от предыдущего шага · разница '+(prev-n)))
  }
  view.append(node('p','',note),small('Расчёт по таблице из переписки о портфолио. Учтены регистрации, посещаемость эфира неизвестна.'))
 }
 box.append(bar,view);host.append(box);draw()
}
function assetText(host,b,owner){
 if(b.resume){cv(host,b);return}
 if(b.transcriptFile)subtitleFile(host,owner,b);
 if(b.application)host.append(wrap('aside',small('Когда применять'),desc(b.application[0])),node('h3','','Как сделать'));
 if(b.funnels)showFunnel(host,b);
 if(b.calculation?.kind==='pilot')pilotCalculator(host,b);
 if(b.swatches)swatchPicker(host,b);if(b.gallery?.length)gallery(host,b);if(b.editorial)host.append(small(b.editorial));
 if(b.file&&!b.pages){const tags=wrap('tools');tags.append(small((owner?.title||'')+'  ·  '+b.file.name.split('.').pop().toUpperCase()+'  ·  '+Math.ceil(b.file.size/1024)+' КБ'));media(tags,b.file,b.formats?.length?'Скачать · '+b.file.name:null);for(const f of b.formats||[])media(tags,f,'Скачать · '+f.name);host.append(tags)}
 if(b.quiz)quizView(host,b);
 if(b.jump){const row=wrap('switch');for(const [g,t,id] of b.jump)row.append(btn(t,()=>openGroup(current(id)||owner,g)));host.append(row)}
 if(b.pages){
  const output=wrap('nested'),select=node('select','rd-search');select.setAttribute('aria-label','Страница прайса');
  for(const [i,p] of b.pages.entries()){const option=node('option','',(i+1)+' · '+p.label);option.value=i;select.append(option)}
  const renderPage=()=>{output.replaceChildren();const text=b.pages[+select.value||0].text.replace(/([а-яё,])\n([а-яё])/g,'$1 $2');rich(output,text);if(owner?.id==='sk-me')workPart(output,owner,output,text,{title:b.title})};
  select.onchange=renderPage;host.append(select,output);renderPage()
 }else if(b.kind==='Код')host.append(desc(b.notes));else if((!b.sections||b.notes!==b.title)&&b.notes!==b.application?.[0])longText(host,b.notes||'');
 if(b.recipe)actionable(host,b);
 if(b.application)host.append(wrap('check',small('Как проверить'),desc(b.application[1])));
 if(b.sectionPath)loadTool(host,b,owner);
 if(b.file&&b.pages)media(host,b.file);
 if(b.sourceDialogs?.length)host.append(fold('Связанные переписки',async dest=>{try{for(const c of (await catalog()).filter(c=>b.sourceDialogs.includes(c.i)))dest.append(conversation(c))}catch{dest.append(small('Не удалось загрузить переписки'))}}));
 if(b.source)host.append(small('Источник · '+cleanLine(b.source).replace(/ · версия GPT.*/,'').replaceAll('**','')));
 if(b.link)host.append(link(b.linkLabel||(b.map?'Открыть карту отдельно ↗':'Открыть источник ↗'),b.link));
 if(b.map&&b.link==='https://julskazka.github.io/helium-map/'){
  const frame=node('iframe','rd-map');frame.title=b.title;frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts');frame.src=b.link;host.append(frame)
 }
 if(b.captions)localMeeting(host,b);
 if(b.map)locationPrices(host,owner);landing(host,b,owner);if(current(b.target))host.append(btn('Открыть · '+current(b.target).title,()=>b.toGroup?openGroup(current(b.target),b.toGroup):entry(current(b.target))))
}
function content(host,raw,r){
 const b=resolve(raw);if(b.direct8&&index8())assets8(host,r,{where:v=>b.direct8.includes(v.i)||b.direct8.includes('id-'+v.n)||b.direct8.includes('photo-'+v.pic),kind:b.view8||'',first:!!b.open8});
 if(b.draft)host.append(small('Черновик · формулировки и цифры требуют проверки'));const owner=raw.ref?current(raw.ref[0]):r;assetText(host,b,owner);
 const actions=wrap('tools'),value=b.pages?.map(p=>p.text).join('\n\n')||[b.notes,...textParts(b,owner).map(([k,v])=>k+'\n'+v)].join('\n\n');
 const copy=btn('Копировать текст',async()=>{try{await navigator.clipboard.writeText(cleanLine(value));copy.textContent='Скопировано'}catch{const area=node('textarea');area.value=value;host.append(area);area.select()}});
 if(r.id==='sk-me'&&!raw.ref&&['Компетенции','Воронки'].includes(b.group)&&!b.file&&value.trim()){
  workPart(host,r,host,value,{title:b.title,edit:b});return
 }
 if(value.trim()&&!b.recipe&&!b.sectionPath&&(!b.file||b.pages||b.sections||b.contents||b.skill||b.file.mime==='text/markdown'))actions.append(copy);
 if(actions.children.length&&(r.type==='projects'||r.deskIndex||r.id==='sk-cases')){
  const copyStyled=btn('Копировать с оформлением',async()=>{
   const text=cleanLine(value);
   const html=text.split(/\n\s*\n/).map(t=>'<p>'+t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>')+'</p>').join('');
   try{await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);copyStyled.textContent='Скопировано с оформлением'}
   catch{copyStyled.textContent='Формат недоступен · копировать текст';copy.click()}
  });actions.append(copyStyled)
 }
 if(!raw.ref&&!b.pages&&!b.file&&!b.sections&&!b.contents&&!b.swatches&&!b.gallery&&!b.sharedClients)actions.append(btn('Изменить',()=>blockForm(r,b)));
 if(!b.file&&(b.skill||/правила/i.test(b.group)||value.length>1400)){
  actions.append(btn(b.skill?'Скачать скилл .md':'Скачать .md',()=>{
   const url=URL.createObjectURL(new Blob([value],{type:'text/markdown;charset=utf-8'})),a=node('a');a.href=url;
   a.download=(b.source?.endsWith('.md')?b.source:b.title+'.md').replace(/[\\/:*?"<>|]/g,'-');a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }))
 }
 if(raw.ref&&current(raw.ref[0]))actions.append(btn('К разделу · '+owner.title,()=>openGroup(owner,b.group)));
 host.append(actions)
}

function openGroup(r,g){
 if(appearanceGroup(g)&&current(r.visualLibrary)?.visual)return entry(r,'appearance');
 if(r.collectionKind==='identity')return entry(current('sk-me')||r,'appearance');
 const groups=optionsOf(r),i=groups.indexOf(g);
 entry(r,i>=0?'rd-'+i:'')
}
const textParts=(b,owner)=>b.sections||b.contents?.map(id=>owner?.blocks?.find(v=>v.id===id)).filter(Boolean).map(v=>[v.title,v.notes])||[];
function landing(host,b,owner){
 const parts=textParts(b,owner).map(([t,s])=>[cleanLine(t).replaceAll('**',''),cleanLine(s)]);
 if(!parts.length)return;
 if(parts.length===1){const [title,body]=parts[0];if(title&&title!==b.title)host.append(boxTitle(title));rich(host,body);return}
 const box=wrap('document'),controls=wrap('tools'),toc=node('details','rd-top-toc'),list=wrap('chapter-links'),summary=node('summary','','Содержание · '+parts.length),all=btn('Читать подряд',()=>setAll(true)),none=btn('Свернуть главы',()=>setAll(false)),count=small(''),q=node('input','rd-search');
 const key=b.id?'book/'+(owner?.id||'')+'/'+b.id:null;
 const saved=key?memory.get(key):null;
 q.type='search';q.placeholder='Найти в документе';q.setAttribute('aria-label',q.placeholder);
 const links=[],docs=[],opened=new Set(saved?.open||[0]);let cursor=saved?.current||0;
 function memo(){if(key)memory.set(key,{open:[...opened],current:cursor})}
 function select(i){
  cursor=i;toc.open=false;const {el,h}=docs[i];el.open=true;opened.add(i);
  links.forEach((a,j)=>a.setAttribute('aria-current',String(i===j)));memo();
  h.focus({preventScroll:true});const bar=document.querySelector('.topbar');
  const offset=(bar&&['fixed','sticky'].includes(getComputedStyle(bar).position)?bar.getBoundingClientRect().height:0)+14;
  window.scrollBy({top:h.getBoundingClientRect().top-offset,behavior:'instant'})
 }
 function setAll(on){for(const [i,{el}]of docs.entries())if(!el.hidden){el.open=on;on?opened.add(i):opened.delete(i)}memo()}
 function search(){
  const term=q.value.trim();let total=0;
  for(const [i,{el,text}]of docs.entries()){
   const hit=!term||matches(text,term);el.hidden=links[i].hidden=!hit;
   if(hit)total++;el.open=term?hit:opened.has(i)
  }
  count.textContent=total?'Глав · '+total:'Совпадений нет';all.disabled=none.disabled=!total
 }
 toc.append(summary,list);controls.append(all,none,count);box.append(toc,controls);
 if(parts.length>4)box.append(q);q.oninput=search;
 parts.forEach(([title,body],i)=>{
   const el=node('details','rd-part'),h=node('summary','',title),v=wrap('flow-text'),a=btn(title,()=>select(i));
   a.setAttribute('aria-current',String(i===cursor));links.push(a);list.append(a);
   docs.push({el,h,text:title+' '+body});el.append(h,v);box.append(el);
   rich(v,body);el.ontoggle=()=>{if(!q.value.trim()){el.open?opened.add(i):opened.delete(i);memo()}}
 });
 host.append(box);search()
}
function priceView(host,records){
 const docs=records.map(resolve).filter(x=>x.pages?.length);
 const pairs=docs.filter(b=>b.pages.length===1).map(short=>{
  const label=short.title.split(' · ')[0],full=docs.find(x=>x.title.split(' · ')[0]===label&&x.pages.length>1);
  const prices=short.pages[0].text.split('\n').map(l=>l.match(/^(\d\d)\s+(.+?)\s+(от\s+[\d\s\u00a0]+₽|по запросу)\s*$/i)).filter(Boolean);
  return {label,full,short,prices}
 });
 if(!pairs.length||pairs.some(p=>!p.full||!p.prices.length))return false;
 const bar=wrap('switch'),table=wrap('rates'),download=wrap('tools'),info=wrap('sheet');let [audience,step]=memory.get('rates')||[0,-1];if(!pairs[audience])audience=0;
 host.append(bar,table,download,info);if(pairs.length>1){host.append(fold('Сравнение по услугам · внутренние цены',h=>{const tbl=node('table');for(let j=-1;j<pairs[0].prices.length;j++){const tr=node('tr');tr.append(node(j===-1?'th':'td','',j===-1?'Услуга':pairs[0].prices[j][2]));for(const p of pairs)tr.append(node(j===-1?'th':'td','',j===-1?p.label:p.prices[j]?.[3]||'Уточнить'));tbl.append(tr)}h.append(wrap('scroll',tbl))}))}
 const paint=()=>{
  const {short,full,prices}=pairs[audience];memory.set('rates',[audience,step]);
  bar.replaceChildren();table.replaceChildren();download.replaceChildren();info.replaceChildren();
  pairs.forEach(({label},i)=>{const tab=btn(label,()=>{audience=i;paint()});tab.setAttribute('aria-pressed',String(i===audience));bar.append(tab)});
  prices.forEach((m,i)=>{
   const row=btn('',()=>{step=step===i?-1:i;paint();if(step>=0)info.scrollIntoView?.({block:'nearest'})});
   row.classList.add('rd-rate');row.setAttribute('aria-expanded',String(step===i));row.append(small(m[1]),node('span','',m[2]),node('strong','',m[3].replace(/\s+/g,' ')),node('span','',step===i?'−':'+'));table.append(row)
  });
  const more=wrap('tools');
  for(const [i,p] of full.pages.entries())if(i>=8)more.append(btn(p.label,()=>{step=i-2;paint();info.scrollIntoView?.({block:'nearest'})}));
  if(step<0){info.append(small('Выберите услугу для просмотра условий.'),more)}
  else {const p=full.pages[step+2];if(p){
    info.append(node('h3','',p.label));
    const chunks=p.text.split(/^(.*?[ \t]+от[ \t]+[\d \u00a0]+₽)[ \t]*$/gm);
    const intro=chunks[0].split('\n').filter((v,i)=>i||v.trim()!==p.label).join('\n');
    const show=txt=>rich(info,txt.replace(/([а-яё,])\n([а-яё])/g,'$1 $2'));
    if(chunks.length>1){
     for(let n=1;n<chunks.length;n+=2){
      const [_,t,rate]=chunks[n].match(/^(.*?)[ \t]+(от[ \t]+[\d \u00a0]+₽)$/)||[null,chunks[n],''];
      info.append(wrap('money',node('strong','',t),node('b','',rate)));
      show(chunks[n+1].trim())
     }
     if(intro.trim()){info.append(node('h3','','Что входит'));show(intro)}
    }else show(intro);
    const sample=['sk-ap-1',null,'sk-ak-1','sk-loons-6','sk-vo-1','sk-loons-4'][step];
    if(current(sample))info.append(btn('Пример · '+current(sample).title,()=>entry(current(sample))))
   }if(current('sk-me'))workPart(info,current('sk-me'),info,p.text,{title:p.label});info.append(more,btn('Свернуть условия',()=>{step=-1;paint()}))}
  for(const doc of [short,full]){const group=wrap('fileLink');group.append(small(doc.title));media(group,doc.file);download.append(group)}
 };
 paint();host.append(fold('Читать прайсы целиком',h=>{for(const p of pairs)for(const doc of [p.short,p.full])h.append(fold(doc.title,inside=>content(inside,doc,current('sk-me'))))}));return true
}
function shelf(host,blocks,r){if(r.id==='sk-me')return bookDiary(host,blocks,r);
 const list=wrap('shelf'),tab=wrap('switch'),q=node('input','rd-search'),out=wrap('nested');
 const sets=blocks.map(resolve).filter(b=>b.notes.startsWith('|')).map(b=>({title:b.title.split(' · ')[0],rows:b.notes.split('\n').slice(2).filter(l=>l.startsWith('|')).map(l=>l.slice(1,-1).split('|').map(t=>t.trim()))}));
 if(!sets.length)return false;
 let group=0,page=0;q.type='search';q.placeholder='Искать по названию, автору и впечатлениям';
 const paging=wrap('tools');const show=()=>{
  let total=0;list.replaceChildren();tab.replaceChildren();paging.replaceChildren();
  for(const [i,s] of sets.entries()){
   const b=btn(s.title+' · '+s.rows.length,()=>{group=i;page=0;q.value='';show()});b.setAttribute('aria-pressed',String(i===group));tab.append(b)
  }
  for(const [i,s] of sets.entries()){
   if(!q.value&&i!==group)continue;
   for(const cols of s.rows){
    if(!matches(cols.join(' '),q.value))continue;total++;if(total<=page*18||total>(page+1)*18)continue;
    const el=wrap('bookline');el.append(node('strong','',cols[0]),small(cols.length===3?cols[1]:s.title));
    if(cols.at(-1)!=='—')el.append(node('p','',cols.at(-1)));if(q.value&&cols.length===3)el.append(small(s.title));list.append(el)
   }
  }
  if(!total)list.append(small('Совпадений нет'));if(total>18){const back=btn('←',()=>{page--;show()}),next=btn('→',()=>{page++;show()});back.disabled=page===0;next.disabled=(page+1)*18>=total;paging.append(back,small((page*18+1)+'–'+Math.min((page+1)*18,total)+' из '+total),next)}
 };
 q.oninput=()=>{page=0;show()};host.append(tab,q,paging,list,out);show();
 for(const b of blocks.filter(b=>!b.notes.startsWith('|')))out.append(fold(b.title,h=>content(h,b,r)));return true
}

function bookDiary(host,blocks,r){
 const extra=blocks.find(b=>b.readingNotes)||{},options=wrap('switch'),list=wrap('nested'),tools=wrap('tools'),q=node('input','rd-search'),count=small(''),review=node('input'),label=node('label'),books=[];
 const tags=node('select','rd-btn');tags.setAttribute('aria-label','Метка книги');for(const title of ['Все метки',...new Set((extra.readingNotes||[]).map(x=>x.tag).filter(Boolean))]){const o=node('option','',title);o.value=title;tags.append(o)}
 list.classList.add('rd-books');const tagKey='diary-'+r.id,saved=memory.get(tagKey)||{};let status=saved.status||'Все';
 tags.value=saved.tag||'Все метки';q.type='search';q.placeholder='Название, автор, герой или впечатление';q.value=saved.text||'';q.setAttribute('aria-label',q.placeholder);
 review.type='checkbox';review.checked=!!saved.review;label.append(review,node('span','',' С впечатлением'));
 for(const [idx,b]of blocks.map(resolve).filter(b=>b.notes.startsWith('|')).entries())for(const row of b.notes.split('\n').slice(2).filter(x=>x.startsWith('|'))){
  const cells=row.slice(1,-1).split('|').map(t=>t.trim()),[title]=cells;
  const note=cells.at(-1),author=cells.length===3?cells[1]:'';
  const state=idx===0?'Прочитано':idx===2?'На примете':/приостанов|отложен/i.test(note)?'Отложено':/прочитан том/i.test(note)?'По томам':/разные отметки/.test(note)?'Уточнить':'Начато';
  books.push({title,author,note,state,b,impression:/«|понравил|запомнил|тёплая|не зашло|не хватило|грустно|зацепил/i.test(note)})
 }
 for(const book of books){
  const x=extra.readingNotes?.find(x=>norm(book.title).includes(norm(x.key)));
  if(x){book.x=x;book.impression||=x.quotes.some(y=>/тронул|круто|понравил|миленьк|мимими|тепло|нравится/.test(y.text))}
 }
 for(const rec of extra.recs||[])books.push({...rec,state:'Рекомендации GPT',note:'Из ранней подборки. Отметки о чтении нет.',b:extra});
 for(const title of [...Object.keys(extra.fileNames||{}),...(extra.extraTitles||[])]){
  let item=books.find(v=>norm(v.title)===norm(title));
  if(!item){item={title,note:'Отметки о прочтении нет.',b:extra,state:'Из архива'};books.push(item)}
  item.archiveNames=extra.fileNames?.[title]||[];
  if(item.state==='Рекомендации GPT'){item.state='Из архива';item.note='Есть вложение и рекомендация. Отметка о прочтении не найдена.'}
 }
 function draw(){
  memory.set(tagKey,{status,tag:tags.value,text:q.value,review:review.checked});list.replaceChildren();options.replaceChildren();
  const eligible=books.filter(b=>(tags.value==='Все метки'||tags.value===b.x?.tag)&&(!review.checked||b.impression)&&matches([b.title,b.author,b.note,b.archiveNames?.join(' '),b.x?.aliases,b.x?.tag,...(b.x?.quotes||[]).map(x=>x.text)].join(' '),q.value));
  for(const s of ['Все',...new Set(books.map(b=>b.state))]){
   const n=eligible.filter(b=>s==='Все'||b.state===s).length;
   const b=btn(s+' · '+n,()=>{status=s;draw()});b.setAttribute('aria-pressed',String(status===s));options.append(b)
  }
  const shown=eligible.filter(b=>status==='Все'||b.state===status);count.textContent='Найдено · '+shown.length;
  for(const x of shown){
   const row=fold(x.title,h=>{if(x.archiveNames?.length){const f=wrap('aside',small('Имена вложений · в экспорте сохранились только названия'));for(const name of x.archiveNames)f.append(desc(name));h.append(f)}if(x.x?.aliases)h.append(desc(x.x.aliases));for(const v of x.x?.quotes||[]){if(v.spoiler)h.append(fold('Спойлер · '+dated(v.date),host=>host.append(desc(v.text))));else h.append(small('Моя запись · '+dated(v.date)),desc(v.text))}h.append(desc(x.note==='—'?'Отдельного отзыва в этой записи нет.':x.note),small(x.b.source||x.b.title),btn('Беседы о книгах',()=>entry(r,'books-log')))});
   row.children[0].append(small([x.author==='—'?'':x.author,x.state,x.x?.tag,x.impression&&x.note!=='—'?x.note:''].filter(Boolean).join(' · ')));list.append(row)
  }
  if(!shown.length)list.append(desc('По этим условиям книг не найдено.'));
 }
 q.oninput=review.onchange=tags.onchange=draw;tools.append(q,tags,label,count,btn('Сбросить',()=>{status='Все';q.value='';tags.value='Все метки';review.checked=false;draw()}));host.append(tools,options,list);draw();if(extra.link)host.append(link(extra.linkLabel||'Источник',extra.link));if(extra.note)host.append(fold('Как сверены списки',h=>h.append(desc(extra.note))));
 for(const b of blocks.filter(b=>!b.notes.startsWith('|')))if(b===extra&&extra.fileNames)host.append(fold('Имена героев из перевода',x=>landing(x,extra,r)));else host.append(fold(b.title,x=>content(x,b,r)));
 return true
}

function routeMap(host,r){
 const tabs=wrap('switch'),flow=wrap('flow'),view=wrap('sheet');
 let currentRoute=0,stage=0;
 function paint(){
  tabs.replaceChildren();flow.replaceChildren();view.replaceChildren();
  const rt=r.routes[currentRoute];
  if(r.routes.length>1)r.routes.forEach((route,i)=>{const b=btn(route.title,()=>{currentRoute=i;stage=0;paint()});b.setAttribute('aria-pressed',String(currentRoute===i));tabs.append(b)});
  rt.steps.forEach(([name,title,id],i)=>{
   const b=btn('',()=>{stage=i;paint()});b.append(small('0'+(i+1)+'  '+name),node('strong','',title));b.setAttribute('aria-pressed',String(stage===i));flow.append(b)
  });
  const item=r.blocks.find(b=>b.id===rt.steps[stage][2]);
  if(item){view.append(node('h3','',item.title));content(view,item,r)}
 }
 host.append(node('h2','','Путь клиента'),tabs,flow,view);paint()
}
const chunks=new Map();
function loadTexts(i){
 const part=current('sk-design')?.reader?.[i];if(part==null)return Promise.resolve([]);
 if(!chunks.has(part))chunks.set(part,sync.read('index/reader-v2-'+part+'.json').catch(e=>{chunks.delete(part);throw e}));
 return chunks.get(part).then(v=>v[i]||[])
}
async function insideChat(host,x){
 const body=wrap('nested');body.append(small('Открываю материалы…'));host.append(body);
 try{
  const items=await loadTexts(x.i);if(!host.isConnected)return;
  body.replaceChildren();
  if(!items.length){body.append(small('В этом разделе доступны оригинал переписки и локальные вложения.'));return}
  for(const [i,[kind,day,txt]] of items.entries()){
   body.append(fold(kind+' · '+day,h=>{
    rich(h,txt);
    const copy=btn('Копировать',async()=>{try{await navigator.clipboard.writeText(txt);copy.textContent='Скопировано'}catch{const t=node('textarea');t.value=txt;h.append(t);t.select()}});
    h.append(copy)
   },i===0))
  }
 }catch{body.replaceChildren(btn('Повторить загрузку',()=>{body.replaceChildren();insideChat(body,x)}))}
}
async function materialIndex(host,r){
 const list=wrap('nested');host.append(list);
 try{
  const data=(await catalog()).filter(x=>x.r&&(x.r===r.id||r.dialogIds?.includes(x.i))&&current('sk-design')?.reader?.[x.i]!=null).sort((a,b)=>b.d.localeCompare(a.d));
  if(!data.length||!host.isConnected)return;
  list.append(node('h3','','Материалы из переписок · '+data.length),small('Новые сверху. Внутри — тексты ответов и ваши формулировки. Версии GPT требуют сверки.'));
  data.forEach((x,i)=>list.append(fold(x.title+' · '+x.d,h=>{insideChat(h,x);const more=wrap('nested');h.append(wrap('tools',btn('Все реплики из ZIP',()=>transcript(more,x)),btn('Вложения',()=>fileRoom(more,null,x))),more)},i===0&&r.blocks.length<=2&&!r.routes)))
 }catch{list.append(small('Указатель не загрузился. Проверьте доступ к библиотеке.'))}
}


function quizView(host,b){
 const answers={},area=wrap('sheet'),steps=wrap('switch'),pages=b.quiz.sections;let i=0;
 const output=t=>t.replace(/\{(\w+)\}/g,(_,k)=>answers[k]||'…');
 const paint=()=>{
  steps.replaceChildren();area.replaceChildren();
  pages.forEach((s,j)=>{const tab=btn('Шаг '+(j+1),()=>{i=j;paint()});tab.setAttribute('aria-pressed',String(i===j));tab.disabled=j>i;steps.append(tab)});
  const currentPage=pages[i],form=node('form','rd-quiz');
  if(!currentPage){
   area.append(node('h3','','Ваш план'));
   for(const field of pages.at(-1).fields.filter(f=>f.type==='content'))rich(area,output(field.title));
   area.append(btn('Изменить ответы',()=>{i=0;paint()}));return
  }
  form.append(node('h3','',currentPage.title));
  for(const field of currentPage.fields){
   if(field.type==='content'){if(i!==pages.length-1)rich(form,field.title);continue}
   const row=node('label','rd-field'),input=node(field.options?.length?'select':'input','rd-search');
   row.append(node('span','',field.title+(field.required?' *':'')),input);
   if(field.options?.length){const empty=node('option','','Выберите ответ');empty.value='';input.append(empty);for(const option of field.options){const el=node('option','',option.label);el.value=option.valueForVar||option.label;input.append(el)}}
   input.value=answers[field.varName]||'';input.required=field.required;
   input.oninput=input.onchange=()=>answers[field.varName]=input.value.trim();form.append(row)
  }
  const controls=wrap('tools');if(i)controls.append(btn('Назад',()=>{i--;paint()}));
  const next=node('button','rd-btn',i===pages.length-1?'Показать тему и план':'Дальше');next.type='submit';controls.append(next);
  form.onsubmit=e=>{e.preventDefault();i++;paint()};form.append(controls);area.append(form)
 };
 host.append(small('Просмотр анкеты. Ответы остаются на этой странице до выхода из раздела.'),steps,area);paint()
}
function deliverables(host,r){
 const docs=r.blocks.filter(b=>b.fromFile||b.sections||b.contents||b.skill||b.file&&!b.pages);
 if(!docs.length)return;
 const grid=wrap('outputs'),sheet=wrap('nested');host.append(node('h3','','Готовые материалы'),grid,sheet);
 for(const d of docs){
  const button=btn('',()=>{for(const t of grid.children)t.setAttribute('aria-pressed',String(t===button));sheet.replaceChildren(node('h3','',d.title));content(sheet,d,r);sheet.scrollIntoView?.({block:'start'})});
  button.append(small(d.quiz?'Практикум':d.skill?'Скилл · MD':d.file?.name.split('.').at(-1).toUpperCase()||d.group),node('strong','',d.title));grid.append(button)
 }
}

function room(r){
 if(special(r))return;
 document.body.classList.remove('project-open');
 const profile=r.type==='profile',project=r.type==='projects',owner=clients.find(c=>c.id===r.client),el=wrap('page'),article=wrap('paper');
 const groups=optionsOf(r),key=state.chapter||'';
 const route=k=>entry(r,k),gkey=g=>'rd-'+groups.indexOf(g);
 const crumbs=project?[['Проекты',()=>go('projects')],...(owner?[[owner.title,()=>go('projects',owner.id)]]:[]),[r.title]]:[[labels[r.type],()=>go(r.type)]];
 const controls=[btn('Редактировать',()=>recordForm(r,r.type)),btn('Добавить запись',()=>blockForm(r)),btn(project?'Рабочий стол':profile?'Обо мне':'Все записи',()=>project||profile?entry(r):go(r.type,null,null,'classic'))];
 head(r.title,r.notes,controls,crumbs);if(project)el.append(tabsFor(r,'library'));
 const jump=node('select','rd-section-picker');jump.setAttribute('aria-label','Оглавление');
 const nav=(t,k,amount='')=>{
  const active=key===k;
  const opt=node('option','',t+(amount?' · '+amount:''));opt.value=k;opt.selected=active;jump.append(opt)
 };
 jump.onchange=()=>route(jump.value);
 const personal=r.id==='sk-me'&&(privateGroup(groups.find(g=>gkey(g)===key))||['diary','personal','life-zip','life-dialogs'].includes(key));nav(personal?'Личное':project?'Все темы':'Обзор',personal?'life':project?'library':'');
 const follow=r.id==='sk-files'?['Резюме','Прайсы','Исходники','Документы проектов','Навыки','Личные документы','Картинки']:r.id==='sk-me'?['Знакомство','Мой мир','Чтение','Семья','Личное','Распаковка · 14 глав','Резюме и работа','Прайсы']:[];
 const menuGroups=[...new Set([...follow.filter(g=>groups.includes(g)),...groups])].filter(Boolean);
 for(const g of menuGroups)if(!(r.id==='sk-me'&&combinedWork(r,g)&&g!=='Распаковка')&&(project||!['Обзор','Главное'].includes(g))&&(r.id!=='sk-me'||personal===privateGroup(g)))nav(g===r.partnership?.groups[0]?r.partnership.groups[2]:g==='Навыки'?'Навыки · скиллы':g,gkey(g),r.id==='sk-me'&&g==='Распаковка'?'':r.blocks.filter(b=>(b.group||'Заметки')===g).length);
 if(personal&&r.privateDiary)nav('Личный дневник','diary');if(personal&&r.privateArchive)nav('Другие переписки','personal');if(r.id!=='sk-cases')nav('Файлы из ZIP',personal?'life-zip':'zip');
 if(!['sk-files','sk-cases'].includes(r.id))nav(r.id==='sk-design'?'Чаты о дизайне':'Переписки',personal?'life-dialogs':'dialogs');
 if(r.id==='sk-me')nav(personal?'Я в работе':'Личное',personal?'':'life');
 const tools=wrap('tools'),q=query(personal?'Искать в личных записях':'Искать в материалах',value=>draw(value));tools.append(q);
 el.append(tools,jump,article);root.append(el);
 function draw(v){
  article.replaceChildren();
  const list=wrap('nested'),searching=!!v.trim();
  tools.hidden=['zip','dialogs','life-zip','life-dialogs','diary','personal'].includes(key)||r.id==='sk-design'&&!key;if(key==='zip'||key==='life-zip'){fileRoom(article,r);return}
  if(!searching&&(key==='dialogs'||key==='life-dialogs')){showChats(article,r);return}
  if(!searching&&key==='personal'&&r.privateArchive){article.append(node('h2','','Другие переписки'),small('Записи вне общего поиска. Реквизиты в библиотеку не переносились.'),list);for(const a of r.privateArchive)list.append(conversation(a));sourceChooser(article);return}
  if(!searching&&key==='diary'&&r.privateDiary){
   article.append(node('h2','','Личный дневник'),node('p','','Записи из прошлых разговоров. Только для личного просмотра.'),list);
   for(const a of r.privateDiary)list.append(fold(a.title+' · '+a.d,h=>{const sub=wrap('nested');h.append(node('p','',a.text),btn('Вложения',async()=>{const chat=(await catalog()).find(x=>x.id===a.id);if(chat)fileRoom(sub,null,chat)}),btn('Сообщения из ZIP',()=>transcript(sub,{id:a.id,i:a.i})),link('Источник','https://chatgpt.com/c/'+a.id),sub)}));
   sourceChooser(article);return
  }
  const chosen=groups.find(g=>gkey(g)===key);
  const blocks=r.blocks.filter(x=>{if(r.skillFamilies?.[x.id]||searching&&r.id==='sk-me'&&!personal&&x.access==='owner')return false;const b=resolve(x);if(searching&&r.id==='sk-me'&&personal!==privateGroup(x.group))return false;return searching?matches([x.group,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(p=>p.text).join(' '),b.file?.name,...(b.formats||[]).map(f=>f.name)].join(' '),v):chosen?(x.group||'Заметки')===chosen:true});
  const first=r.blocks[0];
  if(searching&&r.id==='sk-me'&&!personal){
   article.append(boxTitle('Найдено · '+blocks.length),list);for(const b of blocks)list.append(resultCard(r,b,combinedWork(r,b.group)?'Распаковка':b.group));return
  }
  if(!searching&&!chosen&&first){
   if(r.routes?.length)routeMap(article,r);
   else if(project&&r.blocks.length===1)article.append(node('h2','',first.title),node('p','',first.notes));
   else if(['sk-files','sk-solution','sk-design','sk-study'].includes(r.id)){article.append(node('h2','',first.title),node('p','',first.notes))}
   else {article.append(small(profile?'ПРОФИЛЬ':'ГЛАВНОЕ'),node('h2','',first.title));content(article,first,r)}
   if(r.id==='sk-solution'){
    const art=current(r.visualLibrary),kit=records.find(t=>t.collectionKind==='toolkit'&&!t.archived);
    const duo=wrap('duo');
    if(art?.visual){const card=tile(art.title,'Правила, палитры и исходники',()=>entry(r,'appearance'),'cover','Фирменный стиль');ico(card,2);duo.append(card)}
    if(kit){const card=tile(kit.title,kit.notes,()=>entry(kit),'cover','Инструменты');ico(card,4);duo.append(card)}
    if(duo.children.length)article.append(duo);
    article.append(boxTitle('По задаче'));for(const b of r.blocks.filter(x=>x.solution))article.append(fold(b.title,h=>content(h,b,r)));} 
   if(r.id==='sk-study'){libraryButton(article,r);for(const b of r.blocks.slice(1))article.append(fold(b.title,h=>content(h,b,r),true));return}
   if(project)deliverables(article,r);
   if(r.type==='profile'&&r.id!=='sk-me'){for(const b of r.blocks.slice(1).filter(b=>b.link))content(article,b,r);const reading=r.blocks.filter(b=>b.group==='Чтение');if(reading.length&&shelf(article,reading,r)){if(r.authorNote)article.append(fold('Мини-рассказы Мари и страницы с правками',h=>{quoted(h,r.authorNote);assets8(h,r)}));return}}
   if(r.id==='sk-files'){const kit=records.find(t=>t.collectionKind==='toolkit'&&!t.archived);if(kit){const card=tile(kit.title,kit.notes,()=>entry(kit),'cover','Инструменты');ico(card,3);article.append(card)}}
   if(r.id==='sk-design'){article.append(wrap('tools',btn('История переписок',()=>entry(r,'dialogs')),btn('Вложения',()=>entry(r,'zip'))));assets8(article,r,{label:'Иллюстрации, макеты и исходники'});article.append(fold('Открыть архив переписок',h=>showChats(h,r)));return}
   if(r.id==='sk-cases'){
    const metrics=wrap('stats');for(const [name,value] of r.metrics||[])metrics.append(wrap('number',node('strong','',value),small(name)));article.prepend(metrics);
    const tiles=wrap('outputs'),sheet=wrap('nested');article.append(tiles,sheet);
    for(const b of r.blocks.slice(1)){
     const card=btn('',()=>gotoBlock(r,b));
     card.append(small(b.funnels?.length>1?b.funnels.map(([t,n,,v])=>t+' '+(100*v/n).toFixed(1).replace('.',',')+'%').join(' · '):b.notes.match(/\d+,\d+%/)?.[0]||b.group),node('strong','',b.title));tiles.append(card)
    }if(r.blocks[1]){const b=r.blocks[1];sheet.append(node('h3','',b.title));content(sheet,b,r)}return
   }
   const menu=wrap('overview');
   for(const g of menuGroups){
    const rows=r.blocks.filter(b=>b!==first&&(b.group||'Заметки')===g);
    if(!rows.length||appearanceGroup(g)&&current(r.visualLibrary)?.visual)continue;
    const label=['Обзор','Главное'].includes(g)?'Подробности':g;
    const b=btn(label,()=>openGroup(r,g));b.append(small(g==='Прайсы'?'Общий · Для экспертов · Для Ани':rows.slice(0,3).map(x=>x.title).join(' · ').slice(0,118)));menu.append(b)
   }
   article.append(menu);if(r.id!=='sk-files')article.append(wrap('tools',btn('Переписки',()=>route('dialogs')),btn('Файлы из ZIP',()=>route('zip'))));else article.append(btn('Все вложения из ZIP',()=>route('zip')));
   if(r.privateDiary)article.append(btn('Здоровье · личный дневник',()=>route('diary')));
   if(project||r.id==='sk-solution')materialIndex(article,r);
   if(r.related?.length){const links=wrap('tools');for(const id of r.related){const t=current(id);if(t)links.append(btn('↗ '+t.title,()=>entry(t)))}article.append(links)}
   return
  }
  article.append(node('h2','',searching?'Найдено · '+blocks.length:chosen||'Материалы'));
  if(searching&&personal)findLife(article,r,v);
  if(!blocks.length){if(!personal)article.append(node('p','','Попробуй другую формулировку.'));return}
  if(!searching&&chosen==='Портфолио'&&r.id==='sk-me'){
   const grid=wrap('covers');article.append(grid);
   const picks=blocks.filter(b=>b.ref?.[0]==='sk-cases');
   for(const [i,b] of picks.entries()){const item=resolve(b),caption=item.funnels?.length?item.funnels.map(([t,n,,v])=>t+' · '+(100*v/n).toFixed(1).replace('.',',')+'%').join('  '):item.notes?.split('\n')[0].slice(0,112);
    const card=tile(item.title,caption,()=>gotoBlock(r,b),'cover','Кейс');ico(card,i);grid.append(card)}
   for(const b of blocks.filter(b=>!picks.includes(b)))article.append(fold(b.title,h=>content(h,b,r)));return
  }
  if(!searching&&chosen==='Цены по городам'){locationPrices(article,r,false);return}
  if(!searching&&chosen==='Прайсы'&&priceView(article,blocks))return;
  if(!searching&&chosen==='Чтение'&&shelf(article,blocks,r)){for(const x of r.notebooks?.[chosen]||[])if(x.sources?.length)article.append(fold('Фото и страницы · '+x.title,h=>originals(h,{sources:x.sources,quotes:[]},'')));return}
  if(!searching&&chosen==='Личное'&&r.journalPath){
   article.append(wrap('tools',btn('Перейти в дневник',()=>entry(r,'diary'))));
   for(const b of blocks){const item=wrap('leaf',node('h3','',b.title));if(b.id==='sk-me-50'){rich(item,b.notes);if(b.file)media(item,b.file,'Открыть расписание на фото')}else quoted(item,b.notes);item.append(small(b.source||''),btn('Открыть запись',()=>gotoBlock(r,b)));article.append(item)}
   if(r.notebooks?.[chosen]){assets8(article,r,{where:v=>[89,91,92].includes(v.i),label:'Татуировка и питомец'});article.append(fold('Личные записи · мои слова',h=>notebooks(h,r,chosen)))}return
  }
  if(!searching&&personal&&['Семья','Мой мир'].includes(chosen)&&r.notebooks?.[chosen]){familyShelf8(article,r,chosen,blocks);return}
  const actions=wrap('tools');
  if(blocks.length>1)for(const [txt,open] of [['Развернуть всё',true],['Свернуть всё',false]])actions.append(btn(txt,()=>{for(const d of list.children)d.open=open}));
  article.append(actions,list);
  for(const [i,b] of blocks.entries()){
   const item=resolve(b),pref=b.ref?current(b.ref[0])?.title:'';
   const d=fold(item.title,h=>{h.append(btn('Читать отдельно',()=>gotoBlock(r,b)));content(h,b,r)},i===0&&(blocks.length<=10||!!item.file));if(item.caption||item.badge)d.children[0].append(small([item.caption,item.badge].filter(Boolean).join(' · ')));
   if(pref||item.file){const count=item.sections?.length||item.contents?.length;d.children[0].append(small([pref,item.file?.name?.split('.').pop().toUpperCase(),count?'Разделов · '+count:''].filter(Boolean).join('  ·  ')))}
   list.append(d)
  }
 }
 draw(['zip','dialogs','life-zip','life-dialogs','diary','personal'].includes(key)||r.id==='sk-design'&&!key?'':state.query||'')
}

const sectionsById={education:'sk-study',profile:'sk-me',cases:'sk-cases',solutions:'sk-solution','important-files':'sk-files',inbox:'sk-design'};
projectList=function(){return list().some(enabled)?directory(null):oldList()};
clientPage=function(c){return list().some(enabled)?directory(c):oldClient(c)};
generic=function(){
 const r=current(sectionsById[state.section]);if(r&&!state.chapter)return room(r);
 oldGeneric();if(r)root.prepend(btn('Вернуться к материалам',()=>entry(r)))
};
detail=function(r){
 if(r.archived&&r.type==='projects'&&Array.isArray(r.blocks)&&list8(r)&&(!state.chapter||/^(?:read-|rd-|depot|library|overview|path)/.test(state.chapter)))return room(r);
 if(!enabled(r)&&!(r.type==='projects'&&!r.archived&&current('sk-design')))return oldDetail(r);
 if(!Array.isArray(r.blocks))return oldDetail(r);
 if((r.id==='sk-cases'&&state.chapter==='case-work')||!state.chapter||/^(rd-|read-|journal-|bank-)/.test(state.chapter)||['profile-posts','profile-architect','profile-texts','profile-chapters','depot','resume','portfolio','partnership','appearance','books-log','life','life-zip','life-dialogs','diary','dialogs','zip','personal','library','path','overview'].includes(state.chapter))return room(r);
 if(r.type==='projects')return toolsPage(r);
 oldDetail(r);root.prepend(btn('← Вернуться к материалам',()=>entry(r)))
};

function toolsPage(r){
 const k=state.chapter,s=r.space||{},empty=k==='dates'&&!s.tasks?.some(t=>t.due&&!t.archived);
 if(empty){
  document.body.classList.remove('project-open');tabHome(r);root.append(wrap('page',tabsFor(r,k),wrap('paper',boxTitle('Сроки'),desc('В этом проекте нет задач с назначенной датой.'),btn('Открыть задачи',()=>entry(r,'tasks')))));return
 }
 oldDetail(r);
 const shell=root.querySelector('.pj-shell'),pane=root.querySelector('.pj-content');
 if(!shell||!pane){root.prepend(btn('Рабочий стол',()=>entry(r)));return}
 const menu=shell.querySelector('.pj-nav');
 document.body.classList.remove('project-open');
 const top=wrap('page',tabsFor(r,k));top.classList.add('bk-header');root.prepend(top);
 if(k==='questions'||k==='tasks'&&!s.tasks?.some(x=>!x.archived))brief23(top,r,k);
 if(menu){
  const tools=node('details','bk-extra');tools.append(node('summary','','Разделы и настройки проекта'),menu);top.append(tools);
  menu.classList.add('bk-manage')
 }
 shell.classList.add('bk-single');
 if(k==='tasks'&&!s.tasks?.some(t=>!t.archived))pane.append(desc('Задачи ещё не назначены. Для продолжения откройте рабочий материал или добавьте задачу.'),btn('На рабочий стол',()=>entry(r)));
 if(k==='questions'||k==='tasks'){
  const area=wrap('paper');area.classList.add('bk-evidence');
  const blocks=k==='questions'?r.blocks.filter(b=>b.badge||/вопрос|решени|согласован/i.test(b.group+' '+b.title)).slice(0,6):(metaFor(r).keys||[]).map(id=>targetBlock(r,id)).filter(Boolean).slice(0,3);
  if(blocks.length){
   area.append(boxTitle(k==='questions'?'Что ещё обсуждали':'Материалы для работы'),small('Из переписки · без назначения сроков и исполнителей'));
   for(const b of blocks)area.append(resultCard(r,b));pane.append(area)
  }
 }
}

const oldSearch=globalSearch;
globalSearch=function(initial=''){
 oldSearch(initial);
 const input=formBody.querySelector('input'),dest=formBody.querySelector('.pv-list');
 if(!input||!dest)return;
 const find=()=>{
  dest.querySelectorAll('.rd-hit').forEach(b=>b.remove());
  const q=input.value.trim();if(!q)return;
  let count=0;
  for(const r of records.filter(enabled).sort((a,b)=>Number(norm(b.title).includes(norm(q)))-Number(norm(a.title).includes(norm(q))))){
   if(count>=12)break;
   for(const b of r.blocks||[]){
    if(r.catalogOmit?.includes(b.id))continue;
    if(r.skillFamilies?.[b.id]||b.ref||b.access==='owner'||r.id==='sk-me'&&privateGroup(b.group)||r.id==='sk-mari'||!matches([r.title,b.group,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(x=>x.text).join(' '),b.file?.name,...(b.formats||[]).map(f=>f.name)].join(' '),q))continue;
    const hit=btn(r.title+' · '+b.title,()=>{
     close();if(b.group==='Прайсы')openGroup(r,b.group);else gotoBlock(r,b)
    });hit.classList.add('rd-hit');hit.append(small([b.group,b.badge,b.caption].filter(Boolean).join(' · ')));dest.prepend(hit);
    if(++count>=12)break
   }
  }
  const me=current('sk-me'),art=current(me?.visualLibrary),bank=current('sk-solution');
  if(art&&matches(art.title+' Моё оформление Фирменный стиль',q)){
   for(const r of [bank,me])if(r){const hit=btn(labels[r.type]+' · '+art.title,()=>{close();entry(r,'appearance')});hit.classList.add('rd-hit');dest.prepend(hit)}
  }
  for(const x of bank?.skillLinks||[]){
   if(!matches(x.title+' скилл ChatGPT',q))continue;
   const hit=link('ChatGPT · '+x.title+' ↗',x.url);hit.classList.add('rd-hit');dest.prepend(hit)
  }
 };
 input.addEventListener('input',find);find()
};
if(dataState==='ready')render()
})();
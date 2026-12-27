
'use strict';
const $=s=>document.querySelector(s), root=$('#preview-content'), dlg=$('#dialog'), formBody=$('#dialogBody');
const sections=[['home','Главная','home'],['projects','Проекты','layers'],['cases','Кейсы','chart'],['education','Мои обучения','cap'],['grimoire','Гримуар','book'],['solutions','Банк решений','lotus'],['important-files','Важные файлы','file'],['inbox','Входящие','mail'],['archive','Архив','archive'],['profile','Обо мне','person'],['tasks','Задачи','calendar']];
const labels=Object.fromEntries(sections.map(x=>[x[0],x[1]]));
const descriptions={projects:'Заказчики, проекты и всё, что нужно для работы. Общие материалы хранятся один раз.',cases:'Идеи, материалы и оформленные результаты работы.',education:'Курсы, программы и профессиональное развитие.',grimoire:'Ссылки на внешнюю базу знаний.',solutions:'Проверенные решения, шаблоны и инструкции.', 'important-files':'Документы и материалы под рукой.',inbox:'Всё, что предстоит разобрать.',archive:'Здесь можно восстановить архивированные записи.',profile:'Профессиональный опыт и материалы портфолио.',tasks:'Рабочие задачи'};
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
function icon(id){const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('class','icon');e.setAttribute('aria-hidden','true');const u=document.createElementNS(e.namespaceURI,'use');u.setAttribute('href','#'+id);e.append(u);return e}
function button(txt,fn,opts={}){const e=node('button','pv-btn'+(opts.primary?' primary':''));e.type='button';if(opts.icon)e.append(icon(opts.icon));e.append(node('span','',txt));e.addEventListener('click',fn);return e}
const actions=(...items)=>{const e=node('div','pv-actions');e.append(...items);return e};
const box=(...items)=>{const e=node('section','pv-box');e.append(...items);return e};
const empty=txt=>node('div','pv-empty',txt);
const uid=()=>window.SkazkaSync.id();
let clients=[], records=[], dataState='loading', dataError='';
const sync=window.SkazkaSync, baseline=new Map();
let busy=false,dirty=false,saveError='',saveAuthError=false,saveTimer;
const syncKey=(kind,id)=>kind+':'+id;
function snapshot(){return [...clients.map(value=>({kind:'client',value})),...records.map(value=>({kind:'record',value}))].map(x=>({...x,value:sync.clone(x.value)}))}
function changes(){const out=[];for(const [kind,list] of [['record',records],['client',clients]])for(const value of list){const base=baseline.get(syncKey(kind,value.id))||null;if(!sync.equal(value,base))out.push({kind,value:sync.clone(value),base})}return out}
function syncStatus(){const notice=document.querySelector('.preview-notice span'),host=document.querySelector('.preview-notice');if(notice){notice.textContent=saveError?'Есть несохранённые изменения':busy?'Сохраняем изменения…':dirty?'Есть несохранённые изменения':sync.hasReader()?'Закрытая библиотека · подключена':'Вход в библиотеку';notice.title=saveError||'';notice.setAttribute('role','status')}if(host&&!host.querySelector('#syncAction')){const a=button('Повторить сохранение',async()=>{try{if(!sync.hasReader()||saveAuthError)await sync.connect({replace:saveAuthError});saveAuthError=false;saveError='';syncStatus();await flush()}catch(e){saveError=e.message;syncStatus()}});a.id='syncAction';host.append(a);const b=button('Скачать черновик',()=>sync.backup({clients,records},'skazka-unsaved.json'));b.id='syncBackup';host.append(b);const details=document.createElement('details');details.id='syncDetails';const summary=document.createElement('summary');summary.textContent='Подробнее об ошибке';const info=document.createElement('p');info.id='syncDetailsText';details.append(summary,info);host.append(details)}const a=document.querySelector('#syncAction'),b=document.querySelector('#syncBackup'),d=document.querySelector('#syncDetails');if(a){a.hidden=sync.hasReader()&&!saveError;const label=a.querySelector('span');if(label)label.textContent=!sync.hasReader()?'Войти':saveAuthError?'Повторить вход':'Повторить сохранение'}if(b)b.hidden=!dirty&&!saveError;if(d){d.hidden=!saveError;const info=d.querySelector('#syncDetailsText');if(info)info.textContent=saveError+' Существующие данные остаются на странице. Не закрывайте её до сохранения или скачайте черновик.'}}
function markDirty(){if(dataState!=='ready')return;dirty=changes().length>0;syncStatus();if(dirty&&sync.hasWriter()&&!saveError&&!busy){clearTimeout(saveTimer);saveTimer=setTimeout(flush,250)}}
async function flush(){if(busy||dataState!=='ready')return;const batch=changes();if(!batch.length){dirty=false;syncStatus();return}if(!sync.hasWriter()){dirty=true;syncStatus();return}busy=true;syncStatus();try{const saved=await sync.saveWorkspace(batch);for(const ch of saved){const k=syncKey(ch.kind,ch.value.id),target=(ch.kind==='client'?clients:records).find(x=>x.id===ch.value.id),sent=batch.find(x=>x.kind===ch.kind&&x.value.id===ch.value.id);baseline.set(k,sync.clone(ch.value));if(target){if(sync.equal(target,sent.value))Object.assign(target,ch.value);else for(const meta of ['schemaVersion','version','createdAt','updatedAt','rights','source'])target[meta]=ch.value[meta]}}saveError='';saveAuthError=false}catch(e){saveAuthError=e.status===401;saveError=e.message}finally{busy=false;markDirty()}}
async function requireWriter(){if(sync.hasReader())return true;try{await sync.connect();syncStatus();return true}catch(e){return false}}
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
let state={section:'projects',client:null,record:null,query:''},lastFocus=null;
const nav=$('#menu');for(const [id,title,ico] of sections){const b=node('button','nav-item');b.dataset.section=id;b.append(icon(ico));let label=node('span','',title);if(id==='grimoire')label.append(node('small','','(внешний доступ)'));b.append(label);nav.append(b)}
const compact=matchMedia('(max-width:767px), (max-width:1366px) and (hover:none) and (pointer:coarse)');
function drawer(open,returnFocus=false){open=compact.matches&&open;document.documentElement.classList.toggle('drawer-open',open);$('.mobile-menu').setAttribute('aria-expanded',String(open));$('#sidebar').inert=compact.matches&&!open;$('.main').inert=open;$('.menu-shade').hidden=!open;if(open)$('.mobile-close').focus();else if(returnFocus&&compact.matches)$('.mobile-menu').focus()}
$('.mobile-menu').onclick=()=>drawer(true);$('.mobile-close').onclick=()=>drawer(false,true);$('.menu-shade').onclick=()=>drawer(false,true);compact.addEventListener('change',()=>drawer(false));drawer(false);
function setTheme(id){document.documentElement.dataset.world=id==='01'?'01':'04';try{localStorage.setItem('skazka-world',document.documentElement.dataset.world)}catch{}}
try{setTheme(localStorage.getItem('skazka-world'))}catch{setTheme('04')}
function modal(title){lastFocus=document.activeElement;$('#dialogTitle').textContent=title;formBody.replaceChildren();if(!dlg.open)dlg.showModal();return formBody}
function close(){if(dlg.open)dlg.close()}
$('#close').onclick=close;dlg.addEventListener('close',()=>lastFocus?.isConnected&&lastFocus.focus());
function editForm(title,fields,onSave){const b=modal(title),f=node('form','pv-form');for(const field of fields){const l=node('label','',field.label);let input=node(field.options?'select':field.long?'textarea':'input');input.name=field.name;input.required=!!field.required;if(field.options)for(const [v,t] of field.options){const o=node('option','',t);o.value=v;input.append(o)}input.value=field.value??'';l.append(input);f.append(l)}const save=button('Сохранить',()=>{},{primary:true});save.type='submit';f.append(actions(save,button('Отмена',close)));f.addEventListener('submit',async e=>{e.preventDefault();if(!await requireWriter())return;const values=Object.fromEntries(new FormData(f));onSave(values);close();render();markDirty()});b.append(f)}
const field=(name,label,value='',long=false,required=false)=>({name,label,value,long,required});
function clientForm(c){editForm(c?'Редактировать заказчика':'Добавить заказчика',[field('title','Название / имя',c?.title,false,true),field('notes','Общие материалы и заметки',c?.notes,true)],v=>{if(c)Object.assign(c,v);else clients.push({id:uid(),...v})})}

const recordStates=r=>[...new Set([...(r.type==='projects'?['Планируется','В работе','На проверке','Приостановлен','Завершён']:r.type==='tasks'?['Не начали','В работе','На проверке','Готово','Отложено']:['Не задан','Не начали','В работе','На проверке','Готово','Отложено']),r.status].filter(Boolean))];
function recordStatus(r,refresh=render){const e=node('select','pv-record-status');const old=r.status||'Не задан';for(const v of [...new Set([old,...recordStates(r)])]){const o=node('option','',v);o.value=v;e.append(o)}e.value=old;e.setAttribute('aria-label','Статус: '+r.title);e.onchange=async()=>{if(!await requireWriter()){e.value=old;return}r.status=e.value;markDirty();refresh()};return e}
function recordFilter(rows,type,draw){const e=node('select','pv-record-status');e.setAttribute('aria-label','Фильтр по статусу');for(const v of ['',...new Set([...recordStates({type}),...rows.map(x=>x.status||'Не задан')])]){const o=node('option','',v||'Все статусы');o.value=v;e.append(o)}e.onchange=draw;return e}
function recordListRow(r,refresh){const e=node('div','pv-record-row');e.append(item(r),recordStatus(r,refresh),button('Изменить',()=>recordForm(r,r.type)));return e}

function recordForm(r,type=state.section,client=state.client){const isProject=type==='projects';let fields=[field('title','Название',r?.title,false,true),field('notes','Описание, заметки, ссылки',r?.notes,true)];if(type==='tasks')fields.push({name:'status',label:'Статус',value:r?.status??'Не начали',options:recordStates(r||{type}).map(x=>[x,x])},field('due','Срок (ГГГГ-ММ-ДД)',r?.due));if(isProject)fields.push({name:'client',label:'Заказчик',value:r?.client??client??'',options:[['','Без заказчика'],...clients.map(c=>[c.id,c.title])]},{name:'status',label:'Статус',value:r?.status??'В работе',options:recordStates(r||{type}).map(x=>[x,x])});if(!isProject&&type!=='tasks')fields.push({name:'status',label:'Статус',value:r?.status||'Не задан',options:recordStates(r||{type}).map(x=>[x,x])});editForm(r?'Редактировать':isProject?'Новый проект':'Новая запись',fields,v=>{if(r)Object.assign(r,v);else records.push({id:uid(),type,...v,archived:false,blocks:[]})})}
function blockForm(r,b){editForm(b?'Редактировать раздел':'Добавить раздел',[field('title','Название раздела',b?.title,false,true),field('notes','Содержание, заметки, ссылки',b?.notes,true)],v=>{if(b)Object.assign(b,v);else r.blocks.push({id:uid(),...v})})}
let guideBook={};

let desk={};
const atlas=(()=>{
 const localBase='https://github.com/julskazka/rs-0817-data/blob/main/';
 function file(x,title=x.title){
   if(!/^https:\/\//.test(x.url||''))return node('span','',title);
   const a=node('a','at-file',title);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';
   if(x.url.startsWith('https://chatgpt.com/library')&&!records.some(r=>r.details?.storedFiles?.some(f=>x.url.includes(f.libraryFileId))))a.append(node('small','','Только ссылка · ChatGPT'));
   return a
 }
 function download(label,name,fetchData){
   const b=button(label,async()=>{
    b.disabled=true;b.textContent='Готовлю файл…';
    try{const data=await fetchData();if(!data?.byteLength)throw Error();
     if(/\.pdf$/i.test(name)&&new TextDecoder().decode(data.slice(0,5))!=='%PDF-')throw Error();
     const a=node('a');a.href=URL.createObjectURL(new Blob([data],{type:/\.pdf$/i.test(name)?'application/pdf':'image/png'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);b.textContent=label
    }catch{b.textContent='Не загрузилось · повторить'}finally{b.disabled=false}
   });return b
 }
 function take(x,label){const path=decodeURIComponent(x.url.slice(localBase.length));return download(label,path.split('/').pop(),()=>sync.readAsset(path))}
 function fold(el,title,open=false){
   const d=node('details','at-fold'),sum=node('summary');sum.append(title);d.open=open;d.append(sum);el.before(d);d.append(el);return d
 }
 function reveal(el){
   for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
   el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start'})
 }
 function article(body){
   for(const h of [...body.children].filter(e=>e.tagName==='H3')){
     const next=h.nextElementSibling;if(!next?.classList.contains('pf-note'))continue;
     fold(next,h.textContent,true);h.remove()
   }
 }
 function profile(page,partner,work,ability,full,resources){
   for(const section of [partner,work,ability,full,resources]){
    for(const a of section.querySelectorAll('.dk-unit')){
     const h=a.querySelector('h3');if(!h)continue;
     const inner=node('div','at-inner');while(h.nextSibling)inner.append(h.nextSibling);a.append(inner);
     fold(inner,h.textContent,section===partner);h.remove()
    }
    const header=node('span','at-header');header.append(section.querySelector('.dk-overline'),section.querySelector('h2'));
    const d=fold(section,header,section===partner||section===work);d.classList.add('at-major')
   }
 }
 let cache=null;
 function bundle(){
   if(cache)return cache;
   cache=(async()=>{
    const entry=records.flatMap(r=>r.details?.storedFiles||[]).find(x=>x.libraryFileId===desk.archive);
    if(!entry)throw Error();
    const parts=await Promise.all(entry.parts.map(async part=>{const b=await sync.readAsset(part.path);if(b.byteLength!==part.size)throw Error();return b}));
    const bytes=new Uint8Array(await new Blob(parts).arrayBuffer());
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
    if(sha!==entry.sha256)throw Error();
    const files=fflate.unzipSync(bytes,{filter:f=>/^(PDF|PNG)\/\d+-/.test(f.name)&&f.originalSize<5000000});
    return (kind,n)=>{const name=Object.keys(files).find(k=>k.startsWith(kind+'/'+String(n).padStart(2,'0')+'-'));if(!name)throw Error();return files[name]}
   })().catch(e=>{cache=null;throw e});return cache
 }
 const urls=new Map();
 function picture(n,title,large=false){
   const b=button('Загружаю изображение…',async()=>{
    if(!b.querySelector('img')){paint();return}
    const view=modal(title),pic=node('img','at-zoom');pic.src=urls.get(n);pic.alt=title;view.append(download('Скачать PNG',title+'.png',async()=>(await bundle())('PNG',n)),pic)
   });b.className='at-pic'+(large?' at-large':'');b.setAttribute('aria-label','Увеличить · '+title);
   async function paint(){
    try{const get=await bundle();if(!b.isConnected)return;if(!urls.has(n))urls.set(n,URL.createObjectURL(new Blob([get('PNG',n)],{type:'image/png'})));
     const img=node('img');img.alt=title;img.loading='lazy';img.src=urls.get(n);b.replaceChildren(img)
    }catch{b.textContent='Загрузить ещё раз'}
   }paint();return b
 }
 function gallery(r,link){
   const spec=desk.cases?.[r.id];if(!spec)return link;
   const entry=node('article',link?'at-case':'at-case at-detail'),info=node('div','at-info');
   const pdf=()=>download('Скачать PDF',r.title+'.pdf',async()=>(await bundle())('PDF',spec.pdf));
   if(link){info.append(link,pdf(),button('Все страницы · '+spec.pages.length,()=>go('cases',null,r.id)));entry.append(picture(spec.pages[0],r.title),info)}
   else{entry.append(pdf());const pages=node('div','at-pages');spec.pages.forEach((n,i)=>pages.append(picture(n,r.title+' · '+(i+1),true)));entry.append(pages)}
   return entry
 }
 function prices(){
   const src=records.find(r=>r.id===desk.priceProject),items=src?.space?.materials||[];
   const wrap=node('section','dk-sheet at-prices');wrap.append(node('h2','','Мои прайсы'),node('p','','Суммы из сохранённых PDF. Стоимость указана «от». Индивидуальная разработка — по запросу.'));
   const grid=node('div','at-price-grid');wrap.append(grid);
   for(const [name,key,amounts] of desk.prices||[]){
    const card=node('article','at-price');card.append(node('h3','',name));
    amounts.forEach((v,i)=>{const line=node('div','at-cost');line.append(node('span','',desk.services[i]),node('strong','',(v*1000).toLocaleString('ru')+' ₽'));card.append(line)});
    for(const [suffix,caption] of [['Short','Краткий'],['Full','Полный']]){
     const x=items.find(m=>!m.archived&&m.url?.startsWith(localBase)&&m.url.endsWith('/SKAZKA-'+key+'-'+suffix+'.pdf'));if(!x)continue;
     const line=node('div','at-dl');line.append(file(x,caption+' PDF'),take(x,'Скачать'));card.append(line)
    }
    grid.append(card)
   }
   const calc=items.find(x=>x.url?.endsWith('/standards/pricing.md'));if(calc)wrap.append(file(calc));
   const older=items.filter(x=>x.url?.startsWith(localBase)&&/MiniApp-(Expert|Start)\.pdf$/.test(x.url));
   if(older.length){const prior=node('div');wrap.append(prior);prior.append(...older.map(x=>file(x)));fold(prior,'Ранние прайсы · '+older.length)}
   return wrap
 }
 const goPrices=()=>go('projects',records.find(x=>x.id===desk.priceProject)?.client,desk.priceProject,'@prices');
 function route(r,pane){
   const g=guideBook[r.id],route=g?.route;if(!route)return;
   const bar=node('section','at-route'),steps=node('div','at-steps');
   bar.append(node('div','dk-overline',route.title),steps);
   for(const [i,key] of route.steps.entries()){
    const c=chaptersFor(r).find(x=>x.key===key);if(!c)continue;
    const b=button(c.label,()=>key===desk.priceTopic?goPrices():jumpChapter(r,key));b.className='at-step';b.prepend(node('small','',String(i+1).padStart(2,'0')));steps.append(b)
   }
   const shortcuts=node('div','at-picks');
   route.files.forEach((id,i)=>{const x=r.space.materials.find(t=>t.id===id&&!t.archived);if(x)shortcuts.append(file(x,route.labels?.[i]||x.title.replace(/_/g,' ')))});
   const finals=[...r.space.materials,...r.space.sources].filter(x=>x.finalVersion&&x.url&&!x.archived&&!route.files.includes(x.id));
   for(const x of finals)shortcuts.prepend(file(x,'Итог · '+x.title));
   if(desk.partners?.includes(r.id))shortcuts.prepend(button('Мои прайсы',goPrices),button('Кейсы',()=>go('cases')));
   if(shortcuts.children.length)bar.append(shortcuts);pane.append(bar)
 }
 function library(m,host,showSource){
  const files=m.materials.filter(x=>!x.archived),notes=m.sources.filter(x=>!x.archived&&!files.some(y=>x.url&&y.url===x.url));
  const groups=m.topics.map(t=>[t.title,files.filter(x=>x.topic===t.id)]);
  groups.push(['Вне тем',files.filter(x=>!m.topics.some(t=>t.id===x.topic))],['Дополнительные источники',notes]);
  for(const [title,items] of groups){
   if(!items.length)continue;
   const list=node('div','at-files');host.append(list);const d=fold(list,title+' · '+items.length);
   d.ontoggle=()=>{if(!d.open||list.children.length)return;
    for(const x of items){const a=notes.includes(x)?button(x.title,()=>showSource(x)):x.url?file(x):button(x.title,()=>modal(x.title).append(node('p','pf-note',x.notes)));a.dataset.entry=x.id;list.append(a);if(!notes.includes(x)){const sources=m.sources.filter(y=>!y.archived&&y.url&&y.url===x.url);if(sources.length){const pair=node('div','at-pair');a.replaceWith(pair);pair.append(a);for(const y of sources){const src=button('Описание',()=>showSource(y));src.dataset.source=y.id;src.setAttribute('aria-label','Описание · '+y.title);pair.append(src)}}}}
   }
  }
 }
 return {file,fold,article,reveal,profile,gallery,picture,prices,goPrices,route,library}
})();

const titleFor=r=>guideBook[r.id]?.original===r.title?guideBook[r.id].title:r.title;
const chaptersFor=r=>(guideBook[r.id]?.chapters||[]).filter(({key})=>key==='@cases'||key==='questions'||(key==='@reading'&&r.space?.reading)||records.some(x=>'@'+x.id===key&&!x.archived)||[...(r.space?.topics||[]),...(r.space?.custom||[])].some(x=>x.id===key));
function jumpChapter(r,key){
 if(key===desk.priceTopic)return atlas.goPrices();if(key==='@cases')return go('cases');
 const related=records.find(x=>'@'+x.id===key&&!x.archived);
 if(related)return go(related.type,related.client||null,related.id);
 go('projects',r.client||null,r.id,key)
}
const navMemory=new Map();
let place=0;
function savePlace(){
 if(!window.history.state?.sk)return;
 navMemory.set(place,{query:state.query,filter:root.querySelector('.sk-tools .pv-record-status')?.value,y:window.scrollY||0,open:Array.from(root.querySelectorAll('details'),(x,i)=>x.open?i:-1).filter(i=>i>=0)});
 if(navMemory.size>80)navMemory.delete(navMemory.keys().next().value)
}
function updateAddress(replace=false){
 const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('section',state.section);
 if(state.record)u.searchParams.set('record',state.record);else if(state.client)u.searchParams.set('client',state.client);
 if(state.chapter&&state.chapter!=='overview')u.searchParams.set('chapter',state.chapter);
 if(!replace&&u.href===location.href)replace=true;
 if(!replace)place++;
 window.history[replace?'replaceState':'pushState']({sk:true,place},'',u.href);
 const back=document.querySelector('.sk-back');if(back)back.hidden=place===0
}
function restorePlace(){
 const q=new URLSearchParams(location.search),r=records.find(x=>x.id===q.get('record')),section=q.get('section');
 place=window.history.state?.place||0;
 const memo=navMemory.get(place);
 state={section:sections.some(x=>x[0]===section)&&!['home','grimoire'].includes(section)?section:'projects',record:r?.id||null,client:r?.client||q.get('client')||null,chapter:q.get('chapter')||'',query:memo?.query||''};
 close();drawer(false);render();updateAddress(true);
 if(memo?.filter){const e=root.querySelector('.sk-tools .pv-record-status');if(e){e.value=memo.filter;e.onchange()}}
 if(memo)root.querySelectorAll('details').forEach((el,i)=>el.open=memo.open.includes(i));
 window.scrollTo({top:memo?.y||0,behavior:'instant'})
}
window.history.scrollRestoration='manual';
window.addEventListener('popstate',()=>{if(dataState==='ready')restorePlace()});
function go(section='projects',client=null,record=null,chapter=''){
 if(section==='grimoire'){location.href='./grimoire.html';return}if(section==='home'){location.href='./index.html';return}
 savePlace();state={section,client,record,chapter,query:''};updateAddress();drawer(false);render();window.scrollTo({top:0,behavior:'instant'})
}
const backButton=button('Назад',()=>window.history.back());backButton.className='sk-back';backButton.hidden=true;
$('.topbar .search-trigger').before(backButton);

function crumb(...parts){const e=node('div','pv-crumb');for(const [i,p] of parts.entries()){if(i)e.append(node('span','','›'));if(p[1]){let b=node('button','',p[0]);b.type='button';b.onclick=p[1];e.append(b)}else e.append(node('span','',p[0]))}return e}
function head(title,description,buttons=[],crumbs=[]){const h=node('header','pv-head'),l=node('div');if(crumbs.length)l.append(crumb(...crumbs));l.append(node('h1','',title),node('p','',description));h.append(l,actions(...buttons));root.append(h)}
function item(r){const b=node('button','pv-item');b.type='button';b.append(icon(r.type==='projects'?'folder':'file'));const t=node('span','pv-item-text');t.append(node('strong','',r.title),node('small','',r.archived?'В архиве':r.status||labels[r.type]||'Запись'));b.append(t,icon('arrow'));b.onclick=()=>go(state.section,state.client,r.id);return b}
function filter(r){return (r.title+' '+(r.notes||'')).toLocaleLowerCase().includes(state.query.toLocaleLowerCase())}
function searchBar(onChange){const e=node('input','pv-search');e.type='search';e.placeholder='Поиск по названию…';e.setAttribute('aria-label','Поиск по названию');e.value=state.query;e.oninput=()=>{state.query=e.value;onChange()};return e}
function projectList(){
 const projects=records.filter(x=>x.type==='projects'&&!x.archived);
 const create=button('Создать проект',()=>recordForm(null,'projects'),{primary:true,icon:'plus'});
 head('Проекты','',desk.priceProject?[button('Мои прайсы',atlas.goPrices),button('Кейсы',()=>go('cases')),create]:[create]);
 const toolbar=node('div','sk-tools'),list=node('div','sk-paper'),st=recordFilter(projects,'projects',draw),q=searchBar(draw);
 q.placeholder='Проект, заказчик или раздел';q.setAttribute('aria-label',q.placeholder);
 toolbar.append(q,st);root.append(toolbar,list);
 function draw(){
  list.replaceChildren();
  const own=projects.filter(x=>!clients.some(c=>c.id===x.client));
  for(const c of [null,...clients]){
   const all=c?projects.filter(x=>x.client===c.id):own;
   const groupName=c?c.title:'Мои проекты';
   const shown=all.filter(x=>(!st.value||(x.status||'Не задан')===st.value)&&(filter(x)||filter(c||{title:groupName})||filter({title:[...chaptersFor(x).map(a=>a.label),...Object.values(guideBook[x.id]?.review||{}),...(guideBook[x.id]?.hypotheses||[]).flat()].join(' ')})));
   if(!shown.length&&(!c||st.value||all.length||!filter(c)))continue;
   const area=node('section','sk-line'),label=node('div','sk-label'),links=node('div','sk-items');
   if(c){const b=button(groupName,()=>go('projects',c.id));b.className='sk-client';b.title='Карточка заказчика';label.append(b)}
   else label.append(node('h2','',groupName));
   if(!shown.length)links.append(button('Добавить первый проект',()=>recordForm(null,'projects',c.id)));
   for(const r of shown){
     const b=node('button','sk-entry');b.type='button';b.onclick=()=>go('projects',r.client||null,r.id);
     const title=node('span','',titleFor(r)),status=node('small','',r.status==='Не задан'?'':r.status);
     if(r.status==='В работе')status.className='sk-active';
     b.append(title,status,icon('arrow'));
     const entry=node('div','sk-index-entry');entry.append(b);
     const review=guideBook[r.id]?.review;
     if(review)entry.append(node('p','dk-next',review.action));
     const sub=node('div','sk-shortcuts'),chapters=chaptersFor(r);
     const matches=state.query?chapters.filter(c=>filter({title:c.label})):[];
     for(const c of (matches.length?matches:chapters.slice(0,guideBook[r.id]?.hypotheses?3:2))){
       const shortcut=button(c.label,()=>jumpChapter(r,c.key));shortcut.className='sk-shortcut';sub.append(shortcut)
     }
     if(sub.children.length)entry.append(sub);links.append(entry)
   }
   area.append(label,links);list.append(area)
  }
  if(!list.children.length)list.append(empty('Проекты не найдены. Проверь название или статус.'))
 }
 draw();root.append(button('Добавить заказчика',()=>clientForm(),{icon:'plus'}))
}
function clientPage(c){head(c.title,'Проекты и общие материалы заказчика.',[button('Редактировать',()=>clientForm(c)),button('Создать проект',()=>recordForm(null,'projects',c.id),{primary:true,icon:'plus'})],[['Проекты',()=>go('projects')],[c.title]]);const l=node('div','pv-stack'),r=node('div','pv-stack'),layout=node('div','pv-body'),ps=box(node('h2','','Проекты')),list=node('div','pv-list');let all=records.filter(x=>x.type==='projects'&&!x.archived&&x.client===c.id);list.append(...all.map(item));if(!all.length)list.append(empty('Создайте первый проект'));ps.append(list);l.append(ps);let shared=box(node('h2','','Общие материалы'),node('p','pv-note',c.notes||'Пока ничего не добавлено.'),button('Изменить',()=>clientForm(c)));for(const source of c.sharedSources||[]){const e=box(node('h2','',source.title),node('p','pv-note',source.text||''));for(const url of source.urls||[]){try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol))continue;const a=node('a','pj-link',url);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';e.append(a,document.createElement('br'))}catch{}}shared.append(e)}r.append(shared);layout.append(l,r);root.append(layout)}
function detail(r){const c=clients.find(c=>c.id===r.client),isProject=r.type==='projects';let crumbs=[[labels[state.section]||state.section,()=>go(state.section)]];if(c&&state.section==='projects')crumbs.push([c.title,()=>go('projects',c.id)]);crumbs.push([r.title]);head(r.title,isProject?'Всё необходимое для этого проекта — в одном месте.':labels[r.type]||'Запись',[button('Редактировать',()=>recordForm(r,r.type)),button(r.archived?'Восстановить':'В архив',async()=>{if(!await requireWriter())return;r.archived=!r.archived;go(r.archived?'archive':r.type);markDirty()}),...(isProject&&!r.archived?[button('Добавить раздел',()=>blockForm(r),{primary:true,icon:'plus'})]:[])],crumbs);let layout=node('div','pv-body'),left=node('div','pv-stack'),right=node('div','pv-stack');left.append(box(node('h2','','Обзор'),node('p','pv-note',r.notes||'Пока нет описания.')));if(isProject){for(const b of r.blocks){let top=node('div','pv-toolbar');top.append(node('h2','',b.title),button('Изменить',()=>blockForm(r,b)));left.append(box(top,node('p','pv-note',b.notes||'Пустой раздел.')))}if(!r.blocks.length)left.append(box(node('h2','','Разделы проекта'),empty('Добавляй только то, что нужно: задачи, материалы, воронки, страницы.'),button('Добавить раздел',()=>blockForm(r),{icon:'plus'})))}let meta=box(node('h2','','Информация'));for(const [k,v] of [['Раздел',labels[r.type]||r.type],['Статус',r.archived?'В архиве':r.status||'Активна'],...(isProject?[['Заказчик',c?.title||'Не указан'],['Разделы',String(r.blocks.length)]]:[])]){let row=node('div','pv-stat');row.append(node('span','',k),node('b','',v));meta.append(row)}right.append(meta);if(c&&isProject)right.append(box(node('h2','','Общие материалы'),node('p','pv-note',c.notes||'Пока нет материалов.'),button('Открыть заказчика',()=>go('projects',c.id))));layout.append(left,right);root.append(layout)}
function readingShelf(type){
 head(labels[type],'',[button('Добавить',()=>recordForm(null,type),{icon:'plus'})]);
 const items=records.filter(r=>r.type===type&&!r.archived),list=node('div','sk-paper'),bar=node('div','sk-tools'),q=searchBar(draw),st=recordFilter(items,type,draw);
 q.placeholder=type==='cases'?'Найти кейс или результат':'Найти инструмент или решение';
 q.setAttribute('aria-label',q.placeholder);
 bar.append(q,st);root.append(bar,list);
 if(type==='cases'&&desk.cases){list.classList.add('at-gallery');bar.append(button('Мои прайсы',atlas.goPrices));const extra=node('div','at-pages');root.append(extra);const more=atlas.fold(extra,'Обложка и общая аналитика');more.ontoggle=()=>{if(more.open&&!extra.children.length)extra.append(atlas.picture(1,'Обложка',true),atlas.picture(16,'Аналитика',true))}}
 function draw(){
  list.replaceChildren();
  for(const r of items.filter(x=>(filter(x)||filter({title:(x.tags||[]).toString()}))&&(!st.value||st.value===(x.status||'Не задан')))){
   const b=node('button','sk-entry sk-shelf-row');b.type='button';
   const label=node('span','',r.title),hint=r.details?.folders?'Папки ChatGPT и связанные проекты':r.details?.tools?'Навыки, инструкции и резервные копии':(r.notes||'').split('\n')[0];
   if(hint&&hint!==r.title)label.append(node('small','',hint));
   b.append(label,node('small','',r.status==='Не задан'?'':r.status),icon('arrow'));b.onclick=()=>go(type,null,r.id);list.append(type==='cases'?atlas.gallery(r,b):b)
  }
  if(!list.children.length)list.append(empty('Совпадений нет'))
 }
 draw()
}
function generic(){let type=state.section;if(['cases','solutions'].includes(type))return readingShelf(type);head(labels[type]||'Задачи',descriptions[type]||'Рабочие записи.',type==='archive'?[]:[button('Добавить',()=>recordForm(null,type),{primary:true,icon:'plus'})]);const toolbar=node('div','pv-toolbar'),l=node('div','pv-list'),rows=records.filter(r=>type==='archive'?r.archived:r.type===type&&!r.archived),st=recordFilter(rows,type,draw);toolbar.append(searchBar(draw),st,button('Сбросить',()=>{state.query='';st.value='';render()}));root.append(box(toolbar,l));function draw(){l.replaceChildren();const a=rows.filter(r=>filter(r)&&(!st.value||(r.status||'Не задан')===st.value));l.append(node('p','pv-caption',a.length+' из '+rows.length),...a.map(r=>recordListRow(r,draw)));if(!a.length)l.append(empty('Нет подходящих записей.'))}draw()}
function render(){for(const b of nav.querySelectorAll('button')){const active=b.dataset.section===state.section;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}root.replaceChildren();if(dataState!=='ready'){head(labels[state.section]||'Проекты',dataState==='loading'?'Загрузка закрытой базы GitHub…':dataError);if(dataState==='error')root.append(box(actions(button('Повторить загрузку',loadWorkspace,{primary:true}),button('Войти / заменить ключ',async()=>{try{await sync.connect({replace:true});await loadWorkspace()}catch(e){dataError=e.message;render()}}))));return}let r=records.find(x=>x.id===state.record);if(r){detail(r);return}let c=clients.find(x=>x.id===state.client);if(state.section==='projects'){if(c)clientPage(c);else projectList()}else generic()}
function globalSearch(){const b=modal('Куда перейти?'),q=node('input','pv-search'),list=node('div','pv-list sk-jumps');q.type='search';q.placeholder='Название проекта, материала или ключевое слово';q.setAttribute('aria-label','Поиск');const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim(),match=(v,ts)=>ts.every(t=>norm(v).includes(t));b.append(q,list);function draw(){list.replaceChildren();const terms=norm(q.value).split(' ').filter(Boolean);const clientName=r=>clients.find(x=>x.id===r.client)?.title||'';
 function dest(title,context,run){
   const el=node('button','sk-dest');el.type='button';el.append(node('span','',title),node('small','',context));el.onclick=()=>{close();run()};list.append(el)
 }
 const areas=[['projects','Проекты'],['profile','Обо мне'],['cases','Кейсы'],['solutions','Банк решений']];
 const active=records.find(r=>r.id===state.record);
 if(!terms.length){
   if(desk.priceProject)dest('Мои прайсы','Сравнение и PDF',atlas.goPrices);
   const row=node('div','sk-dest-areas');for(const [id,title] of areas)row.append(button(title,()=>{close();go(id)}));list.append(row);
   if(active?.type==='projects'){
     list.append(node('h3','',titleFor(active)));
     for(const c of chaptersFor(active))dest(c.label,'',()=>jumpChapter(active,c.key))
   }
   list.append(node('h3','','Все проекты'));
   for(const r of records.filter(r=>r.type==='projects'&&!r.archived))dest(titleFor(r),clientName(r),()=>go('projects',r.client||null,r.id));
   return
 }
 const direct=[],others=[];if(desk.priceProject&&match('Мои прайсы цены стоимость тариф предложения прайс PDF эксперты Аня',terms))dest('Мои прайсы','Общий · для экспертов · партнёрский',atlas.goPrices);
 for(const r of records.filter(x=>!x.archived)){
   const who=clientName(r),label=titleFor(r),meta=r.type==='projects'?who:labels[r.type];
   const consider=(title,context,more,run)=>{
     const text=title+' '+context;
     if(match(text,terms))direct.push({title,context,run,first:match(title,terms)});
     else if(match(text+' '+more,terms))others.push({title,context,run})
   };
   consider(label,meta||'', [r.title,r.tags,r.notes,guideBook[r.id]?.summary,...Object.values(guideBook[r.id]?.review||{})].join(' '),()=>go(r.type,r.client||null,r.id));
   const d=r.details?.dossier;
   if(d){
    for(const [title,detail] of d.sections)consider(title,'Распаковка · С Аней',detail,()=>go('profile',null,r.id,'partner'));
    consider('Диалог с Аней',label,d.transcript,()=>go('profile',null,r.id,'full'));
    consider('Все навыки',label,d.sourceProfile,()=>go('profile',null,r.id,'ability'))
   }
   if(r.type!=='projects')continue;
   for(const [kind,key] of [['tasks','tasks'],['questions','questions'],['ideas','ideas']])for(const x of r.space?.[kind]||[])if(!x.archived)consider(x.title,label,x.notes,()=>jumpChapter(r,key));
   const topics=r.space?.topics||[],custom=r.space?.custom||[],map=new Map(chaptersFor(r).map(x=>[x.key,x.label]));
   for(const t of [...topics,...custom]){
     const title=map.get(t.id)||t.title;
     consider(title,label+' · '+who,[t.title,t.notes,t.presentation?.summary].join(' '),()=>jumpChapter(r,t.id))
   }
   if(r.space?.reading)consider(r.space.reading.title,label+' · '+who,r.space.reading.sections.map(x=>x.text).join(' '),()=>jumpChapter(r,'@reading'))
 }
 direct.sort((a,b)=>Number(b.first)-Number(a.first));
 const shown=[...direct,...others];for(const r of shown.slice(0,18))dest(r.title,r.context,r.run);let results=[];if(terms.length){for(const r of records.filter(x=>!x.archived&&x.type==='projects')){const entries=new Map((r.space?.pageDirectory?.groups||[]).flatMap(g=>g.items.map(a=>[a.materialId,{a,group:g.title}])));for(const m of r.space?.materials||[]){if(m.archived)continue;const {a,group}=entries.get(m.id)||{};if(match([m.title,m.notes,m.url,a?.title,a?.keywords,a?.summary,group].join(' '),terms))results.push({r,m})}for(const m of r.space?.sources||[]){if(!m.archived&&match([m.title,m.text,m.presentation?.summary].join(' '),terms)&&!results.some(y=>y.r===r&&m.url&&m.url===y.m.url))results.push({r,m,isSource:true})}}}results.sort((a,b)=>Number(!!b.m.finalVersion)-Number(!!a.m.finalVersion));for(const {r,m,isSource} of results.slice(0,40)){const e=node('button','pv-item');e.type='button';e.append(icon('file'));const t=node('span','pv-item-text');t.append(node('strong','',m.title),node('small','',r.title+(m.finalVersion?' · итоговая версия':'')));e.append(t,icon('arrow'));e.onclick=()=>{if(!window.SkazkaOpenMaterial?.(r.id,m.id,isSource)){close();go('projects',r.client||null,r.id)}};list.append(e)}if(shown.length>18||results.length>40)list.append(node('p','pv-caption','Показаны первые результаты. Уточни запрос.'));if(!list.children.length)list.append(empty('Ничего не найдено'))}q.oninput=draw;q.onkeydown=e=>{if(e.key==='Enter'||e.key==='ArrowDown'){const first=list.querySelector('button');if(first){e.preventDefault();if(e.key==='Enter'&&q.value.trim())first.click();else first.focus()}}};list.onkeydown=e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const links=Array.from(list.querySelectorAll('button'));(links[links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)]||q).focus()};draw();q.focus()}
function worlds(){const b=modal('Миры');b.append(actions(button('Тысяча осеней',()=>{setTheme('04');close()}),button('Поднебесная',()=>{setTheme('01');close()})))}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-section],button[data-action]');if(!b)return;if(b.dataset.section){go(b.dataset.section);return}drawer(false);switch(b.dataset.action){case 'search':globalSearch();break;case 'task':recordForm(null,'tasks');break;case 'worlds':worlds();break;case 'settings':{const v=modal('Настройки');v.append(node('p','','Единый ключ SKAZKA для всех разделов и Гримуара. Для сохранения требуется Contents: Read and write. Запомненный ключ действует в этом браузере.'),button('Миры',worlds),button('Заменить ключ',async()=>{close();try{await sync.connect({replace:true});saveError='';saveAuthError=false;markDirty()}catch{}}),button('Выйти из SKAZKA',()=>{if(dirty||busy){alert('Сначала сохрани изменения или скачай черновик.');return}sync.forgetAll();close();location.reload()}));break}case 'help':modal('Справка').append(node('p','','Записи загружаются из закрытого GitHub. После изменений дождитесь статуса «сохранено». При ошибке скачайте черновик и повторите запись.'));break;case 'notifications':modal('Уведомления').append(empty('Пока нет уведомлений'));break}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.documentElement.classList.contains('drawer-open'))drawer(false,true);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();globalSearch()}});
render();

async function loadWorkspace(){dataState='loading';dataError='';render();try{if(!sync.hasReader())await sync.connect();const payload=await window.SkazkaData.load();clients=payload.clients;records=payload.records;guideBook=payload.index?.readingGuide||{};desk=payload.index?.desk||{};baseline.clear();for(const x of snapshot())baseline.set(syncKey(x.kind,x.value.id),x.value);dataState='ready';const q=new URLSearchParams(location.search);restorePlace();syncStatus();if(q.get('new')==='1'&&!['archive','home','grimoire'].includes(state.section))recordForm(null,state.section);if(q.get('search')==='1')globalSearch()}catch(e){dataState='error';dataError=e.message||'Не удалось загрузить закрытую базу.';render()}}
const requested=new URLSearchParams(location.search).get('section');if(requested&&sections.some(x=>x[0]===requested)&&!['home','grimoire'].includes(requested))state.section=requested;
loadWorkspace();

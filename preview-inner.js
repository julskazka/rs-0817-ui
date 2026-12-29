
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
let originalRecords=new Map(),clients=[], records=[], dataState='loading', dataError='';
const sync=window.SkazkaSync, baseline=new Map();
let busy=false,dirty=false,saveError='',saveAuthError=false,saveTimer;
const syncKey=(kind,id)=>kind+':'+id;
function snapshot(){return [...clients.map(value=>({kind:'client',value})),...records.map(value=>({kind:'record',value}))].map(x=>({...x,value:sync.clone(x.value)}))}
function changes(){const out=[];for(const [kind,list] of [['record',records],['client',clients]])for(const value of list){const base=baseline.get(syncKey(kind,value.id))||null;if(!sync.equal(value,base))out.push({kind,value:sync.clone(value),base:kind==='record'?originalRecords.get(value.id)||base:base})}return out}
function syncStatus(){const notice=document.querySelector('.preview-notice span'),host=document.querySelector('.preview-notice');if(host)host.toggleAttribute('data-idle',!busy&&!dirty&&!saveError&&sync.hasReader());if(notice){notice.textContent=saveError?'Есть несохранённые изменения':busy?'Сохраняем изменения…':dirty?'Есть несохранённые изменения':sync.hasReader()?'Закрытая библиотека · подключена':'Вход в библиотеку';notice.title=saveError||'';notice.setAttribute('role','status')}if(host&&!host.querySelector('#syncAction')){const a=button('Повторить сохранение',async()=>{try{if(!sync.hasReader()||saveAuthError)await sync.connect({replace:saveAuthError});saveAuthError=false;saveError='';syncStatus();await flush()}catch(e){saveError=e.message;syncStatus()}});a.id='syncAction';host.append(a);const b=button('Скачать черновик',()=>sync.backup({clients,records},'skazka-unsaved.json'));b.id='syncBackup';host.append(b);const details=document.createElement('details');details.id='syncDetails';const summary=document.createElement('summary');summary.textContent='Подробнее об ошибке';const info=document.createElement('p');info.id='syncDetailsText';details.append(summary,info);host.append(details)}const a=document.querySelector('#syncAction'),b=document.querySelector('#syncBackup'),d=document.querySelector('#syncDetails');if(a){a.hidden=sync.hasReader()&&!saveError;const label=a.querySelector('span');if(label)label.textContent=!sync.hasReader()?'Войти':saveAuthError?'Повторить вход':'Повторить сохранение'}if(b)b.hidden=!dirty&&!saveError;if(d){d.hidden=!saveError;const info=d.querySelector('#syncDetailsText');if(info)info.textContent=saveError+' Существующие данные остаются на странице. Не закрывайте её до сохранения или скачайте черновик.'}}
function markDirty(){if(dataState!=='ready')return;dirty=changes().length>0;syncStatus();if(dirty&&sync.hasWriter()&&!saveError&&!busy){clearTimeout(saveTimer);saveTimer=setTimeout(flush,250)}}
async function flush(){if(busy||dataState!=='ready')return;const batch=changes();if(!batch.length){dirty=false;syncStatus();return}if(!sync.hasWriter()){dirty=true;syncStatus();return}busy=true;syncStatus();try{const saved=await sync.saveWorkspace(batch);for(const ch of saved){const k=syncKey(ch.kind,ch.value.id),target=(ch.kind==='client'?clients:records).find(x=>x.id===ch.value.id),sent=batch.find(x=>x.kind===ch.kind&&x.value.id===ch.value.id);if(ch.kind==='record')originalRecords.delete(ch.value.id);baseline.set(k,sync.clone(ch.value));if(target){if(sync.equal(target,sent.value))Object.assign(target,ch.value);else for(const meta of ['schemaVersion','version','createdAt','updatedAt','rights','source'])target[meta]=ch.value[meta]}}saveError='';saveAuthError=false}catch(e){saveAuthError=e.status===401;saveError=e.message}finally{busy=false;markDirty()}}
async function requireWriter(){if(sync.hasReader())return true;try{await sync.connect();syncStatus();return true}catch(e){return false}}
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
let state={section:'projects',client:null,record:null,query:''},lastFocus=null;
const nav=$('#menu');for(const [id,title,ico] of sections){const b=node('button','nav-item');b.dataset.section=id;b.append(icon(ico));let label=node('span','',title);if(id==='grimoire')label.append(node('small','','(внешний доступ)'));b.append(label);nav.append(b)}
const compact=matchMedia('(max-width:767px), (max-width:1366px) and (hover:none) and (pointer:coarse)');
function drawer(open,returnFocus=false){open=!!open;document.documentElement.classList.toggle('drawer-open',open);$('.mobile-menu').setAttribute('aria-expanded',String(open));$('#sidebar').inert=!open;$('.main').inert=open;$('.menu-shade').hidden=!open;if(open)$('.mobile-close').focus();else if(returnFocus)$('.mobile-menu').focus()}
$('.mobile-menu').onclick=()=>drawer(true);$('.mobile-close').onclick=()=>drawer(false,true);$('.menu-shade').onclick=()=>drawer(false,true);compact.addEventListener('change',()=>drawer(false));drawer(false);
function setTheme(id){document.documentElement.dataset.world=id==='01'?'01':'04';try{localStorage.setItem('skazka-world',document.documentElement.dataset.world)}catch{}}
try{setTheme(localStorage.getItem('skazka-world'))}catch{setTheme('04')}
function modal(title){lastFocus=document.activeElement;formBody.classList.remove('pj-source-modal');$('#dialogTitle').textContent=title;formBody.replaceChildren();if(!dlg.open)dlg.showModal();return formBody}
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
function blockForm(r,b){
 const fields=[field('title','Название материала',b?.title,false,true)];
 const groups=[...new Set((r.blocks||[]).map(x=>x.group).filter(Boolean))];
 if(groups.length&&!r.collectionKind&&!b?.access){
  const picked=state.chapter?.startsWith('rd-')?[...new Set(r.blocks.map(x=>x.group||'Заметки'))][Number(state.chapter.slice(3))]:null;
  const personal=g=>['Чтение','Мой мир','Семья','Личное'].includes(g);
  const inLife=personal(b?.group||picked)||!b&&state.chapter==='life';
  const safe=groups.filter(g=>g===b?.group||(!inLife||personal(g))&&!['Навыки','Прайсы','Фирменный стиль','Моё оформление','Портфолио','Чтение'].includes(g));
  const defaultGroup=b?.group||(safe.includes(picked)?picked:inLife&&safe.includes('Личное')?'Личное':'Заметки');
  fields.push({name:'group',label:'Папка',value:defaultGroup,options:[...new Set([...(inLife?[]:['Заметки']),...safe,defaultGroup])].map(g=>[g,g])})
 }
 fields.push(field('notes','Содержание, заметки, ссылки',b?.notes,true));
 editForm(b?'Редактировать материал':'Добавить материал',fields,v=>{if(b)Object.assign(b,v);else r.blocks.push({id:uid(),...v})})
}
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
   if(el.parentElement?.matches('details.at-major'))el=el.parentElement;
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
     fold(inner,h.textContent,false);h.remove()
    }
    const header=node('span','at-header');header.append(section.querySelector('.dk-overline'),section.querySelector('h2'));
    const d=fold(section,header,section===partner);d.classList.add('at-major')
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
   folio.pricing(wrap);return wrap
 }
 const goPrices=()=>go('projects',records.find(x=>x.id===desk.priceProject)?.client,desk.priceProject,'@prices');
 function route(r,pane){
   const g=guideBook[r.id],route=g?.route;if(!route)return;
   const bar=node('section','at-route v-route'),steps=node('div','at-steps');
   const top=node('div','v-boardhead');top.append(node('h2','',route.title),button('Открыть схему →',()=>go('projects',r.client,r.id,'board'),{primary:true}));bar.append(top,steps);
   for(const [i,key] of route.steps.entries()){
    const c=chaptersFor(r).find(x=>x.key===key);if(!c)continue;
    const b=button(c.label,()=>key===desk.priceTopic?goPrices():jumpChapter(r,key));b.className='at-step';b.prepend(node('small','',String(i+1).padStart(2,'0')));steps.append(b)
   }
   const shortcuts=node('div','at-picks');
   route.files.forEach((id,i)=>{const x=r.space.materials.find(t=>t.id===id&&!t.archived);if(x&&currentFiles(r,x))shortcuts.append(file(x,route.labels?.[i]||displayFile(r,x).replace(/_/g,' ')))});
   const finals=[...r.space.materials,...r.space.sources].filter(x=>x.finalVersion&&x.url&&!x.archived&&!route.files.includes(x.id));
   for(const x of finals)shortcuts.prepend(file(x,'Итог · '+x.title));
   if(desk.partners?.includes(r.id))shortcuts.prepend(button('Мои прайсы',goPrices),button('Кейсы',()=>go('cases')));
   if(shortcuts.children.length)bar.append(shortcuts);pane.append(bar)
 }

 function library(m,host,showSource){
  const r=records.find(t=>t.space===m);if(!r)return;
  const featured=guideBook[r.id]?.route?.files||[];
  const files=m.materials.filter(x=>currentFiles(r,x)&&!featured.includes(x.id)&&!(x.finalVersion&&x.url)),notes=m.sources.filter(x=>currentFiles(r,x)&&!(x.finalVersion&&x.url)&&!m.materials.some(y=>!y.archived&&x.url&&y.url===x.url));
  const groups=m.topics.map(t=>[t.title,files.filter(x=>x.topic===t.id)]);
  groups.push(['Другое',files.filter(x=>!m.topics.some(t=>t.id===x.topic))],['Записи и решения',notes]);
  for(const [title,items] of groups){
   if(!items.length)continue;
   const list=node('div','v-library');host.append(list);const d=fold(list,title+' · '+items.length,files.length+notes.length<=6);
   for(const x of items){
    const row=node('div','v-file'),a=notes.includes(x)?button(x.title,()=>showSource(x)):x.url?file(x,displayFile(r,x)):button(x.title,()=>modal(x.title).append(node('p','pf-note',x.notes)));
    row.append(a);a.dataset.entry=x.id;
    if(guideBook[r.id]?.library?.uncertain?.includes(x.id)&&x.url?.startsWith(localBase)&&/\.png$/i.test(x.url)){
     const image=node('img','v-poster');image.alt=displayFile(r,x);image.loading='lazy';a.prepend(image);
     function preview(){sync.readAsset(decodeURIComponent(x.url.slice(localBase.length))).then(bytes=>{
      if(!image.isConnected)return;const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));image.onload=image.onerror=()=>URL.revokeObjectURL(url);image.src=url
     }).catch(()=>image.remove())}
     if(window.IntersectionObserver){const watcher=new IntersectionObserver(items=>{if(items.some(i=>i.isIntersecting)){watcher.disconnect();preview()}});watcher.observe(image)}else if(image.isConnected)preview()
    }
    if(fileMark(r,x))row.append(node('small','',fileMark(r,x)));
    if(x.url?.startsWith(localBase)&&/\.(pdf|png)$/i.test(x.url))row.append(take(x,'Скачать'));
    list.append(row)
   }
  }
  if(m.materials.some(x=>!x.archived&&!currentFiles(r,x)))host.append(archiveButton(r))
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
 window.rememberReading?.();navMemory.set(place,{query:state.query,filter:root.querySelector('.sk-tools .pv-record-status')?.value,y:window.scrollY||0,open:Array.from(root.querySelectorAll('details'),(x,i)=>x.open?i:-1).filter(i=>i>=0)});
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
 const memo=navMemory.get(place);if(memo)window.restoreReading?.();
 state={section:r?.resourceOnly?r.type:sections.some(x=>x[0]===section)&&!['home','grimoire'].includes(section)?section:'projects',record:r?.id||null,client:r?.client||q.get('client')||null,chapter:q.get('chapter')||'',query:memo?.query||''};
 close();drawer(false);render();updateAddress(true);
 if(memo?.filter){const e=root.querySelector('.sk-tools .pv-record-status');if(e){e.value=memo.filter;e.onchange()}}
 if(memo)root.querySelectorAll('details').forEach((el,i)=>el.open=memo.open.includes(i));
 window.scrollTo({top:memo?.y||0,behavior:'instant'})
}
window.history.scrollRestoration='manual';
window.addEventListener('popstate',()=>{if(dataState==='ready')restorePlace()});
function go(section='projects',client=null,record=null,chapter=''){
 if(section==='grimoire'){location.href='./grimoire.html';return}if(section==='home'){location.href='./index.html';return}
 if(section===state.section&&client===(state.client||null)&&record===(state.record||null)&&chapter===(state.chapter||'')&&!state.query&&dataState==='ready'){drawer(false);return}
 savePlace();state={section,client,record,chapter,query:''};updateAddress();drawer(false);render();window.scrollTo({top:0,behavior:'instant'})
}
const backButton=button('Назад',()=>window.history.back());backButton.className='sk-back';backButton.hidden=true;
$('.topbar .search-trigger').before(backButton);

function crumb(...parts){const e=node('div','pv-crumb');for(const [i,p] of parts.entries()){if(i)e.append(node('span','','›'));if(p[1]){let b=node('button','',p[0]);b.type='button';b.onclick=p[1];e.append(b)}else e.append(node('span','',p[0]))}return e}
function head(title,description,buttons=[],crumbs=[]){const h=node('header','pv-head'),l=node('div');if(crumbs.length)l.append(crumb(...crumbs));l.append(node('h1','',title),node('p','',description));h.append(l,actions(...buttons));root.append(h)}
function item(r){const b=node('button','pv-item');b.type='button';b.append(icon(r.type==='projects'?'folder':'file'));const t=node('span','pv-item-text');t.append(node('strong','',r.title),node('small','',r.archived?'В архиве':r.status||labels[r.type]||'Запись'));b.append(t,icon('arrow'));b.onclick=()=>go(state.section,state.client,r.id);return b}
function filter(r){return hasTerms(r.title+' '+(r.notes||''),searchTerms(state.query))}
function searchBar(onChange){const e=node('input','pv-search');e.type='search';e.placeholder='Поиск по названию…';e.setAttribute('aria-label','Поиск по названию');e.value=state.query;e.oninput=()=>{state.query=e.value;onChange()};return e}
function projectList(){if(desk.books&&Object.values(desk.books).some(x=>x.work))return workbench.directory();
 const projects=records.filter(x=>x.type==='projects'&&!x.archived);
 const create=button('Создать проект',()=>recordForm(null,'projects'),{primary:true,icon:'plus'});
 head('Проекты','',desk.priceProject?[button('Мои прайсы',atlas.goPrices),button('Кейсы',()=>go('cases')),create]:[create]);
 const toolbar=node('div','sk-tools'),list=node('div','sk-paper'),st=recordFilter(projects,'projects',draw),q=searchBar(draw);
 q.placeholder='Проект, заказчик или раздел';q.setAttribute('aria-label',q.placeholder);
 toolbar.append(q,st);savedNav.list(root);root.append(toolbar,list);
 function draw(){
  list.replaceChildren();
  const own=projects.filter(x=>!clients.some(c=>c.id===x.client));
  for(const c of [null,...clients]){
   const all=c?projects.filter(x=>x.client===c.id):own;
   const groupName=c?c.title:'Мои проекты';
   const found=new Map(all.map(x=>[x,collectionBook.matches(x,state.query)]));const shown=all.filter(x=>(!st.value||(x.status||'Не задан')===st.value)&&(found.get(x).length||filter(x)||filter(c||{title:groupName})||filter({title:[...chaptersFor(x).map(a=>a.label),...Object.values(guideBook[x.id]?.review||{}),...(guideBook[x.id]?.hypotheses||[]).flat()].join(' ')})));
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
     if(review)entry.append(node('p','dk-next',desk.books?.[r.id]?.next||review.action));
     const sub=node('div','sk-shortcuts'),chapters=collectionBook.chapters(r)||chaptersFor(r);
     const matches=found.get(r).length?found.get(r):state.query?chapters.filter(c=>filter({title:c.label})):[];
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
function clientPage(c){if(records.some(r=>r.client===c.id&&workbench.config(r)))return workbench.directory(c);if(collectionBook.client(c))return;head(c.title,'Проекты и общие материалы заказчика.',[button('Редактировать',()=>clientForm(c)),button('Создать проект',()=>recordForm(null,'projects',c.id),{primary:true,icon:'plus'})],[['Проекты',()=>go('projects')],[c.title]]);const l=node('div','pv-stack'),r=node('div','pv-stack'),layout=node('div','pv-body'),ps=box(node('h2','','Проекты')),list=node('div','pv-list');let all=records.filter(x=>x.type==='projects'&&!x.archived&&x.client===c.id);list.append(...all.map(item));if(!all.length)list.append(empty('Создайте первый проект'));ps.append(list);l.append(ps);let shared=box(node('h2','','Общие материалы'),node('p','pv-note',c.notes||'Пока ничего не добавлено.'),button('Изменить',()=>clientForm(c)));for(const source of c.sharedSources||[]){const e=box(node('h2','',source.title),node('p','pv-note',source.text||''));for(const url of source.urls||[]){try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol))continue;const a=node('a','pj-link',url);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';e.append(a,document.createElement('br'))}catch{}}shared.append(e)}r.append(shared);layout.append(l,r);root.append(layout)}
function detail(r){const c=clients.find(c=>c.id===r.client),isProject=r.type==='projects';const parent=r.details?.folders?'inbox':state.section;let crumbs=[[labels[parent]||parent,()=>go(parent)]];if(c&&state.section==='projects')crumbs.push([c.title,()=>go('projects',c.id)]);crumbs.push([r.title]);head(r.title,isProject?'Всё необходимое для этого проекта — в одном месте.':labels[r.details?.folders?parent:r.type]||'Запись',[button('Редактировать',()=>recordForm(r,r.type)),button(r.archived?'Восстановить':'В архив',async()=>{if(!await requireWriter())return;r.archived=!r.archived;go(r.archived?'archive':r.type);markDirty()}),...(isProject&&!r.archived?[button('Добавить раздел',()=>blockForm(r),{primary:true,icon:'plus'})]:[])],crumbs);let layout=node('div','pv-body'),left=node('div','pv-stack'),right=node('div','pv-stack');left.append(box(node('h2','','Обзор'),node('p','pv-note',r.notes||'Пока нет описания.')));if(isProject){for(const b of r.blocks){let top=node('div','pv-toolbar');top.append(node('h2','',b.title),button('Изменить',()=>blockForm(r,b)));left.append(box(top,node('p','pv-note',b.notes||'Пустой раздел.')))}if(!r.blocks.length)left.append(box(node('h2','','Разделы проекта'),empty('Добавляй только то, что нужно: задачи, материалы, воронки, страницы.'),button('Добавить раздел',()=>blockForm(r),{icon:'plus'})))}let meta=box(node('h2','','Информация'));for(const [k,v] of [['Раздел',labels[r.details?.folders?parent:r.type]||r.type],['Статус',r.archived?'В архиве':r.status||'Активна'],...(isProject?[['Заказчик',c?.title||'Не указан'],['Разделы',String(r.blocks.length)]]:[])]){let row=node('div','pv-stat');row.append(node('span','',k),node('b','',v));meta.append(row)}right.append(meta);if(c&&isProject)right.append(box(node('h2','','Общие материалы'),node('p','pv-note',c.notes||'Пока нет материалов.'),button('Открыть заказчика',()=>go('projects',c.id))));layout.append(left,right);root.append(layout)}
function readingShelf(type){
 head(labels[type],'',[button('Добавить',()=>recordForm(null,type),{icon:'plus'})]);
 const items=records.filter(r=>r.type===type&&!r.archived&&(!desk.design||!r.details?.folders)),list=node('div','sk-paper'),bar=node('div','sk-tools'),q=searchBar(draw),st=recordFilter(items,type,draw);
 q.placeholder=type==='cases'?'Найти кейс или результат':'Найти инструмент или решение';
 q.setAttribute('aria-label',q.placeholder);
 bar.append(q);if(type!=='solutions'||!desk.design)bar.append(st);root.append(bar,list);
 if(type==='cases'&&desk.cases){if(items.length&&items.every(i=>i.status==='На проверке'))list.before(node('p','fo-disclaimer','Все кейсы пока на проверке. Можно посмотреть страницы и скачать PDF каждого кейса.'));list.classList.add('at-gallery');bar.append(button('Мои прайсы',atlas.goPrices));const extra=node('div','at-pages');root.append(extra);const more=atlas.fold(extra,'Обложка и общая аналитика');more.ontoggle=()=>{if(more.open&&!extra.children.length)extra.append(atlas.picture(1,'Обложка',true),atlas.picture(10,'Сравнение четырёх вебинаров',true),atlas.picture(16,'Аналитика',true))}}
 function draw(){
  list.replaceChildren();
  for(const r of items.filter(x=>(filter(x)||filter({title:[(x.tags||[]).toString(),desk.caseTopics?.[x.id.split('-').at(-1)],desk.tagsByCase?.[x.id.split('-').at(-1)]].join(' ')}))&&(!st.value||st.value===(x.status||'Не задан')))){
   const b=node('button','sk-entry sk-shelf-row');b.type='button';
   const label=node('span','',r.title),hint=r.details?.folders?'Папки ChatGPT и связанные проекты':r.details?.tools?'Навыки, инструкции и резервные копии':(r.notes||'').split('\n')[0];
   const metric=desk.tagsByCase?.[r.id.split('-').at(-1)];
   if(metric)label.append(node('small','lb-metric',metric));
   else if(hint&&hint!==r.title)label.append(node('small','',hint));
   b.append(label,node('small','',r.status==='Не задан'?'':r.status),icon('arrow'));b.onclick=()=>go(type,null,r.id);list.append(type==='cases'?atlas.gallery(r,b):b)
  }
  if(type==='cases'&&!st.value)revision.portfolio(list,state.query);
  if(type==='solutions'&&!st.value){
   const recordsOnly=[...list.children];list.replaceChildren();collectionBook.cross(type,list,state.query);
   if(recordsOnly.length)list.append(node('h2','lb-title','Инструменты и идеи'),...recordsOnly)
  }
  if(!list.children.length)list.append(empty('Совпадений нет'))
 }
 draw()
}
function catalogList(type){
 const extra=records.filter(x=>!x.archived&&x.type===type);
 head(labels[type],'',[button('Добавить',()=>recordForm(null,type),{primary:true,icon:'plus'})]);
 const input=searchBar(draw),list=node('div','wk-hub');
 input.placeholder=type==='education'?'Курс, практика или тема':'Найти материал';input.setAttribute('aria-label',input.placeholder);
 root.append(input,list);draw();
 function draw(){
  const groups=new Map(),terms=searchTerms(input.value);list.replaceChildren();
  for(const [category,name,desc,id,k] of desk.catalog[type]){
   const target=records.find(r=>!r.archived&&(id==='@cases'?r.type==='cases':r.id===id));
   const special=desk.books?.[id]?.sections?.[k.split('-')[1]]?.special;
   const design=desk.design?.[special];
   const tab=design&&terms.length?design.tabs.findIndex(t=>library.matchesTab(t,design,terms)):-1;
   const words=design?[design.aliases,...design.tabs.map(library.tabWords)].join(' '):id==='@cases'?'Кейсы':target?titleFor(target):'';
   const alias=type==='education'&&id===desk.diary?'дневник марафон итоги теория 20 дней':k==='@prices'?'тариф стоимость цены прайс':'';
   if(!target||!hasTerms([category,name,desc,words,alias].join(' '),terms))continue;
   if(!groups.has(category)){
    const group=node('section','wk-hubgroup');group.append(node('h2','',category));groups.set(category,group);list.append(group)
   }
   const a=node('button','wk-hubitem'),copy=node('span');
   if(!groups.get(category).children[0].querySelector('svg'))groups.get(category).children[0].prepend(icon(type==='education'?(id===desk.diary?'calendar':k==='lessons'?'file':'cap'):(design?'lotus':category==='Для встречи'?'person':'file')));
   a.type='button';a.onclick=()=>folio.pick(type,k,id,()=>special?go('important-files',null,null,special+(tab>0?'-'+tab:'')):id==='@cases'?go('cases'):go(target.type,target.client||null,id,k));
   copy.append(node('strong','',tab>=0?name+' · '+design.tabs[tab].title:name),node('small','',desc));a.append(copy,icon('arrow'));groups.get(category).append(a)
  }
  const matches=extra.filter(filter);
  if(matches.length)list.prepend(box(node('h2','','Мои записи'),...matches.map(x=>recordListRow(x,draw))));
  if(!list.children.length)list.append(empty('Совпадений нет'))
 }
}
function generic(){let type=state.section;if(desk.design&&library.support(type))return;if(desk.catalog?.[type])return catalogList(type);if(type==='tasks'){head('Задачи','По всем проектам',[button('Добавить личную задачу',()=>recordForm(null,'tasks'))]);root.append(projectTasks());const personal=records.filter(x=>x.type==='tasks'&&!x.archived);if(personal.length)root.append(box(node('h2','','Личные задачи'),...personal.map(x=>recordListRow(x,render))));return}if(['cases','solutions'].includes(type))return readingShelf(type);head(labels[type]||'Задачи',descriptions[type]||'Рабочие записи.',type==='archive'?[]:[button('Добавить',()=>recordForm(null,type),{primary:true,icon:'plus'})]);const toolbar=node('div','pv-toolbar'),l=node('div','pv-list'),rows=records.filter(r=>type==='archive'?r.archived:r.type===type&&!r.archived),st=recordFilter(rows,type,draw);toolbar.append(searchBar(draw),st,button('Сбросить',()=>{state.query='';st.value='';render()}));root.append(box(toolbar,l));function draw(){l.replaceChildren();const a=rows.filter(r=>filter(r)&&(!st.value||(r.status||'Не задан')===st.value));l.append(node('p','pv-caption',a.length+' из '+rows.length),...a.map(r=>recordListRow(r,draw)));if(!a.length)l.append(empty('Нет подходящих записей.'))}draw()}
function render(){for(const b of nav.querySelectorAll('button')){const active=b.dataset.section===state.section;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}root.replaceChildren();if(dataState!=='ready'){head(labels[state.section]||'Проекты',dataState==='loading'?'Загрузка закрытой базы GitHub…':dataError);if(dataState==='error')root.append(box(actions(button('Повторить загрузку',loadWorkspace,{primary:true}),button('Войти / заменить ключ',async()=>{try{await sync.connect({replace:true});await loadWorkspace()}catch(e){dataError=e.message;render()}}))));return}library.clear();
 const r=records.find(x=>x.id===state.record);
 const art=library.where(r,state.chapter||'');
 if(art){document.body.classList.remove('project-open');library.design(...art);return}
 if(r){detail(r);if(!r.archived){savedNav.visit(r);const slot=root.querySelector('.pj-crumb,.pv-head .pv-actions');if(slot)slot.append(savedNav.pin(r));if(r.type==='profile'&&!r.details?.books||r.type==='projects'&&state.chapter==='@reading')readingTools()}return}let c=clients.find(x=>x.id===state.client);if(state.section==='projects'){if(c)clientPage(c);else projectList()}else generic()}

const currentFiles=(r,x)=>{
 if(!x||x.archived)return false;
 const mate=library.classify(r,x)?.related;
 if(mate&&!x.finalVersion)return currentFiles(r,mate);
 if(x.finalVersion)return true;
 if(x.status==='Архив'||/\/(?:RESTORE\.md|manifest\.json)$/i.test(x.url||''))return false;
 const lib=guideBook[r.id]?.library;
 if(!lib||!r.space)return true;
 const version=v=>normalizeQuery(v.title).match(/^(.*?)\bv(\d+)\b(.*)$/);
 const v=version(x);
 if(v&&r.space.materials.some(y=>{if(y.archived||y===x||y.topic!==x.topic)return false;const z=version(y);return z&&z[1]===v[1]&&z[3]===v[3]&&(+z[2]>+v[2]||y.finalVersion)}))return false;
 if(lib.history.includes(x.id))return false;
 if(x.url&&!lib.main.includes(x.id)&&r.space.materials.some(y=>y!==x&&y.url===x.url))return false;
 return true
};
function displayFile(r,x){return desk.books?.[r.id]?.labels?.[x.id]||guideBook[r.id]?.library?.names?.[x.id]||x.title}
function fileMark(r,x){
 if(x.finalVersion)return 'Итоговая версия';
 if(guideBook[r.id]?.library?.uncertain?.includes(x.id))return 'Сохранённая копия · дата версии неизвестна';
 if(!currentFiles(r,x))return 'История и исходники';
 return ''
}
function archiveButton(r){
 return button('История и исходники',()=>go('projects',r.client,r.id,'@versions'))
}
function normalizeQuery(s){return String(s||'').toLowerCase().replace(/ё/g,'е').replace(/(\d)[\u00a0\u202f ]+(?=\d{3}(?:\D|$))/g,'$1').replace(/[^а-яa-z0-9]+/g,' ').trim()}
function searchTerms(s){return normalizeQuery(s).split(' ').filter(x=>x&&!['и','в','на','для','по','у','из','с','мои','мой'].includes(x)).map(w=>{
 if(/^электрокардиог/.test(w))return 'экг';if(/^эхокардиог/.test(w))return 'эхокг';if(/^палитр/.test(w))return 'палитр';if(/^стикер/.test(w))return 'стикер';if(/^лись?ён/.test(w))return 'лисен';
 if(/^(аня|ане|ани|аней|анну|анны|анна|анн[еой]+)$/.test(w))return 'анн'
 if(/^(парвсы|прайс|праис|прасй|прайз)/.test(w))return 'прайс'
 if(/^питч/.test(w))return 'pitch';if(/^спикерфест/.test(w))return 'speakerfest';if(/^нотибот/.test(w))return 'notibot';if(/^елен(а|е|ы|у|ой)?$/.test(w))return 'елен';if(/^татьян/.test(w))return 'татьян';if(/^ирин[аеуыой]/.test(w))return 'ирин';if(/^магнит/.test(w))return 'магнит';if(/^гипотез/.test(w))return 'гипотез';if(/^нетворкинг/.test(w))return 'нетворкинг';if(/^эфир/.test(w))return 'эфир';return w.length>4?w.replace(/(иями|ами|ого|ями|ыми|ами|ах|ов|ей|ая|ия|ые|ый|ой|ам|ом|ям|ти|ы|а|е|и|у|я|ю)$/,''):w
})}
function nearWord(word,q){
 if(Math.abs(word.length-q.length)>1)return false;
 let i=0;while(i<word.length&&word[i]===q[i])i++;
 if(i===word.length)return true;
 if(word.length===q.length)return word.slice(i+1)===q.slice(i+1)||word[i]===q[i+1]&&word[i+1]===q[i]&&word.slice(i+2)===q.slice(i+2);
 return word.length>q.length?word.slice(i+1)===q.slice(i):word.slice(i)===q.slice(i+1)
}
const termCache=new Map();
function hasTerms(s,ts){
 if(!ts.length)return true;
 let raw=termCache.get(s);
 if(raw==null){raw=normalizeQuery(s).replace(/питч/g,'pitch').replace(/спикерфест/g,'speakerfest').replace(/нотибот/g,'notibot');
 if(termCache.size>18000)termCache.clear();termCache.set(s,raw)}
 return ts.every(t=>/^\d{3,}$/.test(t)?(' '+raw+' ').includes(' '+t+' '):t==='анн'?/(^| )(анн[а-я]*|ан[яеи]|аней)( |$)/.test(raw):raw.includes(t))
}
const savedNav=(()=>{
 const key='skazka-nav-v7';
 function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
 function change(r,mode){const v=read(),id=r.id;
 const ids=(v[mode]||[]).filter(k=>k!==id);
 if(mode==='recent'||!v[mode]?.includes(id))ids.unshift(id);
 v[mode]=ids.slice(0,mode==='recent'?7:60);
 try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}}
 function pin(r){const label=()=>read().pins?.includes(r.id)?'★ В избранном':'☆ В избранное';const b=button(label(),()=>{b.textContent=change(r,'pins')?label():'Хранилище недоступно';b.setAttribute('aria-pressed',String(!!read().pins?.includes(r.id)))});b.classList.add('v-pin');b.setAttribute('aria-pressed',String(!!read().pins?.includes(r.id)));return b}
 function list(host){
  const v=read(),box=node('div','v-shortlist');
  for(const [k,name] of [['pins','Избранное'],['recent','Недавно открывали']]){
   const rows=(v[k]||[]).map(id=>records.find(x=>x.id===id&&!x.archived)).filter(x=>x&&(k==='pins'||!v.pins?.includes(x.id)));
   if(!rows.length)continue;
   const wrap=node('div','v-memory');wrap.append(node('strong','',name));
   for(const r of rows.slice(0,5))wrap.append(button(titleFor(r),()=>go(r.type,r.client,r.id)));
   if(rows.length>5){const extra=node('details');extra.append(node('summary','','Ещё '+(rows.length-5)));for(const r of rows.slice(5))extra.append(button(titleFor(r),()=>go(r.type,r.client,r.id)));wrap.append(extra)}
   box.append(wrap)
  }
  if(box.children.length)host.append(box)
 }
 return {pin,list,visit:r=>change(r,'recent')}
})();
function projectTasks(){
 const all=records.filter(x=>x.type==='projects'&&!x.archived).flatMap(r=>r.space.tasks.filter(t=>!t.archived).map(t=>({r,t})));
 const area=node('section','v-tasks'),bar=node('div','v-memory'),holder=node('div','v-worklist'),q=node('input','pv-search');
 q.type='search';q.placeholder='Проект, задача или ответственный';q.setAttribute('aria-label',q.placeholder);
 const filters=node('div','lv-taskFilters'),project=node('select','lv-pick');
 project.setAttribute('aria-label','Фильтр по проекту');project.append(new Option('Все проекты',''));
 for(const r of new Set(all.map(x=>x.r)))project.append(new Option(titleFor(r),r.id));
 filters.append(q,project);project.onchange=()=>draw();
 let mode='Открытые';
 const owner=({r,t})=>r.space.team.find(a=>a.id===t.owner)?.title||r.space.team.find(a=>a.id===t.owner)?.name||t.owner||'';
 const match=({t},m)=>m==='Открытые'?!['Готово','Отложено'].includes(t.status):m==='Со сроком'?!!t.due&&!['Готово','Отложено'].includes(t.status):m===t.status;
 function draw(){
  holder.replaceChildren();bar.replaceChildren();
  const candidates=all.filter(x=>(!project.value||x.r.id===project.value)&&hasTerms([x.t.title,x.t.notes,owner(x),x.r.title,titleFor(x.r),clients.find(c=>c.id===x.r.client)?.title].join(' '),searchTerms(q.value)));
  for(const key of ['Открытые','В работе','Со сроком','Готово',...(all.some(x=>x.t.status==='Отложено')?['Отложено']:[])]){
   const b=button(key+' · '+candidates.filter(x=>match(x,key)).length,()=>{mode=key;draw()},{primary:mode===key});bar.append(b)
  }
  const lines=candidates.filter(x=>match(x,mode)).sort((a,b)=>(a.t.due||'9999').localeCompare(b.t.due||'9999')||Number(b.t.status==='В работе')-Number(a.t.status==='В работе'));
  const today=new Date();const day=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  let category;
  for(const x of lines){
   const {r,t}=x,open=!['Готово','Отложено'].includes(t.status),late=t.due&&t.due<day&&open;
   const group=t.due?(late?'Срок прошёл':open&&t.due===day?'Сегодня':'Со сроком'):t.status;
   if(category!==group&&mode==='Открытые'){holder.append(node('h2','lv-taskGroup',group));category=group}
   const b=button('',()=>window.openProjectItem(r,'tasks',t));b.className='v-task';b.replaceChildren();
   const stamp=t.due?.match(/^\d{4}-\d\d-\d\d$/)?new Date(t.due+'T12:00:00').toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric'}):t.due;
   b.append(node('small','',titleFor(r)),node('strong','',t.title),node('span',late?'lv-late':'',[owner(x),t.due||mode!=='Открытые'?t.status:'',stamp].filter(Boolean).join(' · ')),icon('arrow'));
   holder.append(b)
  }
  if(!lines.length)holder.append(empty('Нет задач по этому фильтру'))
 }
 q.oninput=draw;area.append(filters,bar,holder);draw();return area
}

function globalSearch(initial=''){
 const body=modal('Поиск по «Сказке»'),q=node('input','pv-search'),list=node('div','pv-list sk-jumps');
 q.type='search';q.setAttribute('aria-label','Поиск по разделам и записям');body.append(q,list);
 function draw(){
  list.replaceChildren();const raw=normalizeQuery(q.value),ts=searchTerms(raw),hits=[],seen=new Set();
  function dest(title,context,run){
   const el=node('button','sk-dest');el.type='button';el.append(node('span','',title),node('small','',context));el.onclick=()=>{close();run()};list.append(el)
  }
  if(!raw){
   const links=node('div','sk-dest-areas');for(const [id,title] of [['projects','Проекты'],['tasks','Задачи'],['profile','Обо мне'],['cases','Кейсы'],['solutions','Банк решений']])links.append(button(title,()=>{close();go(id)}));list.append(links);
   if(desk.priceProject)dest('Мои прайсы','Сравнение и PDF',atlas.goPrices);
   for(const [id,d] of Object.entries(desk.design||{}))dest(d.title,'Важные файлы',()=>go('important-files',null,null,id));
   const active=records.find(r=>r.type==='projects'&&r.id===state.record);
   if(active)for(const c of (collectionBook.chapters(active)||chaptersFor(active)))dest(c.label,titleFor(active),()=>jumpChapter(active,c.key));
   for(const r of records.filter(r=>!r.archived&&r.type==='projects'))dest(titleFor(r),clients.find(x=>x.id===r.client)?.title||'',()=>go(r.type,r.client,r.id));
   return
  }
  const exact=ts.length?ts:raw.split(' ');
  function add(title,ctx,words,run,bonus=0,key=''){
   const label=normalizeQuery(title),top=label+' '+ctx;
   let score=label===raw?100:hasTerms(label,exact)?75:hasTerms(top,exact)?54:hasTerms(top+' '+words,exact)?18:0;
   if(!score&&exact.length===1&&!/^\d+$/.test(exact[0])&&exact[0].length>=4&&label.split(' ').some(w=>nearWord(w,exact[0])))score=10;
   if(!score||key&&seen.has(key))return;if(key&&bonus>=0)seen.add(key);
   hits.push({title,ctx,run,score:score+bonus+(label===raw&&bonus>=0?240:0)})
  }
  library.designSearch(ts,add);
  const designOnly=/^(инки|инки фокс|inky|inky fox|стиль inky fox|общий дизайн)$/.test(raw);
  if(designOnly&&hits.length){
   for(const h of hits.filter(h=>h.title===desk.design[raw==='общий дизайн'?'general-design':'inky-fox']?.title)){
    const visible=records.filter(r=>!r.archived&&desk.books?.[r.id]?.sections?.some(t=>t.special&&t.title===h.title));
    dest(h.title,[h.ctx,...visible.map(titleFor)].join(' · '),h.run)
   }
   if(list.children.length)return
  }
  folio.find(ts,add,q.value);
  for(const [id,name] of sections)if(!['home','grimoire'].includes(id))add(name,'Раздел',id==='cases'?'портфолио работы примеры кейс':'',()=>go(id),25);
  if(desk.priceProject)add('Мои прайсы','Общий · для экспертов · партнёрский','прайс цены стоимость тариф предложения прайс PDF эксперты Аня Ани анны партнёрский общий услуги '+desk.services.join(' ')+' '+desk.prices.flatMap(x=>x[2].flatMap(v=>[v*1000,v+' 000'])).join(' '),atlas.goPrices,ts.some(t=>/^(прайс|цен|стоимост)/.test(t))?105:10);
  for(const r of records.filter(x=>!x.archived)){
   const who=clients.find(x=>x.id===r.client)?.title||'',label=titleFor(r),ctx=label+' · '+(who||labels[r.type]||''),g=guideBook[r.id]||{};
   add(label,who||labels[r.details?.folders?'inbox':r.type], [r.title,r.tags,r.notes,g.summary,...Object.values(g.review||{})].join(' '),()=>go(r.details?.folders?'inbox':r.type,r.client,r.id),3);
   for(const [i,[title,parts]] of (desk.profileTopics?.[r.id]||[]).entries()){
    const notes=(r.notes||'').split(/\n\n+/);
    add(title,'Обо мне · '+r.title,parts.map(n=>notes[n]).join(' '),()=>go('profile',null,r.id,'part-'+i),24)
   }
   if(r.details?.tools) {
    for(const x of r.links||[])if(x.url.endsWith('/launch-architect.zip'))add(x.title,r.title,'запуск',()=>go('solutions',null,r.id,'tool-launch'),17);
    add('Конспекты уроков','Мои обучения','инструкция GPT конспекты без воды',()=>go('solutions',null,r.id,'lessons'),22);
    for(const t of r.details.tools)add(t.title,r.title,t.notes,()=>go('solutions',null,r.id,'tool-'+t.name),14)
   }
   if(r.details?.folders)for(const f of r.details.folders)add(f.title,'Папки ChatGPT',f.note,()=>go('inbox',null,r.id,f.id),2);
   const d=r.details?.dossier;
   if(d){
    add('Моя распаковка','Обо мне','распаковка профессия навыки опыт',()=>go('profile',null,r.id),21);
    add('Моя распаковка с Аней','Обо мне · Партнёрство','выводы разговор совместная работа',()=>go('profile',null,r.id,'partner'),36);
    for(const [title,detail] of d.sections)add(title,'Распаковка · С Аней',detail,()=>go('profile',null,r.id,'partner'));
    add('Весь сохранённый диалог с Аней',label,'весь диалог с Аней переписка разговор 20 декабря '+d.transcript,()=>go('profile',null,r.id,'full'));
    add('Мои навыки',label,'Все навыки '+d.sourceProfile,()=>go('profile',null,r.id,'ability'),42)
   }
   if(r.type!=='projects')continue;
   workbench.index(r,ctx,add);collectionBook.index(r,ctx,add,ts);
   const m=r.space;
   for(const [kind,name] of [['tasks','Задача'],['questions','Вопрос'],['ideas','Идея']])for(const x of m[kind]||[])if(!x.archived)add(x.title,name+' · '+ctx,x.notes,()=>window.openProjectItem(r,kind,x));
   const map=new Map(chaptersFor(r).map(x=>[x.key,x.label]));
   for(const t of [...m.topics,...m.custom]){
    if(desk.books?.[r.id]?.topicsTo?.[t.id]!=null)continue;
    const title=map.get(t.id)||t.title;
    add(title,ctx,[t.title,t.notes,t.presentation?.summary].join(' '),()=>jumpChapter(r,t.id),map.has(t.id)?9:0)
   }
   if(m.reading)add(m.reading.title,ctx,m.reading.sections.map(x=>x.text).join(' '),()=>jumpChapter(r,'@reading'),6);
   for(const b of m.boards||[])add(b.title,'Доска · '+ctx,b.nodes.map(x=>x.title+' '+x.notes).join(' '),()=>go('projects',r.client,r.id,'board'),4);
   const pages=new Map((m.pageDirectory?.groups||[]).flatMap(g=>g.items.map(a=>[a.materialId,a])));
   for(const source of [false,true])for(const x of (source?m.sources:m.materials)){
    if(x.archived)continue;
    if(source&&library.classify(r,x)?.related&&(!x.text||hasTerms([x.title,x.url].join(' '),ts)))continue;
    const a=pages.get(x.id),main=currentFiles(r,x);
    add(displayFile(r,x),(main?x.finalVersion?'Итог · ':'Материал · ':'История · ')+ctx,[x.title,x.notes,x.text,x.presentation?.summary,a?.keywords,a?.summary,x.url].join(' '),()=>window.SkazkaOpenMaterial(r.id,x.id,source),main?(x.finalVersion?14:0):-110,x.url||'')
   }
  }
  folio.excerptIndex(ts,add,q.value);
  hits.sort((a,b)=>b.score-a.score);
  const unique=new Set(),ranked=hits.filter(x=>{const key=normalizeQuery(x.title)+'|'+normalizeQuery(x.ctx);if(unique.has(key))return false;unique.add(key);return true});
  const old=ranked.filter(x=>x.score<=0),primary=ranked.filter(x=>x.score>0);
  let count=0;
  function show(rows){const page=rows.slice(count,count+25);count+=page.length;for(const x of page)dest(x.title,x.ctx,x.run);if(count<rows.length){const more=button('Показать ещё · '+(rows.length-count),()=>{more.remove();show(rows)});list.append(more)}}
  show(primary);
  if(old.length){const more=button('Искать в истории и исходниках · '+old.length,()=>{more.remove();for(const x of old)dest(x.title,x.ctx,x.run)});list.append(more)}
  if(!hits.length)list.append(empty('Совпадений нет. Попробуй название или часть слова.'))
 }
 if(desk.edition&&!folio.ready())folio.load().then(()=>{if(q.isConnected&&q.value)q.dispatchEvent(new Event('input'))}).catch(()=>{});
 q.oninput=draw;q.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('button')?.focus()}if(e.key==='Enter'){const t=list.querySelector('button');if(t){e.preventDefault();t.click()}}};list.onkeydown=e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const links=Array.from(list.querySelectorAll('button'));(links[links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)]||q).focus()};q.value=initial;draw();q.focus()
}
function worlds(){const b=modal('Миры');b.append(actions(button('Тысяча осеней',()=>{setTheme('04');close()}),button('Поднебесная',()=>{setTheme('01');close()})))}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-section],button[data-action]');if(!b)return;if(b.dataset.section){go(b.dataset.section);return}drawer(false);switch(b.dataset.action){case 'search':globalSearch();break;case 'task':recordForm(null,'tasks');break;case 'worlds':worlds();break;case 'settings':{const v=modal('Настройки');v.append(node('p','','Единый ключ SKAZKA для всех разделов и Гримуара. Для сохранения требуется Contents: Read and write. Запомненный ключ действует в этом браузере.'),button('Миры',worlds),button('Заменить ключ',async()=>{close();try{await sync.connect({replace:true});saveError='';saveAuthError=false;markDirty()}catch{}}),button('Выйти из SKAZKA',()=>{if(dirty||busy){alert('Сначала сохрани изменения или скачай черновик.');return}sync.forgetAll();close();location.reload()}));break}case 'help':modal('Справка').append(node('p','','Записи загружаются из закрытого GitHub. После изменений дождитесь статуса «сохранено». При ошибке скачайте черновик и повторите запись.'));break;case 'notifications':modal('Задачи проектов').append(projectTasks());break}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.documentElement.classList.contains('drawer-open'))drawer(false,true);if((e.ctrlKey||e.metaKey)&&(e.code==='KeyK'||e.key.toLowerCase()==='k')){e.preventDefault();globalSearch()}});
render();

async function loadWorkspace(){dataState='loading';dataError='';render();try{if(!sync.hasReader())await sync.connect();const payload=await window.SkazkaData.load(msg=>{const n=document.querySelector('.preview-notice span');if(n)n.textContent=msg});clients=payload.clients;records=payload.records;originalRecords=payload.initial||new Map();guideBook=payload.index?.readingGuide||{};desk=payload.index?.desk||{};baseline.clear();for(const x of snapshot())baseline.set(syncKey(x.kind,x.value.id),x.value);dataState='ready';const q=new URLSearchParams(location.search);restorePlace();syncStatus();folio.init(q);if(q.get('new')==='1'&&!['archive','home','grimoire'].includes(state.section))recordForm(null,state.section);if(q.get('search')==='1')globalSearch();const origin=records.find(x=>x.id===state.record);const item=origin?.space?.[state.chapter]?.find?.(x=>x.id===q.get('entry'));if(item&&['tasks','questions'].includes(state.chapter))window.openProjectItem(origin,state.chapter,item)}catch(e){dataState='error';const n=document.querySelector('.preview-notice span');if(n)n.textContent='Не удалось подключиться';dataError=e.message||'Не удалось загрузить закрытую базу.';render()}}
const requested=new URLSearchParams(location.search).get('section');if(requested&&sections.some(x=>x[0]===requested)&&!['home','grimoire'].includes(requested))state.section=requested;
loadWorkspace();

function readingTools(){
 const host=root.querySelector('.dk-page,.pf-article,.sk-article');if(!host||host.querySelector('.lb-sub'))return;
 const bar=node('div','v-memory v-read'),q=node('input','pv-search'),count=node('small'),next=button('Далее',()=>step(1));
 q.type='search';q.placeholder='Найти в записи';q.setAttribute('aria-label',q.placeholder);
 let rows=[],at=0;
 function step(dir){
  rows[at]?.classList.remove('v-match');
  if(!rows.length)return;
  at=(at+dir+rows.length)%rows.length;
  const el=rows[at];el.classList.add('v-match');
  for(let p=el;p&&p!==host;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
  el.scrollIntoView({block:'center'});count.textContent=(at+1)+' / '+rows.length
 }
 q.oninput=()=>{rows[at]?.classList.remove('v-match');const v=q.value.trim();rows=v?[...host.querySelectorAll('p,li,h2,h3,summary')].filter(el=>hasTerms(el.textContent,searchTerms(v))):[];at=0;count.textContent=v?'Найдено · '+rows.length:'';if(rows.length)step(0)};
 q.onkeydown=e=>{if(e.key==='Enter')step(e.shiftKey?-1:1)};
 const toggle=button('Свернуть всё',()=>{const all=[...host.querySelectorAll('details')],open=!all.some(d=>d.open);for(const d of all)d.open=open;toggle.textContent=open?'Свернуть всё':'Развернуть всё'});
 bar.append(q,count,next);if(host.querySelector('details'))bar.append(toggle);
 const copy=button('Копировать',async()=>{try{const clone=host.cloneNode(true);for(const el of clone.querySelectorAll('button,nav,.v-read,details:not([open])'))el.remove();const lines=[...clone.querySelectorAll('summary,h2,h3,p,li')].filter(t=>!t.closest('summary')||t.tagName==='SUMMARY').map(t=>t.textContent.trim()).filter(Boolean);if(!lines.length)throw Error();await navigator.clipboard.writeText(lines.join('\n\n'));copy.textContent='Скопировано'}catch{copy.textContent='Выдели текст вручную'}setTimeout(()=>copy.textContent='Копировать',2500)});
 bar.append(copy);
 if(host.classList.contains('dk-page')){
  const nav=host.querySelector('.dk-anchor');nav?.after(bar);bar.classList.add('lv-readtools');count.hidden=true;next.hidden=true;
  q.addEventListener('input',()=>{count.hidden=!q.value;next.hidden=!q.value});return
 }
 host.prepend(bar)
}

'use strict';
(()=>{
const oldDetail=detail, oldGeneric=generic, oldList=projectList, oldClient=clientPage;
const norm=s=>String(s||'').toLocaleLowerCase('ru').replaceAll('ё','е');
const matches=(s,q)=>norm(q).trim().split(/\s+/).every(w=>norm(s).includes(w));
const current=id=>records.find(r=>r.id===id&&!r.archived);
const list=()=>records.filter(r=>r.type==='projects'&&!r.archived);
const wrap=(cls,...items)=>{const el=node('div','rd-'+cls);el.append(...items);return el};
const btn=(label,fn)=>{const b=button(label,fn);b.className='rd-btn';return b};
const entry=(r,ch='')=>go(r.type,r.client||null,r.id,ch);
const memory=new Map();
const query=(hint,run)=>{const q=node('input','rd-search');q.type='search';q.placeholder=hint;q.setAttribute('aria-label',hint);q.value=state.query||'';q.oninput=()=>{state.query=q.value;run(q.value)};return q};
function directory(c){
 document.body.classList.remove('project-open');
 const el=wrap('page'),grid=wrap('grid'),total=node('span','rd-meta');
 head(c?.title||'Проекты',c?.notes||'Заказчики и рабочие материалы',[btn('Создать проект',()=>recordForm(null,'projects',c?.id||null)),c?btn('Изменить заказчика',()=>clientForm(c)):btn('Добавить заказчика',()=>clientForm(null))],c?[['Проекты',()=>go('projects')],[c.title]]:[]);
 const show=q=>{
  grid.replaceChildren();let count=0;
  for(const owner of c?[c]:[...clients,null]){
   const rows=list().filter(r=>(r.client||null)===(owner?.id||null));
   const found=rows.filter(r=>matches([owner?.title,owner?.notes,r.title,r.notes,...(r.blocks||[]).flatMap(x=>[x.title,x.notes])].join(' '),q));
   if(!found.length&&(!owner||q.trim()||c))continue;
   const box=wrap('card'),top=wrap('row');
   if(owner&&!c)top.append(btn(owner.title,()=>go('projects',owner.id)));else top.append(node('strong','',c?'Проекты':'Без заказчика'));
   top.append(node('small','rd-meta',String(found.length)));box.append(top);
   for(const r of found){
    const b=btn(r.title,()=>entry(r));b.classList.add('rd-item');
    b.append(node('small','',r.notes?.slice(0,125)||'Открыть проект'));box.append(b);count++
   }
   grid.append(box)
  }
  total.textContent='Найдено проектов · '+count;
  if(!count)grid.append(node('p','','Здесь пока нет подходящих проектов.'))
 };
 el.append(wrap('tools',query('Заказчик, проект или фраза из материалов',show),total),grid);root.append(el);show(state.query||'')
}
function rich(host,txt){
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
  if(line.includes(' → ')&&!line.includes('http')&&line.length<225&&line.split(' → ').length>=3){
   const steps=wrap('steps');for(const word of line.split(' → '))steps.append(node('span','',word));host.append(steps);continue
  }
  if(/^Собрать стратегию → https:\/\/t\.me\//.test(line)){
   const a=node('a','rd-btn',line.split(' → ')[0]);a.href=line.split(' → ')[1];a.target='_blank';a.rel='noopener noreferrer';host.append(a);continue
  }
  const p=node(/^#+ /.test(line)?'h3':'p','',line.replace(/^#+ /,'').replaceAll('**','').replaceAll('`',''));host.append(p)
 }
}
function media(host,file){
 const status=node('small','rd-meta'),result=wrap('asset');
 const get=btn(file.mime==='application/pdf'?'Открыть PDF':file.mime==='image/webp'?'Показать изображение':'Загрузить оригинал',async()=>{
  get.disabled=true;
  try{
   const bytes=[];
   for(let i=0;i<file.paths.length;i++){
    status.textContent='Загрузка · '+(i+1)+' / '+file.paths.length;
    const p=file.paths[i];if(!/^materials\/sk-media\/f\d+(-\d+)?\.txt$/.test(p))throw Error();
    bytes.push(Uint8Array.from(atob(await sync.readText(p)),c=>c.charCodeAt(0)))
   }
   const blob=new Blob(bytes,{type:file.mime});if(blob.size!==file.size)throw Error();
   if(!host.isConnected)return;
   const url=URL.createObjectURL(blob),link=node('a','rd-btn','Скачать оригинал');link.href=url;link.download=file.name;
   result.append(link);get.hidden=true;status.textContent=file.name;
   if(['image/webp','application/pdf'].includes(file.mime)){
    const view=node(file.mime==='image/webp'?'img':'iframe');view.title=file.name;view.alt=file.name;view.src=url;result.append(view)
   }
   const watch=new MutationObserver(()=>{if(!host.isConnected){URL.revokeObjectURL(url);watch.disconnect()}});watch.observe(root,{childList:true,subtree:true})
  }catch{get.disabled=false;status.textContent='Не удалось открыть файл. Проверьте доступ и повторите.'}
 });
 host.append(wrap('tools',get,status),result)
}
function readRoom(r){
 document.body.classList.remove('project-open');
 const profile=r.type==='profile',owner=clients.find(c=>c.id===r.client),el=wrap('page'),tabs=wrap('tabs'),rows=wrap('rows'),tools=wrap('tools');
 const groups=[...new Set(r.blocks.map(b=>b.group||'Заметки'))],key=state.chapter||'',index=groups.findIndex((g,i)=>'rd-'+i===key),memo=r.id+'/'+key;
 const open=memory.get(memo)||new Set([r.blocks.find(b=>index<0||(b.group||'Заметки')===groups[index])?.id]);
 memory.set(memo,open);
 const links=profile?[['Обо мне']]:[['Проекты',()=>go('projects')],...(owner?[[owner.title,()=>go('projects',owner.id)]]:[]),[r.title]];
 head(r.title,r.notes,[btn('Редактировать',()=>recordForm(r,r.type)),btn('Добавить запись',()=>blockForm(r)),btn(profile?'Все записи':'Рабочий стол',()=>profile?go('profile',null,null,'classic'):entry(r,'classic'))],links);
 const all=btn('Все',()=>entry(r));tabs.append(all);all.setAttribute('aria-pressed',String(index<0));
 groups.forEach((g,i)=>{const b=btn(g,()=>entry(r,'rd-'+i));b.setAttribute('aria-pressed',String(index===i));tabs.append(b)});
 const items=[];
 for(const block of r.blocks){
  const d=node('details','rd-fold'),s=node('summary'),body=wrap('body');
  s.append(node('span','rd-meta',block.group||'Заметки'),node('strong','',block.title));d.append(s,body);
  d.open=open.has(block.id);d.ontoggle=()=>{if(state.query?.trim())return;if(d.open)open.add(block.id);else open.delete(block.id)};
  rich(body,block.notes||'');
  if(block.file)media(body,block.file);
  if(block.source)body.append(node('small','rd-meta','Источник · '+block.source));
  const copy=btn('Копировать',async()=>{try{await navigator.clipboard.writeText(block.notes);copy.textContent='Скопировано'}catch{const area=node('textarea');area.value=block.notes;body.append(area);area.select()}});
  body.append(wrap('tools',copy,btn('Изменить',()=>blockForm(r,block))));
  items.push({block,d});rows.append(d)
 }
 const info=node('small','rd-meta');
 const show=q=>{let n=0;for(const {block:b,d} of items){
  d.hidden=q.trim()?!matches([b.group,b.title,b.notes,b.source].join(' '),q):index>=0&&(b.group||'Заметки')!==groups[index];
  if(!d.hidden)n++;
  if(q.trim())d.open=!d.hidden&&n===1;
  else if(!d.hidden)d.open=open.has(b.id);
 }info.textContent=n?'Материалов · '+n:'Совпадений нет'};
 tools.append(query('Поиск по всем темам',show),info);
 for(const [t,v] of [['Развернуть всё',true],['Свернуть всё',false]])tools.append(btn(t,()=>{for(const {d} of items)if(!d.hidden)d.open=v}));
 el.append(tabs,tools,rows);show(state.query||'');
 const more=wrap('tools');
 if(!profile)for(const [t,k] of [['Задачи','tasks'],['Доска','board'],['Решения','questions'],['История','history']])more.append(btn(t,()=>entry(r,k)));
 for(const id of r.related||[]){const other=current(id);if(other)more.append(btn('↗ '+other.title,()=>entry(other)))}
 if(more.childElementCount)el.append(more);
 root.append(el)
}
const active=()=>list().some(r=>r.id.startsWith('sk-'));
projectList=function(){return active()?directory(null):oldList()};
clientPage=function(c){return active()?directory(c):oldClient(c)};
generic=function(){const me=current('sk-me');if(state.section==='profile'&&me&&!state.chapter)return readRoom(me);return oldGeneric()};
detail=function(r){
 if(!r.id.startsWith('sk-')||r.archived)return oldDetail(r);
 if(!state.chapter||state.chapter.startsWith('rd-'))return readRoom(r);
 if(r.type==='profile'&&state.chapter==='classic'){oldGeneric()}else oldDetail(r);
 const back=btn('← Вернуться к итогам',()=>entry(r));root.prepend(back)
};
const oldSearch=globalSearch;
globalSearch=function(initial=''){
 oldSearch(initial);
 const input=formBody.querySelector('input'),dest=formBody.querySelector('.pv-list');
 if(!input||!dest)return;
 const find=()=>{
  dest.querySelectorAll('.rd-hit').forEach(b=>b.remove());
  const q=input.value.trim();if(!q)return;
  let count=0;
  for(const r of records){
   if(r.archived||!r.id.startsWith('sk-'))continue;
   for(const b of r.blocks||[]){
    if(!matches([r.title,b.group,b.title,b.notes].join(' '),q))continue;
    const hit=btn(r.title+' · '+b.title,()=>{
     close();entry(r);
     const d=root.querySelectorAll('.rd-fold')[r.blocks.indexOf(b)];
     if(d){d.open=true;d.scrollIntoView({block:'center'})}
    });hit.classList.add('rd-hit');dest.prepend(hit);
    if(++count>=12)return
   }
  }
 };
 input.addEventListener('input',find);find()
};
if(dataState==='ready')render()
})();
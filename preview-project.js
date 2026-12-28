
'use strict';
(function(){
const oldDetail=detail, oldRender=render;
const modules=[['overview','Обзор','home'],['slides','Презентация для команды','file'],['board','Доска','layers'],['topics','Темы','folder'],['tasks','Задачи','target'],['questions','Вопросы и решения','help'],['team','Команда','person'],['materials','Материалы','book'],['ideas','Банк идей','bookmark'],['dates','Сроки','calendar'],['history','История','clock']];
const names=Object.fromEntries(modules.map(x=>[x[0],x[1]]));
let p=null, tab='overview', pane, taskMode='list', taskTopic='', taskFilters={query:'',owner:'',status:''}, selectedTopic='',materialTopic='', slide=0, boardIndex=0, scale=1, connecting=false, firstNode=null, undo=[];
const status=['Не начали','В работе','На проверке','Готово','Отложено'];
const opt=a=>a.map(v=>[v,v]), sel=(name,label,value,options)=>({name,label,value,options});
function model(r){if(!r.space){r.space={goal:r.notes||'',focus:'',principle:'',topics:[],tasks:[],questions:[],team:[],materials:[],ideas:[],slides:[],sources:[],history:[],custom:[],boards:[{id:uid(),title:'Общая доска',nodes:[],links:[]}]};if(r.id==='p1'){const m=r.space;m.goal='Собрать рабочие материалы и согласовать следующий шаг';m.focus='Подготовить структуру проекта';m.principle='Всё важное доступно в одном месте';m.topics=[{id:'t1',title:'Подготовка',notes:'Исходные материалы и план.'},{id:'t2',title:'Реализация',notes:'Страницы, настройки и проверка.'}];m.team=[{id:'u1',title:'Участник А',notes:'Координация проекта'},{id:'u2',title:'Участник Б',notes:'Технические задачи'}];m.tasks=[{id:'k1',title:'Собрать исходные материалы',notes:'Проверить список файлов',topic:'t1',owner:'u1',status:'В работе',due:'',steps:'Собрать ссылки',archived:false},{id:'k2',title:'Подготовить первый макет',notes:'',topic:'t2',owner:'u2',status:'Не начали',due:'',steps:'',archived:false}];m.questions=[{id:'q1',title:'Какой результат считаем готовым?',notes:'',status:'Открыт',topic:'t1'}];m.slides=[{id:'s1',title:'Рабочий план проекта',notes:'Согласовать цель.\nПодготовить материалы.\nПроверить результат.'},{id:'s2',title:'Следующие шаги',notes:'Определить задачи и ответственных.'}];m.boards[0].nodes=[{id:'n1',title:'Старт',notes:'Исходные данные',x:36,y:40},{id:'n2',title:'Подготовка',notes:'Материалы и план',x:320,y:40},{id:'n3',title:'Проверка',notes:'Согласование результата',x:320,y:230}];m.boards[0].links=[['n1','n2'],['n2','n3']];m.sources=[{id:'src1',title:'Пример исходного документа',text:'Исходный текст сохраняется полностью. Этот документ связан с подготовкой и задачами.',url:'',tabs:['materials','topics','tasks'],files:[],created:new Date().toISOString()}]}}if(r.blocks?.length){for(const x of r.blocks){if(!r.space.custom.some(c=>c.id===x.id))r.space.custom.push({id:x.id,title:x.title,notes:x.notes||''})}}if(!Array.isArray(r.space.boards)||!r.space.boards.length)r.space.boards=[{id:r.id+'-general-board',title:'Общая доска',nodes:[],links:[]}];return r.space}
const M=()=>model(p);
const log=t=>{M().history.unshift({title:t,time:new Date().toLocaleString('ru-RU')});markDirty()};
const change=t=>{slide=0;connecting=false;firstNode=null;go('projects',p.client||null,p.id,t==='topics'&&selectedTopic?selectedTopic:t)};
const activeTasks=()=>M().tasks.filter(t=>!t.archived);
const titleOf=(arr,id)=>arr.find(x=>x.id===id)?.title||'Не указано';
const topicOpts=()=>[['','Без темы'],...M().topics.map(t=>[t.id,t.title])];
const ownerOpts=()=>[['','Не назначен'],...M().team.map(t=>[t.id,t.title])];
const safeURL=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}};
function privateTextPath(url){const prefix='https://github.com/julskazka/rs-0817-data/blob/main/';if(typeof url!=='string'||!url.startsWith(prefix))return null;try{const segments=url.slice(prefix.length).split('/').map(decodeURIComponent);if(segments.some(x=>!x||x==='.'||x==='..'||/[\/\\?#%\u0000-\u001f\u007f]/.test(x)))return null;const path=segments.join('/');return /\.(?:txt|md)$/i.test(path)?path:null}catch{return null}}
function linkedRecord(url){try{const u=new URL(url);if(u.origin!=='https://julskazka.github.io'||u.pathname!=='/rs-0817-ui/preview-inner.html')return null;const r=records.find(x=>x.id===u.searchParams.get('record')&&!x.archived);return r||null}catch{return null}}
function link(url,label){const path=privateTextPath(url);if(path){const b=node('button','pj-link pj-link-internal',label||'Открыть в библиотеке');b.type='button';b.onclick=()=>openPrivateText(path,label||'Документ');return b}const r=linkedRecord(url);if(r){const b=node('button','pj-link pj-link-internal',label||'Перейти');b.type='button';b.onclick=()=>{close();go(r.type,r.client||null,r.id)};return b}const a=node('a','pj-link',label||url);a.href=safeURL(url)||'#';a.target='_blank';a.rel='noopener noreferrer';return a}
window.SkazkaReadText=openPrivateText;window.SkazkaDocument=documentView;
function openPrivateText(path,title){const b=modal(title);b.classList.add('pj-source-modal');const card=box(node('h2','','Документ внутри библиотеки')),info=node('p','pv-caption','Открываем исходный файл…');card.append(info);b.append(card);window.SkazkaData.readText(path).then(raw=>{info.remove();card.append(documentView(raw,path))}).catch(e=>{info.textContent='Не удалось открыть: '+e.message})}
function readable(value){const wrap=node('div','pj-readable'),lines=String(value||'Пока нет описания.').split(/\r?\n/);let paragraph=[],list=null;function flush(){if(paragraph.length){wrap.append(node('p','',paragraph.join('\n')));paragraph=[]}list=null}for(const line of lines){let v=line.trim();if(!v){flush();continue}if(/^#{1,3}\s+/.test(v)){flush();wrap.append(node('h3','',v.replace(/^#{1,3}\s+/,'')));continue}const numbered=v.match(/^\d+[.)]\s+(.+)/),bullet=v.match(/^[-•]\s+(.+)/);if(numbered||bullet){if(paragraph.length)flush();const tag=numbered?'ol':'ul';if(!list||list.tagName!==tag.toUpperCase()){list=node(tag);wrap.append(list)}list.append(node('li','',(numbered||bullet)[1]));continue}if(list)flush();if(v.length>420&&typeof Intl.Segmenter==='function'){const parts=[...new Intl.Segmenter('ru',{granularity:'sentence'}).segment(v)].map(x=>x.segment.trim()).filter(Boolean);if(parts.length>2){flush();for(let i=0;i<parts.length;i+=2)wrap.append(node('p','',parts.slice(i,i+2).join(' ')));continue}}paragraph.push(v)}flush();return wrap}
function card(title,desc,...buttons){let e=box(node('h2','',title),readable(desc));e.classList.add('pj-card');if(buttons.length)e.append(actions(...buttons));return e}
function grid(cls,...children){let e=node('div',cls);e.append(...children);return e}


const workflowStates=['Не задан','Не начали','В работе','На проверке','Готово','Отложено'];
const sourceStates=['Не разобран','В работе','На проверке','Разобран','Отложено'];
function entryState(kind,row){return row?.[kind==='sources'?'workflowStatus':'status']||(kind==='questions'?'Открыт':kind==='sources'?'Не разобран':kind==='tasks'?'Не начали':'Не задан')}
const stateOptions=(kind,row)=>[...new Set([...(kind==='questions'?['Открыт','В работе','Решён','Отложен']:kind==='sources'?sourceStates:kind==='tasks'?status:workflowStates),entryState(kind,row)].filter(Boolean))];
function stateSelect(kind,row,refresh=render){const e=node('select','pj-task-status');const current=entryState(kind,row);for(const v of stateOptions(kind,row)){const o=node('option','',v);o.value=v;e.append(o)}e.value=current;e.dataset.tone=tone(current);e.setAttribute('aria-label','Статус: '+row.title);e.onchange=async()=>{const v=e.value;if(!await requireWriter()){e.value=current;return}const k=kind==='sources'?'workflowStatus':'status';row[k]=v;log('Статус: '+row.title+' · '+current+' → '+v);refresh()};return e}
function statusFilter(kind,rows){const e=node('select');e.setAttribute('aria-label','Фильтр по статусу');for(const v of ['',...new Set([...stateOptions(kind),...rows.map(x=>entryState(kind,x))])]){const o=node('option','',v||'Все статусы');o.value=v;e.append(o)}return e}

function tone(value){return /останов|открыт|провер|не начали|не согласован|ожида/i.test(value||'')?'warning':/готово|решён|согласован|реализован|разобран|завершён/i.test(value||'')&&!/не разобран/i.test(value||'')?'success':/в работе/i.test(value||'')?'active':/отлож/i.test(value||'')?'idea':'neutral'}
function tagged(label){const x=node('span','pv-tag pj-status',label||'Запись');x.dataset.tone=tone(label);return x}
function panel(title,content,kind='neutral'){const b=box(node('h2','',title),content);b.classList.add('pj-accent');b.dataset.tone=kind;return b}
function infoSection(title,value){const e=node('section','pj-info-section');e.append(node('h3','',title),typeof value==='string'?readable(value):value);return e}
function compactText(text){const t=String(text||'').trim();if(!t)return 'Текст пока не добавлен.';if(t.length<=260)return t;let cut=t.lastIndexOf(' ',240);return t.slice(0,cut>120?cut:240)+'…'}
function localLinks(value){const wrap=node('div','pj-inline-links'),urls=[...new Set(String(value||'').match(/https?:\/\/[^\s<>"«»]+/g)||[])];for(let u of urls){u=u.replace(/[.,;:!?)}]+$/,'');if(safeURL(u))wrap.append(link(u,u.includes('t.me/')?'Открыть Telegram':u.includes('docs.google.com')?'Открыть Google-документ':'Открыть ссылку'))}return wrap}
function sourceSummary(s){const o=s.presentation||{};return o.summary||compactText(s.text)}
function sourceDetail(s){const o=s.presentation||{},w=node('div','pj-source-detail'),meta=node('div','pj-source-meta');meta.append(tagged(o.status||'Источник'),node('span','',o.kind||'Рабочая запись'),node('span','',s.created?new Date(s.created).toLocaleDateString('ru-RU'):''));w.append(meta,infoSection('Статус обработки',stateSelect('sources',s,()=>{close();render()})),infoSection('Суть',o.summary||compactText(s.text)));
const points=o.points?.length?o.points:(typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('ru',{granularity:'sentence'}).segment(String(s.text||''))].map(x=>x.segment.trim()).filter(Boolean):String(s.text||'').split(/\n+/).filter(Boolean));if(points.length){const l=node('ul','pj-point-list');for(const v of points)l.append(node('li','',v));w.append(infoSection('Ключевые детали',l))}
if(o.next)w.append(panel('Что дальше',readable(o.next),'warning'));
const urls=localLinks(s.text);for(const v of o.links||[])if(safeURL(v.url))urls.prepend(link(v.url,v.label));if(safeURL(s.url)&&!s.url.startsWith('https://github.com/julskazka/rs-0817-data/blob/main/'))urls.prepend(link(s.url,'Открыть внешний источник'));if(urls.children.length)w.append(infoSection('Ссылки',urls));
const tabs=node('div','pj-inline-links');for(const id of s.tabs||[]){const name=names[id]||M().custom.find(x=>x.id===id)?.title;if(name)tabs.append(button(name,()=>{close();change(id)}))}if(tabs.children.length)w.append(infoSection('Где используется',tabs));
return w}
function sourceCards(list,title){const b=box(node('h2','',title));b.classList.add('pj-source-group');const holder=grid('pj-source-stack'),controls=grid('pj-filters'),q=node('input','pv-search'),f=node('select'),count=node('span','pv-caption'),st=statusFilter('sources',list);q.type='search';q.placeholder='Поиск по исходникам';q.setAttribute('aria-label','Поиск по исходникам');f.setAttribute('aria-label','Тип исходника');for(const v of ['Все типы',...new Set(list.map(s=>s.presentation?.kind||'Рабочая запись'))]){const opt=node('option','',v);opt.value=v;f.append(opt)}controls.append(q,f,st,count);b.append(controls);b.append(holder);function draw(){holder.replaceChildren();const query=q.value.trim().toLowerCase(),rows=list.filter(s=>(!st.value||entryState('sources',s)===st.value)&&(f.value==='Все типы'||(s.presentation?.kind||'Рабочая запись')===f.value)&&[s.title,s.text,s.presentation?.summary,s.presentation?.next].some(x=>String(x||'').toLowerCase().includes(query)));count.textContent=rows.length+' из '+list.length;for(const s of rows){const o=s.presentation||{},e=node('article','pj-source-card');e.dataset.tone=tone(o.status);const top=node('div','pj-source-meta');top.append(node('small','',s.created?new Date(s.created).toLocaleDateString('ru-RU'):''),tagged(o.status||o.kind||'Источник'));e.append(top,node('h3','',s.title),readable(sourceSummary(s)));if(o.next){const next=node('p','pj-source-next','Далее: '+o.next);e.append(next)}const btn=button('Подробности и исходник',()=>showSource(s),{icon:'file'});e.append(actions(stateSelect('sources',s,draw),btn));holder.append(e)}if(!rows.length)holder.append(empty('Нет подходящих записей.'))}q.oninput=draw;f.onchange=st.onchange=draw;draw();return b}
function checkpoint(o){const cp=o.checkpoint;if(!cp)return null;const el=panel('Где остановились',readable(cp.text),'active');el.append(node('h3','pj-current-stage',cp.title||'Текущий этап'));el.classList.add('pj-checkpoint');el.prepend(node('div','pj-kicker',cp.date||'Точка продолжения'));const next=node('div','pj-checkpoint-next');next.append(node('small','','Следующий шаг'),node('strong','',cp.next||'Уточнить дальнейшие действия'));el.append(next,button('Обновить точку продолжения',()=>editForm('Точка продолжения',[field('title','Текущий этап',cp.title,false,true),field('text','Где остановились',cp.text,true),field('next','Следующий шаг',cp.next,true),field('date','Дата',cp.date)],v=>{Object.assign(cp,v);log('Обновлена точка продолжения')})));return el}
function projectFinder(){const b=box(node('h2','','Найти внутри проекта')),q=node('input','pv-search'),results=grid('pj-find-results');q.type='search';q.placeholder='Например: фон, оплата, квиз, MAX, чат';q.setAttribute('aria-label','Поиск внутри проекта');b.classList.add('pj-finder');b.append(q,results);const m=M(),entries=[...m.custom.map(x=>({title:x.title,text:x.notes,group:'Раздел',go:()=>change(x.id)})),...m.topics.map(x=>({title:x.title,text:[x.notes,x.presentation?.summary].join(' '),group:'Тема',go:()=>openTopic(x.id)})),...m.tasks.map(x=>({title:x.title,text:[x.notes,x.steps].join(' '),group:'Задача',go:()=>taskDetail(x)})),...m.questions.map(x=>({title:x.title,text:x.notes,group:'Вопрос / решение',go:()=>{change('questions');editItem('questions',x)}})),...m.materials.filter(x=>currentFiles(p,x)).map(x=>({title:displayFile(p,x),text:[x.notes,x.url].join(' '),group:'Материал',go:()=>{const b=modal(x.title);b.classList.add('pj-source-modal');b.append(infoSection('Описание',x.notes||'Без описания'),actions(...(safeURL(x.url)?[link(x.url,'Открыть')]:[]),button('Изменить',()=>editItem('materials',x))))},url:x.url})),...m.sources.filter(x=>currentFiles(p,x)).map(x=>({title:x.title,text:[x.text,x.presentation?.summary,x.presentation?.next].join(' '),group:'Исходник',go:()=>showSource(x)})),...m.ideas.map(x=>({title:x.title,text:x.notes,group:'Идея',go:()=>change('ideas')}))];q.oninput=()=>{results.replaceChildren();const t=q.value.trim().toLowerCase();if(!t)return;const found=entries.filter(x=>hasTerms(x.title+' '+x.text,searchTerms(t)));results.append(node('p','pv-caption','Найдено: '+found.length+(found.length>30?' · первые 30':'')));for(const x of found.slice(0,30)){const e=node('article','pj-find-row'),content=node('div','');content.append(node('small','',x.group),node('strong','',x.title),node('p','',compactText(x.text)));const controls=actions(button('Перейти',x.go));if(safeURL(x.url))controls.append(link(x.url,'Ссылка'));e.append(content,controls);results.append(e)}};return b}

function pageDirectoryTab(){return M().custom.find(x=>x.id==='leg-pages'||/страницы и ссылки/i.test(x.title))?.id}
function copyPageValue(value,btn){navigator.clipboard.writeText(value).then(()=>{const t=btn.querySelector('span');if(t)t.textContent='Скопировано'}).catch(()=>prompt('Скопируйте значение',value))}
function quickPages(){const d=M().pageDirectory;if(!d?.quickIds?.length)return null;const b=box(node('h2','',d.mode==='library'?'Быстрый доступ':'Быстрые ссылки на страницы'));b.classList.add('pj-lookup');const g=grid('pj-page-quick');for(const id of d.quickIds){const v=M().materials.find(x=>x.id===id);if(!v||!safeURL(v.url))continue;const e=node('article','pj-page-short');e.append(node('strong','',v.title),actions(link(v.url,'Открыть'),button('Копировать',ev=>copyPageValue(v.url,ev.currentTarget))));g.append(e)}b.append(g);const id=pageDirectoryTab();if(id)b.append(button(d.mode==='library'?'Открыть весь каталог':'Все страницы, ссылки и ID',()=>change(id),{primary:true}));return b}
function renderPageDirectory(d){d={...d,groups:d.groups.map(g=>({...g,items:g.items.filter(a=>{const x=M().materials.find(y=>y.id===a.materialId);return !x||currentFiles(p,x)})})).filter(g=>g.items.length)};pane.append(archiveButton(p));if(d.mode==='library')return renderLibraryDirectory(d);const filters=grid('pj-filters'),q=node('input','pv-search'),f=node('select'),count=node('span','pv-caption'),holder=grid('pj-section'),st=statusFilter('materials',M().materials);q.type='search';q.placeholder='Название страницы, ссылка или ID';q.setAttribute('aria-label','Поиск страниц');f.setAttribute('aria-label','Группа ссылок');for(const [v,t] of [['','Все группы'],...d.groups.map((g,i)=>[String(i),g.title])]){const opt=node('option','',t);opt.value=v;f.append(opt)}filters.append(q,f,st,count,button('Сбросить',()=>{q.value='';f.value='';st.value='';draw()}));pane.append(filters,holder);function draw(){holder.replaceChildren();let total=0;const term=q.value.trim().toLowerCase();for(const [i,g] of d.groups.entries()){if(f.value!==''&&f.value!==String(i))continue;const rows=g.items.map(a=>({a,m:M().materials.find(m=>m.id===a.materialId)})).filter(({a,m})=>m&&(!st.value||entryState('materials',m)===st.value)&&[a.title,a.note,a.pageParam,m.url,m.title].some(x=>String(x||'').toLowerCase().includes(term)));if(!rows.length)continue;total+=rows.length;const section=box(node('h2','',g.title),node('p','',g.description||''));const list=grid('pj-page-list');for(const {a,m} of rows){const row=node('article','pj-page-row');row.append(node('h3','',a.title),node('p','pj-page-note',a.note||''),actions(stateSelect('materials',m,draw),button('Изменить ссылку',()=>editItem('materials',m))));if(a.pageParam){const id=node('code','pj-page-id',a.pageParam);row.append(id)}if(safeURL(m.url)){row.append(node('div','pj-page-url',m.url));const controls=actions(link(m.url,'Открыть страницу'),button('Копировать ссылку',ev=>copyPageValue(m.url,ev.currentTarget)));if(a.pageParam)controls.append(button('Копировать параметр',ev=>copyPageValue(a.pageParam,ev.currentTarget)));row.append(controls)}list.append(row)}section.append(list);holder.append(section)}count.textContent=total+' ссылок';if(!total)holder.append(empty('Ничего не найдено.'))}q.oninput=f.onchange=st.onchange=draw;draw();if(d.note)pane.append(panel('Что пока не найдено',readable(d.note),'warning'))}

function renderLibraryDirectory(d){
 const q=node('input','pv-search'),group=node('select'),version=node('select'),st=statusFilter('materials',M().materials),count=node('span','pv-caption'),holder=grid('pj-section');
 const filter=grid('pj-filters');q.type='search';q.placeholder='Название, тема, файл или ключевое слово';q.setAttribute('aria-label','Поиск по каталогу');group.setAttribute('aria-label','Направление');version.setAttribute('aria-label','Версии');
 for(const [v,t] of [['','Все направления'],...d.groups.map((g,i)=>[String(i),g.title])]){const o=node('option','',t);o.value=v;group.append(o)}
 for(const [v,t] of [['','Все версии'],['current','Основные и справочные'],['archive','Предыдущие версии']]){const o=node('option','',t);o.value=v;version.append(o)}
 count.setAttribute('aria-live','polite');const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 let expanded=false;const toggle=button('Развернуть всё',()=>{expanded=!expanded;draw()});
 const reset=()=>{q.value=group.value=version.value=st.value='';expanded=false;draw();q.focus()};
 filter.append(q,group,version,st,count,button('Сбросить',reset),toggle);pane.append(filter,holder);
 function draw(){
  holder.replaceChildren();let total=0;const query=norm(q.value).split(' ').filter(Boolean);
  for(const [i,g] of d.groups.entries()){
   if(group.value!==''&&group.value!==String(i))continue;
   const rows=g.items.map(a=>({a,m:M().materials.find(m=>m.id===a.materialId)})).filter(({a,m})=>{
    if(!m||st.value&&entryState('materials',m)!==st.value)return false;
    const archive=!!m.archived||a.version==='archive';if(version.value==='archive'&&!archive||version.value==='current'&&archive)return false;
    const hay=norm([g.title,g.description,a.title,a.note,a.summary,a.keywords,a.pageParam,m.title,m.notes,m.url,m.status].join(' '));return query.every(t=>hay.includes(t))
   });
   if(!rows.length)continue;total+=rows.length;
   const section=node('details','pv-box pj-fold pj-directory-group');section.open=expanded||!!q.value.trim()||group.value!==''||version.value!==''||st.value!=='';
   const head=node('summary','',g.title+' · '+rows.length);section.append(head);
   if(g.description)section.append(node('p','pj-page-note',g.description));
   const list=grid('pj-page-list');
   for(const {a,m} of rows){
    const title=m.title||a.title,archive=!!m.archived||a.version==='archive',row=node('article','pj-page-row');
    const meta=node('div','pj-source-meta');meta.append(tagged(archive?'Предыдущая версия':a.version==='latest'?'Последняя созданная':a.kind||'Материал'));
    if(a.date)meta.append(node('small','',a.date));
    row.append(meta,node('h3','',title));
    if(a.summary||a.note)row.append(node('p','pj-page-note',a.summary||compactText(a.note)));
    const controls=actions();if(safeURL(m.url)){controls.append(link(m.url,a.action||'Открыть'),button('Копировать ссылку',ev=>copyPageValue(m.url,ev.currentTarget)))}
    controls.append(button('Изменить',()=>editItem('materials',m)));row.append(controls);
    const technical=node('details','pj-original');technical.append(node('summary','','Сведения о файле и статус'));
    if(a.note||m.notes)technical.append(readable(a.note||m.notes));if(a.pageParam)technical.append(node('code','pj-page-id',a.pageParam));
    if(safeURL(m.url))technical.append(node('div','pj-page-url',m.url));if(a.archiveUrl&&safeURL(a.archiveUrl)&&a.archiveUrl!==m.url)technical.append(link(a.archiveUrl,'Проверенная копия / восстановление'));
    technical.append(stateSelect('materials',m,draw));row.append(technical);list.append(row);
   }
   section.append(list);holder.append(section);
  }
  count.textContent=total+' материалов';const span=toggle.querySelector('span');if(span)span.textContent=expanded?'Свернуть всё':'Развернуть всё';
  if(!total)holder.append(empty('Ничего не найдено. Попробуй другое слово или сбрось фильтры.'));
 }
 q.oninput=group.onchange=version.onchange=st.onchange=draw;draw();
 if(d.note)pane.append(panel('Что пока не найдено',readable(d.note),'warning'))
}
function routeCards(o){const findTitle=pattern=>M().custom.find(x=>pattern.test(x.title))?.id;const rows=[['Задачи','Что сделано и что осталось','tasks'],['Вопросы и решения','Согласования и открытые вопросы','questions'],['Страницы и ссылки','Открыть Mini App, скопировать адрес или ID',pageDirectoryTab()],['Воронки','Клиентский путь, тексты и настройки',findTitle(/воронк/i)],['Дизайн','Цвета, изображения, шаблоны',findTitle(/дизайн/i)],['Техническая часть','Код, интеграции и ошибки',findTitle(/техническ/i)],['Материалы','Исходники, файлы и ссылки','materials'],['Финансы','Согласованные суммы',findTitle(/финанс/i)],['Кейс','Результаты и отзывы',findTitle(/кейс/i)],['Банк идей','Идеи для развития','ideas'],['История','Что и когда происходило','history']].filter(v=>v[2]);const g=grid('pj-route-grid');for(const [title,desc,id] of rows){const e=node('button','pj-route');e.append(node('strong','',title),node('small','',desc),node('span','pj-route-arrow','›'));e.onclick=()=>change(id);g.append(e)}const b=box(node('h2','','Где что искать'),g);b.classList.add('pj-lookup');return b}
function highlightCards(o){const rows=o.highlights||[];if(!rows.length)return null;const b=box(node('h2','','Важное на виду')),g=grid('pj-highlight-grid');for(const v of rows){const e=node('article','pj-highlight');e.dataset.tone=v.tone||'neutral';e.append(node('h3','',v.title),readable(v.text));const buttons=actions(button('Перейти',()=>change(v.tab)));const source=M().sources.find(x=>x.id===v.sourceId);if(source)buttons.append(button('Исходник',()=>showSource(source)));e.append(buttons);g.append(e)}b.append(g);return b}
function renderDesign(d){const notes=M().custom.find(x=>x.id===tab)?.notes||'';const inferred=[...new Set(notes.match(/#[0-9a-f]{6}/gi)||[])].map(hex=>({hex,title:'Цвет из заметки'}));const palette=Array.isArray(d.palette)&&d.palette.length?d.palette:inferred,assets=Array.isArray(d.assets)?d.assets:[];if(palette.length){const b=box(node('h2','','Точная палитра'),node('p','','Нажми на HEX-код, чтобы скопировать. Образец цвета можно использовать для пипетки.'));const g=grid('pj-palette');for(const v of palette){if(!/^#[0-9A-Fa-f]{6}$/.test(v.hex))continue;const e=node('article','pj-color'),sw=node('div','pj-swatch');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),rect=document.createElementNS('http://www.w3.org/2000/svg','rect');svg.setAttribute('viewBox','0 0 120 62');svg.setAttribute('preserveAspectRatio','none');rect.setAttribute('width','120');rect.setAttribute('height','62');rect.setAttribute('fill',v.hex);svg.append(rect);sw.append(svg);const text=node('div','pj-color-info'),copy=button(v.hex.toUpperCase(),async()=>{try{await navigator.clipboard.writeText(v.hex.toUpperCase());copy.textContent='Скопировано'}catch{const t=prompt('Скопируйте цвет',v.hex.toUpperCase())}});const rgb=v.hex.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ');const eye=button('Пипетка',async()=>{if(typeof window.EyeDropper==='undefined'){alert('В этом браузере нет встроенной пипетки. Нажмите HEX-код, чтобы скопировать цвет.');return}try{const picked=await new window.EyeDropper().open();await navigator.clipboard.writeText(picked.sRGBHex);eye.querySelector('span').textContent=picked.sRGBHex.toUpperCase()}catch{}},{icon:'target'});text.append(eye);text.append(node('strong','',v.title),copy,node('small','','RGB '+rgb),node('small','',v.status||''));e.append(sw,text);g.append(e)}b.append(g);pane.append(b)}
if(assets.length&&d.assetRepository==='julskazka/legacy'){const b=box(node('h2','','Визуальные исходники · '+assets.length),node('p','','Файлы из репозитория голосования. Нажми на изображение, чтобы открыть оригинал.'));const controls=grid('pj-filters'),q=node('input','pv-search'),f=node('select'),count=node('span','pv-caption'),g=grid('pj-gallery');q.type='search';q.placeholder='Имя или описание';q.setAttribute('aria-label','Поиск изображений');f.setAttribute('aria-label','Вид изображения');for(const kind of ['Все изображения',...new Set(assets.map(a=>a.kind))]){const opt=node('option','',kind);opt.value=kind;f.append(opt)}controls.append(q,f,count);b.append(controls,g);let cap=12;const more=button('Показать ещё',()=>{cap+=12;draw()});b.append(more);function draw(){g.replaceChildren();const query=q.value.toLowerCase().trim(),rows=assets.filter(a=>/^assets\/embedded\/[a-f0-9]+\.webp$/.test(a.path)&&(f.value==='Все изображения'||a.kind===f.value)&&[a.title,a.caption,a.kind].some(x=>String(x||'').toLowerCase().includes(query)));count.textContent=rows.length+' файлов';for(const a of rows.slice(0,cap)){const item=node('article','pj-image-card'),url='https://julskazka.github.io/legacy/'+a.path,open=link(url);open.textContent='';open.setAttribute('aria-label','Открыть '+a.title);const img=node('img');img.src=url;img.loading='lazy';img.alt=a.title+' · '+a.kind;open.append(img);item.append(open,node('strong','',a.title),node('small','',a.kind),link(url,'Оригинал'));g.append(item)}more.hidden=rows.length<=cap;if(!rows.length)g.append(empty('Изображения не найдены.'))}q.oninput=f.onchange=()=>{cap=12;draw()};draw();pane.append(b)}
if(d.note)pane.append(panel('Границы сверки',readable(d.note),'neutral'));renderDesignReferences()}

function addDesignReference(){const b=modal('Добавить референс дизайна'),f=node('form','pv-form'),name=node('input'),note=node('textarea'),url=node('input'),file=node('input');name.required=true;name.placeholder='Например: референс обложки';note.placeholder='Какая деталь важна: композиция, шрифт, фон, цвет';url.placeholder='https://…';file.type='file';file.accept='image/png,image/jpeg,image/webp';file.multiple=true;for(const [title,el] of [['Название',name],['Что сохраняем в референсе',note],['Ссылка (необязательно)',url],['Изображения PNG/JPG/WebP, до 5 МБ',file]]){let label=node('label','',title);label.append(el);f.append(label)}const save=button('Сохранить референс',()=>{},{primary:true});save.type='submit';f.append(actions(save,button('Отмена',close)));b.append(f);f.onsubmit=async e=>{e.preventDefault();if(!await requireWriter())return;const files=[...file.files];if(!files.length&&!url.value.trim()){alert('Добавьте изображение или ссылку на референс.');return}if(files.some(x=>!['image/png','image/jpeg','image/webp'].includes(x.type))||files.reduce((n,x)=>n+x.size,0)>5*1024*1024){alert('Допустимы PNG, JPG и WebP, суммарно до 5 МБ.');return}const result=[];save.disabled=true;try{for(const x of files){const bytes=new Uint8Array(await x.arrayBuffer());let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));result.push({name:x.name,type:x.type,size:x.size,base64:btoa(str)})}M().sources.push({id:uid(),title:name.value.trim(),text:note.value,url:url.value.trim(),tabs:['materials',tab],files:result,created:new Date().toISOString(),workflowStatus:'Не разобран',presentation:{kind:'Дизайн-референс',summary:note.value.trim()}});log('Добавлен референс: '+name.value.trim());close();render()}catch(err){alert('Не удалось подготовить файл: '+err.message);save.disabled=false}}}
function renderDesignReferences(){const ref=M().sources.filter(x=>(x.tabs||[]).includes(tab)&&((x.files||[]).some(f=>/^image\//.test(f.type||''))||/референс|образец|дизайн/i.test(x.title)));const b=box(node('h2','','Референсы и изображения'));b.classList.add('pj-reference-panel');b.append(node('p','','Здесь хранятся визуальные примеры, их требования и исходные файлы. Нажмите изображение для просмотра внутри SKAZKA.'),button('Прикрепить референс',()=>addDesignReference(),{primary:true,icon:'plus'}));const g=grid('pj-reference-grid');for(const s of ref){const e=node('article','pj-reference-card');e.append(node('strong','',s.title));for(const f of s.files||[]){if(!/^image\//.test(f.type||'')||!f.base64)continue;const img=node('img','pj-reference-thumb');img.src='data:'+f.type+';base64,'+f.base64;img.alt=s.title;img.loading='lazy';const control=node('button','pj-reference-open');control.type='button';control.append(img);control.onclick=()=>showSource(s);e.append(control)}if(s.text)e.append(readable(s.text));e.append(button('Открыть референс',()=>showSource(s)));g.append(e)}if(!ref.length)g.append(empty('Референсы пока не прикреплены. Можно добавить свои изображения, ссылки и описание требований.'));b.append(g);pane.append(b)}
function heading(title,desc,buttons=[]){let h=node('header','pv-head'),l=node('div');l.append(node('div','pj-kicker',title===p.title?'Проект':p.title),node('h1','',title),node('p','',desc));h.append(l,actions(...buttons));pane.append(h)}
function addButton(t,fn){return button(t,fn,{primary:true,icon:'plus'})}
function editMeta(){let r=p,m=M();editForm('Настройки проекта',[field('title','Название проекта',r.title,false,true),field('period','Период',m.overview?.period),field('role','Моя роль',m.overview?.role),field('goal','Цель',m.goal,true),field('focus','Сейчас главное',m.focus,true),field('principle','Принцип работы',m.principle,true)],v=>{r.title=v.title;Object.assign(m,{goal:v.goal,focus:v.focus,principle:v.principle});m.overview={...(m.overview||{}),period:v.period,role:v.role};log('Обновлён обзор')})}
function editItem(type,r,prefill){let f=[field('title','Название',r?.title,false,true),field('notes','Описание, заметки',r?.notes,true)];
if(type==='tasks')f.push(sel('topic','Тема',r?.topic??taskTopic,topicOpts()),sel('owner','Ответственный',r?.owner??'',ownerOpts()),sel('status','Статус',r?.status??status[0],opt(status)),field('due','Срок (ГГГГ-ММ-ДД)',r?.due),field('steps','Шаги',r?.steps,true),field('links','Рабочие ссылки (по одной на строку)',r?.links,true));
if(type==='questions')f.push(sel('topic','Тема',r?.topic??'',topicOpts()),sel('status','Статус',entryState(type,r),opt(stateOptions(type,r))));
if(type==='materials')f.push(field('url','Ссылка',r?.url),sel('topic','Тема',r?.topic??'',topicOpts()));if(['materials','ideas','topics','team'].includes(type))f.push(sel('status','Статус',entryState(type,r),opt(stateOptions(type,r))));
if(prefill){f[0].value=prefill.title;f[1].value=prefill.desc}
editForm(r?'Редактировать':'Добавить',f,v=>{if(r)Object.assign(r,v);else M()[type].push({id:uid(),...v,archived:false});log((r?'Изменено: ':'Добавлено: ')+v.title)})}
function sourceForm(existing,selectedTab=tab){const m=M(),b=modal(existing?'Связи исходника':'Добавить исходный материал'),f=node('form','pv-form');
function input(label,el){const l=node('label','',label);l.append(el);f.append(l);return el}
const title=input('Название',node('input'));title.required=true;title.value=existing?.title||'';
const text=input('Исходный текст целиком',node('textarea'));text.value=existing?.text||'';text.readOnly=!!existing;
const url=input('Ссылка на оригинал',node('input'));url.value=existing?.url||'';url.readOnly=!!existing;
const file=input('Файлы (до 5 МБ суммарно на исходник; сохраняются в закрытом GitHub)',node('input'));file.type='file';file.multiple=true;file.disabled=!!existing;
const choices=node('div','pj-source-tabs'), checks=[];
for(const [id,n] of [...modules.filter(x=>!['overview','history'].includes(x[0])),...m.custom.map(x=>[x.id,x.title])]){let l=node('label'),c=node('input');c.type='checkbox';c.checked=existing?!!existing.tabs?.includes(id):(id===selectedTab||id==='materials');l.append(c,node('span','',n));choices.append(l);checks.push([id,c])}
const suggest=button('Предложить вкладки',()=>{const v=(title.value+' '+text.value+' '+url.value+' '+[...file.files].map(f=>f.name).join(' ')).toLowerCase();const rules={slides:/презентац|слайд|\.pptx?\b/,board:/воронк|схем|маршрут|доск|путь клиента/,topics:/тем[аы]|направлен|аудитори|продукт/,tasks:/задач|сделать|настроить|проверить|тз\b|действи/,questions:/вопрос|решени|согласован|обсудить/,team:/команд|ответствен|подрядчик|роль/,materials:/материал|документ|ссылка|файл|инструкц|код|html|\.pdf\b/,ideas:/иде[яий]|гипотез|эксперимент/,dates:/срок|дедлайн|дата|календар/};let n=0;for(const [id,c] of checks){if(rules[id]?.test(v)){c.checked=true;n++}}hint.textContent=n?'Предложены связи: '+n+'. Проверьте и подтвердите сохранением.':'Подходящие вкладки не определены. Исходник можно оставить неразобранным.'});const hint=node('p','pv-caption','Подсказка по словам в тексте и названии файла, не ИИ-анализ.');f.append(node('p','','Вкладки — связи с одним исходником. Можно выбрать несколько или оставить неразобранным.'),suggest,hint,choices);
let save=button('Сохранить',()=>{},{primary:true});save.type='submit';f.append(actions(save,button('Отмена',close)));b.append(f);
f.onsubmit=async e=>{e.preventDefault();if(!await requireWriter())return;const tabs=checks.filter(x=>x[1].checked).map(x=>x[0]);if(existing){existing.title=title.value;existing.tabs=tabs;log('Изменены связи: '+existing.title)}else{if(!text.value.trim()&&!url.value.trim()&&!file.files.length){text.setCustomValidity('Добавьте текст, ссылку или файл.');text.reportValidity();return}let files=[];try{const selected=[...file.files];if(selected.reduce((n,f)=>n+f.size,0)>5*1024*1024)throw Error('До 5 МБ на исходник. Для более крупных файлов используйте приватную ссылку.');save.disabled=true;for(const f of selected){const bytes=new Uint8Array(await f.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));files.push({name:f.name,type:f.type,size:f.size,base64:btoa(binary)})}}catch(err){alert(err.message);save.disabled=false;return}m.sources.push({id:uid(),title:title.value,text:text.value,url:url.value,tabs,files,created:new Date().toISOString()});log('Сохранён оригинал: '+title.value)}close();render()};text.oninput=()=>text.setCustomValidity('');url.oninput=()=>text.setCustomValidity('');file.onchange=()=>text.setCustomValidity('')}
function documentView(raw,sourcePath){
 const outer=node('div','pj-document'),toc=node('nav','pj-document-toc'),content=node('div','pj-document-body');toc.setAttribute('aria-label','Разделы документа');
 let list=null;const lines=String(raw).split(/\r?\n/),base=sourcePath?'https://github.com/julskazka/rs-0817-data/blob/main/'+sourcePath.split('/').map(encodeURIComponent).join('/'):null;
 const inline=(target,value)=>{const re=/\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)/g;let index=0,match;while((match=re.exec(value))!==null){if(match.index>index)target.append(document.createTextNode(value.slice(index,match.index)));if(match[1])target.append(node('strong','',match[1]));else if(match[2])target.append(node('em','',match[2]));else{let href=null;try{const u=base?new URL(match[4],base):new URL(match[4]);if(['https:','http:'].includes(u.protocol)&&(!base||/^https?:\/\//i.test(match[4])||u.href.startsWith('https://github.com/julskazka/rs-0817-data/blob/main/')))href=u.href}catch{}if(href)target.append(link(href,match[3]));else target.append(document.createTextNode(match[3]))}index=re.lastIndex}if(index<value.length)target.append(document.createTextNode(value.slice(index)))};
 const cells=v=>v.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
 for(let i=0;i<lines.length;i++){
  const v=lines[i].trim(),m=v.match(/^(#{1,4})\s+(.+)$/),bullet=v.match(/^[-*•]\s+(.+)$/),number=v.match(/^\d+[.)]\s+(.+)$/);
  if(!v){list=null;continue}
  if(v.includes('|')&&i+1<lines.length&&cells(lines[i+1]).length===cells(v).length&&cells(lines[i+1]).every(x=>/^:?-{3,}:?$/.test(x))){
   list=null;const wrap=node('div','pj-doc-table-wrap'),table=node('table','pj-doc-table'),thead=node('thead'),tr=node('tr'),tbody=node('tbody');for(const c of cells(v)){const th=node('th');th.setAttribute('scope','col');inline(th,c);tr.append(th)}thead.append(tr);i++;
   while(i+1<lines.length&&lines[i+1].includes('|')&&lines[i+1].trim()){const row=node('tr');for(const c of cells(lines[++i])){const td=node('td');inline(td,c);row.append(td)}tbody.append(row)}table.append(thead,tbody);wrap.append(table);content.append(wrap);continue
  }
  if(m){list=null;const heading=node('h'+Math.min(4,m[1].length+1));inline(heading,m[2]);content.append(heading);if(m[1].length<=2){const jump=node('button','',m[2]);jump.type='button';jump.onclick=()=>heading.scrollIntoView({block:'start',behavior:'smooth'});toc.append(jump)}continue}
  if(bullet||number){const type=number?'ol':'ul';if(!list||list.tagName!==type.toUpperCase()){list=node(type);content.append(list)}const li=node('li');inline(li,(bullet||number)[1]);list.append(li);continue}
  if(/^[-—]{3,}$/.test(v)){list=null;content.append(node('hr'));continue}
  list=null;const para=node('p');inline(para,v);content.append(para)
 }
 if(toc.children.length>1){outer.append(toc);outer.classList.add('v-with-toc')}outer.append(content);return outer
}
function showSource(s){const b=modal(s.title);b.classList.add('pj-source-modal');b.append(sourceDetail(s));const privatePath=privateTextPath(s.url),isPrivateText=!!privatePath;const full=box(node('h2','',isPrivateText?'Полный исходный документ':s.url?'Сведения об исходнике':'Сохранённый текст'));full.classList.add('pj-full-source');const status=node('p','pv-caption',isPrivateText?'Открываем полный текст внутри SKAZKA…':'Текст сохранён в библиотеке.');full.append(status);b.append(full);if(isPrivateText){window.SkazkaData.readText(privatePath).then(raw=>{status.remove();full.append(documentView(raw,privatePath))}).catch(e=>{status.textContent='Не удалось прочитать оригинал: '+e.message;full.append(button('Попробовать ещё раз',()=>showSource(s)))})}else{status.remove();full.append(documentView(s.text||'Текст не добавлен.'))}const shared=s.sourceId&&clients.find(c=>c.id===p.client)?.sharedSources?.find(x=>x.id===s.sourceId);if(shared){b.append(infoSection('Общие материалы заказчика',readable(shared.text||'')));for(const url of shared.urls||[])if(safeURL(url))b.append(link(url,'Связанная ссылка'))}if(s.source)b.append(node('p','pv-caption','Происхождение: '+s.source));if(s.url&&!isPrivateText&&safeURL(s.url))b.append(link(s.url,'Открыть оригинал'));else if(isPrivateText){const info=node('details','pj-original');info.append(node('summary','','Техническое расположение оригинала'),node('p','pv-note','Файл находится в приватном хранилище. Вся работа с его содержимым доступна здесь.'));b.append(info)}for(const f of s.files||[]){if(/^image\//.test(f.type||'')&&f.base64){const img=node('img','pj-reference-image');img.src='data:'+f.type+';base64,'+f.base64;img.alt=f.name;b.append(img)}b.append(button('Скачать '+f.name,()=>{let blob;try{if(f instanceof Blob)blob=f;else if(typeof f.base64==='string')blob=new Blob([Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0))],{type:f.type||'application/octet-stream'});else throw Error('Сам файл отсутствует в базе.')}catch(e){alert(e.message);return}let u=URL.createObjectURL(blob),a=node('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}))}b.append(button('Изменить связи и описание',()=>sourceForm(s)))}
function sourceList(list,title){const b=box(node('h2','',title)),l=grid('pj-list');for(const s of list){const e=node('button','pj-source-row'),copy=node('span','pj-source-label');copy.append(node('strong','',s.title),node('small','',s.created?new Date(s.created).toLocaleDateString('ru-RU'):'Исходный материал'));e.append(icon('file'),copy,node('span','pj-open-label','Открыть ›'));e.onclick=()=>showSource(s);l.append(e)}if(!list.length)l.append(empty('Нет связанных оригиналов.'));b.append(l);return b}
function linked(){if(tab==='@prices'||tab==='@versions'||tab==='overview'||tab==='history'||tab==='materials'||tab==='topics')return;let a=M().sources.filter(s=>s.tabs?.includes(tab)&&currentFiles(p,s));if(a.length){const d=node('details','sk-fold');d.append(node('summary','','История и источники · '+a.length),sourceCards(a,'Связанные записи и исходники'));pane.append(d)}}
function readingPage(m){ if(m.reading?.sections){
    const brief=box(node('h2','',m.reading.title));brief.classList.add('sk-article');
    for(const part of m.reading.sections)brief.append(node('h3','',part.title),node('p','',part.text));
    const src=m.sources.find(x=>x.id===m.reading.sourceId);if(src){brief.append(node('h2','','Подробный разбор разговора'),documentView(src.text))}
    brief.append(button('Править текст',()=>editForm('Изменить текст',m.reading.sections.map((x,i)=>field('part'+i,x.title,x.text,true)),v=>{m.reading.sections.forEach((x,i)=>x.text=v['part'+i]);log('Обновлён текст обзора')})));pane.append(brief)
 }
}
function overview(){if(workbench.config(p)&&state.chapter!=="@classic")return workbench.detail(p,pane,showSource);if(desk.books?.[p.id]&&state.chapter!=='@classic')return collectionBook.project(p,pane,showSource);const m=M(),o=m.overview||{},client=clients.find(c=>c.id===p.client);
 const passportOnly=workbench.config(p)&&state.chapter==='@classic';
 if(!passportOnly)heading(titleFor(p),guideBook[p.id]?.summary||'');
 else heading('Паспорт проекта','');
 const first=pane.children.length;

 const g=guideBook[p.id]||{},deck=chaptersFor(p),review=g.review||{};
 const all=activeTasks(),done=all.filter(t=>t.status==='Готово'),pending=all.filter(t=>!done.includes(t)).sort((a,b)=>Number(b.status==='В работе')-Number(a.status==='В работе'));
 atlas.route(p,pane);
 const bar=node('nav','dk-anchor'),intro=node('section','dk-hero');bar.setAttribute('aria-label','Разделы обзора');
 pane.append(bar,intro);
 function jump(label,target){const a=button(label,()=>{atlas.reveal(target)});a.className='dk-jump';bar.append(a)}
 jump('Суть',intro);
 function sheet(label,title){const el=node('section','dk-sheet');pane.append(el);const fold=atlas.fold(el,node('h2','',title),true);fold.classList.add('at-major','at-project');jump(label,fold);return el}
 function item(el,title,note,run,meta){
  const row=node(run?'button':'article','dk-row'),copy=node('span','dk-copy');
  if(run){row.type='button';row.onclick=run}
  if(meta)copy.append(node('small','',meta));
  copy.append(node('strong','',title));if(note)copy.append(node('span','',note));
  row.append(copy);if(run)row.append(node('span','dk-arrow','→'));el.append(row)
 }
 const lead=node('div','dk-lead'),plan=node('div','dk-plan');
 plan.append(node('div','dk-overline','Предлагаемый следующий шаг'),node('h2','',review.action||m.focus||m.goal||p.notes||'Сформулировать задачу проекта'));lead.append(plan);
 if(all.length){const prog=button('',()=>change('tasks'));prog.className='dk-meter';const meter=node('progress');meter.max=all.length;meter.value=done.length;meter.setAttribute('aria-label','Готовые задачи');prog.append(node('strong','',done.length+' из '+all.length),meter,node('span','','задач выполнено'));lead.append(prog)}
 intro.append(lead);
 const pair=node('div','dk-split');
 for(const [title,copy,cls] of [['К чему пришли',review.result,'dk-sea'],['Что уточнить',review.caution,'dk-sand']])if(copy){const unit=node('article','dk-unit '+cls);unit.append(node('h3','',title),node('p','',copy));pair.append(unit)}
 if(pair.children.length)intro.append(pair);
 for(const t of pending.filter(t=>t.status==='В работе'))item(intro,t.title,t.notes,()=>taskDetail(t),['В работе',t.owner&&titleOf(m.team,t.owner),t.due].filter(Boolean).join(' · '));
 const cp=checkpoint(o);if(cp){intro.append(cp);atlas.fold(cp,'Подробности этапа')}
 if(g.hypotheses?.length){
  const section=sheet('Лид-магниты','Гипотезы лид-магнитов · '+g.hypotheses.length);
  section.append(node('p','','Варианты для обсуждения. Выбрать 3–4 и согласовать содержание с экспертом.'));
  const table=node('div','dk-matrix');
  for(const [i,row] of [['Запрос клиента','Что предложить','Следующий шаг'],...g.hypotheses].entries()){
   const line=node('div','dk-tr');for(const col of row)line.append(node('span','',col));table.append(line)
  }
  section.append(table)
 }
 const topics=[...deck];for(const x of [...m.custom,...m.topics])if(!x.archived&&!topics.some(t=>t.key===x.id))topics.push({label:x.title,key:x.id});
 if(topics.length){
  const map=sheet('Темы','Что есть в проекте');
  const links=node('div','dk-map'),extra=node('div','dk-map');map.append(links);
  for(const {key,label} of topics){
    const src=[...m.custom,...m.topics].find(t=>t.id===key);
    const note=(src?.presentation?.summary||src?.notes||'').split('\n').map(l=>l.trim()).find(l=>l&&!/^(#|https?:|[-|]{2})/.test(l))||'';
    const short=note.replace(/[*_]/g,'').match(/^.{1,156}(?:[.!?](?=\s|$)|$)/u)?.[0];
    const count=m.materials.filter(x=>currentFiles(p,x)&&x.topic===key).length;
    item(deck.some(c=>c.key===key)?links:extra,label,key==='@reading'?'Выводы и полный разбор разговора':short&&short!==label?short:count?'Материалов · '+count:'',()=>jumpChapter(p,key))
  }
  if(extra.children.length){map.append(extra);atlas.fold(extra,'Дополнительные темы · '+extra.children.length,!links.children.length)}
 }
 const questions=m.questions.filter(x=>!x.archived),ideas=m.ideas.filter(x=>!x.archived);
 if(questions.length||ideas.length){
  const section=sheet('Вопросы','Вопросы и решения');
  for(const x of questions)item(section,x.title,x.notes,()=>change('questions'),x.status);
  if(ideas.length){section.append(node('h3','','Идеи для проверки'));for(const x of ideas)item(section,x.title,x.notes,()=>change('ideas'))}
 }
 if(all.length){
  const section=sheet('Задачи','План работы');
  const finished=node('div');for(const t of [...pending,...done])item(done.includes(t)?finished:section,t.title,t.notes,()=>taskDetail(t),[t.status,t.owner&&titleOf(m.team,t.owner),t.due].filter(Boolean).join(' · '));
  if(done.length){section.append(finished);atlas.fold(finished,'Выполнено · '+done.length)}section.append(button('Управлять задачами',()=>change('tasks')))
 }
 const files=sheet('Материалы','Материалы и поиск');
 files.append(projectFinder());atlas.library(m,files,showSource);files.append(button('Управлять материалами',()=>change('materials')));
 
 function fold(title,content){const d=node('details','sk-fold');d.append(node('summary','',title),content);pane.append(d)}
 
 
 const hi=highlightCards(o);if(hi)fold('Справочные подборки',hi);
 const passport=node('details','pv-box pj-fold');passport.append(node('summary','','Паспорт и история этапов'));const meta=grid('pj-passport');for(const [label,value] of [['Заказчик',client?.title||'Не указан'],['Период',o.period||'Не указан'],['Статус',p.status||'В работе'],['Роль',o.role||'Не указана']]){const e=node('div','pj-meta');e.append(node('small','',label),node('strong','',value));meta.append(e)}passport.append(meta,infoSection('Текущий фокус',m.focus||'Не указан'),infoSection('Цель проекта',m.goal||p.notes||'Не указана'));if(Array.isArray(o.milestones)&&o.milestones.length){const g=grid('pj-milestones');for(const v of o.milestones){const e=node('article','pj-milestone');e.append(node('small','pj-period',v.period||''),node('h3','',v.title),tagged(v.status),readable(v.text));if(v.tab)e.append(button('Подробнее',()=>change(v.tab)));g.append(e)}passport.append(infoSection('Этапы реализации',g))}passport.append(actions(addButton('Добавить материал',()=>sourceForm()),button('Редактировать паспорт',editMeta),button('Настройки записи',()=>recordForm(p,'projects')),button('В архив',async()=>{if(!await requireWriter())return;p.archived=true;go('archive');markDirty()})));if(passportOnly){
  passport.open=true;passport.querySelector('summary').textContent='Цель, роль и этапы';
  const previous=node('details','sk-fold');
  previous.append(node('summary','','Полный прежний обзор'),...Array.from(pane.children).slice(first));
  pane.append(passport,previous)
 }else pane.append(passport);const unassigned=m.sources.filter(s=>!s.tabs?.length&&currentFiles(p,s));if(unassigned.length)fold('Без раздела · '+unassigned.length,sourceCards(unassigned,'Неразобранные материалы'))}
function groupOf(x){
 const info=library.classify(p,x);
 if(info?.section)return {key:'group-'+info.i,title:info.section.title};
 if(workbench.config(p)&&guideBook[p.id]?.library?.history?.includes((info?.related||x).id))return {key:'supplement',title:'Связанные материалы и описи'};
 const topic=M().topics.find(t=>t.id===x.topic);
 return {key:topic?.id||'unassigned',title:topic?.title||'Без темы'}
}
function scoped(x,t,kind){
 const b=desk.books?.[p.id],i=b?.readingMap?.[t.id];
 if(i==null)return true;
 const sec=b.sections[i],ref=kind+':'+x.id;
 return !sec.special&&(!b.bound?.includes(ref)||sec.open.includes(ref)||sec.full.includes(ref))
}
function topicRecords(t){const m=M();return {tasks:m.tasks.filter(x=>x.topic===t.id&&!x.archived),questions:m.questions.filter(x=>x.topic===t.id),materials:m.materials.filter(x=>x.topic===t.id&&scoped(x,t,'m')&&currentFiles(p,x)),sources:m.sources.filter(x=>scoped(x,t,'s')&&currentFiles(p,x)&&(x.topicIds?.includes(t.id)||t.presentation?.sources?.includes(x.id)))}}
function openTopic(id){selectedTopic=id;change('topics');window.scrollTo({top:0,behavior:'instant'})}
function editTopic(t){const d=t.presentation||{};editForm('Редактировать тему',[field('title','Название',t.title,false,true),sel('status','Статус',entryState('topics',t),opt(stateOptions('topics',t))),field('summary','Суть темы',d.summary||t.notes,true),field('rules','Правила и решения — по одному на строку',(d.rules||[]).join('\n'),true),field('next','Что проверить дальше',d.next||'',true),field('notes','Исходное описание / дополнительные заметки',t.notes||'',true)],v=>{t.title=v.title;t.status=v.status;t.notes=v.notes;t.presentation={...d,summary:v.summary,rules:v.rules.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),next:v.next};log('Изменена тема: '+t.title)})}
function chapterFiles(t,article){
 const c=chaptersFor(p).find(x=>x.key===t.id);
 const doc=c?.document;
 if(doc){
   const area=node('div','sk-inline','Загружаю текст…');article.append(area);
   const units=desk.books?.[p.id]?.units;
   const local=doc.numbers?.map(n=>units?.[n-1]);
   const docReady=local?.length&&local.every(Boolean)?Promise.resolve(local.map(t=>'## '+t).join('\n\n')):window.SkazkaData.readText(doc.path);
   docReady.then(raw=>{
     if(!area.isConnected)return;
     if(!doc.numbers){area.replaceChildren(documentView(raw,doc.path));return}
     const parts=raw.split(/\r?\n(?=## \d+\.)/);
     area.replaceChildren();
     for(const num of doc.numbers){
       const part=parts.find(v=>Number(v.match(/^## (\d+)\./)?.[1])===num);if(!part)continue;
       const lines=part.split(/\r?\n/),title=lines.shift().replace(/^## \d+\.\s*/,'');
       const text=lines.join('\n').trim().replace(/^\d+\.[^\n]*\n/,'').trim();
       const el=node('details','sk-block');el.open=!area.children.length;
       el.append(node('summary','',title),documentView(text,doc.path));area.append(el)
     }
     if(!area.children.length)area.append(documentView(raw,doc.path))
   }).catch(()=>{area.textContent='Не удалось загрузить документ. Проверь подключение к библиотеке.'})
   return
 }
 const files=topicRecords(t).materials.filter(x=>currentFiles(p,x)&&safeURL(x.url)&&!x.archived&&x.status!=='Архив'&&!/реестр|восстановлени|опись|старый|предыдущ|черновик/i.test(x.title));
 const final=files.filter(x=>x.finalVersion);
 const ready=final.length?final:files;
 if(!ready.length)return;
 const list=node('section','sk-chapter-files');list.append(node('h3','',final.length===ready.length?'Итоговые материалы':'Материалы по теме'));
 for(const x of ready.slice(0,6)){
   const a=atlas.file(x,displayFile(p,x).replace(/_/g,' '));a.classList.add('sk-read-link');list.append(a);if(fileMark(p,x))list.append(node('small','pv-caption',fileMark(p,x)))
 }
 if(ready.length>6)list.append(button('Все материалы темы',()=>{const el=pane.querySelector('.sk-topic-records');if(el){el.open=true;el.scrollIntoView({block:'start'})}}));
 article.append(list)
}
function topicDetail(t){const d=t.presentation||{},r=topicRecords(t);heading(chaptersFor(p).find(x=>x.key===t.id)?.label||t.title,'');
 const article=box();article.classList.add('sk-article');
 if(t.id===desk.offer?.id&&t.notes===desk.offer.original)servicePage(t,article);else{
 if(d.summary&&d.summary!==t.notes)article.append(node('p','sk-lede',d.summary));
 if(t.notes&&!chaptersFor(p).find(x=>x.key===t.id)?.document?.numbers)article.append(documentView(t.notes));else if(!d.summary&&!t.notes)article.append(node('p','','Описание ещё не добавлено.'));
 }chapterFiles(t,article);pane.append(article);if(d.rules?.length){const list=node('ul','pj-point-list');for(const v of d.rules)list.append(node('li','',v));pane.append(box(node('h2','','Правила и решения'),list))}if(d.next)pane.append(panel('Что проверить дальше',readable(d.next),'warning'));const links=grid('pj-route-grid');for(const id of d.sections||[]){const x=M().custom.find(v=>v.id===id);if(x){const b=node('button','pj-route');b.append(node('strong','',x.title),node('small','','Открыть соответствующий раздел'),node('span','pj-route-arrow','›'));b.onclick=()=>change(id);links.append(b)}}if(links.children.length)pane.append(box(node('h2','','Перейти к реализации'),links));const holder=grid('pj-section'),q=node('input','pv-search'),kind=node('select'),st=node('select');q.type='search';q.placeholder='Найти внутри темы';q.setAttribute('aria-label','Поиск внутри темы');kind.setAttribute('aria-label','Тип записи');st.setAttribute('aria-label','Статус записи');const groups=[['tasks','Задачи'],['questions','Вопросы и решения'],['materials','Материалы'],['sources','Исходники']];for(const [v,l] of [['','Все записи'],...groups]){const o=node('option','',l);o.value=v;kind.append(o)}function fillStatuses(){const prior=st.value;st.replaceChildren();const options=[...new Set(groups.filter(([k])=>!kind.value||kind.value===k).flatMap(([k])=>[...stateOptions(k),...topicRecords(t)[k].map(x=>entryState(k,x))]))];for(const v of ['',...options]){const o=node('option','',v||'Все статусы');o.value=v;st.append(o)}if(options.includes(prior))st.value=prior}function draw(){holder.replaceChildren();const records=topicRecords(t),r=Object.fromEntries(groups.map(([k])=>[k,records[k].filter(x=>(!kind.value||kind.value===k)&&(!st.value||entryState(k,x)===st.value)&&[x.title,x.notes,x.text,x.url,x.presentation?.summary].some(v=>String(v||'').toLowerCase().includes(q.value.toLowerCase())))]));if(r.tasks.length){const b=box(node('h2','','Задачи · '+r.tasks.length));b.classList.add('pj-task-group');for(const x of r.tasks)b.append(taskRow(x));holder.append(b)}if(r.questions.length){const g=grid('pj-topic-items');for(const x of r.questions){const b=panel(x.title,readable(x.notes),tone(x.status));b.append(actions(stateSelect('questions',x,draw),button('Изменить решение',()=>editItem('questions',x))));g.append(b)}holder.append(box(node('h2','','Вопросы и решения'),g))}if(r.materials.length){const g=grid('pj-topic-items');for(const x of r.materials){const b=node('article','pj-topic-material');b.append(node('h3','',x.title),readable(x.notes));const tools=actions(stateSelect('materials',x,draw),button('Изменить',()=>editItem('materials',x)));if(safeURL(x.url))tools.prepend(link(x.url,'Открыть'));b.append(tools);g.append(b)}holder.append(box(node('h2','','Материалы и ссылки'),g))}if(r.sources.length)holder.append(sourceCards(r.sources,'Связанные исходники'));if(!holder.children.length)holder.append(empty('Нет подходящих записей.'))}const workspace=node('details','sk-fold sk-topic-records');workspace.append(node('summary','','Задачи, файлы и источники'),grid('pj-filters',q,kind,st,button('Сбросить',()=>{q.value='';kind.value='';fillStatuses();st.value='';draw()})),holder);pane.append(workspace);if(M().materials.some(x=>x.topic===t.id&&!x.archived&&!currentFiles(p,x)))pane.append(archiveButton(p));q.oninput=st.onchange=draw;kind.onchange=()=>{fillStatuses();draw()};fillStatuses();draw();workspace.append(actions(button('Изменить тему',()=>editTopic(t)),stateSelect('topics',t),button('Все темы',()=>openTopic(''))))}
function supplement(type){return workbench.selection(p,pane,type,(k,a)=>editItem(k,null,a),showSource)}
function topics(){const active=M().topics.find(x=>x.id===selectedTopic);if(active){topicDetail(active);return}heading('Темы','Открой направление, чтобы увидеть его задачи, решения, материалы и исходники.',[addButton('Добавить тему',()=>editItem('topics'))]);const g=grid('pj-topic-grid'),q=node('input','pv-search'),st=statusFilter('topics',M().topics);q.type='search';q.placeholder='Найти тему';q.setAttribute('aria-label','Поиск темы');pane.append(grid('pj-filters',q,st,button('Сбросить',()=>{q.value='';st.value='';draw()})),g);function draw(){g.replaceChildren();for(const t of M().topics.filter(x=>(!st.value||entryState('topics',x)===st.value)&&[displayFile(p,x),x.notes,x.presentation?.summary].some(y=>String(y||'').toLowerCase().includes(q.value.toLowerCase())))){const r=topicRecords(t),d=t.presentation||{},done=r.tasks.filter(x=>x.status==='Готово').length,e=node('article','pj-topic-card');e.dataset.tone=r.tasks.length&&done===r.tasks.length?'success':r.questions.some(x=>x.status==='Открыт')?'warning':'active';const title=node('button','pj-topic-title',displayFile(p,t));title.type='button';title.onclick=()=>openTopic(t.id);e.append(title,readable(d.summary||t.notes));const counts=node('div','pj-topic-counts');counts.append(node('span','',r.tasks.length+' задач'),node('span','',r.questions.length+' решений'),node('span','',r.materials.length+r.sources.length+' материалов'));e.append(counts);if(r.tasks.length){const progress=node('progress');progress.max=r.tasks.length;progress.value=done;progress.setAttribute('aria-label','Готово '+done+' из '+r.tasks.length);e.append(progress,node('small','pv-caption','Готово '+done+' из '+r.tasks.length))}const tools=actions(stateSelect('topics',t,draw),button('Открыть тему',()=>openTopic(t.id),{primary:true}),button('Изменить',()=>editTopic(t)));e.append(tools);g.append(e)}if(!g.children.length)g.append(empty('Темы не найдены.'))}q.oninput=st.onchange=draw;draw()}
function taskStatus(t){return stateSelect('tasks',t,()=>{if(dlg.open)close();render()})}
function taskRow(t){const e=node('article','pj-task-row');e.dataset.tone=tone(t.status);const check=node('input','pj-task-check');check.type='checkbox';check.checked=t.status==='Готово';check.setAttribute('aria-label','Выполнено: '+t.title);check.onchange=async()=>{if(!await requireWriter()){check.checked=t.status==='Готово';return}const old=t.status;t.status=check.checked?'Готово':'Не начали';log('Статус: '+t.title+' · '+old+' → '+t.status);render()};const copy=node('div','pj-task-copy'),title=node('button','pj-task-title',t.title);title.type='button';title.onclick=()=>taskDetail(t);copy.append(title);if(t.status==='В работе'&&t.notes)copy.append(node('p','pj-task-summary',t.notes));if(t.reports?.length)copy.append(node('small','pj-report-count','Отчётов о выполнении: '+t.reports.length));const meta=node('div','pj-task-meta');if(t.topic)meta.append(node('span','',titleOf(M().topics,t.topic)));if(t.owner)meta.append(node('span','',titleOf(M().team,t.owner)));if(t.due)meta.append(node('span','','Срок: '+t.due));if(meta.children.length)copy.append(meta);const tools=node('div','pj-task-controls');const statusLink=node('button','sk-task-state',t.status);statusLink.onclick=()=>taskDetail(t);statusLink.title='Открыть задачу и изменить статус';tools.append(statusLink);e.append(check,copy,tools);return e}
function taskReport(t){const b=modal('Отчёт по задаче'),f=node('form','pv-form');const notes=node('textarea'),links=node('textarea'),date=node('input'),state=node('select');date.type='date';date.value=new Date().toLocaleDateString('sv-SE');notes.required=true;notes.placeholder='Что сделано, какой результат, что осталось проверить';links.placeholder='Ссылки на готовые страницы, файлы и результаты — каждая с новой строки';for(const val of ['Не менять',...status]){const o=node('option','',val);o.value=val;state.append(o)}state.value=t.status==='Готово'?'Готово':'Не менять';for(const [title,el] of [['Дата выполнения',date],['Что сделано и результат',notes],['Ссылки и подтверждения',links],['Статус задачи',state]]){const l=node('label','',title);l.append(el);f.append(l)}const save=button('Сохранить отчёт',()=>{},{primary:true});save.type='submit';f.append(actions(save,button('Отмена',close)));b.append(f);f.onsubmit=async ev=>{ev.preventDefault();if(!await requireWriter())return;(t.reports??=[]).push({id:uid(),date:date.value,notes:notes.value.trim(),links:links.value.trim(),status:state.value==='Не менять'?t.status:state.value,createdAt:new Date().toISOString()});if(state.value!=='Не менять')t.status=state.value;log('Добавлен отчёт по задаче: '+t.title);close();render()}}
function taskDetail(t){const b=modal(t.title);b.classList.add('pj-source-modal');const meta=node('div','pj-source-meta');meta.append(tagged(t.status),node('span','',titleOf(M().team,t.owner)||'Без ответственного'),node('span','',t.due?'Срок: '+t.due:'Без срока'));b.append(meta,infoSection('Описание',t.notes||'Без описания'));if(t.steps)b.append(infoSection('Шаги',t.steps));if(t.links){const l=localLinks(t.links);if(l.children.length)b.append(infoSection('Рабочие ссылки',l))}const reports=node('div','pj-task-reports');for(const r of t.reports||[]){const e=node('article','pj-task-report');e.append(node('strong','',r.date||'Дата не указана'),readable(r.notes));const links=localLinks(r.links);if(links.children.length)e.append(links);if(r.status)e.append(tagged(r.status));reports.append(e)}b.append(infoSection('Отчёты и результаты · '+(t.reports||[]).length,reports.children.length?reports:node('p','','Отчётов пока нет. Здесь фиксируется выполненная работа и ссылки на результат.')));const controls=actions(taskStatus(t),button('Записать результат',()=>taskReport(t),{primary:true}),button('Изменить задачу',()=>editItem('tasks',t)),button(t.archived?'Восстановить':'В архив',async()=>{if(!await requireWriter())return;t.archived=!t.archived;log('Изменён архив: '+t.title);close();render()}));b.append(controls)}
function taskTile(t){const e=node('article','pj-kanban-card');e.dataset.tone=tone(t.status);const topic=M().topics.find(x=>x.id===t.topic);if(topic)e.append(node('small','pj-kanban-topic',topic.title));const title=node('button','pj-task-title',t.title);title.type='button';title.onclick=()=>taskDetail(t);e.append(title);if(t.notes)e.append(node('p','pj-kanban-summary',compactText(t.notes)));if(t.due)e.append(node('small','pj-kanban-topic','Срок: '+t.due));const tools=node('div','pj-kanban-controls');tools.append(taskStatus(t),button('Изменить',()=>editItem('tasks',t)));e.append(tools);return e}
function tasks(){heading('Задачи','',[addButton('Добавить задачу',()=>editItem('tasks'))]);if(supplement('tasks'))return;const bar=grid('pj-tabs');for(const [id,l] of [['list','Список'],['kanban','Канбан'],['archive','Архив']]){const x=button(l,()=>{taskMode=id;render()});if(taskMode===id)x.classList.add('selected');bar.append(x)}const filters=grid('pj-filters pj-task-filters'),q=node('input'),topic=node('select'),person=node('select'),st=node('select'),holder=grid('pj-section'),count=node('p','pv-caption');q.type='search';q.placeholder='Найти задачу';q.setAttribute('aria-label','Поиск задач');topic.setAttribute('aria-label','Тема');person.setAttribute('aria-label','Ответственный');st.setAttribute('aria-label','Статус');q.value=taskFilters.query;function options(el,arr,val=''){for(const [v,t] of arr){const o=node('option','',t);o.value=v;el.append(o)}el.value=val}options(topic,[['','Все темы'],...M().topics.map(t=>[t.id,t.title])],taskTopic);options(person,[['','Вся команда'],...M().team.map(t=>[t.id,t.title])],taskFilters.owner);options(st,[['','Все статусы'],...opt(status)],taskFilters.status);filters.append(q,topic,person,st,button('Сбросить',()=>{q.value='';topic.value='';person.value='';st.value='';draw()}));const more=node('details','sk-fold'),summary=node('summary','','Поиск, фильтры и вид задач');more.open=!!(taskTopic||taskFilters.query||taskFilters.status||taskFilters.owner||taskMode!=='list');more.append(summary,bar,filters);pane.append(more,count,holder);
function draw(){taskTopic=topic.value;taskFilters={query:q.value,owner:person.value,status:st.value};holder.replaceChildren();const a=M().tasks.filter(t=>!!t.archived===(taskMode==='archive')&&(!topic.value||t.topic===topic.value)&&(!person.value||t.owner===person.value)&&(!st.value||t.status===st.value)&&String(t.title+' '+t.notes+' '+t.steps).toLowerCase().includes(q.value.toLowerCase()));count.textContent=(taskMode==='archive'?'В архиве':taskMode==='kanban'?'На доске':'Задач')+' · '+a.length;summary.textContent=(taskTopic||taskFilters.query||taskFilters.status||taskFilters.owner)?'Фильтры включены · изменить':'Поиск, фильтры и вид задач';if(taskMode==='kanban'){const g=grid('pj-kanban');for(const v of status){const rows=a.filter(x=>x.status===v),col=node('section','pj-kanban-column');col.dataset.tone=tone(v);const head=node('header','pj-kanban-header');head.append(node('h2','',v),node('span','pj-kanban-count',String(rows.length)));col.append(head);const list=grid('pj-kanban-list');for(const t of rows)list.append(taskTile(t));if(!rows.length)list.append(node('p','pv-caption','Нет задач'));col.append(list);g.append(col)}holder.append(g)}else{
 const finished=a.filter(t=>t.status==='Готово'),current=a.filter(t=>t.status==='В работе'),later=a.filter(t=>!finished.includes(t)&&!current.includes(t));
 function block(label,rows,folded=false){
   if(!rows.length)return;
   const section=node(folded?'details':'section','pv-box pj-task-group sk-task-group');
   section.append(node(folded?'summary':'h2','',label+' · '+rows.length),...rows.map(taskRow));holder.append(section)
 }
 block('В работе',current);block('Остальные задачи',later);block('Выполнено',finished,!!(current.length+later.length)&&!st.value&&!q.value);
 if(!holder.children.length)holder.append(empty('Нет задач по выбранным условиям.'))}}for(const e of [q,topic,person,st])e.addEventListener(e===q?'input':'change',draw);draw()}

function collection(type,title,desc){heading(title,workbench.config(p)?'':desc,[addButton('Добавить',()=>editItem(type))]);if(supplement(type))return;const rows=M()[type],g=grid('pj-section'),filters=grid('pj-filters'),q=node('input','pv-search'),st=statusFilter(type,rows),topic=node('select'),count=node('span','pv-caption');q.type='search';q.placeholder='Найти запись';q.setAttribute('aria-label','Поиск записей');topic.setAttribute('aria-label','Тема');for(const [v,t] of [['','Все темы'],...M().topics.map(x=>[x.id,x.title])]){const o=node('option','',t);o.value=v;topic.append(o)}filters.append(q,st);if(type==='questions')filters.append(topic);filters.append(count,button('Сбросить',()=>{q.value='';st.value='';topic.value='';draw()}));pane.append(filters,g);function draw(){g.replaceChildren();const a=rows.filter(x=>(!st.value||entryState(type,x)===st.value)&&(!topic.value||x.topic===topic.value)&&String(x.title+' '+x.notes).toLowerCase().includes(q.value.toLowerCase()));count.textContent=a.length+' из '+rows.length;for(const x of a){const e=panel(x.title,readable(x.notes),tone(entryState(type,x)));e.classList.add('pj-collection-entry');if(type==='questions'&&x.topic){const t=M().topics.find(t=>t.id===x.topic);if(t)e.append(button(t.title,()=>openTopic(t.id)))}if(type==='team')e.append(node('p','','Назначено задач: '+activeTasks().filter(t=>t.owner===x.id).length));e.append(actions(stateSelect(type,x,draw),button('Изменить',()=>editItem(type,x))));g.append(e)}if(!a.length)g.append(empty('Нет подходящих записей.'))}q.oninput=draw;st.onchange=topic.onchange=draw;draw()}
function materials(){heading(tab==='@versions'?'История и исходники':'Материалы',tab==='@versions'?'Другие редакции, оригиналы и служебные файлы.':'Рабочая подборка по темам. Подтверждённые итоги отмечены отдельно.',[addButton('Добавить исходник',()=>sourceForm()),button('Добавить заметку',()=>editItem('materials'))]);const m=M(),search=node('input','pv-search'),holder=grid('pj-section');
const curated=tab==='materials'&&workbench.config(p);
if(curated)supplement('materials');search.type='search';search.placeholder='Найти материал или ссылку';search.setAttribute('aria-label','Поиск материалов');const filters=grid('pj-filters'),kind=node('select'),topic=node('select');kind.setAttribute('aria-label','Тип материала');topic.setAttribute('aria-label','Тема материала');for(const [v,t] of [['all','Все материалы'],['links','Ссылки и заметки'],['sources','Исходные записи']]){let o=node('option','',t);o.value=v;kind.append(o)}const filterOptions=new Map();
for(const x of [...m.materials,...m.sources]){const g=groupOf(x);filterOptions.set(g.key,g.title)}
for(const [v,t] of [['','Все темы'],...filterOptions]){let o=node('option','',t);o.value=v;topic.append(o)}
if(materialTopic&&!topic.value){const i=desk.books?.[p.id]?.readingMap?.[materialTopic];if(i!=null)topic.value='group-'+i}
const shared=new Map();
if(['skazka-work','skazka-vibecoding'].includes(p.id)){
 const peer=records.find(x=>x.id===(p.id==='skazka-work'?'skazka-vibecoding':'skazka-work')&&!x.archived);
 const urls=new Set((peer?.space?.materials||[]).filter(x=>!x.archived&&x.url).map(x=>x.url));
 for(const x of m.materials)if(!x.archived&&urls.has(x.url))shared.set(x.url,peer.title);
}
if([...m.sources,...m.materials].some(x=>x.archived)){const opt=node('option','','Архив материалов');opt.value='archived';kind.append(opt)}
const hasFinal=[...m.sources,...m.materials].some(x=>x.finalVersion&&!x.archived);if(hasFinal){const o=node('option','','Итоговые');o.value='final';kind.prepend(o);kind.value='final'}for(const [v,t] of [['current','Основные материалы'],['prior','История и исходники']]){const opt=node('option','',t);opt.value=v;kind.prepend(opt)}
kind.value=tab==='@versions'?'prior':'current';
const visible=x=>kind.value==='archived'?!!x.archived:!x.archived&&(kind.value==='current'?currentFiles(p,x):kind.value==='prior'?!currentFiles(p,x):kind.value!=='final'||x.finalVersion);
if(shared.size){const opt=node('option','','Общие материалы · '+shared.size);opt.value='shared';kind.append(opt)}
const st=statusFilter('materials',m.materials);for(const v of sourceStates)if(![...st.options].some(o=>o.value===v)){const o=node('option','',v);o.value=v;st.append(o)}filters.append(kind,topic,st,button('Сбросить',()=>{search.value='';kind.value=tab==='@versions'?'prior':'current';topic.value='';st.value='';draw()}));const more=node('details','sk-fold');more.open=!!topic.value;more.append(node('summary','',hasFinal?'Итоговые · показать все или открыть архив':'Фильтры и архив'),filters);const archive=button('История и исходники',()=>change('@versions'),{primary:tab==='@versions'});
if(curated){
 const catalog=node('section','sk-fold fo-catalog');
 catalog.id='topicFiles';catalog.append(node('h2','','Файлы по темам'),search,more,holder);
 pane.append(catalog,actions(archive));
 const btn=button('Найти файл',()=>{search.focus({preventScroll:true});catalog.scrollIntoView({block:'start'})},{icon:'search'});btn.classList.add('lv-jumpFiles');
 const actionsBox=pane.querySelector('.pv-head .pv-actions');if(actionsBox)actionsBox.prepend(btn)
}
else pane.append(actions(button('Основные',()=>change('materials'),{primary:tab!=='@versions'}),archive),search,more,holder);search.className='pv-search';function draw(){more.querySelector('summary').textContent=kind.value==='final'?'Итоговые · показать все или открыть архив':'Фильтры и архив';holder.replaceChildren();const q=search.value.toLowerCase().trim(),terms=searchTerms(q),match=x=>hasTerms([groupOf(x).title,displayFile(p,x),x.title,x.notes,x.text].join(' '),terms);const groups=new Map();for(const r of m.materials.filter(x=>visible(x)&&kind.value!=='sources'&&(kind.value!=='shared'||shared.has(x.url))&&(!topic.value||groupOf(x).key===topic.value)&&(!st.value||entryState('materials',x)===st.value)&&match(x))){const label=groupOf(r).title;if(!groups.has(label))groups.set(label,[]);groups.get(label).push(r)}const seen=new Set();
function entry(x,isSource=false){
 const wrap=node('div','sk-file'),main=node('div','sk-file-main');
 const book=desk.books?.[p.id],unit=book?.unitKeys?.['m:'+x.id];const open=isSource?button(x.title,()=>showSource(x)):unit!=null?button(x.title,()=>{const b=modal(x.title);b.classList.add('pj-source-modal');b.append(documentView(book.units[unit]))}):safeURL(x.url)?link(x.url,displayFile(p,x)):button(x.title,()=>modal(x.title).append(readable(x.notes)));
 open.classList.add('sk-file-title');main.append(open);
 if(fileMark(p,x))main.append(node('small','sk-active',fileMark(p,x)));
 if(shared.has(x.url))main.append(node('small','pv-caption','Также в проекте «'+shared.get(x.url)+'»'));
 if(x.url?.startsWith('https://chatgpt.com/library')&&!records.some(r=>r.details?.storedFiles?.some(f=>f.libraryFileId&&x.url.includes(f.libraryFileId))))main.append(node('small','pv-caption','Только ссылка на Library'));
 const extra=node('details','sk-file-more');extra.append(node('summary','','Подробнее'));
 const tools=actions(stateSelect(isSource?'sources':'materials',x,draw),button('Изменить',()=>isSource?sourceForm(x):editItem('materials',x)));
 if(!x.archived)tools.append(button(x.finalVersion?'Снять отметку':'Считать итоговым',async()=>{if(!await requireWriter())return;x.finalVersion=!x.finalVersion;log((x.finalVersion?'Выбран итоговый материал · ':'Снята отметка · ')+x.title);render()}));
 if(!isSource&&x.notes)extra.append(readable(x.notes));
 if(isSource&&safeURL(x.url))extra.append(link(x.url,'Открыть файл'));
 if(!isSource&&x.url)for(const y of m.sources.filter(y=>y.url===x.url&&!y.archived))extra.append(button('Исходная запись · '+y.title,()=>showSource(y)));
 extra.append(tools);wrap.append(main,extra);return wrap
}
function chapter(label,items,isSource){
 if(!items.length)return;
 const part=node('details','sk-fold sk-files');part.open=!!(q||topic.value||st.value||items.length<4||kind.value==='final');
 part.append(node('summary','',label+' · '+items.length));for(const r of items)part.append(entry(r,isSource));holder.append(part)
}
for(const [label,items] of groups){for(const x of items)if(x.url)seen.add(x.url);chapter(label,items,false)}
const originals=m.sources.filter(x=>visible(x)&&kind.value!=='links'&&kind.value!=='shared'&&!(kind.value!=='sources'&&x.url&&seen.has(x.url)&&!x.finalVersion)&&(!topic.value||groupOf(x).key===topic.value||x.topicIds?.includes(topic.value))&&(!st.value||entryState('sources',x)===st.value)&&match(x));
chapter('Исходные тексты и записи',originals,true);
if(!groups.size&&!originals.length)holder.append(empty(kind.value==='prior'&&!q?'Других версий пока нет.':'По этим условиям ничего не найдено.'))}search.oninput=kind.onchange=topic.onchange=st.onchange=draw;draw()}
function dates(){heading('Сроки','',[addButton('Добавить задачу',()=>editItem('tasks'))]);if(supplement('dates'))return;const a=activeTasks(),st=statusFilter('tasks',a),q=node('input','pv-search'),holder=grid('pj-section');q.type='search';q.placeholder='Найти задачу';pane.append(grid('pj-filters',q,st),holder);function draw(){holder.replaceChildren();const rows=a.filter(t=>(!st.value||t.status===st.value)&&String(t.title+' '+t.notes).toLowerCase().includes(q.value.toLowerCase()));for(const [title,items] of [['По датам',rows.filter(t=>t.due).sort((a,b)=>a.due.localeCompare(b.due))],['Без срока',rows.filter(t=>!t.due)]]){if(!items.length)continue;const b=box(node('h2','',title+' · '+items.length));b.classList.add('pj-task-group');for(const t of items)b.append(taskRow(t));holder.append(b)}}q.oninput=st.onchange=draw;draw()}
function slides(){let a=M().slides;slide=Math.max(0,Math.min(slide,a.length-1));heading('Презентация для команды','Рабочие слайды проекта.',[addButton('Слайд',()=>editItem('slides'))]);if(supplement('slides'))return;if(!a.length){pane.append(empty('Добавьте первый слайд.'));return}let side=grid('pj-slide-index'),r=grid('pj-section'),s=grid('pj-slide',node('h2','',a[slide].title),node('p','',a[slide].notes));a.forEach((v,i)=>{let b=button((i+1)+' · '+v.title,()=>{slide=i;render()});if(i===slide)b.classList.add('selected');side.append(b)});r.append(s,actions(button('←',()=>{slide=Math.max(0,slide-1);render()}),node('span','',(slide+1)+' / '+a.length),button('→',()=>{slide=Math.min(a.length-1,slide+1);render()}),button('Редактировать',()=>editItem('slides',a[slide])),button('На весь экран',()=>s.requestFullscreen?.().catch(()=>{}))));pane.append(grid('pj-slide-layout',side,r))}

let boardEdit=false,graphWatch;
function board(){
 const m=M();boardIndex=Math.max(0,Math.min(boardIndex,m.boards.length-1));
 const b=m.boards[boardIndex];
 if(boardEdit||!b?.nodes.length){
   if(b?.nodes.length)pane.append(button('← Смотреть схему',()=>{boardEdit=false;connecting=false;firstNode=null;render()}));
   boardEditor();return
 }
 const edit=button('Редактировать схему',()=>{boardEdit=true;render()});
 const tabs=grid('pj-tabs');
 m.boards.forEach((v,i)=>tabs.append(button(v.title,()=>{boardIndex=i;undo=[];render()},{primary:boardIndex===i})));
 if(m.boards.length>1)pane.append(tabs);
 if(desk.fieldbook?.sections?.[p.id]){graphWatch=leaves.board(p,b,pane);if(graphWatch){pane.append(edit);return}}
 heading('Доска','',[edit]);folio.trail(p,pane);
 const shell=node('section','v-board'),title=node('div','v-boardhead'),map=node('div','v-map'),note=node('div','v-inspect');
 title.append(node('h2','',b.title),button('На весь экран',()=>{if(document.fullscreenElement)document.exitFullscreen();else if(shell.requestFullscreen)shell.requestFullscreen().catch(()=>shell.classList.toggle('v-big'));else shell.classList.toggle('v-big')}));
 shell.append(title,map,note);pane.append(shell);
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('class','v-wire');svg.setAttribute('aria-hidden','true');map.append(svg);
 const cards=new Map(),num=new Map(b.nodes.map((n,i)=>[n.id,i+1]));
 function select(n){
  for(const [id,e] of cards)e.setAttribute('aria-pressed',String(n.id===id));
  const links=b.links.filter(([a])=>a===n.id).map(([,id])=>b.nodes.find(x=>x.id===id)).filter(Boolean);
  note.replaceChildren(node('small','dk-overline','Этап '+num.get(n.id)),node('h3','',n.title),node('p','',n.notes||'Можно добавить описание в редакторе.'));
  const a=actions();
  const pos=desk.books?.[p.id]?.board?.[b.id]?.[n.id],chapter=desk.books?.[p.id]?.sections[pos];
  if(chapter)a.append(button(chapter.title,()=>jumpChapter(p,'shelf-'+pos),{primary:true}));
  else if(n.key)a.append(button(chaptersFor(p).find(x=>x.key===n.key)?.label||'Открыть раздел',()=>jumpChapter(p,n.key),{primary:true}));
  for(const target of links)a.append(button('→ '+target.title,()=>{select(target);cards.get(target.id)?.focus()}));
  note.append(a);
  for(const path of svg.querySelectorAll('path'))path.setAttribute('data-on',String(path.dataset.from===n.id))
 }
 b.nodes.forEach((n,i)=>{
   const card=button('',()=>select(n));card.className='v-node';card.dataset.id=n.id;
   const targets=b.links.filter(([id,to])=>n.id===id&&num.has(to)).map(([,to])=>num.get(to));
   card.append(node('small','',String(i+1).padStart(2,'0')),node('strong','',n.title),node('span','',targets.length?'→ '+targets.map(x=>String(x).padStart(2,'0')).join(' / '):'Результат'));
   map.append(card);cards.set(n.id,card)
 });
 function draw(){
  if(!map.isConnected)return;
  const w=map.clientWidth,mobile=w<560;
  const xs=[...new Set(b.nodes.map(n=>n.x))].sort((a,b)=>a-b),ys=[...new Set(b.nodes.map(n=>n.y))].sort((a,b)=>a-b);
  const stack=mobile||xs.length>5||ys.length>4||new Set(b.nodes.map(n=>n.x+'-'+n.y)).size!==b.nodes.length;
  const gap=stack?32:Math.max(14,Math.min(32,w/37)),cols=stack?1:xs.length,width=(w-gap*(cols-1)-(stack?28:0))/cols;
  const pts=new Map();
  let h=92;
  for(const el of cards.values()){el.style.width=width+'px';el.style.height='auto';h=Math.max(h,el.offsetHeight)}
  b.nodes.forEach((n,i)=>{
   const el=cards.get(n.id),x=stack?0:xs.indexOf(n.x)*(width+gap),y=(stack?i:ys.indexOf(n.y))*(h+gap+14);
   el.style.left=x+'px';el.style.top=y+'px';el.style.height=h+'px';pts.set(n.id,{x,y})
  });
  const height=(stack?b.nodes.length:ys.length)*(h+gap+14)-gap-14;
  map.style.height=height+'px';svg.setAttribute('viewBox','0 0 '+w+' '+height);svg.replaceChildren();
  for(const [a,z] of b.links){
   let u=pts.get(a),v=pts.get(z);if(!u||!v||a===z)continue;
   const path=document.createElementNS(NS,'path');let d;
   if(stack&&Math.abs(u.y-v.y)>h+gap+15){
    const y=u.y+h*.5,t=v.y+h*.5;d='M'+width+' '+y+' H'+(w-8)+' V'+t+' H'+(width+3)+' m6 -4 l-6 4 6 4'
   }else if(u.y===v.y){
    const sign=v.x>u.x?1:-1,start=u.x+(sign===1?width:0),end=v.x+(sign===1?0:width)-sign*3;
    d='M'+start+' '+(u.y+h/2)+' H'+end+' m'+(-6*sign)+' -4 l'+6*sign+' 4 '+(-6*sign)+' 4'
   }else{
    const sign=v.y>u.y?1:-1,start=u.y+(sign===1?h:0),end=v.y+(sign===1?0:h)-3*sign;
    d='M'+(u.x+width/2)+' '+start+' V'+((start+end)/2)+' H'+(v.x+width/2)+' V'+end+' m-4 '+(-6*sign)+' l4 '+6*sign+' 4 '+(-6*sign)
   }
   path.dataset.from=a;path.setAttribute('d',d);path.setAttribute('data-on',String(cards.get(a)?.getAttribute('aria-pressed')==='true'));svg.append(path)
  }
 }
 select(b.nodes[0]);draw();if(window.ResizeObserver){graphWatch=new ResizeObserver(draw);graphWatch.observe(shell)}
}
window.openProjectItem=(r,kind,x)=>{
 go('projects',r.client,r.id,kind);
 if(kind==='tasks'){taskDetail(x);return}
 const box=modal(x.title);box.append(node('p','pf-note',x.notes||x.status||''),button('Изменить',()=>{close();editItem(kind,x)}))
};
function servicePage(t,article){
 const d=desk.offer;
 const lead=node('div','v-offer');lead.append(node('small','dk-overline','Совместная услуга'),node('h2','',d.title),node('p','',d.lead));
 const split=node('div','dk-split');for(const [i,[name,txt]] of d.steps.entries()){
 const card=node('article','dk-unit '+(i?'dk-sea':'dk-sand'));card.append(node('h3','',name),node('p','',txt));split.append(card)}
 lead.append(split,node('h3','','Что ещё согласовать'),node('p','',d.next),actions(button('Мои прайсы',atlas.goPrices,{primary:true}),button('Кейсы',()=>go('cases')),button('Сотрудничество',()=>jumpChapter(p,'@'+d.partner))));
 article.append(lead);const raw=documentView(t.notes);article.append(raw);atlas.fold(raw,'Исходные заметки')
}
function boardEditor(){let m=M();boardIndex=Math.min(boardIndex,m.boards.length-1);let b=m.boards[boardIndex];function snapshot(){undo.push(JSON.stringify({nodes:b.nodes,links:b.links}));if(undo.length>20)undo.shift()}function edit(n){editForm(n?'Изменить блок':'Новый блок',[field('title','Название',n?.title,false,true),field('notes','Содержание',n?.notes,true)],v=>{snapshot();if(n)Object.assign(n,v);else b.nodes.push({id:uid(),...v,x:40+(b.nodes.length%3)*260,y:40+Math.floor(b.nodes.length/3)*170});log('Изменена доска: '+b.title)})}heading('Доска','Блоки, связи, воронки и схемы.',[addButton('Блок',()=>edit()),button('Новая доска',()=>editForm('Новая доска',[field('title','Название','',false,true)],v=>{m.boards.push({id:uid(),title:v.title,nodes:[],links:[]});boardIndex=m.boards.length-1;undo=[];log('Создана доска')}))]);let tabs=grid('pj-tabs');m.boards.forEach((x,i)=>{let bt=button(x.title,()=>{boardIndex=i;connecting=false;firstNode=null;undo=[];render()});if(i===boardIndex)bt.classList.add('selected');tabs.append(bt)});let scroll=grid('pj-board-scroll'),canvas=grid('pj-board');scroll.append(canvas);const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('class','pj-edges');canvas.append(svg);function edges(){svg.replaceChildren();for(const [a,z] of b.links){let x=b.nodes.find(n=>n.id===a),y=b.nodes.find(n=>n.id===z);if(!x||!y)continue;let line=document.createElementNS(NS,'line');for(const [k,v] of Object.entries({x1:x.x+110,y1:x.y+50,x2:y.x+110,y2:y.y+50,stroke:'currentColor','stroke-width':2}))line.setAttribute(k,v);svg.append(line)}}function zoom(v){scale=Math.max(.4,Math.min(1.5,v));canvas.style.zoom=String(scale);zoomLabel.textContent=Math.round(scale*100)+'%'}let zoomLabel=node('span','',Math.round(scale*100)+'%'),tools=actions(button(connecting?'Выберите два блока':'Соединить',()=>{connecting=!connecting;firstNode=null;render()}),button('Отменить правку',()=>{if(undo.length){Object.assign(b,JSON.parse(undo.pop()));markDirty();render()}}),button('−',()=>zoom(scale-.1)),zoomLabel,button('+',()=>zoom(scale+.1)),button('100%',()=>zoom(1)),button('Вся доска',()=>zoom(scroll.clientWidth/1200)),button('На весь экран',()=>scroll.requestFullscreen?.().catch(()=>{})));pane.append(tabs,tools,scroll);zoom(scale);for(const n of b.nodes){let el=grid('pj-block'),editBtn=node('button','pj-edit','✎');editBtn.onclick=e=>{e.stopPropagation();edit(n)};el.append(editBtn,node('h3','',n.title),node('p','',n.notes));el.style.left=n.x+'px';el.style.top=n.y+'px';if(firstNode===n.id)el.classList.add('selected');canvas.append(el);el.onpointerdown=e=>{if(e.target===editBtn)return;if(connecting){if(firstNode&&firstNode!==n.id){snapshot();if(!b.links.some(([a,z])=>a===firstNode&&z===n.id))b.links.push([firstNode,n.id]);connecting=false;firstNode=null;log('Добавлена связь');render()}else{firstNode=n.id;render()}return}let x=e.clientX,y=e.clientY,ox=n.x,oy=n.y,moved=false;el.setPointerCapture(e.pointerId);el.onpointermove=ev=>{let dx=(ev.clientX-x)/scale,dy=(ev.clientY-y)/scale;if(!moved&&Math.abs(dx)+Math.abs(dy)<4)return;if(!moved){snapshot();moved=true}n.x=Math.max(0,Math.min(970,ox+dx));n.y=Math.max(0,Math.min(640,oy+dy));el.style.left=n.x+'px';el.style.top=n.y+'px';edges()};el.onpointerup=el.onpointercancel=()=>{el.onpointermove=null;if(moved)log('Перемещён блок: '+n.title)}}}edges()}
function history(){heading('История','');supplement('history');if(!M().history.length&&workbench.config(p)){if(!workbench.config(p).calendar?.length)pane.append(box(node('p','','События ещё не записаны.'),button('Открыть первый раздел',()=>jumpChapter(p,'shelf-0'))));return}const q=node('input','pv-search'),b=box();q.type='search';q.placeholder='Найти событие или дату';pane.append(q,b);function draw(){b.replaceChildren();for(const x of M().history.filter(x=>String(x.title+' '+x.time).toLowerCase().includes(q.value.toLowerCase()))){const e=node('div','pj-log',x.title);e.append(node('small','',x.time));b.append(e)}if(!b.children.length)b.append(empty('Нет подходящих событий.'))}q.oninput=draw;draw()}
function sectionedNotes(value){const text=String(value||'Пока пусто.'),parts=text.split(/\r?\n(?=#{1,3}\s+)/);if(parts.length===1&&!/^#{1,3}\s/.test(text)){const pieces=text.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z])|;\s+/).map(x=>x.trim()).filter(Boolean);if(pieces.length>1&&text.length<1400){const list=node('ul','pj-structured-list');for(const part of pieces)list.append(node('li','',part));return [box(infoSection('Ключевые сведения',list))]}return [box(readable(text))]}return parts.map(part=>{const match=part.match(/^#{1,3}\s+([^\n]+)\n?([\s\S]*)$/);if(!match)return box(readable(part));const title=match[1],body=match[2];const tone=/провер|огранич|необходим|перед публикац|останов|не найден|требу/i.test(title)?'warning':/правил|роль|архитектур|состояние/i.test(title)?'active':'neutral';const b=panel(title,readable(body),tone);b.classList.add('pj-note-section');return b})}
function custom(){let r=M().custom.find(x=>x.id===tab);if(!r){change('overview');return}heading(r.title,'',[button('Изменить описание',()=>editForm('Изменить раздел',[field('title','Название',r.title,false,true),field('notes','Содержание',r.notes,true)],v=>{Object.assign(r,v);log('Изменён раздел')})),addButton('Ссылка или материал',()=>sourceForm(null,tab))]);if(r.id===pageDirectoryTab()&&M().pageDirectory){if(workbench.config(p)){supplement('materials');pane.append(button('Поиск по файлам и версиям',()=>change('@versions')));const old=node('details','sk-fold');old.append(node('summary','','Исходный указатель'));const save=pane;pane=grid('pj-section');renderPageDirectory(M().pageDirectory);old.append(pane);pane=save;pane.append(old)}else renderPageDirectory(M().pageDirectory);return}if(/дизайн/i.test(r.title))renderDesign(M().design||{});const parts=sectionedNotes(r.notes);if(parts.length===1&&/^#/.test(r.notes||'')){const lines=r.notes.split('\n').slice(1).filter(x=>x.trim());if(lines.length){const body=box();body.classList.add('sk-article');for(const line of lines)body.append(node('p','',line));pane.append(body);return}}pane.append(...parts)}
function projectDetail(r){graphWatch?.disconnect();if(p!==r||state.chapter!=='board')boardEdit=false;if(p!==r){p=r;tab='overview';taskTopic='';taskFilters={query:'',owner:'',status:''};selectedTopic='';materialTopic='';slide=0;boardIndex=0;undo=[];scale=1;connecting=false;firstNode=null}let m=M();const key=state.chapter||'overview';
 selectedTopic=m.topics.find(x=>x.id===key)?.id||'';
 tab=key==='@versions'?'@versions':key==='@prices'&&p.id===desk.priceProject?'@prices':selectedTopic?'topics':modules.some(([id])=>id===key)||m.custom.some(x=>x.id===key)||key==='@reading'&&m.reading?key:'overview';
 document.body.classList.add('project-open');let shell=grid('pj-shell'),menu=grid('pj-nav');pane=grid('pj-content pj-section');let back=button('К проектам',()=>go('projects'),{icon:'arrow'});menu.append(back);const mainLinks=grid('sk-mainlinks'),groups=node('details','sk-more');
groups.append(node('summary','','Другие разделы'));const contents=node('details','sk-contents');
 const chapters=collectionBook.chapters(r)||chaptersFor(r);
 const current=chapters.find(x=>x.key===(key==='@prices'?desk.priceTopic:key));
 const summary=node('summary','',current?'Содержание · '+current.label:'Содержание проекта');
 contents.append(summary);
 const narrow=window.matchMedia('(max-width:767px),(max-width:1366px) and (hover:none) and (pointer:coarse)').matches;
 contents.open=!narrow&&tab!=='overview'&&chapters.length<=10;
 for(const c of chapters){
  const dest=button(c.label,()=>jumpChapter(r,c.key));dest.className='sk-chapter-link';
  if(key===c.key||key==='@prices'&&c.key===desk.priceTopic)dest.setAttribute('aria-current','page');
  contents.append(dest)
 }
 menu.append(mainLinks);if(chapters.length&&tab!=='overview')menu.append(contents);menu.append(groups);
const used=new Set(),tabs=[...modules,...m.custom.map(x=>[x.id,x.title,'folder'])];
function navGroup(label,ids){
 const rows=tabs.filter(([id])=>ids.includes(id)&&!used.has(id));
 if(!rows.length)return;
 const target=label?node('details','sk-nav-section'):mainLinks;
 if(label){target.append(node('summary','',label));groups.append(target)}
 for(const [id,n,ico] of rows){
   used.add(id);
   const e=node('button');e.type='button';e.append(icon(ico),node('span','',desk.books?.[r.id]?.labels?.[id]||n));
   if(tab===id&&!current){e.setAttribute('aria-current','page');if(label){groups.open=true;target.open=true}}
   e.onclick=()=>{if(id==='topics')selectedTopic='';change(id)};target.append(e)
 }
}
const matching=re=>m.custom.filter(x=>re.test(x.title)).map(x=>x.id);
for(const pin of ['overview','tasks','materials','questions','board','dates'])navGroup('',[pin]);
 for(const c of chapters)if(!c.key.startsWith('@'))used.add(c.key);
navGroup('О проекте',['team',...matching(/паспорт|эксперт|ресурс|цели|рабочий статус|распаковк/i)]);
navGroup('Стратегия',matching(/бренд|аудитори|продукт|стратег|клиентск|довери|риски|коммерческ/i));
navGroup('План работы',['topics','dates','board','ideas',...matching(/дорожная карта/i)]);
navGroup('Реализация',['slides',...matching(/страниц|воронк|дизайн|техническ|лид-магнит|mini app|контент|версии/i)]);
navGroup('Итоги и история',['history',...matching(/итог|метрик|финанс|результат|кейс|полнот/i)]);
navGroup('Другие разделы',tabs.map(x=>x[0]));
groups.append(button('Добавить раздел',()=>editForm('Новый раздел',[field('title','Название','',false,true),field('notes','Содержание','',true)],v=>{let id=uid();m.custom.push({id,...v});state.chapter=tab=id;updateAddress();log('Добавлен раздел: '+v.title)}),{icon:'plus'}));if(m.principle)groups.append(node('p','pv-caption',m.principle));shell.append(menu,pane);root.append(shell);const crumb=node('nav','pj-crumb');crumb.setAttribute('aria-label','Путь внутри проекта');const client=clients.find(c=>c.id===r.client);crumb.append(button('Проекты',()=>go('projects')));if(client)crumb.append(node('span','','›'),button(client.title,()=>go('projects',client.id)));crumb.append(node('span','','›'),button(titleFor(r),()=>change('overview')));if(tab!=='overview')crumb.append(node('span','','›'),node('strong','',current?.label||m.topics.find(x=>x.id===selectedTopic)?.title||names[tab]||m.custom.find(x=>x.id===tab)?.title||''));pane.append(crumb);if(workbench.config(r))workbench.shell(r,shell,pane,groups,tab,key);switch(tab){case '@versions':materials();break;case '@prices':pane.append(atlas.prices(),button('Все предложения и исходники',()=>change(desk.priceTopic)));break;case '@reading':readingPage(m);break;case 'overview':overview();break;case 'topics':topics();break;case 'tasks':tasks();break;case 'board':board();break;case 'slides':slides();break;case 'questions':collection('questions','Вопросы и решения','Что ещё нужно обсудить и что уже решено.');break;case 'team':collection('team','Команда','Участники и их роли.');break;case 'materials':materials();break;case 'ideas':collection('ideas','Банк идей','Идеи не становятся задачами автоматически.');break;case 'dates':dates();break;case 'history':history();break;default:custom()}leaves.context(r,key,pane);linked();
  if(current&&tab!=='overview'){
    const related=chapters.filter(c=>c.key!=='@cases'&&(!c.key.startsWith('@')||c.key==='@reading'));
    const index=related.indexOf(current),nav=node('nav','sk-pager');
    if(index>0)nav.append(button('← '+related[index-1].label,()=>jumpChapter(r,related[index-1].key)));
    if(index>=0&&index+1<related.length)nav.append(button(related[index+1].label+' →',()=>jumpChapter(r,related[index+1].key)));
    pane.append(nav)
  }
}
window.SkazkaOpenMaterial=(projectId,materialId,isSource=false)=>{const r=records.find(x=>x.id===projectId&&x.type==='projects'&&!x.archived),m=r?.space?.[isSource?'sources':'materials']?.find(x=>x.id===materialId);if(!m)return false;close();go('projects',r.client||null,r.id,currentFiles(r,m)?'materials':'@versions');if(!isSource&&(m.url?.startsWith('https://github.com/julskazka/rs-0817-data/blob/main/')&&/\.(pdf|png|jpe?g|webp|docx|html?|md|txt|zip|json|css|js)$/i.test(m.url)||m.url?.startsWith('https://chatgpt.com/library')&&records.some(z=>z.details?.storedFiles?.some(f=>m.url.includes(f.libraryFileId))))){const a=atlas.file(m);a.hidden=true;root.append(a);a.click();a.remove();return true}if(isSource){showSource(m);return true}if(privateTextPath(m.url)){openPrivateText(privateTextPath(m.url),m.title);return true}const b=modal(m.title);b.classList.add('pj-source-modal');b.append(infoSection('Описание',m.notes||'Без описания'),actions(...(safeURL(m.url)?[link(m.url,'Открыть')]:[]),button('Изменить',()=>editItem('materials',m))));return true};
detail=function(r){
 const newRoute=desk.books?.[r.id]?.topicsTo?.[state.chapter];
 if(newRoute&&!r.archived){
  const target=records.find(t=>t.id===newRoute[0]&&!t.archived);
  if(target){state.record=target.id;state.client=target.client;state.chapter='shelf-'+newRoute[1];updateAddress(true);return projectDetail(target)}
 }
 if(r.type==='projects'&&!r.archived)projectDetail(r);else oldDetail(r)
};
render=function(){let r=records.find(x=>x.id===state.record);if(!r||r.type!=='projects'||r.archived||library.where(r,state.chapter||'')){graphWatch?.disconnect();document.body.classList.remove('project-open');p=null}for(const e of nav.querySelectorAll('button')){e.title=labels[e.dataset.section]||'';e.setAttribute('aria-label',e.title)}oldRender()};
render();
})();

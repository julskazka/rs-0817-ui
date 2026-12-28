'use strict';
const workbench=(()=>{
 const book=r=>desk.books?.[r.id],config=r=>book(r)?.work,client=r=>clients.find(c=>r.client===c.id);
 const open=(r,key='')=>go('projects',r.client||null,r.id,key);
 const btn=(text,fn,cls='')=>{const e=node('button','wk-btn '+cls,text);e.type='button';e.onclick=fn;return e};
 const line=(cls,...children)=>{const el=node('div','wk-'+cls);el.append(...children);return el};
 const statuses=['Готово','В работе','Жду'];
 const link=(r,k)=>{if(typeof k==='number')open(r,'shelf-'+k);else if(k==='@prices')atlas.goPrices();else jumpChapter(r,k)};
 const heading=(s,level=2)=>node('h'+level,'wk-heading',s);
 const statusIcons=['M4 12l5 5L20 6','M12 3v4m0 10v4M3 12h4m10 0h4M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3','M12 7v5l4 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0'];
 function symbol(d){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','wk-symbol');path.setAttribute('d',d);svg.append(path);return svg
 }
 function model(r){
  const preset=config(r);if(!preset)return null;
  const overrides=r.space.deskNotes||{},data={...preset,...overrides};
  const lanes=[[],[],[]],tracked=new Set();
  data.lanes.forEach((list,i)=>list.forEach(item=>{
   let lane=i,card={...item,planned:i===1};
   if(item.trigger){
    const [type,id,before]=item.trigger,x=r.space[type]?.find(a=>a.id===id);
    if(!x||x.archived||tracked.has(id))return;
    tracked.add(id);card.owner=x.owner||x.assignee||'';
    card.taskId=id;card.due=x.due||'';card.pinned=!!x.pinned;
    card.planned=i===1&&!['В работе','На проверке'].includes(x.status);
    if(before!==x.status){
     if(['Отложено','Отложен'].includes(x.status))return;
     lane=['Решён','Готово'].includes(x.status)?0:type==='questions'?2:1;
     card={...card,changed:true,planned:false,title:x.title,desc:x.status+(x.notes?' · '+x.notes.slice(0,112):''),action:()=>window.openProjectItem(r,type,x)}
    }
   }
   lanes[lane].push(card)
  }));
  for(const t of r.space.tasks||[])if(!t.archived&&['В работе','На проверке'].includes(t.status)&&!tracked.has(t.id)){
   const lane=t.status==='На проверке'?2:1;
   tracked.add(t.id);
   lanes[lane].push({title:t.title,taskId:t.id,owner:t.owner||t.assignee||'',planned:false,due:t.due||'',pinned:!!t.pinned,desc:t.due?'До '+t.due:'Открыть задачу',action:()=>window.openProjectItem(r,'tasks',t)})
  }
  for(const col of lanes)col.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||Number(!!a.planned)-Number(!!b.planned)||(a.due||'9999').localeCompare(b.due||'9999')||Number(!!b.changed)-Number(!!a.changed));
  return {...data,lanes}
 }
 function edit(r){
  const m={...config(r),...r.space.deskNotes};
  const fields=[field('brief','О проекте',m.brief,true,true),field('stage','Этап',m.stage,false,true)];
  m.lanes.forEach((list,i)=>list.forEach((x,j)=>{
   fields.push(field('title'+i+j,statuses[i]+' · '+(j+1),x.title,false,true),field('desc'+i+j,'Подробности',x.desc,true))
  }));
  editForm('Обновить рабочий стол',fields,v=>{
   r.space.deskNotes={brief:v.brief,stage:v.stage,lanes:m.lanes.map((list,i)=>list.map((x,j)=>({...x,title:v['title'+i+j],desc:v['desc'+i+j]})))};
   r.space.history.unshift({title:'Обновлён рабочий стол',time:new Date().toLocaleString('ru-RU')})
  })
 }
 function fast(r,host,filesOnly=false){
  for(const [title,k] of config(r).quick){
   if(filesOnly&&typeof k==='number')continue;
   let a;
   if(typeof k==='string'&&k.startsWith('m:')||k==='@demo'){
    const m=collectionBook.resolve(r,k);if(!m)continue;
    a=atlas.file(m,title)
   }else if(book(r).urls?.[String(k).slice(1)]){a=atlas.file({url:book(r).urls[k.slice(1)][1]},title)}
   else a=btn(title,()=>link(r,k));
   a.classList.add('wk-access');a.append(icon('arrow'));host.append(a)
  }
 }
 function topics(r,i){
  const el=node('nav','wk-contents');el.setAttribute('aria-label','Темы проекта');
  const groups=i==null?null:desk.fieldbook?.sections?.[r.id]?.areas;
  const labels=config(r).topics;
  for(const [caption,order]of groups||[['',labels.map((_,j)=>j)]]){
   if(caption)el.append(node('strong','lv-asideLabel',caption));
   for(const j of order){
    const e=btn(labels[j],()=>open(r,'shelf-'+j),'wk-topic');e.dataset.step=j;
    e.append(icon('arrow'));if(i===j)e.setAttribute('aria-current','page');el.append(e)
   }
  }return el
 }
 function home(r,pane){
  const m=model(r),page=line('home'),lanes=line('lanes');folio.start(r,page);
  m.lanes.forEach((list,i)=>{
   const col=node('section','wk-lane wk-l'+i);
   if(!list.length&&desk.edition)return;
   const planned=i===1&&list.length&&list.every(a=>a.planned);
   const head=heading(planned?'Дальше':statuses[i]);head.prepend(symbol(statusIcons[i]));
   head.append(node('small','fo-count',String(list.length)));
   col.append(head);let rest;
   if(list.length>2){rest=node('details','fo-rest');rest.append(node('summary','','Ещё '+(list.length-2)))}
   list.forEach((x,j)=>{
    const a=btn('',x.action||(()=>link(r,x.to)),'wk-action');
    const copy=node('span');
    copy.textContent=x.desc.replace(/(\d) (?=\d{3}(?:\D|$)|₽)/g,'$1\u00a0');
    if(!planned&&x.planned)a.append(node('small','fo-tag','В плане'));
    a.append(node('strong','',x.title),copy);
    if(x.owner){const person=(r.space.team||[]).find(t=>t.id===x.owner);const name=person?.name||person?.title||x.owner;if(typeof name==='string'&&!/^[a-z]+[-_]/.test(name))a.append(node('small','fo-tag',name))}
    if(x.due)a.append(node('small','fo-tag','Срок · '+x.due));
    if(x.taskId)a.dataset.task=x.taskId;
    (j>=2&&rest?rest:col).append(a)
   });
   if(rest)col.append(rest);lanes.append(col)
  });
  const access=line('accesses');fast(r,access);
  const lower=line('lower',line('topics',heading('В проекте'),topics(r)),line('right',heading('Под рукой'),access));
  const links=line('related');
  const others=records.filter(x=>x.type==='projects'&&!x.archived&&x.id!==r.id&&x.client===r.client);
  if(others.length&&r.client){
   links.append(node('h3','',client(r)?.title||'Мои проекты'));
   for(const x of others)links.append(btn(titleFor(x),()=>open(x)))
   lower.lastChild.append(links)
  }
  lanes.dataset.cols=lanes.children.length;
  if(lanes.children.length>1){
   const fastNav=line('laneNav');
   for(const lane of lanes.children){
    const h=lane.querySelector('h2'),a=btn(h.textContent.replace(/(\d+)$/,' · $1'),()=>atlas.reveal(lane));
    fastNav.append(a)
   }
   page.append(fastNav)
  }
  page.append(lanes,lower);folio.more(r,lower.lastChild);pane.append(page);leaves.project(r,page,lanes,m,lower)
 }
 function editorMenu(r,groups){
  const body=modal('Разделы проекта'),menu=line('menu');
  const routes=[['Паспорт проекта','@classic'],['Сроки','dates'],['Версии и исходники','@versions']];
  for(const [label,key] of routes)menu.append(btn(label,()=>{close();open(r,key)}));
  menu.append(btn('Обновить рабочий стол',()=>edit(r)),btn('Свойства проекта',()=>recordForm(r,'projects')));
  body.append(menu,savedNav.pin(r));
  for(const x of [...groups.children].slice(1)){
   const clone=x.cloneNode(true);
   const orig=[...(x.tagName==='BUTTON'?[x]:x.querySelectorAll('button'))];
   const copies=[...(clone.tagName==='BUTTON'?[clone]:clone.querySelectorAll('button'))];
   copies.forEach((a,j)=>a.onclick=()=>{close();orig[j].click()});
   if(orig.length)body.append(clone)
  }
 }
 function search(r,host){
  const q=node('input','pv-search'),hits=line('results'),box=line('lookup',icon('search'),q,hits);
  q.type='search';q.placeholder='Поиск в проекте';q.setAttribute('aria-label',q.placeholder);hits.hidden=true;host.append(box);
  const hide=()=>{hits.hidden=true};
  let entries;
  function draw(){
   hits.replaceChildren();
   const ts=searchTerms(q.value);if(!ts.length)return hide();
   hits.hidden=false;
   const choices=[];
   const add=(title,where,text,fn,bonus=0)=>{
    let score=normalizeQuery(title)===normalizeQuery(q.value)?10:hasTerms(title,ts)?6:hasTerms(title+' '+where,ts)?4:hasTerms(title+' '+where+' '+text,ts)?2:0;
    if(score)choices.push({title,where,fn,score:score+bonus+(normalizeQuery(title)===normalizeQuery(q.value)?36:0)})
   };
   const b=book(r);
   for(const [title,text,k] of [...b.work.facts,...b.work.ideas,...b.work.calendar])add(title,b.sections[k].title,text,()=>link(r,k));
   model(r).lanes.forEach((list,l)=>list.forEach(x=>add(x.title,statuses[l],x.desc,x.action||(()=>link(r,x.to)))));
   entries??=b.sections.map((s,i)=>collectionBook.entries(r,i));
   b.sections.forEach((s,i)=>{
    const key='shelf-'+i;
    if(s.special&&desk.design?.[s.special]){
     const d=desk.design[s.special];
     add(d.title,'Дизайн',d.aliases,()=>open(r,key));
     d.tabs.forEach((tab,j)=>add(tab.title,d.title,library.tabWords(tab),()=>open(r,key+'-art-'+j),library.matchesTab(tab,d,ts)?12:0));
     return
    }
    add(s.title,'Раздел',[s.summary,s.aliases,b.work.topics[i]].join(' '),()=>open(r,key));
    for(const a of entries[i])add(a.title,s.title,a.body,()=>open(r,key+a.end))
   });
   for(const [title,k] of b.work.quick)add(title,'Под рукой','',()=>{
    const links=line('accesses');fast(r,links);
    const a=[...links.children].find(e=>e.textContent.startsWith(title));if(a){host.append(links);a.click();links.remove()}
   });
   for(const [type,name] of [['tasks','Задача'],['questions','Вопрос'],['ideas','Идея']])for(const x of r.space[type]||[])if(!x.archived)add(x.title,name,x.notes,()=>window.openProjectItem(r,type,x));
   for(const x of r.space.materials||[])if(currentFiles(r,x))add(displayFile(r,x),'Материал',x.notes,()=>window.SkazkaOpenMaterial(r.id,x.id));
   folio.localSearch(r,ts,add);
   const seen=new Set();
   for(const {title,where,fn} of choices.sort((a,b)=>b.score-a.score)){
    if(seen.has(title))continue;seen.add(title);
    const e=btn(title,()=>{hide();fn()});e.append(node('small','',where));hits.append(e)
   }
   if(!seen.size)hits.append(node('p','','В проекте совпадений нет.'));
   hits.append(btn('Искать по всей «Сказке»',()=>{hide();globalSearch(q.value)}))
  }
  q.oninput=draw;q.onfocus=draw;box.onfocusout=e=>{if(!box.contains(e.relatedTarget))hide()};
  box.onkeydown=e=>{if(e.key==='Escape'){q.focus();hide();return}
   if(hits.hidden)return;
   const list=[q,...hits.querySelectorAll('button')];
   if(e.key==='Enter'&&e.target===q){e.preventDefault();list[1]?.click()}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();list[list.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)]?.focus()}
  }
 }
 function shell(r,shell,pane,groups,tab,key){
  shell.className='wk-shell';shell.replaceChildren(pane);
  const m=model(r),c=client(r),isTopic=key.startsWith('shelf-'),home=tab==='overview'&&!isTopic&&key!=='@classic';
  const crumb=node('nav','pj-crumb wk-crumb');crumb.setAttribute('aria-label','Навигация по проектам');crumb.append(btn('Проекты',()=>go('projects')));
  if(c)crumb.append(node('span','','/'),btn(c.title,()=>go('projects',c.id)));
  const picker=btn('Сменить проект ⌄',()=>{
   const modalBody=modal('Перейти в проект'),list=line('switch');
   for(const customer of [null,...clients]){
    const projects=records.filter(x=>x.type==='projects'&&!x.archived&&(customer?x.client===customer.id:!client(x)));
    if(projects.length)list.append(node('h3','',customer?.title||'Мои проекты'));
    for(const other of projects)list.append(btn(titleFor(other),()=>{close();open(other)}))
   }
   modalBody.append(list)
  });crumb.append(node('span','','/'),picker);
  const title=heading(titleFor(r),1);title.append(node('span','wk-stage',m.stage));
  const intro=line('intro',title);if(home&&!desk.fieldbook?.sections?.[r.id])intro.append(node('p','',m.brief));
  if(home&&desk.fieldbook?.sections?.[r.id]){const info=node('details','lv-purpose');info.append(node('summary','',desk.fieldbook.sections[r.id].question),node('p','',m.brief));intro.append(info)}
  const tabs=node('nav','wk-tabs');tabs.setAttribute('aria-label','Страницы проекта');
  for(const [k,label] of [['overview','Рабочий стол'],['tasks','Задачи'],['questions','Решения'],['board','Доска'],['materials','Материалы']]){
   const unfinished=r.space.tasks.filter(t=>!t.archived&&!['Готово','Отложено'].includes(t.status)).length;
   const a=btn(k==='tasks'&&unfinished?label+' · '+unfinished:label,()=>open(r,k));if(k==='tasks')a.title='Открытых задач — '+unfinished;if(k==='overview'?home:tab===k)a.setAttribute('aria-current','page');tabs.append(a)
  }
  tabs.append(btn('Ещё',()=>editorMenu(r,groups)));
  const bar=line('bar',tabs);search(r,bar);
  pane.replaceChildren(crumb,intro,bar)
 }
 function detail(r,pane,showSource){
  const hit=state.chapter.match(/^shelf-(\d+)/);
  if(!hit||!book(r).sections[+hit[1]])return home(r,pane);
  const i=+hit[1],nav=topics(r,i),sheet=line('sheet'),toc=line('aside',btn('← Рабочий стол',()=>open(r)),nav);
  const layout=line('reading',toc,sheet),select=node('select','wk-select');
  select.setAttribute('aria-label','Переключить тему');
  const groups=desk.fieldbook?.sections?.[r.id]?.areas||[['',book(r).sections.map((_,j)=>j)]],order=groups.flatMap(x=>x[1]);
  for(const [name,indices]of groups){
   const target=name?node('optgroup'):select;
   if(name){target.label=name;select.append(target)}
   for(const j of indices){const opt=node('option','',book(r).sections[j].title);opt.value=j;target.append(opt)}
  }
  select.value=i;select.onchange=()=>open(r,'shelf-'+select.value);toc.append(select);pane.append(layout);
  collectionBook.project(r,sheet,showSource);
  const pager=line('pager');
  requestAnimationFrame(()=>{const active=nav.querySelector('[aria-current]');if(active&&toc.isConnected&&toc.scrollHeight>toc.clientHeight)toc.scrollTop=Math.max(0,active.offsetTop-toc.clientHeight/2)});
  const pos=order.indexOf(i),prev=order[pos-1],next=order[pos+1];
  if(prev!=null)pager.append(btn('← '+book(r).sections[prev].title,()=>open(r,'shelf-'+prev)));
  if(next!=null)pager.append(btn(book(r).sections[next].title+' →',()=>open(r,'shelf-'+next)));
  sheet.append(pager)
 }
 function directory(c){
  const all=records.filter(r=>r.type==='projects'&&!r.archived&&(!c||r.client===c.id));
  if(!c&&state.chapter==='pending'){
   head('Вопросы к решению','',[button('Все проекты',()=>go('projects'))]);
   const bar=line('filters'),q=searchBar(show),holder=line('questions');
   q.placeholder='Вопрос, заказчик или проект';q.setAttribute('aria-label',q.placeholder);
   bar.append(q);root.append(bar,holder);show();return
   function show(){
    const words=searchTerms(q.value);holder.replaceChildren();
    for(const r of all){
     const rows=(r.space.questions||[]).filter(x=>!x.archived&&x.status==='Открыт'&&hasTerms([client(r)?.title,titleFor(r),x.title,x.notes].join(' '),words));
     if(!rows.length)continue;
     const group=reference(r,rows.map(x=>[x.title,x.notes||'Открыть вопрос',()=>{open(r,'questions');window.openProjectItem(r,'questions',x)}]));
     const cap=btn([client(r)?.title,titleFor(r)].filter(Boolean).join(' · ')+' →',()=>open(r,'questions'),'wk-qhead');
     group.prepend(cap);holder.append(group)
    }
    if(!holder.children.length)holder.append(empty(q.value?'Совпадений нет':'Все вопросы закрыты'))
   }
  }
  const controls=[...(c?[button('Редактировать',()=>clientForm(c))]:[button('Мои прайсы',atlas.goPrices),button('Кейсы',()=>go('cases'))]),button('Создать проект',()=>recordForm(null,'projects',c?.id),{primary:true,icon:'plus'})];
  head(c?.title||'Проекты','',controls,c?[['Проекты',()=>go('projects')],[c.title]]:[]);
  const dir=line('directory'),list=line('catalog'),bar=line('filters'),mode=line('mode'),q=searchBar(draw),st=recordFilter(all,'projects',draw);
  if(!c&&state.chapter==='active')st.value='В работе';
  let projectCache=new Map();
  q.placeholder='Найти проект, заказчика, сумму или тему';q.setAttribute('aria-label',q.placeholder);mode.setAttribute('role','group');mode.setAttribute('aria-label','Показывать по проектам');mode.value=1;
  for(const i of [0,1,2]){
   const opt=btn(statuses[i],()=>{mode.value=i;for(const o of mode.children)o.setAttribute('aria-pressed',String(o===opt));draw()});
   opt.prepend(symbol(statusIcons[i]));opt.setAttribute('aria-pressed',String(i===1));mode.append(opt)
  }
  bar.classList.add('sk-tools');bar.append(q,st,mode);
  const short=node('details','wk-recent');short.append(node('summary','','Избранное и недавние'));savedNav.list(short);
  dir.append(bar);if(short.children.length>1&&!c)dir.append(short);dir.append(list);root.append(dir);
  function draw(){
   list.replaceChildren();const ts=searchTerms(q.value),i=+mode.value;
   for(const customer of (c?[c]:[null,...clients])){
    const group=line('group'),rows=line('groupRows');
    const name=customer?.title||'Мои проекты';
    const groupTitle=customer?btn(name,()=>go('projects',customer.id),'wk-client'):node('h2','wk-client',name);
    if(!c)group.append(groupTitle);
    const projects=all.filter(x=>customer?x.client===customer.id:!client(x));
    for(const r of projects){
     if(st.value&&st.value!==(r.status||'Не задан'))continue;
     const m=model(r),title=titleFor(r),hay=[title,name,r.title,m?.stage,m?.brief,r.status].join(' ');
     const match=!ts.length||hasTerms(hay,ts);
     let related=[];
     if(ts.length&&m){
      if(!projectCache.has(r.id))projectCache.set(r.id,book(r).sections.map((s,k)=>[s.title,collectionBook.words(r,k)]));
      related=projectCache.get(r.id).map(([label,body],k)=>({label,body,k})).filter(v=>hasTerms(v.body,ts));
      if(!match&&!related.length){
       const matchingCards=m.lanes.flat().filter(x=>hasTerms(hay+' '+x.title+' '+x.desc,ts));
       if(!matchingCards.length&&!hasTerms(r.notes,ts))continue;
       related=matchingCards.map(card=>({label:card.title,action:card.action||(()=>link(r,card.to))}))
      }
     }else if(!match&&!hasTerms(r.notes,ts))continue;
     const entry=line('entry'),dest=btn('',()=>open(r),'wk-dest');
     dest.append(node('strong','',title),node('small','',m?.stage||r.status));
     const headlines=m?.lanes[i]||[];
     const points=line('points');
     if(related.length&&!match){
      for(const p of related.slice(0,3))points.append(btn(p.label,p.action||(()=>open(r,'shelf-'+p.k))))
     }else if(headlines.length){
      for(const a of headlines.slice(0,2))points.append(btn(a.title,a.action||(()=>link(r,a.to))));
     }else points.append(node('span','wk-muted',m?'Пока нет пунктов':r.space?.focus||'Открыть проект'));
     const arrow=btn('',()=>open(r),'wk-go');arrow.setAttribute('aria-label','Открыть '+title);arrow.append(icon('arrow'));entry.append(dest,points,arrow);rows.append(entry)
    }
    if(!projects.length&&customer&&!q.value&&!st.value)rows.append(btn('Добавить проект',()=>recordForm(null,'projects',customer.id)));
    if(rows.children.length){group.append(rows);list.append(group)}
   }
   if(!list.children.length)list.append(empty('В этом списке совпадений нет.'),btn('Искать во всей базе',()=>globalSearch(q.value)))
  }
  draw();
  if(!c){dir.append(btn('+ Добавить заказчика',()=>clientForm(),'wk-create'));return}
  if(c.notes||c.sharedSources?.length){
   const more=node('details','wk-clientInfo');more.append(node('summary','','О заказчике и общие документы'));
   if(c.notes)more.append(node('p','',c.notes));
   for(const x of c.sharedSources||[]){const d=node('details','bk-fold');d.append(node('summary','',x.title),node('p','',x.text));for(const [i,url] of (x.urls||[]).entries())d.append(atlas.file({url},'Документ '+(i+1)));more.append(d)}
   dir.append(more)
  }
 }
 function index(r,ctx,add){
  const m=model(r);if(!m)return;
  const id='wk-'+r.id;
  add(titleFor(r)+' · '+m.stage,ctx,m.brief,()=>open(r),9,id);
  m.lanes.forEach((l,i)=>l.forEach(a=>add(a.title,(a.planned?'Дальше':statuses[i])+' · '+ctx,a.desc,a.action||(()=>link(r,a.to)),16)));
  for(const [title,key] of m.quick)add(title,'Под рукой · '+ctx,'',()=>{
    const host=line('accesses');fast(r,host);const a=[...host.children].find(x=>x.textContent.startsWith(title));if(!a)return;root.append(host);a.click();host.remove()
  },10);
  m.topics.forEach((title,i)=>add(title,ctx,'',()=>open(r,'shelf-'+i),14));
  for(const [title,text,k] of [...(m.facts||[]),...(m.ideas||[]),...(m.calendar||[])])add(title,ctx,text,()=>link(r,k),10)
 }
 function reference(r,rows,title){
  const block=line('facts');if(!rows.length)return block;if(title)block.append(heading(title));
  for(const [name,desc,k] of rows){
   const a=btn('',typeof k==='function'?k:()=>link(r,k),'wk-fact');
   a.append(node('strong','',name),node('span','',desc),icon('arrow'));block.append(a)
  }
  return block
 }
 function selection(r,pane,tab,edit,showSource){
  const b=book(r),view=model(r),m=r.space;
  if(!view)return;
  const facts=view.facts||[],dates=view.calendar||[],ideas=view.ideas||[];
  const live=k=>(m[k]||[]).filter(x=>!x.archived);
  if(tab==='questions'){
   if(facts.length)pane.append(reference(r,facts,'Что уже известно'));
   if(!live(tab).length){
    pane.append(reference(r,view.lanes[2].map(a=>[a.title,a.desc,a.action||a.to]),'Осталось уточнить'));
    return true
   }
   const box=line('answers'),q=node('input','pv-search');
   q.type='search';q.placeholder='Найти вопрос или решение';q.setAttribute('aria-label',q.placeholder);
   function draw(){
    box.replaceChildren();
    const found=live(tab).filter(x=>hasTerms(x.title+' '+x.notes,searchTerms(q.value)));
    for(const flag of [false,true]){
     const group=found.filter(x=>(x.status==='Решён')===flag);if(!group.length)continue;
     const segment=line('answerGroup');segment.append(heading((flag?'Решено':'Нужно решить')+' · '+group.length));
     for(const x of group){
      const a=btn('',()=>window.openProjectItem(r,'questions',x),'wk-answer');
      a.append(node('strong','',x.title),node('span','',x.notes||x.status),node('small','',x.status+' ›'));segment.append(a)
     }
     box.append(segment)
    }
    if(!found.length)box.append(empty('Такого вопроса нет в списке.'))
   }
   pane.append(q,box);q.oninput=draw;draw();return true
  }
  if(tab==='tasks'&&!live(tab).length){
   const plan=line('facts');plan.append(heading('Следующие шаги'));
   for(const a of [...view.lanes[1],...view.lanes[2]]){
    const tr=line('suggest');const text=line('suggestText',node('strong','',a.title),node('p','',a.desc));
    tr.append(text,btn('В план',()=>edit('tasks',a),'wk-add'));plan.append(tr)
   }
   pane.append(plan);
   if(!m.tasks.length)return true
  }
  if(tab==='dates'){
   if(dates.length)pane.append(reference(r,dates,'Даты и этапы проекта'));
   if(!live('tasks').length){
    if(!dates.length)pane.append(reference(r,view.lanes[2].map(x=>[x.title,x.desc,x.action||x.to]),'До назначения даты'));
    pane.append(btn('К плану задач →',()=>open(r,'tasks')));return true
   }
  }
  if(tab==='ideas'){
   if(ideas.length)pane.append(reference(r,ideas,'Что можно проверить'));
   if(!live(tab).length){
    if(!ideas.length)pane.append(reference(r,facts,'От чего отталкиваться'));
    return true
   }
  }
  if(tab==='team'&&!live(tab).length){
   const c=client(r);
   pane.append(reference(r,[[c?.title||'Заказчик',view.lanes[2].map(x=>x.desc).join(' ')||'Имена исполнителей пока не внесены.',view.lanes[2][0]?.to??0]],'К кому обратиться'));
   if(c)pane.append(btn('Открыть карточку заказчика →',()=>go('projects',c.id)));return true
  }
  if(tab==='slides'&&!m.slides.length){
   pane.append(line('brief',heading('Кратко о проекте'),node('p','',view.brief)));
   pane.append(reference(r,facts,'Опорные факты'));
   pane.append(reference(r,view.lanes[2].filter(x=>x.to!=null).map(x=>[x.title,x.desc,x.to]),'Что обсудить'));
   return true
  }
  if(tab==='materials'){
   const groups=line('sources'),seen=new Set();
   const special=line('accesses');fast(r,special,true);
   if(special.children.length)pane.append(line('highlights',special));
   const primary=new Set(view.quick.map(v=>v[1]));
   for(const key of primary){if(typeof key==='string'){const item=collectionBook.resolve(r,key);if(item?.url)seen.add(item.url)}}
   const arrangement=desk.fieldbook?.sections?.[r.id]?.areas||[['',b.sections.map((s,j)=>j)]];
   for(const [caption,indices]of arrangement){
    if(caption&&arrangement.length>1)groups.append(node('h3','lv-shelfhead',caption));
    for(const i of indices){
    const s=b.sections[i],card=line('sourceCard'),body=line('sourceBody');
    const label=btn(s.title,()=>open(r,'shelf-'+i),'wk-sourceTitle');label.append(icon('arrow'));
    const keys=s.special?[]:s.open.filter(k=>!primary.has(k)&&!b.unitKeys?.hasOwnProperty(k)&&k[0]!=='@'&&/^[msk]:/.test(k));
    for(const key of keys){
     const item=collectionBook.resolve(r,key);if(!item||seen.has(item.url||key))continue;
     if(item.url?.startsWith('https://chatgpt.com/library')&&!records.some(x=>x.details?.storedFiles?.some(f=>f.libraryFileId&&item.url.includes(f.libraryFileId))))continue;
     if(s.open.some(k=>k!==key&&k[0]==='m'&&item.url&&collectionBook.resolve(r,k)?.url===item.url))continue;
     seen.add(item.url||key);collectionBook.source(body,r,key,showSource)
    }
    const unitCount=s.open.filter(k=>b.unitKeys?.[k]!=null).length;
    card.append(label,node('p','',unitCount?'Вкладки плана · '+unitCount:s.summary));
    if(body.children.length)card.append(body);groups.append(card)
    }
   }
   pane.append(groups)
  }
  if(tab==='history'&&dates.length)pane.append(reference(r,dates,'События проекта'));
 }
 return {config,directory,model,shell,detail,index,selection}
})();

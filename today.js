'use strict';
(()=>{
 const qs=s=>document.querySelector(s),el=(tag,cls='',text='')=>{let n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 const href=(section,record,chapter)=>{const u=new URL('preview-inner.html',location.href);u.searchParams.set('section',section);if(record)u.searchParams.set('record',record);if(chapter)u.searchParams.set('chapter',chapter);return u.href};
 const link=(text,...args)=>{const a=el('a','',text);a.href=href(...args);return a};
 const home=qs('#home'),desk=el('section','today'),links=el('nav','today-links');
 links.setAttribute('aria-label','Рабочие разделы');
 links.append(link('Проекты','projects'),link('Задачи','tasks'),link('Обо мне','profile'),link('Кейсы','cases'));
 desk.append(links);qs('#actions').before(desk);
 if(!window.SkazkaData?.hasKey())return;
 async function draw(){
  const {records,index}=await SkazkaData.load();const live=records.filter(x=>!x.archived),projects=live.filter(r=>r.type==='projects');
  const g=index.readingGuide||{},title=r=>g[r.id]?.title||r.title;
  const tasks=projects.flatMap(r=>(r.space?.tasks||[]).filter(t=>!t.archived&&t.status!=='Готово').map(t=>({r,t})));
  const running=tasks.filter(x=>x.t.status==='В работе'),questions=projects.flatMap(r=>r.space.questions.filter(x=>x.status==='Открыт'&&!x.archived).map(t=>({r,t})));
  const cards=el('div','today-grid');
  function column(name,count,label,route){
   const col=el('section','today-card');const header=el('header');header.append(el('h2','',name),el('span','',String(count)));col.append(header);cards.append(col);
   if(label){const a=link(label,route);a.className='today-more';col.append(a)}
   return col
  }
  function line(col,name,sub,r,tab,id){
   const a=link('',r.type,r.id,tab);if(id)a.href+='&entry='+encodeURIComponent(id);a.className='today-entry';a.append(el('small','',sub),el('strong','',name));const more=col.querySelector('.today-more');if(more)more.before(a);else col.append(a)
  }
  const dated=tasks.filter(x=>x.t.due).sort((a,b)=>a.t.due.localeCompare(b.t.due));
  const order=[...new Set([...dated,...running,...tasks])];
  const focus=column('Открытые задачи',tasks.length,'Ко всем задачам →','tasks');
  for(const {r,t} of order.slice(0,4))line(focus,t.title,[title(r),t.due||t.status].join(' · '),r,'tasks',t.id);
  if(!order.length)focus.prepend(el('p','','Нет открытых задач'));
  const check=column('Что уточнить',questions.length,'К проектам →','projects');
  const used=new Set();
  for(const {r,t} of questions){if(used.has(r.id))continue;used.add(r.id);line(check,t.title,title(r),r,'questions',t.id);if(used.size===3)break}
  if(!used.size)check.append(el('p','','Открытых вопросов нет'));
  let v={};try{v=JSON.parse(localStorage.getItem('skazka-nav-v7'))||{}}catch{}
  const saved=[...new Set([...(v.pins||[]),...(v.recent||[])])].map(id=>live.find(r=>r.id===id)).filter(Boolean);
  const recent=saved.length?saved:projects.slice().sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));
  const back=column(saved.length?'Под рукой':'Последние проекты',recent.length,'Открыть банк →','projects');
  for(const r of recent.slice(0,4))line(back,title(r),v.pins?.includes(r.id)?'★ Избранное':saved.length?'Недавно открывали':'Проект',r);
  links.replaceChildren(link('Проекты','projects'),link('Задачи','tasks'),link('Обо мне','profile'),link('Кейсы','cases'));
  if(index.desk?.priceProject)links.append(link('Мои прайсы','projects',index.desk.priceProject,'@prices'));
  const profile=live.find(x=>x.details?.dossier);if(profile)links.append(link('Распаковка','profile',profile.id));
  const books=live.find(x=>x.details?.books);if(books)links.append(link('Дневник','profile',books.id));
  desk.replaceChildren(links,cards);home.classList.add('today-ready');
  for(const label of document.querySelectorAll('.card-meta')){
   const k=label.dataset.section;if(k==='grimoire')continue;
   const n=k==='tasks'?tasks.length:k==='archive'?records.filter(r=>r.archived).length:live.filter(r=>r.type===k).length;
   if(k==='projects'||k==='cases'||k==='solutions'||k==='profile'||k==='tasks')label.textContent=(k==='tasks'?'Открыто · ':'Записей · ')+n
  }
 }
 draw().catch(()=>{desk.append(link('Проверить подключение к библиотеке','projects'))});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})();
'use strict';
(()=>{
 const find=s=>document.querySelector(s);
 const node=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
 const url=(section,r,chapter,id)=>{
  const u=new URL('./preview-inner.html',location.href);
  for(const [k,v] of Object.entries({section,record:r?.id,chapter,entry:id}))if(v)u.searchParams.set(k,v);
  return u.href
 };
 const link=(title,href,cls='home-entry')=>{const a=node('a',cls,title);a.href=href;return a};
 const meta=[...document.querySelectorAll('.card-meta')].filter(x=>x.dataset.section!=='grimoire');
 const notice=msg=>{
   find('#focusTitle').textContent=msg;
   find('#taskList').replaceChildren(link('Открыть рабочую область',url('projects')));
   find('#historyList').replaceChildren(link('Перейти к проектам',url('projects')));
   for(const id of ['#continueList','#pulseList'])find(id).replaceChildren(node('span','home-note',msg));
   for(const x of meta)x.textContent='Открыть';
 };
 const date=d=>{const t=Date.parse(d);return Number.isFinite(t)?t:0};
 const dateLabel=d=>date(d)?new Date(date(d)).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):'';
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 async function draw(){
  const {records,index}=await window.SkazkaData.load(),live=records.filter(x=>!x.archived&&!x.resourceOnly),projects=live.filter(r=>r.type==='projects');
  const name=r=>index.readingGuide?.[r.id]?.original===r.title?index.readingGuide[r.id].title:r.title;
  const tasks=projects.flatMap(r=>(r.space?.tasks||[]).filter(t=>!t.archived&&t.status!=='Отложено').map(t=>({r,title:t.title,due:t.due,status:t.status,done:t.status==='Готово',href:url('projects',r,'tasks',t.id)})));
  for(const x of live.filter(x=>x.type==='tasks'))tasks.push({r:x,title:x.title,done:x.status==='Готово'||x.details?.done,status:x.status,due:x.due||x.details?.dueDate,href:url('tasks',x)});
  const pending=tasks.filter(t=>!t.done&&t.status!=='Отложено');
  const summary=(type,id,accept)=>live.filter(r=>r.type===type&&!r.details?.catalogId).reduce((n,r)=>n+(r.id===id?(r.blocks||[]).slice(1).filter(accept).length:1),0);
  const cases=summary('cases','sk-cases',()=>true),solutions=summary('solutions','sk-solution',b=>b.solution),files=summary('important-files','sk-files',b=>!['Компетенции','Дизайн','Правила сборки','Воронки'].includes(b.group));
  const active=projects.filter(r=>r.status==='В работе'),unknown=projects.filter(r=>!r.status||r.status==='Не задан');
  const courses=summary('education','sk-study',b=>b.group==='Курсы');
  const inbox=live.find(r=>r.id==='sk-design')?.dialogCount;
  const period=find('#period');period.value='all';try{const val=sessionStorage.getItem('sk-period');if([...period.options].some(x=>x.value===val))period.value=val}catch{}
  function focus(){
   const p=period.value,today=new Date(),first=new Date(today),last=new Date(today);
   if(p==='week'){first.setDate(today.getDate()-(today.getDay()+6)%7);last.setTime(first.getTime());last.setDate(first.getDate()+6)}
   if(p==='month'){first.setDate(1);last.setMonth(today.getMonth()+1,0)}
   const group=tasks.filter(x=>p==='all'||(x.due&&x.due>=iso(first)&&x.due<=iso(last)));
   const todo=group.filter(x=>!x.done).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||Number(b.status==='В работе')-Number(a.status==='В работе'));
   const done=group.length-todo.length,percent=group.length?Math.round(done*100/group.length):null;
   find('#focusTitle').textContent=group.length?'Готово '+done+' из '+group.length:p==='all'?'Задач в планировщике пока нет':'На этот период задач со сроком нет';
   find('#progress').parentElement.hidden=!group.length;
   find('#progress').value=percent||0;find('#percent').textContent=percent==null?'—':percent+'%';
   const list=find('#taskList');list.replaceChildren();
   for(const t of todo.slice(0,2)){
    const a=link(t.title,t.href);if(t.r.type==='projects')a.append(node('small','home-project',name(t.r)+' · '+(t.due?dateLabel(t.due):'без срока')));a.title=[name(t.r),t.status,t.due].filter(Boolean).join(' · ');list.append(a)
   }
   if(!group.length&&p==='all'){list.append(link('Добавить задачу →',url('tasks')+'&new=1','home-entry home-all'));if(unknown.length)list.append(link('Проекты без статуса · '+unknown.length,url('projects',null,'unset'),'home-entry home-all'))}
   else list.append(link(pending.length?'Все открытые задачи · '+pending.length:'Открыть планировщик',url('tasks'),'home-entry home-all'))
  }
  period.onchange=()=>{try{sessionStorage.setItem('sk-period',period.value)}catch{}focus()};focus();
  const sorted=live.slice().sort((a,b)=>date(b.updatedAt)-date(a.updatedAt));
  const recent=find('#historyList');
  const updated=sorted.filter(x=>date(x.updatedAt)&&!x.details?.catalogId);
  const item=r=>{const a=link('',url(r.type,r));a.append(node('span','',name(r)),node('small','',dateLabel(r.updatedAt)));return a};
  recent.replaceChildren(...updated.slice(0,3).map(item));
  if(!updated.length)recent.append(node('span','home-note','В записях пока нет дат изменений.'));
  window.homeHistory=()=>{
   const body=openDialog('Последние обновления'),list=node('div','home-all-updates');
   list.append(...updated.map(item));if(!updated.length)list.append(node('p','','Обновлений пока нет.'));body.append(list)
  };
  let saved=[];try{saved=JSON.parse(localStorage.getItem('skazka-nav-v7'))?.recent||[]}catch{}
  const recentProjects=Array.from(new Set([...(Array.isArray(saved)?saved:[]),...sorted.filter(r=>r.type==='projects').map(r=>r.id)])).map(id=>live.find(r=>r.id===id)).filter(r=>r&&!/заверш|готово|закрыт|отмен/i.test(r.status||''));
  const holder=find('#continueList');holder.replaceChildren();
  for(const r of recentProjects.slice(0,3)){
   const a=link('',url(r.type,r),'continue-item');
   a.append(node('strong','',name(r)),node('span','',r.space?.deskNotes?.stage||live.find(x=>x.id==='sk-design')?.desks?.[r.id]?.next||index.desk?.books?.[r.id]?.work?.stage||labels[r.type]||'Открыть'));holder.append(a)
  }
  if(!projects.length)holder.append(link('Создать проект',url('projects')+'&new=1'));
  const pulse=find('#pulseList');pulse.replaceChildren();
  const questions=projects.flatMap(r=>(r.space?.questions||[]).filter(q=>!q.archived&&q.status==='Открыт').map(q=>({r,q})));
  for(const [label,count,section,key] of [['Все проекты',projects.length,'projects'],active.length||!unknown.length?['В работе',active.length,'projects','active']:['Без статуса',unknown.length,'projects','unset'],['Кейсы',cases,'cases'],questions.length?['Открытые вопросы',questions.length,'projects','pending']:['Решения',solutions,'solutions']]){
   const a=link('',url(section,null,key),'pulse-card');a.append(node('b','',String(count)),node('span','',label));pulse.append(a)
  }
  for(const x of meta){
    const k=x.dataset.section;
    const roll={education:['Курсов',courses],projects:['Проектов',projects.length],cases:['Кейсов',cases],solutions:['Решений',solutions],'important-files':['Файлов',files],inbox:['Диалогов',inbox],profile:['Разделов',new Set(live.find(r=>r.id==='sk-me')?.blocks.map(b=>b.group)||[]).size]};
    if(roll[k]?.[1]){x.textContent=roll[k][0]+' · '+roll[k][1];continue}
    let n=k==='archive'?records.filter(r=>r.archived).length:live.filter(r=>r.type===k&&!r.details?.catalogId).length;
    if(index.desk?.design){
     if(k==='solutions')n-=live.filter(r=>r.type==='solutions'&&r.details?.folders).length;
     if(k==='inbox'||k==='archive'){
      const kept=new Set(live.flatMap(r=>(r.details?.storedFiles||[]).map(x=>x.libraryFileId)));
      const pending=new Set(),old=new Set();
      for(const r of projects)for(const m of r.space.materials||[]){
       const u=m.url||m.id;
       if(m.url?.startsWith('https://chatgpt.com/library')&&!m.archived&&!kept.has(new URL(m.url).searchParams.get('file_id')))pending.add(u);
       else if(m.archived||index.readingGuide?.[r.id]?.library?.history?.includes(m.id))old.add(u)
      }
      x.textContent=k==='inbox'?(n?'Входящих · '+n:'Ссылок без копии · '+pending.size):(n?'В архиве · '+n:'Версии и исходники');continue
     }
    }
    if(k==='solutions')n+=projects.reduce((a,r)=>a+(index.desk?.books?.[r.id]?.solutions?.length||0),0);
    const links=index.desk?.catalog?.[k]?.filter(([, , ,id])=>id==='@cases'?live.some(r=>r.type==='cases'):live.some(r=>r.id===id))||[];
    if(links.length){x.textContent='В подборке · '+(links.length+n);continue}
    x.textContent=n?'Записей · '+n:'Пока пусто'
  }
 }
 find('#taskList').replaceChildren();find('#historyList').replaceChildren();find('#focusTitle').textContent='Загрузка задач…';
 for(const x of meta)x.textContent='Открыть';
 window.homeHistory=()=>location.assign(url('projects'));
 if(!window.SkazkaData?.hasKey())notice('Библиотека не подключена');
 else draw().catch(e=>notice(e.message||'Не удалось загрузить записи'));
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})();

;(()=>{
const mq=matchMedia('(max-width:767px), (max-width:1366px) and (hover:none) and (pointer:coarse)'),toggle=document.querySelector('.mobile-menu');
let folded=false;try{folded=localStorage.getItem('sk-home-menu')==='closed'}catch{}
function update(){
 const desk=!mq.matches;
 document.documentElement.classList.toggle('home-fold',desk&&folded);
 if(desk){toggle.setAttribute('aria-expanded',String(!folded));toggle.setAttribute('aria-label',folded?'Открыть меню':'Свернуть меню')}
 else toggle.setAttribute('aria-label','Открыть меню')
}
toggle.addEventListener('click',event=>{if(mq.matches)return;event.stopImmediatePropagation();folded=!folded;update();try{localStorage.setItem('sk-home-menu',folded?'closed':'open')}catch{}},true);
mq.addEventListener('change',update);update()
})();
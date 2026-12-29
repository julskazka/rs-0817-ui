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
const optionsOf=r=>[...new Set((r.blocks||[]).map(b=>b.group||'Заметки'))];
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
  const a=r.blocks.filter(b=>(b.group||'Заметки')===g);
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
  const select=track.steps[index],b=select&&targetBlock(r,select[2]);memory.set(mk,[branch,index]);
  if(b){
   sheet.append(small(b.badge||b.group),node('h3','',b.title),btn('Открыть целиком',()=>gotoBlock(r,b)));
   content(sheet,b,r)
  }else sheet.append(small('В этой схеме нет привязанной записи.'));
 };
 if(flow.requestFullscreen)bar.append(btn('Во весь экран',()=>document.fullscreenElement?document.exitFullscreen():flow.requestFullscreen()));
 bar.append(btn('Редактируемая доска',()=>entry(r,'board')));draw()
}
function workspaceView(r,key){
 document.body.classList.remove('project-open');tabHome(r);
 const el=wrap('page'),info=metaFor(r),article=wrap('paper'),groups=optionsOf(r);
 const rows=(info.keys||[]).map(k=>targetBlock(r,k)).filter(Boolean);
 const next=rows[0]||r.blocks[0],status=wrap('tools');
 el.append(tabsFor(r,key));root.append(el);
 if(key==='path'){el.append(article);pickBoard(article,r);return}
 if(key==='library'){
  el.append(article);article.append(boxTitle('Материалы проекта'));
  const out=wrap('nested'),q=query('Найти по темам и тексту',s=>run(s));
  function run(s){
   out.replaceChildren();
   if(!s.trim()){groupList(out,r,groups);return}
   const hits=r.blocks.filter(x=>matches([x.title,x.group,x.notes,x.sections?.flat().join(' ')].join(' '),s));out.append(small('Найдено · '+hits.length));for(const b of hits)out.append(resultCard(r,b))
  }
  article.append(q,out,wrap('tools',btn('Документы и вложения',()=>entry(r,'zip')),btn('История переписок',()=>entry(r,'dialogs')),btn('Загруженные вручную',()=>entry(r,'materials'))));run(q.value);return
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
function profileHome(r,key){
 document.body.classList.remove('project-open');
 const all=optionsOf(r),work=key!=='life',main=wrap('page'),two=wrap('duo'),out=wrap('shelves');
 head(r.title,work?r.notes:'Личные записи',[btn('Редактировать',()=>recordForm(r,r.type)),btn('Добавить запись',()=>blockForm(r))],[[labels[r.type],()=>go(r.type)]]);
 for(const [v,t,caption] of [['','Я в работе','Опыт, услуги и портфолио'],['life','Личное','Чтение, семья и дневник']]){
  const b=tile(t,caption,()=>entry(r,v),'portal',key===v?'Открыто':'Перейти');b.setAttribute('aria-pressed',String(key===v));ico(b,v?7:0);two.append(b)
 }
 const order=work?['Моё оформление','Портфолио','Прайсы','Резюме и работа','Распаковка · 14 глав','Знакомство','Компетенции','Воронки']:innerPersonal;
 const groups=[...new Set([...order,...all])].filter(g=>all.includes(g)&&work!==privateGroup(g));
 const buttons=wrap('tools');
 const find=q=>{
  out.replaceChildren();
  if(q.trim()){
   const results=r.blocks.filter(b=>groups.includes(b.group)&&matches([b.group,b.title,resolve(b).notes,resolve(b).sections?.flat().join(' ')].join(' '),q));
   out.append(small('Найдено · '+results.length));
   const list=wrap('topiclist');for(const b of results)list.append(resultCard(r,b,b.group));out.append(list);return
  }
  const covers=wrap('covers');out.append(covers);
  for(const [i,g] of groups.entries()){
   const rows=r.blocks.filter(b=>b.group===g),lib=current(r.visualLibrary);
   const line=g==='Моё оформление'&&lib?lib.title+' · иллюстрации, цвета и скиллы':g==='Прайсы'?'Услуги и цены · три версии':g==='Портфолио'?'Работы, экраны и результаты':g==='Чтение'?'Моя полка, заметки и оценки':rows.slice(0,2).map(b=>b.title).join(' · ');
   const card=tile(g,line,()=>openGroup(r,g),'cover',work?'Работа':'Личное');ico(card,(work?2:4)+i);covers.append(card)
  }
  if(!work&&r.privateDiary){const d=tile('Личный дневник','Мои записи по датам',()=>entry(r,'diary'),'cover','Личное');ico(d,3);covers.append(d)}
  if(work&&current('sk-cases')){const c=tile('Кейсы','Результаты и примеры из проектов',()=>entry(current('sk-cases')),'cover','Работа');ico(c,1);covers.append(c)}
 };
 const input=query(work?'Поиск по рабочим материалам':'Поиск в личных записях',find);
 main.append(two,input,out,buttons);root.append(main);find(input.value);
 buttons.append(btn('Переписки',()=>entry(r,work?'dialogs':'life-dialogs')),btn('Вложения',()=>entry(r,work?'zip':'life-zip')));
 if(!work&&r.privateArchive)buttons.append(btn('Отдельные записи',()=>entry(r,'personal')));
 if(work)buttons.append(btn('Все записи',()=>go(r.type,null,null,'classic')))
}
const appearanceGroup=g=>g==='Моё оформление'||g==='Фирменный стиль';
const imageFile=f=>/^image\/(?:png|webp|gif|jpeg)$/.test(f.mime);
async function privateBlob(file,progress){
 if(!file.paths?.length||!file.paths.every(p=>/^materials\/sk-media\/f\d+(-\d+)?\.txt$/.test(p)))throw Error('path');
 let done=0;
 const pieces=await Promise.all(file.paths.map(async p=>{
  const chunk=Uint8Array.from(atob(await sync.readText(p)),c=>c.charCodeAt(0));
  progress?.(++done,file.paths.length);return chunk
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
 if(images.length)originalPicture(view,art,images);
 if(lead)side.append(small(bank?'Решение':'Визуальный стиль'),boxTitle(lead.title),desc(lead.notes));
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
 for(const b of spec.instructions.map(find).filter(Boolean))instructions.append(fold(b.title,h=>content(h,b,art)));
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
 if(b.badge)paper.append(small(b.badge));
 if(b.chain){
  const stages=wrap('rail');b.chain.forEach((t,i)=>stages.append(wrap('stage',small(String(i+1)),node('strong','',t))));paper.append(stages)
 }
 if(r.id==='sk-is-3'&&b===r.blocks[1])playCost(paper,r);
 content(paper,b,r);
 const same=r.blocks.filter(x=>x.group===b.group),i=same.indexOf(b),nav=wrap('tools');
 if(i>0)nav.append(btn('← '+same[i-1].title,()=>gotoBlock(r,same[i-1])));
 if(i+1<same.length)nav.append(btn(same[i+1].title+' →',()=>gotoBlock(r,same[i+1])));
 paper.append(nav);
 if(b.sharedClients)for(const id of b.sharedClients){const c=clients.find(x=>x.id===id);if(c)paper.append(btn('К заказчику · '+c.title,()=>go('projects',id)))}
 if(b.origin?.chat)paper.append(fold('Источник и переписка',async h=>{
  const a=(await catalog()).find(x=>x.id===b.origin.chat);if(!a)return;
  h.append(small(a.title+' · '+(b.origin.date?dated(b.origin.date):'запись встречи')));
  const v=wrap('nested');h.append(wrap('tools',btn('Исходное сообщение из ZIP',()=>transcript(v,a,b.origin.message)),btn('Вложения',()=>fileRoom(v,null,a))),v)
 }))
}
function special(r){
 const k=state.chapter||'',self=r.collectionKind==='identity',art=self?r:current(r.visualLibrary),group=k.startsWith('rd-')?optionsOf(r)[Number(k.slice(3))]:'';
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
 if(r.id==='sk-me'&&(!k||k==='life')){profileHome(r,k);return true}
 if(r.type==='projects'&&['','overview','path','library'].includes(k)){
  workspaceView(r,k==='overview'?'':k);return true
 }
 return false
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
 if(b.funnels)showFunnel(host,b);
 if(b.calculation?.kind==='pilot')pilotCalculator(host,b);
 if(b.swatches)swatchPicker(host,b);if(b.gallery?.length)gallery(host,b);if(b.editorial)host.append(small(b.editorial));
 if(b.file&&!b.pages){const tags=wrap('tools');tags.append(small((owner?.title||'')+'  ·  '+b.file.name.split('.').pop().toUpperCase()+'  ·  '+Math.ceil(b.file.size/1024)+' КБ'));media(tags,b.file,b.formats?.length?'Скачать · '+b.file.name:null);for(const f of b.formats||[])media(tags,f,'Скачать · '+f.name);host.append(tags)}
 if(b.quiz)quizView(host,b);
 if(b.jump){const row=wrap('switch');for(const [g,t,id] of b.jump)row.append(btn(t,()=>openGroup(current(id)||owner,g)));host.append(row)}
 if(b.pages){
  const output=wrap('nested'),select=node('select','rd-search');select.setAttribute('aria-label','Страница прайса');
  for(const [i,p] of b.pages.entries()){const option=node('option','',(i+1)+' · '+p.label);option.value=i;select.append(option)}
  const renderPage=()=>{output.replaceChildren();const text=b.pages[+select.value||0].text.replace(/([а-яё,])\n([а-яё])/g,'$1 $2');rich(output,text)};
  select.onchange=renderPage;host.append(select,output);renderPage()
 }else longText(host,b.notes||'');
 if(b.file&&b.pages)media(host,b.file);
 if(b.sourceDialogs?.length)host.append(fold('Связанные переписки',async dest=>{try{for(const c of (await catalog()).filter(c=>b.sourceDialogs.includes(c.i)))dest.append(conversation(c))}catch{dest.append(small('Не удалось загрузить переписки'))}}));
 if(b.source)host.append(small('Источник · '+b.source));
 if(b.link)host.append(link(b.linkLabel||(b.map?'Открыть карту отдельно ↗':'Открыть источник ↗'),b.link));
 if(b.map&&b.link==='https://julskazka.github.io/helium-map/'){
  const frame=node('iframe','rd-map');frame.title=b.title;frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts');frame.src=b.link;host.append(frame)
 }
 if(b.captions)localMeeting(host,b);
 if(b.map)locationPrices(host,owner);landing(host,b,owner);if(current(b.target))host.append(btn('Открыть · '+current(b.target).title,()=>b.toGroup?openGroup(current(b.target),b.toGroup):entry(current(b.target))))
}
function content(host,raw,r){
 const b=resolve(raw);if(b.draft)host.append(small('Черновик · формулировки и цифры требуют проверки'));const owner=raw.ref?current(raw.ref[0]):r;assetText(host,b,owner);
 const actions=wrap('tools'),value=b.pages?.map(p=>p.text).join('\n\n')||[b.notes,...textParts(b,owner).map(([k,v])=>k+'\n'+v)].join('\n\n');
 const copy=btn('Копировать текст',async()=>{try{await navigator.clipboard.writeText(value);copy.textContent='Скопировано'}catch{const area=node('textarea');area.value=value;host.append(area);area.select()}});
 if(!b.file||b.pages||b.sections||b.contents||b.skill||b.file.mime==='text/markdown')actions.append(copy);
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
 const groups=[...new Set(r.blocks.map(x=>x.group||'Заметки'))],i=groups.indexOf(g);
 entry(r,i>=0?'rd-'+i:'')
}
const textParts=(b,owner)=>b.sections||b.contents?.map(id=>owner?.blocks?.find(v=>v.id===id)).filter(Boolean).map(v=>[v.title,v.notes])||[];
function landing(host,b,owner){
 const parts=textParts(b,owner);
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
   }info.append(more,btn('Свернуть условия',()=>{step=-1;paint()}))}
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
 function draw(){
  memory.set(tagKey,{status,tag:tags.value,text:q.value,review:review.checked});list.replaceChildren();options.replaceChildren();
  const eligible=books.filter(b=>(tags.value==='Все метки'||tags.value===b.x?.tag)&&(!review.checked||b.impression)&&matches([b.title,b.author,b.note,b.x?.aliases,b.x?.tag,...(b.x?.quotes||[]).map(x=>x.text)].join(' '),q.value));
  for(const s of ['Все',...new Set(books.map(b=>b.state))]){
   const n=eligible.filter(b=>s==='Все'||b.state===s).length;
   const b=btn(s+' · '+n,()=>{status=s;draw()});b.setAttribute('aria-pressed',String(status===s));options.append(b)
  }
  const shown=eligible.filter(b=>status==='Все'||b.state===status);count.textContent='Найдено · '+shown.length;
  for(const x of shown){
   const row=fold(x.title,h=>{if(x.x?.aliases)h.append(desc(x.x.aliases));for(const v of x.x?.quotes||[]){if(v.spoiler)h.append(fold('Спойлер · '+dated(v.date),host=>host.append(desc(v.text))));else h.append(small('Моя запись · '+dated(v.date)),desc(v.text))}h.append(desc(x.note==='—'?'Отдельного отзыва в этой записи нет.':x.note),small(x.b.source||x.b.title),btn('Беседы о книгах',()=>entry(r,'books-log')))});
   row.children[0].append(small([x.author==='—'?'':x.author,x.state,x.x?.tag,x.impression&&x.note!=='—'?x.note:''].filter(Boolean).join(' · ')));list.append(row)
  }
  if(!shown.length)list.append(desc('По этим условиям книг не найдено.'));
 }
 q.oninput=review.onchange=tags.onchange=draw;tools.append(q,tags,label,count,btn('Сбросить',()=>{status='Все';q.value='';tags.value='Все метки';review.checked=false;draw()}));host.append(tools,options,list);draw();if(extra.link)host.append(link(extra.linkLabel||'Источник',extra.link));if(extra.note)host.append(fold('Как сверены списки',h=>h.append(desc(extra.note))));
 for(const b of blocks.filter(b=>!b.notes.startsWith('|')))host.append(fold(b.title,x=>content(x,b,r)));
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
 const groups=[...new Set(r.blocks.map(b=>b.group||'Заметки'))],key=state.chapter||'';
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
 const menuGroups=[...new Set([...follow.filter(g=>groups.includes(g)),...groups])];
 for(const g of menuGroups)if((project||!['Обзор','Главное'].includes(g))&&(r.id!=='sk-me'||personal===privateGroup(g)))nav(g==='Навыки'?'Навыки · скиллы':g,gkey(g),r.blocks.filter(b=>(b.group||'Заметки')===g).length);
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
  const blocks=r.blocks.filter(x=>{const b=resolve(x);if(searching&&r.id==='sk-me'&&personal!==privateGroup(x.group))return false;return searching?matches([x.group,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(p=>p.text).join(' '),b.file?.name,...(b.formats||[]).map(f=>f.name)].join(' '),v):chosen?(x.group||'Заметки')===chosen:true});
  const first=r.blocks[0];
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
   if(r.id==='sk-study'){for(const b of r.blocks.slice(1))article.append(fold(b.title,h=>content(h,b,r),true));return}
   if(project)deliverables(article,r);
   if(r.type==='profile'&&r.id!=='sk-me'){for(const b of r.blocks.slice(1).filter(b=>b.link))content(article,b,r);const reading=r.blocks.filter(b=>b.group==='Чтение');if(reading.length&&shelf(article,reading,r)){materialIndex(article,r);return}}
   if(r.id==='sk-files'){const kit=records.find(t=>t.collectionKind==='toolkit'&&!t.archived);if(kit){const card=tile(kit.title,kit.notes,()=>entry(kit),'cover','Инструменты');ico(card,3);article.append(card)}}
   if(r.id==='sk-design'){const log=wrap('nested');article.append(log);showChats(log,r);return}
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
  if(!blocks.length){article.append(node('p','','Попробуй другую формулировку.'));return}
  if(!searching&&chosen==='Портфолио'&&r.id==='sk-me'){
   const grid=wrap('covers');article.append(grid);
   const picks=blocks.filter(b=>b.ref?.[0]==='sk-cases');
   for(const [i,b] of picks.entries()){const item=resolve(b),caption=item.funnels?.length?item.funnels.map(([t,n,,v])=>t+' · '+(100*v/n).toFixed(1).replace('.',',')+'%').join('  '):item.notes?.split('\n')[0].slice(0,112);
    const card=tile(item.title,caption,()=>gotoBlock(r,b),'cover','Кейс');ico(card,i);grid.append(card)}
   for(const b of blocks.filter(b=>!picks.includes(b)))article.append(fold(b.title,h=>content(h,b,r)));return
  }
  if(!searching&&chosen==='Цены по городам'){locationPrices(article,r,false);return}
  if(!searching&&chosen==='Прайсы'&&priceView(article,blocks))return;
  if(!searching&&chosen==='Чтение'&&shelf(article,blocks,r))return;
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
 if(!enabled(r)&&!(r.type==='projects'&&!r.archived&&current('sk-design')))return oldDetail(r);
 if(!Array.isArray(r.blocks))return oldDetail(r);
 if(!state.chapter||/^(rd-|read-)/.test(state.chapter)||['appearance','books-log','life','life-zip','life-dialogs','diary','dialogs','zip','personal','library','path','overview'].includes(state.chapter))return room(r);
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
    if(b.ref||b.access==='owner'||r.id==='sk-me'&&privateGroup(b.group)||r.id==='sk-mari'||!matches([r.title,b.group,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(x=>x.text).join(' '),b.file?.name,...(b.formats||[]).map(f=>f.name)].join(' '),q))continue;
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
 };
 input.addEventListener('input',find);find()
};
if(dataState==='ready')render()
})();
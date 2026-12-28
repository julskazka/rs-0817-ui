'use strict';
const leaves=(()=>{
 const cfg=()=>desk.fieldbook||{},get=id=>records.find(x=>x.id===id&&!x.archived);
 const e=(t,c,...nodes)=>{const a=node(t,c?'lv-'+c:'');a.append(...nodes.filter(x=>x!=null));return a};
 const box=(c,...nodes)=>e('div',c,...nodes);
 const h=(s,tag='h2')=>e(tag,'heading',s),p=(s,c='copy')=>e('p',c,s),tag=s=>e('small','tag',s);
 const btn=(s,fn,c='line')=>{const b=e('button',c,s);b.type='button';b.onclick=fn;return b};
 const fold=(s,...items)=>e('details','fold',e('summary','summary',s),...items);
 const jump=(id,k='')=>{const r=get(id);if(r){close();go(r.details?.folders?'inbox':r.type,r.client||null,r.id,k)}};
 const link=(text,id,k='')=>btn(box('linkbody',e('strong','',text),icon('arrow')),()=>jump(id,k));
 const name=id=>cfg().nameMap?.[id]||get(id)?.title||'';
 const goYear=(i,mode='')=>jump(cfg().yearId,i==null?'':(mode||'lesson')+'-'+i);
 const pad=n=>String(n).padStart(2,'0');
 const makeInput=(label,fn)=>{const f=e('input','find');f.type='search';f.placeholder=label;f.setAttribute('aria-label',label);f.oninput=()=>fn(f.value);return f};
 const open=(button,yes)=>button.setAttribute('aria-pressed',String(yes));
 const group=(s,...items)=>e('section','paper',h(s),...items);
 function tabs(links,active){
  const t=e('nav','tabs');t.setAttribute('aria-label','Выбрать раздел');
  links.forEach(([s,fn],i)=>{const a=btn(s,fn,'tab');if(i===active)a.setAttribute('aria-current','page');t.append(a)});return t
 }
 function original(r){
  const list=fold('Исходная запись',p(r.notes));list.classList.add('lv-source');return list
 }
 function download(path,label,file){
  let b=btn(label,async()=>{
   b.disabled=true;
   try{
    const blob=await sync.readAsset(path);
    const a=e('a','');a.download=file||path.split('/').pop();a.href=URL.createObjectURL(new Blob([blob]));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }catch{b.textContent='Загрузить ещё раз'}finally{b.disabled=false}
  },'quiet');return b
 }
 function slide(no=1){
  const y=cfg().year, deck=modal('Итоговая презентация · 2027');
  deck.classList.add('pj-source-modal');const host=box('slide',p('Открываю презентацию…'));deck.append(host);
  sync.readAsset(y.slide).then(data=>{
   if(!host.isConnected)return;
   const url=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));dlg.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
   const frame=e('iframe','frame');frame.title='Презентация марафона';frame.src=url+'#page='+no+'&view=FitH';
   const dl=e('a','quiet','Скачать PDF');dl.href=url;dl.download='Мой лучший год 2027.pdf';
   host.replaceChildren(box('row',dl,btn('К сборнику',()=>goYear(no>1?no+4:0),'quiet')),frame)
  }).catch(()=>host.replaceChildren(p('Презентация не загрузилась.'),btn('Повторить',()=>slide(no))))
 }
 let yearPhotos=null;
 function photoFor(day){
  const holder=box('photo'),panel=fold('Снимок исходного урока',holder);
  const fetchImage=async()=>{
   holder.replaceChildren(p('Открываю снимок…'));
   try{
    yearPhotos??=sync.readAsset(cfg().year.file).then(bytes=>{
     const imgs=new Map();
     for(const [tag] of new TextDecoder().decode(bytes).matchAll(/<img\b[^>]*>/gi)){
      const no=tag.match(/alt=["'][^"']*?\s(\d+)["']/i),src=tag.match(/\bsrc=["'](data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+)["']/i);
      if(no&&src)imgs.set(+no[1],src[1])
     }return imgs
    });
    const url=(await yearPhotos).get(day);if(!url)throw Error();
    const a=e('img','yearImage');a.alt='Урок '+day;a.src=url;await a.decode();
    holder.replaceChildren(a)
   }catch{yearPhotos=null;holder.replaceChildren(p('Не удалось загрузить снимок.'),btn('Повторить',fetchImage))}
  };
  panel.ontoggle=()=>{if(panel.open&&!holder.children.length)fetchImage()};
  return panel
 }
 function yearIndex(host,sel,pages,scope){
  const y=cfg().year,rows=box('indexlist');
  const input=makeInput('Поиск по 20 дням и практикам',draw);
  function draw(q){
   rows.replaceChildren();let count=0;const terms=searchTerms(q);
   for(let i=0;i<26;i++){
    const [title,,,n]=y.parts[i];
    const m=(k)=>hasTerms([title,k>=26?'теория':'',n?'день '+n:y.aliases[i],pages?.[k]||''].join(' '),terms);
    const numeric=q.trim().toLowerCase().match(/^(?:день\s*)?0?(\d{1,2})$/);
    if(numeric&&Number(numeric[1])!==n)continue;
    const found=!!numeric||m(i),theory=n&&m(i+20);
    if(terms.length&&!found&&!theory||!terms.length&&scope==='tasks'&&n||!terms.length&&scope==='days'&&!n)continue;
    const j=!found&&theory?i+20:i;
    const a=btn(box('idxname',n?e('small','number',pad(n)):icon(i<2?'lotus':'book'),e('span','',title,(!found&&theory)?e('small','which','В теории'):null),icon('arrow')),()=>goYear(j),'idx');
    if(sel===i||sel===i+20&&n)a.setAttribute('aria-current','page');
    rows.append(a);count++;
   }
   if(!count)rows.append(p('Совпадений нет. Попробуй другое слово.'))
  }
  const menu=tabs([['Практики',()=>switchTo('tasks')],['20 дней',()=>switchTo('days')]],scope==='tasks'?0:1);
  function switchTo(next){
   scope=next;[...menu.children].forEach((b,i)=>{if(i===(scope==='tasks'?0:1))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});input.value='';draw('')
  }
  host.append(input);if(sel!=null)host.append(menu);host.append(rows);draw('');
  if(sel!=null){const a=rows.querySelector('[aria-current]');if(a)rows.scrollTop=Math.max(0,a.offsetTop-rows.offsetTop-90)}
  return data=>{pages=data;draw(input.value)}
 }
 function year(r,host){
  const v=cfg(),y=v.year;
  const part=state.chapter?.match(/^lesson-(\d+)$/);
  const curr=part&&y.parts[+part[1]]?+part[1]:null;
  const entry=r.links.find(x=>x.url===y.site);
  const diary=entry?atlas.file(entry,'Открыть дневник'):null;
  if(diary)diary.classList.add('lv-diary');
  if(curr==null){
   const summary=box('cover',box('covercopy',tag('Марафон завершён · '+y.end),h('Мои итоги'),p(y.result),box('goout',diary,btn('Презентация 2027',()=>slide(),'pale'))),
    box('target',tag('Финансовая цель на 2027 год'),e('strong','amount',y.target),p('Здоровье, финансы, отношения и образ жизни — четыре направления на год.')));
   host.append(summary);
   if(!r.notes.startsWith(y.baseline)||r.notes!==y.snapshot&&y.snapshot)host.append(group('Обновление',p(r.notes)));
   const toc=box('daylist');
   let last;try{last=sessionStorage.getItem('sk-year-last')}catch{}
   const resume=last&&y.parts[last]?btn('Продолжить · '+y.parts[last][0],()=>goYear(last),'quiet'):null;
   const daily=box('practice',h('Личный сборник'),p('Ежедневные упражнения и записи по итогам занятий. В каждом дне можно переключаться между практикой и теорией.'),resume);
   y.parts.slice(0,6).forEach(([title],i)=>daily.append(btn(box('idxname',icon(['lotus','bookmark','file','clock','target','cap'][i]),e('span','',title),icon('arrow')),()=>goYear(i),'idx')));
   host.append(box('yeargrid',daily,toc));toc.append(h('Дни марафона'));
   const shelf=box('yearindex');toc.append(shelf);
   const resumeSearch=yearIndex(shelf,null,null,'days');
   const load=()=>folio.load().then(data=>{if(shelf.isConnected)resumeSearch(data.yearbook)}).catch(()=>{
    const retry=btn('Загрузить полный текст',()=>{retry.remove();load()});shelf.append(retry)
   });load();
   const old=r.links.filter(x=>!y.sources.includes(x.url));
   const archive=fold('Исходники и прежние версии',download(y.file,'Скачать исходный сборник',v.pdf),original(r));
   archive.addEventListener('toggle',()=>{if(archive.open&&!archive.dataset.done){archive.dataset.done='1';archive.append(library.attachments(old.map(a=>[a.title,a.url])))}});
   host.append(box('row',link(name(v.future),v.future),link('Планы и привычки',v.goals)),archive);
   return
  }
  try{sessionStorage.setItem('sk-year-last',String(curr))}catch{}
  const [title,stamp,kind,n]=y.parts[curr],index=box('contents'),sheet=box('paper'),text=box('yeartext');
  const back=btn('← К итогам марафона',()=>goYear(null),'quiet');
  const layout=box('lesson',index,sheet);
  host.append(box('row',back,diary),layout);
  const chooser=e('select','pick');chooser.setAttribute('aria-label','Раздел сборника');
  y.parts.slice(0,26).forEach(([s,,_,j],i)=>chooser.append(new Option((j?'День '+j+' · ':'')+s,i)));
  chooser.value=curr>=26?curr-20:curr;chooser.onchange=()=>goYear(chooser.value);
  sheet.append(chooser,tag(n?'День '+n+' из 20'+(stamp.includes('·')?' · '+stamp.split('·').at(-1):''):'Практика'),h(title));
  if(n)sheet.append(tabs([['Мои записи и задания',()=>goYear(5+n)],['Теория',()=>goYear(25+n)]],kind==='day'?0:1));
  if(kind==='theory')sheet.append(p('Из материалов марафона Джона Кехо.','hint'));
  else if(!n&&curr!==1)sheet.append(p('Для отметок, таймеров и новых записей открой дневник.','hint'));
  sheet.append(text);text.append(p('Открываю сборник…'));
  const load=()=>folio.load().then(data=>{
   if(!host.isConnected)return;
   index.replaceChildren();yearIndex(index,curr,data.yearbook,n?'days':'tasks');
   text.replaceChildren();let section=text;
   for(const raw of data.yearbook[curr].split('\n')){
    if(/^## /.test(raw)){const sub=raw.slice(3);if(sub===title)continue;
     if(kind==='theory'&&/скриншот/i.test(sub)){text.append(photoFor(n));section=text;continue}
     section=fold(sub);section.open=curr!==2;text.append(section);continue}
    if(!raw.trim())continue;
    const external=curr===5&&y.links?.find(x=>x[0]===raw);
    if(external){section.append(atlas.file({url:external[1]},raw));continue}
    section.append(p(raw.replace(/^> /,''),raw.startsWith('> ')?'quote':raw.startsWith('•')?'bullet':'copy'))
   }
   if(!curr)text.prepend(box('row',btn('К заданиям',()=>goYear(2),'quiet'),btn('Мои убеждения',()=>goYear(1),'quiet')));
   if(curr===2||curr===3)text.prepend(p('Это сохранённые материалы сборника. История отметок и новые ответы доступны в самом дневнике.','hint'));
   for(const sub of text.querySelectorAll('details'))if(sub.childElementCount===1)sub.replaceWith(h(sub.textContent,'h3'));
   if(n)text.append(btn('Слайд с заданием дня '+n,()=>slide(n+1),'quiet'));
   const footer=box('spread');
   if(n>1||!n&&curr>0)footer.append(btn('← Назад',()=>goYear(curr-1),'quiet'));
   if(n&&n!==20||!n&&curr<5)footer.append(btn((n?'День '+(n+1):y.parts[curr+1][0])+' →',()=>goYear(curr+1),'next'));
   else footer.append(btn('К итогам →',()=>goYear(null),'next'));text.append(footer)
  }).catch(()=>text.replaceChildren(p('Не удалось открыть текст.'),btn('Повторить',load)));
  load()
 }
 function yearSearch(add,ts,q){
  const v=cfg();if(!v.year||!get(v.yearId))return;
  for(const [id,label]of Object.entries(v.nameMap)){
   const rec=get(id);if(!rec||rec.type!=='profile'||label===rec.title)continue;
   add(label,'Обо мне',v.personal[id]?.lead||'',()=>jump(id),14)
  }
  const name=titleFor(get(v.yearId));
  v.year.parts.slice(0,26).forEach(([title,,,n],i)=>{
   const day=normalizeQuery(q).match(/(?:^| )день 0?(\d{1,2})(?: |$)/);
   if(day&&+day[1]!==n)return;
   add(n?'День '+n+' · '+title:title,name,[name,n?'день '+n:v.year.aliases[i],'кехо'].join(' '),()=>goYear(i),15);
   if(n&&/теор/i.test(q))add('Теория · День '+n+' · '+title,name,'кехо',()=>goYear(i+20),32)
  })
 }

 function titlebar(r,title,kicker){
  const head=root.querySelector('.pv-head');
  if(!head)return;
  const ctrl=head.querySelector('.pv-actions');
  const old=head.querySelector('.pv-crumb');
  const current=head.querySelector('h1');
  if(current)current.textContent=title;
  if(old)old.lastChild?.remove();
  head.querySelector('p')?.remove();
  if(kicker&&old){
   const d=cfg(),parent=r.id===d.yearId||r.id===d.future?d.world:[d.stories,d.mariLibrary].includes(r.id)?d.family:null;
   if(parent&&get(parent))old.append(btn(name(parent),()=>jump(parent),'crumb'));
   else old.append(e('span','soft',kicker))
  }
  const menu=fold('Действия',ctrl);
  menu.classList.add('lv-menu');head.append(menu);
  head.classList.add('lv-head');
  menu.addEventListener('focusout',event=>{if(!menu.contains(event.relatedTarget))menu.open=false})
 }
 function notePage(r,host,item){
  const d=cfg(),id=r.id;
  const groups=desk.profileTopics?.[id],pieces=(id===d.chairs&&get(d.toolId)?r.notes.replace(d.toolTail,'').trim():r.notes).split(/\n\n+/);
  const index=box('contents'),main=box('note'),aside=box('support');
  const isGroup=groups&&groups.flatMap(x=>x[1]).length===pieces.length&&!desk.partStarts?.[id]?.some((s,j)=>!pieces[j]?.startsWith(s));
  const saved=Number(state.chapter?.match(/^part-(\d+)/)?.[1]||0);
  let current=isGroup&&groups[saved]?saved:0;
  const other=item.related.filter(get);
  function tile(itemId){
   const info=d.personal[itemId],r=get(itemId);
   return btn(box('idxname',icon(itemId===d.yearId?'calendar':itemId===d.future?'cap':'book'),box('short',e('strong','',name(itemId)),p(info?.lead||d.hint[itemId]||r.status,'hint')),icon('arrow')),()=>jump(itemId),'idx')
  }
  if([d.world,d.family].includes(id)){
    const group=box('paper',p(item.lead,'intro'),...other.map(tile));
    const external=(r.links||[]).filter(x=>x.url?.startsWith('https://')&&!x.url.includes('/preview-inner.html'));
    if(external.length)group.append(library.attachments(external.map(x=>[x.title,x.url])));
    host.append(group,original(r));return
  }
  if(id===d.future){
   const plan=box('paper',tag(r.status||'Планы'));
   if(r.notes===d.introText)plan.append(p(item.lead,'intro'),p('Программа и уроки пока не добавлены. Для занятий здесь будут конспекты, практики и мои наблюдения.'),original(r));
   else plan.append(p(r.notes,'intro'));
   plan.append(box('row',...other.map(x=>link(name(x),x))));host.append(plan);return
  }
  const sources=box('extras');
  if(id===d.stories||id===d.mariLibrary)library.links(r,sources);
  if(id===d.stories){
    const gallery=sources.querySelector('.lb-gallery');if(gallery)aside.append(h('Страницы тетради','h3'),gallery)
  }
  if(id===d.mariLibrary){
    const shortcuts=sources.querySelector('.lb-files');if(shortcuts)aside.append(h('Открыть','h3'),shortcuts)
  }
  if(other.length)aside.append(h('Рядом','h3'),...other.map(x=>link(name(x),x)));
  if(id===d.chairs){
   aside.prepend(folio.docLink('chairs',1,'Переписка · 12 страниц'));
   if(get(d.toolId))aside.append(link('Архитектор запусков',d.toolId,'tool-launch'))
  }
  if(!item.base||r.notes.startsWith(item.base))main.append(p(item.lead,'intro'));
  if(isGroup)main.append(tabs(groups.map(([s],j)=>[s,()=>jump(id,'part-'+j)]),current));
  const results=box('pieces'),search=makeInput('Найти во всей записи',draw);main.append(search,results);
  function draw(query=''){
   const words=searchTerms(query);
   results.replaceChildren();
   const numbers=isGroup&&!words.length?groups[current][1]:pieces.map((_,i)=>i);
   for(const i of numbers){
    const part=pieces[i].trim();
    if(!part||words.length&&!hasTerms(part,words))continue;
    const parts=part.split('\n'),caption=parts.length>1&&parts[0].length<108?parts.shift():d.labels[id]?.[i];
    const text=parts.join('\n').trim();
    if(!text)continue;
    if(/^https:\/\/github\.com\/[^ ]+$/.test(text)){results.append(atlas.file({url:text},caption||'Открыть комплект'));continue}
    const body=box('body');
    for(const line of text.split(/\n/)){
     if(!line.trim())continue;
     body.append(p(line))
    }
    if(caption){const sub=fold(caption,body);sub.open=true;results.append(sub)}else results.append(body)
   }
   if(!results.childElementCount)results.append(p('В записи нет совпадений.'))
  }
  draw();
  revision.note(r,aside,results,search);if(pieces.length<4)search.remove();
  if(sources.children.length)main.append(sources);
  if(aside.children.length)host.append(box('split',main,aside));else host.append(main)
 }
 function study(r,host){
  const [context,...facts]=r.notes.split(/\n\n+/),metrics=box('metrics');
  const links=box('row');
  const featured=atlas.gallery(r);const dl=featured?.querySelector('button.pv-btn');
  if(dl)links.append(dl);
  const panel=box('paper',box('spread',tag(r.status||'Кейс'),links),p(context,'intro'),metrics);
  if(r.status==='На проверке')panel.append(p('Перед публикацией сверить со страницами кейса.','hint'));
  for(const t of facts){
   const m=t.match(/^(.*?)\nСтраница\s*—\s*(\d+)\s*→\s*форма\s*—\s*(\d+)\s*→\s*регистрация\s*—\s*(\d+)/i);
   if(!m){if(!t.startsWith('Источник — сводка из архива'))panel.append(p(t,'hint'));continue}
   const funnel=box('funnel');metrics.append(box('metric',h(m[1],'h3'),funnel));
   ['На странице','Открыли форму','Зарегистрировались'].forEach((text,i)=>{
    const meter=e('progress','meter');meter.max=Number(m[2]);meter.value=Number(m[i+2]);meter.setAttribute('aria-label',text);
    funnel.append(box('amounts',e('strong','',m[i+2]),e('span','',text),meter))
   })
  }
  const refs=box('row'),source=cfg().caseLinks?.[r.id];
  if(source&&get(source[1]))refs.append(link(...source));
  for(const k of r.details?.relatedIds||[])if(get(k)&&k!==source?.[1])refs.append(link(titleFor(get(k)),k));
  revision.study(r,panel);if(refs.children.length)panel.append(refs);
  host.append(panel);
  if(featured)host.append(featured);
  const src=fold('Оригиналы и описание',p(r.notes));
  if(r.links?.length)src.append(library.attachments(r.links.map(x=>[x.title,x.url])));host.append(src)
 }
 function record(r){
  const d=cfg();if(!d.edition)return false;
  const item=d.personal[r.id],caseInfo=r.type==='cases'&&desk.cases?.[r.id];
  if(!item&&!caseInfo&&r.id!==d.yearId)return false;
  const host=box('area'),title=r.id===d.yearId?d.lessonTitle:item?.name||r.title;
  titlebar(r,r.title===d.nameMap[r.id]||d.originalTitle?.[r.id]===r.title?title:r.title,r.id===d.yearId?name(d.world):item?.original||'Портфолио');
  const prev=root.querySelector('.pv-body');if(!prev)return false;
  prev.replaceWith(host);
  if(r.id===d.yearId)year(r,host);else if(caseInfo)study(r,host);else notePage(r,host,item);
  return true
 }
 function decorate(r){
  if(!cfg().edition)return;
  const body=root.querySelector('.pv-body'),article=body?.querySelector('.pf-article');
  if(!article)return;
  titlebar(r,r.title,r.details?.folders?'Папки и переписки':'Инструменты');
  body.replaceWith(box('area',box('paper',article)))
 }
 function profile(list,hero){
  const d=cfg();if(!d.edition)return false;
  list.classList.add('lv-profile');
  folio.identity(list,hero);
  const nav=box('groups');
  const count=new Set();
  for(const [j,[title,ids]]of d.readingGroups.entries()){
   const col=box('category',box('label',icon(['person','lotus','book','chart','home','bamboo'][j]),h(title,'h3')));
   for(const id of ids){
    const r=get(id);if(!r||r.details?.catalogId)continue;
    count.add(id);
    if(id===hero?.id){
     const work=box('track');
     for(const [label,key] of [['Что я умею','ability'],['Весь диалог с Аней','full']])work.append(link(label,id,key));
     work.append(btn(box('linkbody','Мой визуальный стиль',icon('arrow')),()=>go('important-files',null,null,'inky-fox')));col.append(work);
     collectionBook.cross('profile',col,'');continue
    }
    const label=d.originalTitle?.[id]===r.title?name(id):r.title;
    const more=r.details?.books?'Книг · '+r.details.books.length:id===d.yearId?'20 дней марафона':id===d.future?'План':null;
    col.append(btn(box('linkbody',e('span','',label,more?e('small','which',more):null),icon('arrow')),()=>jump(id)))
   }
   if(j===2){
    const b=get(d.library),rev=get(d.reviews);
    if(rev&&b){count.add(rev.id);col.append(link('Мои отзывы и обсуждения',rev.id))}
    if(b)for(const t of b.details.books.filter(t=>t.status==='Читаю'))col.append(btn(box('linkbody',box('short',tag('Читаю'),t.title),icon('arrow')),()=>jump(b.id,'book-'+t.id)))
   }
   if(col.children.length>1)nav.append(col)
  }
  const extra=records.filter(r=>r.type==='profile'&&!r.archived&&!count.has(r.id)&&!r.details?.catalogId);
  if(extra.length)nav.append(box('category',h('Другие записи'),...extra.map(r=>link(r.title,r.id))));
  list.append(nav);return true
 }
 function reading(r,tools,grid){
  const v=cfg();if(!v.edition)return;
  const b=r.details.books,active=b.filter(x=>x.status==='Читаю'),picks=box('reading');
  const tagLine=box('row');
  if(get(v.taste))tagLine.append(link('Как я выбираю книги',v.taste));
  picks.append(tagLine);
  if(active.length&&state.record!==v.reviews){
   const top=box('recent');
   for(const x of active)top.append(btn(box('short',tag('Читаю сейчас'),h(x.title,'h3'),p(x.author||x.note||x.aliases||'','hint')),()=>{const a=grid.querySelector('[data-page="'+CSS.escape(x.id)+'"] .dk-book-line');if(a){if(a.getAttribute('aria-expanded')!=='true')a.click();a.scrollIntoView({block:'center'})}else window.SkazkaSelectBook(r,x)},'book'));
   picks.prepend(top)
  }
  if(state.record===v.reviews){
   const marker=h('Отзывы и обсуждения');
   picks.prepend(marker)
  }
  const rev=get(v.reviews);
  if(rev&&state.record!==v.reviews)picks.lastChild.append(link('Отзывы и обсуждения',rev.id));
  tools.before(picks);
  if(state.record===v.reviews&&rev?.details?.snapshot){
   const notes=fold('Сводка впечатлений из переписки',p(rev.notes,'hint'));
   for(const group of rev.details.snapshot.split(/\n\n+/)){
    const [name,...lines]=group.split('\n');notes.append(h(name,'h3'));
    for(const line of lines){
     const names=Array.from(line.matchAll(/«([^»]+)»/g),m=>normalizeQuery(m[1])).filter(t=>t.length>3);
     const entries=b.filter(t=>names.some(n=>normalizeQuery(t.title)===n));
     if(/спойлер/i.test(line))notes.append(fold('Спойлер к финалу',p(line)));
     else notes.append(p(line));
     for(const book of entries)notes.append(btn('К книге «'+book.title+'»',()=>window.SkazkaSelectBook(r,book),'quiet'))
    }
   }
   grid.after(notes)
  }else grid.after(fold('О записях в дневнике',p(r.notes)))
 }

 function offer(r,host){
  const v=cfg();let audience=0,service=0;
  try{const selected=JSON.parse(sessionStorage.getItem('sk-offer')||'[]');
   if(desk.prices[selected[0]]&&desk.services[selected[1]])[audience,service]=selected
  }catch{}
  const wrap=box('offer'),definition=box('pickers'),quote=box('quoteBox'),dest=box('estimate',definition,quote);
  const control=(label,list,fn,initial)=>{
    const select=e('select','pick');select.setAttribute('aria-label',label);
    list.forEach((v,i)=>select.append(new Option(v,i)));select.value=initial;select.onchange=()=>{fn(+select.value);try{sessionStorage.setItem('sk-offer',JSON.stringify([audience,service]))}catch{}draw()};
    definition.append(e('label','field',e('span','',label),select))
  };
  control('Как работаем',v.customers,i=>audience=i,audience);
  control('Что нужно клиенту',v.intent,i=>service=i,service);
  const compare=btn('Сравнить все прайсы',atlas.goPrices,'quiet');
  function draw(){
   const [name,key,prices]=desk.prices[audience],title=desk.services[service],cost=(prices[service]*1000).toLocaleString('ru')+' ₽';
   const detail=btn('Состав работ',()=>folio.show(key+'Full',service+3),'pale');
   quote.replaceChildren(tag(name+(audience===2?' · внутренний расчёт':'')),h(title,'h3'),e('strong','amount','от '+cost),box('row',detail,btn('Условия',()=>folio.show(key+'Full',11),'pale')));
   revision.variant(quote,service,audience);if(audience===2)quote.append(p('До отправки клиенту согласовать роли и итоговую цену.','caution'));
   definition.querySelector('.lv-hint')?.remove();definition.append(p((audience===1?desk.edition.charges[1]+' ':'')+v.proposal[service],'hint'))
  }
  draw();
  wrap.append(box('spread',h('Подобрать услугу'),compare),dest);
  host.append(wrap)
 }
 function project(r,page,lanes,m,lower){
  const v=cfg(),d=v.sections?.[r.id];if(!d)return;

  page.classList.add('lv-project');
  const question=page.querySelector('.fo-next');
  if(question){
   const label=question.querySelector('.fo-kicker');label?.classList.add('lv-brief');
   question.title='Открыть тему · '+desk.books[r.id].sections[desk.edition.projects[r.id].go].title;
  }
  if(v.office===r.id){
   const first=page.querySelector('.fo-next');first?.remove();const insert=box('widget');offer(r,insert);lanes.after(insert)
  }
  const title=lower.firstElementChild;const b=desk.books[r.id];
  const flat=[...title.querySelectorAll('.wk-topic')];
  const nav=box('areas');
  for(const [caption,indices]of d.areas){
   const cluster=e('section','cluster',h(caption,'h3'));
   for(const i of indices){
    const s=b.sections[i],a=flat[i];if(!a)continue;
    const text=m.topics[i],linkText=s.special?s.title:text;
    const highlight=s.rows.slice(0,3).map(x=>x[0]).filter(s=>s.length<54).join(' · ');
    const blurb=s.special?desk.design[s.special]?.tabs.map(x=>x.title).join(' · '):s.rows.length>0&&highlight?highlight:s.summary;
    a.replaceChildren(box('short',e('strong','',linkText),blurb&&normalizeQuery(linkText)!==normalizeQuery(blurb)?e('small','which',blurb):null),icon('arrow'));
    a.dataset.step=i;cluster.append(a)
   }nav.append(cluster)
  }
  title.replaceChildren(h('Темы проекта'),nav);
  const aside=lower.lastChild,heads=aside.querySelector('.wk-heading');if(heads)heads.textContent='Быстрый доступ';
  const dates=m.calendar||[];
  if(dates.length){
   const cal=box('calendar',h('Даты и ориентиры','h3'));
   for(const [title,text,k]of dates)cal.append(btn(box('short',e('strong','',title),e('small','which',text)),()=>jump(r.id,'shelf-'+k)));
   aside.append(cal)
  }
  if(v.office===r.id){
   for(const l of aside.querySelectorAll('.wk-access'))if(l.textContent.includes('прайс'))l.hidden=true
  }
  const actual=r.space.tasks.filter(x=>!x.archived&&!['Готово','Отложено'].includes(x.status));
  const other=actual.filter(x=>!m.lanes.flat().some(y=>y.taskId===x.id));
  if(other.length){
   const more=fold('Другие открытые задачи · '+other.length,...other.map(x=>btn(box('linkbody',x.title,icon('arrow')),()=>window.openProjectItem(r,'tasks',x))));
   aside.append(more)
  }
 }
 function topic(r,i,body,cells,front){
  const v=cfg(),b=desk.books[r.id],s=b.sections[i];
  if(!v.sections?.[r.id])return;
  const rows=[...cells.children].filter(d=>d.matches('details.bk-line'));
  if(rows.length>4){
   const field=makeInput('Найти среди пунктов',q=>{
    const terms=searchTerms(q);let found=0;
    for(const d of rows){d.hidden=!hasTerms(d.textContent,terms);if(!d.hidden)found++}
    count.textContent=found+' из '+rows.length;
   });
   const count=tag(rows.length+' из '+rows.length);
   const expand=btn('Раскрыть всё',()=>{const open=rows.some(d=>!d.open&&!d.hidden);for(const d of rows)if(!d.hidden)d.open=open;update()},'quiet');
   const update=()=>expand.textContent=rows.some(d=>!d.open&&!d.hidden)?'Раскрыть всё':'Свернуть всё';
   rows.forEach(item=>item.addEventListener('toggle',update));update();field.addEventListener('input',update);
   cells.before(box('row',field,count,expand))
  }
  if(r.id===v.elena&&i===2){
   for(const [j,d]of rows.entries()){
    const proposed=s.rows[j]?.[1];if(!proposed)continue;
    const summary=d.querySelector('summary'),detail=d.querySelector('p:not(.fo-probe)');if(detail)detail.remove();
    summary.append(e('span','example',proposed));d.querySelector('.fo-probe')?.prepend(e('strong','','Как проверить. '));
   }
  }
  if(r.id===v.office&&i===0){const a=box('widget');offer(r,a);cells.before(a);
   for(const q of front.querySelectorAll('button'))if(/сравн/i.test(q.textContent))q.remove()}
  if(r.id===v.office&&i===1){
   const tiles=box('caseRail');
   for(const x of records.filter(x=>x.type==='cases'&&!x.archived&&desk.cases?.[x.id])){
    const spec=desk.cases[x.id];
    tiles.append(box('caseCard',atlas.picture(spec.pages[0],x.title),link(x.title,x.id)))
   }
   if(tiles.children.length)cells.after(tiles)
  }
 }
 function board(r,b,host){
  const def=cfg().sections?.[r.id];if(!def||!b.nodes?.length)return false;
  const model=desk.books[r.id],nodes=b.nodes,ids=nodes.map(x=>x.id);
  const idx=new Map(ids.map((id,i)=>[id,i])),edges=[];
  for(const [a,z]of b.links)if(idx.has(a)&&idx.has(z)&&a!==z&&!edges.some(([i,j])=>i===idx.get(a)&&j===idx.get(z)))edges.push([idx.get(a),idx.get(z)]);
  const out=i=>edges.filter(e=>e[0]===i).map(e=>e[1]),back=i=>edges.filter(e=>e[1]===i).map(e=>e[0]);
  const section=i=>model.board?.[b.id]?.[ids[i]];
  const shell=box('board'),header=box('spread'),map=box('diagram'),panel=box('inspect'),cards=[],title=h(b.title);
  shell.classList.add('v-board');
  const save=btn('На весь экран',()=>{
   if(document.fullscreenElement)document.exitFullscreen();else if(shell.requestFullscreen)shell.requestFullscreen().catch(()=>shell.classList.toggle('v-big'));else shell.classList.toggle('v-big')
  },'quiet');
  header.append(box('short',tag('Схема проекта'),title),save);
  const label=cfg().boardQuestions?.[b.id]||def.question;
  shell.append(header,p(label,'intro'),map,panel);host.append(shell);
  const rows=nodes.map((n,i)=>{
   const [ix0,ix1]=[back(i),out(i)];
   const card=btn(box('nodeBody',box('nodeTop',e('small','number',pad(i+1)),e('small','kind',!ix0.length?'Вход':!ix1.length?'Итог':ix1.length>1?'Выбор':ix0.some(j=>out(j).length>1&&i!==j+1)?'Вариант':'')),e('strong','',n.title),e('span','nodeNote',n.notes||model.sections[section(i)]?.summary||'')),()=>choose(i,true),'node');
   card.classList.add('v-node');card.dataset.id=n.id;card.setAttribute('aria-controls','lv-inspect');
   cards.push(card);map.append(card);return card
  });
  panel.id='lv-inspect';panel.classList.add('v-inspect');
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');map.prepend(svg);
  const primary=[];let k=0;while(k!=null&&!primary.includes(k)){primary.push(k);k=out(k)[0]}
  const others=nodes.map((x,i)=>i).filter(i=>!primary.includes(i));

  const paths=edges.map(([i,j])=>{
   let line=document.createElementNS(NS,'path');line.dataset.from=i;line.dataset.to=j;svg.append(line);return line
  });
  const wide=()=>map.clientWidth>=Math.max(740,primary.length*159)&&primary.length<=6&&others.length<=3;
  function paint(){
   if(!map.isConnected)return;
   const w=map.clientWidth;
   if(!w)return;
   const simple=wide();
   map.classList.toggle('lv-vertical',!simple);
   const gap=24,col=(w-(primary.length-1)*gap)/primary.length;
   for(const [i,row]of rows.entries()){
    row.style.width=(simple?col:w-32)+'px';row.style.minHeight='0px';
    row.style.height='auto'
   }
   const h=Math.max(...rows.map(t=>t.offsetHeight)),points=[];let H=0;
   function set(i,x,y,hh){
    const a=cards[i];a.style.left=x+'px';a.style.top=y+'px';a.style.height=hh+'px';points[i]={x,y,h:hh,w:simple?col:w-32};H=Math.max(H,y+hh)
   }
   if(simple){
    primary.forEach((i,j)=>set(i,j*(col+gap),0,h));
    const offset=Math.max(0,Math.min(primary.length-others.length,Math.min(...others.map(i=>primary.indexOf(back(i)[0])))+.5));
    others.forEach((i,j)=>set(i,(offset+j)*(col+gap),h+52,h))
   }else{
    let y=0;cards.forEach((card,i)=>{set(i,0,y,card.offsetHeight);y+=card.offsetHeight+25})
   }
   map.style.height=H+'px';svg.setAttribute('viewBox','0 0 '+w+' '+H);
   paths.forEach((line,m)=>{
    const [from,to]=edges[m],a=points[from],b=points[to],ax=a.x+a.w/2,bx=b.x+b.w/2,ay=a.y+a.h/2,by=b.y+b.h/2;
    let d;
    if(simple&&a.y===b.y&&Math.abs(a.x-b.x)<col+gap+2){
     const s=a.x<b.x?1:-1;
     d='M'+(ax+s*col/2)+' '+ay+'H'+(bx-s*(col/2+3))+'m'+(-5*s)+' -4l'+5*s+' 4 '+(-5*s)+' 4'
    }else if(!simple&&to===from+1){
     d='M'+ax+' '+(a.y+a.h)+'V'+(b.y-3)+'m-4 -5l4 5 4 -5'
    }else if(!simple){
     let lane=w-8-(m%3)*8;
     d='M'+a.w+' '+ay+'H'+lane+'V'+by+'H'+(b.w+3)+'m5 -4l-5 4 5 4'
    }else{
     const s=a.y<b.y?1:-1;const x=ax+((out(from).indexOf(to))*.16-.08)*col;
     const x2=bx+((back(to).indexOf(from))*.16-.08)*col;
     const mid=h+11+((m*11)%30);
     d='M'+x+' '+(ay+s*h/2)+'V'+mid+'H'+x2+'V'+(by-s*(h/2+3))+'m-4 '+(-5*s)+'l4 '+5*s+' 4 '+(-5*s)
    }
    line.setAttribute('d',d)
   })
  }
  function choose(i,focus=false){
   cards.forEach((a,j)=>{open(a,j===i);a.classList.toggle('lv-follows',out(i).includes(j))});
   paths.forEach((path,j)=>path.classList.toggle('lv-active',edges[j][0]===i));
   const n=nodes[i],s=section(i),chapter=model.sections[s],q=box('context'),more=box('jump');
   q.append(tag('Шаг '+(i+1)),h(n.title,'h3'));
   if(chapter){
    q.append(p(chapter.summary));
    const visit=btn(chapter.title+' →',()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});jump(r.id,'shelf-'+s)},'next');
    q.append(visit);
    if(chapter.rows.length>1){
     const refs=fold('В этой теме · '+chapter.rows.length);
     chapter.rows.forEach(([key,text],j)=>refs.append(btn(box('linkbody',key,icon('arrow')),()=>jump(r.id,'shelf-'+s+'-row-'+j))));
     q.append(refs)
    }
   }else if(n.key)q.append(btn('Перейти к материалу',()=>jumpChapter(r,n.key),'next'));
   else if(n.notes)q.append(p(n.notes));
   if(out(i).length){
    more.append(tag(out(i).length>1?'Возможные пути':'Следующий шаг'));
    for(const j of out(i))more.append(btn(box('idxname',e('small','number',pad(j+1)),e('span','',nodes[j].title),icon('arrow')),()=>{choose(j,true)},'idx'))
   }else more.append(tag('Завершение'),btn('К рабочему столу →',()=>jump(r.id)));
   panel.replaceChildren(q,more);
   if(focus){const top=panel.getBoundingClientRect().top;if(!wide()||top>innerHeight-150)panel.scrollIntoView({block:'nearest'})}
  }
  choose(0);paint();
  const observer=new ResizeObserver(()=>{if(!shell.isConnected){observer.disconnect();return}paint()});observer.observe(shell);
  const related=fold('Темы, связанные со схемой');
  for(const [label,steps]of desk.edition.projects[r.id].paths)related.append(h(label,'h3'),box('row',...steps.map(([t,i])=>btn(t,()=>jump(r.id,'shelf-'+i),'quiet'))));
  shell.append(related);
  return observer
 }
 function context(r,key,host){
  const map=cfg().sections?.[r.id],book=desk.books?.[r.id];if(!map||!book||!key)return;
  const data=r.space,t=data.topics.find(a=>a.id===key)||data.custom.find(a=>a.id===key);
  if(!t)return;
  const token=(data.topics.includes(t)?'t:':'c:')+key;
  const pos=book.readingMap?.[key]??book.sections.findIndex(s=>[...s.open,...s.full].includes(token));
  const translated=host.querySelector('.pv-head');
  if(!translated)return;
  if(pos===-1){
    if(key.endsWith('-directory')||key==='leg-pages')translated.after(box('relation',link('Открыть материалы по темам',r.id,'materials')));
    return
  }
  const section=book.sections[pos],siblings=[...new Set(section.open.concat(section.full))].filter(k=>k!==token&&/^[tc]:/.test(k)).map(k=>collectionBook.resolve(r,k)).filter(z=>z&&!z.archived);
  const dest=btn(box('linkbody',box('short',tag('В теме'),e('strong','',section.title)),icon('arrow')),()=>jump(r.id,'shelf-'+pos),'line');
  const group=box('relation',dest);
  const focus=desk.revisionNotes?.topics?.[r.id+'/'+pos];
  if(focus)group.append(p(focus[0]+' '+focus[1],'hint'));else if(section.summary&&section.summary!==t.notes)group.append(p(section.summary,'hint'));
  translated.after(group);
  if(siblings.length){
   const options=fold('Связанные записи · '+siblings.length,...siblings.map(z=>link(z.title,r.id,z.id)));
   group.append(options)
  }
  const work=host.querySelector('.sk-topic-records');
  if(work){
   const todo=data.tasks.filter(x=>x.topic===key&&!x.archived&&x.status!=='Готово'&&x.status!=='Отложено');
   const questions=data.questions.filter(x=>x.topic===key&&!x.archived&&x.status!=='Решён');
   const actions=box('pieces');
   for(const [title,arr,k] of [['Открытые задачи',todo,'tasks'],['Нужно решить',questions,'questions']]){
    if(!arr.length)continue;
    const set=fold(title+' · '+arr.length,...arr.map(x=>btn(box('linkbody',x.title,icon('arrow')),()=>window.openProjectItem(r,k,x))));
    set.open=arr.length<5;actions.append(set)
   }
   if(actions.childElementCount)work.before(actions);
   work.firstElementChild.textContent='Все записи темы и редактирование'
  }
 }
 return {context,record,decorate,reading,profile,yearSearch,goYear,board,project,topic,slide}
})();
